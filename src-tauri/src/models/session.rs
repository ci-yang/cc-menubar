use serde::Deserialize;

/// A single record from a session JSONL file.
///
/// Each line in `~/.claude/projects/{project-id}/{session-id}.jsonl`
/// is one record. We only care about `assistant` type records
/// that contain token usage metadata.
///
/// The `timestamp` field may be a Unix ms number or an ISO 8601 string
/// depending on Claude Code version.
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SessionRecord {
    /// Record type: "assistant", "human", "system", etc.
    #[serde(rename = "type")]
    pub record_type: String,

    /// Unix timestamp in milliseconds (parsed from either number or ISO 8601 string).
    #[serde(default, deserialize_with = "deserialize_flexible_timestamp")]
    pub timestamp: u64,

    /// UUID of the session this record belongs to.
    #[serde(default)]
    pub session_id: Option<String>,

    /// Unique identifier for this record (per-JSONL-line, NOT per-API-response).
    /// Note: NOT suitable as primary dedup key — use `message.id` + `request_id` instead.
    #[serde(default)]
    pub uuid: Option<String>,

    /// API request identifier. Combined with `message.id` forms the cross-file
    /// dedup key `{message.id}:{request_id}` (matching ccusage's approach).
    #[serde(default)]
    pub request_id: Option<String>,

    /// UUID of the parent message that spawned this sub-agent task.
    /// Present on sub-agent records; `None` for top-level messages.
    #[serde(default, rename = "parentUuid")]
    pub parent_uuid: Option<String>,

    /// Whether this record is from a sidechain (sub-agent) execution.
    /// Sub-agent JSONL records carry `isSidechain: true`.
    #[serde(default, rename = "isSidechain")]
    pub is_sidechain: Option<bool>,

    /// The assistant message payload (only present for assistant records).
    #[serde(default)]
    pub message: Option<AssistantMessage>,
}

/// Extracted fields from an assistant message.
/// Intentionally excludes `content` to comply with Constitution C2.
#[derive(Debug, Deserialize)]
pub struct AssistantMessage {
    /// API message identifier (e.g. "msg_01ABCdef...").
    /// Used with `SessionRecord::request_id` for cross-file deduplication.
    #[serde(default)]
    pub id: Option<String>,

    /// Model identifier, e.g. "claude-opus-4-6".
    #[serde(default)]
    pub model: Option<String>,

    /// Token usage breakdown for this message.
    #[serde(default)]
    pub usage: Option<TokenUsage>,
}

/// Token usage counters from a single assistant message.
#[derive(Debug, Clone, Deserialize)]
pub struct TokenUsage {
    #[serde(default)]
    pub input_tokens: u64,

    #[serde(default)]
    pub output_tokens: u64,

    #[serde(default)]
    pub cache_read_input_tokens: u64,

    #[serde(default)]
    pub cache_creation_input_tokens: u64,
}

/// Custom deserializer that handles timestamp as either:
/// - A u64 (Unix milliseconds): `1759331102535`
/// - An ISO 8601 string: `"2026-02-04T13:03:26.624Z"`
fn deserialize_flexible_timestamp<'de, D>(deserializer: D) -> Result<u64, D::Error>
where
    D: serde::Deserializer<'de>,
{
    use serde::de;

    struct TimestampVisitor;

    impl<'de> de::Visitor<'de> for TimestampVisitor {
        type Value = u64;

        fn expecting(&self, formatter: &mut std::fmt::Formatter) -> std::fmt::Result {
            formatter.write_str("a unix timestamp (number) or ISO 8601 string")
        }

        fn visit_u64<E: de::Error>(self, v: u64) -> Result<u64, E> {
            Ok(v)
        }

        fn visit_i64<E: de::Error>(self, v: i64) -> Result<u64, E> {
            Ok(v as u64)
        }

        fn visit_f64<E: de::Error>(self, v: f64) -> Result<u64, E> {
            Ok(v as u64)
        }

        fn visit_str<E: de::Error>(self, v: &str) -> Result<u64, E> {
            // Try ISO 8601 / RFC 3339 format
            chrono::DateTime::parse_from_rfc3339(v)
                .map(|dt| dt.timestamp_millis() as u64)
                .map_err(|_| de::Error::custom(format!("invalid timestamp string: {v}")))
        }
    }

    deserializer.deserialize_any(TimestampVisitor)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn deserialize_assistant_record_numeric_timestamp() {
        let json = r#"{
            "type": "assistant",
            "timestamp": 1759331102535,
            "sessionId": "abc-123",
            "message": {
                "model": "claude-opus-4-6",
                "usage": {
                    "input_tokens": 3,
                    "output_tokens": 2,
                    "cache_read_input_tokens": 18465,
                    "cache_creation_input_tokens": 21588
                }
            }
        }"#;

        let record: SessionRecord = serde_json::from_str(json).expect("parse failed");
        assert_eq!(record.record_type, "assistant");
        assert_eq!(record.timestamp, 1759331102535);
        assert_eq!(record.session_id.as_deref(), Some("abc-123"));

        let msg = record.message.expect("message missing");
        assert_eq!(msg.model.as_deref(), Some("claude-opus-4-6"));

        let usage = msg.usage.expect("usage missing");
        assert_eq!(usage.input_tokens, 3);
        assert_eq!(usage.output_tokens, 2);
        assert_eq!(usage.cache_read_input_tokens, 18465);
        assert_eq!(usage.cache_creation_input_tokens, 21588);
    }

    #[test]
    fn deserialize_assistant_record_iso_string_timestamp() {
        let json = r#"{
            "type": "assistant",
            "timestamp": "2026-02-04T13:03:26.624Z",
            "sessionId": "abc-123",
            "message": {
                "model": "claude-opus-4-5-20251101",
                "usage": {
                    "input_tokens": 3,
                    "output_tokens": 10,
                    "cache_read_input_tokens": 0,
                    "cache_creation_input_tokens": 47086
                }
            }
        }"#;

        let record: SessionRecord = serde_json::from_str(json).expect("parse failed");
        assert_eq!(record.record_type, "assistant");
        // 2026-02-04T13:03:26.624Z → unix ms
        assert!(record.timestamp > 1_700_000_000_000);
        assert_eq!(record.session_id.as_deref(), Some("abc-123"));

        let msg = record.message.expect("message missing");
        assert_eq!(msg.model.as_deref(), Some("claude-opus-4-5-20251101"));
    }

    #[test]
    fn deserialize_real_jsonl_line() {
        // Exact format from a real Claude Code session JSONL
        let json = r#"{"parentUuid":"a9dc","isSidechain":false,"userType":"external","cwd":"/tmp","sessionId":"06cd79ba","requestId":"req_01xyz","version":"2.1.29","message":{"model":"claude-opus-4-5-20251101","id":"msg_01","type":"message","role":"assistant","content":[{"type":"text","text":"hi"}],"stop_reason":null,"usage":{"input_tokens":3,"cache_creation_input_tokens":47086,"cache_read_input_tokens":0,"output_tokens":10,"service_tier":"standard"}},"type":"assistant","uuid":"c74f","timestamp":"2026-02-04T13:03:26.624Z"}"#;

        let record: SessionRecord = serde_json::from_str(json).expect("parse failed");
        assert_eq!(record.record_type, "assistant");
        assert!(record.timestamp > 0);
        assert_eq!(record.uuid.as_deref(), Some("c74f"));
        assert_eq!(record.request_id.as_deref(), Some("req_01xyz"));

        let msg = record.message.expect("message missing");
        assert_eq!(msg.id.as_deref(), Some("msg_01"));
        assert_eq!(msg.model.as_deref(), Some("claude-opus-4-5-20251101"));

        let usage = msg.usage.expect("usage missing");
        assert_eq!(usage.input_tokens, 3);
        assert_eq!(usage.output_tokens, 10);
        assert_eq!(usage.cache_creation_input_tokens, 47086);
    }

    #[test]
    fn deserialize_human_record_no_message() {
        let json = r#"{
            "type": "human",
            "timestamp": 1759331100000,
            "sessionId": "abc-123"
        }"#;

        let record: SessionRecord = serde_json::from_str(json).expect("parse failed");
        assert_eq!(record.record_type, "human");
        assert!(record.message.is_none());
    }

    #[test]
    fn serde_default_handles_missing_fields() {
        let json = r#"{"type": "assistant"}"#;

        let record: SessionRecord = serde_json::from_str(json).expect("parse failed");
        assert_eq!(record.record_type, "assistant");
        assert_eq!(record.timestamp, 0);
        assert!(record.session_id.is_none());
        assert!(record.message.is_none());
    }

    #[test]
    fn serde_default_handles_missing_usage_fields() {
        let json = r#"{
            "type": "assistant",
            "message": {
                "model": "claude-opus-4-6",
                "usage": {
                    "input_tokens": 100,
                    "output_tokens": 50
                }
            }
        }"#;

        let record: SessionRecord = serde_json::from_str(json).expect("parse failed");
        let usage = record.message.unwrap().usage.unwrap();
        assert_eq!(usage.input_tokens, 100);
        assert_eq!(usage.output_tokens, 50);
        assert_eq!(usage.cache_read_input_tokens, 0);
        assert_eq!(usage.cache_creation_input_tokens, 0);
    }

    #[test]
    fn deserialize_uuid_field() {
        let json = r#"{
            "type": "assistant",
            "timestamp": 1759331102535,
            "uuid": "a1b2c3d4",
            "message": {
                "model": "claude-opus-4-6",
                "usage": { "input_tokens": 5, "output_tokens": 10 }
            }
        }"#;

        let record: SessionRecord = serde_json::from_str(json).expect("parse failed");
        assert_eq!(record.uuid.as_deref(), Some("a1b2c3d4"));
    }

    #[test]
    fn deserialize_missing_uuid_defaults_to_none() {
        let json = r#"{
            "type": "assistant",
            "timestamp": 1759331102535
        }"#;

        let record: SessionRecord = serde_json::from_str(json).expect("parse failed");
        assert!(record.uuid.is_none());
    }

    #[test]
    fn deserialize_parent_uuid_field() {
        let json = r#"{
            "type": "assistant",
            "timestamp": 1759331102535,
            "parentUuid": "parent-abc-123",
            "message": {
                "model": "claude-opus-4-6",
                "usage": { "input_tokens": 5, "output_tokens": 10 }
            }
        }"#;

        let record: SessionRecord = serde_json::from_str(json).expect("parse failed");
        assert_eq!(record.parent_uuid.as_deref(), Some("parent-abc-123"));
    }

    #[test]
    fn deserialize_missing_parent_uuid_defaults_to_none() {
        let json = r#"{"type": "assistant", "timestamp": 1000}"#;
        let record: SessionRecord = serde_json::from_str(json).expect("parse failed");
        assert!(record.parent_uuid.is_none());
    }

    #[test]
    fn deserialize_is_sidechain_field() {
        let json = r#"{
            "type": "assistant",
            "timestamp": 1759331102535,
            "isSidechain": true,
            "parentUuid": "parent-xyz",
            "message": {
                "model": "claude-opus-4-6",
                "usage": { "input_tokens": 5, "output_tokens": 10 }
            }
        }"#;

        let record: SessionRecord = serde_json::from_str(json).expect("parse failed");
        assert_eq!(record.is_sidechain, Some(true));
        assert_eq!(record.parent_uuid.as_deref(), Some("parent-xyz"));
    }

    #[test]
    fn deserialize_is_sidechain_false() {
        let json = r#"{
            "type": "assistant",
            "timestamp": 1000,
            "isSidechain": false
        }"#;

        let record: SessionRecord = serde_json::from_str(json).expect("parse failed");
        assert_eq!(record.is_sidechain, Some(false));
    }

    #[test]
    fn deserialize_missing_is_sidechain_defaults_to_none() {
        let json = r#"{"type": "assistant", "timestamp": 1000}"#;
        let record: SessionRecord = serde_json::from_str(json).expect("parse failed");
        assert!(record.is_sidechain.is_none());
    }

    #[test]
    fn ignores_unknown_fields() {
        let json = r#"{
            "type": "assistant",
            "timestamp": "2026-02-04T13:03:26.624Z",
            "sessionId": "abc-123",
            "requestId": "req_abc",
            "parentUuid": "xyz",
            "isSidechain": false,
            "version": "2.1.29",
            "message": {
                "id": "msg_xyz",
                "model": "claude-opus-4-6",
                "content": [{"type": "text", "text": "hello"}],
                "role": "assistant",
                "stop_reason": "end_turn",
                "usage": {
                    "input_tokens": 10,
                    "output_tokens": 20,
                    "cache_read_input_tokens": 100,
                    "cache_creation_input_tokens": 200,
                    "service_tier": "standard"
                }
            }
        }"#;

        let record: SessionRecord = serde_json::from_str(json).expect("parse failed");
        assert_eq!(record.parent_uuid.as_deref(), Some("xyz"));
        assert_eq!(record.is_sidechain, Some(false));
        assert_eq!(record.request_id.as_deref(), Some("req_abc"));

        let msg = record.message.expect("message missing");
        assert_eq!(msg.id.as_deref(), Some("msg_xyz"));
        assert_eq!(msg.model.as_deref(), Some("claude-opus-4-6"));

        let usage = msg.usage.expect("usage missing");
        assert_eq!(usage.input_tokens, 10);
        assert_eq!(usage.output_tokens, 20);
    }
}
