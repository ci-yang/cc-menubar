use serde::Deserialize;

/// A single record from a session JSONL file.
///
/// Each line in `~/.claude/projects/{project-id}/{session-id}.jsonl`
/// is one record. We only care about `assistant` type records
/// that contain token usage metadata.
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SessionRecord {
    /// Record type: "assistant", "human", "system", etc.
    #[serde(rename = "type")]
    pub record_type: String,

    /// Unix timestamp in milliseconds.
    #[serde(default)]
    pub timestamp: u64,

    /// UUID of the session this record belongs to.
    #[serde(default)]
    pub session_id: Option<String>,

    /// The assistant message payload (only present for assistant records).
    #[serde(default)]
    pub message: Option<AssistantMessage>,
}

/// Extracted fields from an assistant message.
/// Intentionally excludes `content` to comply with Constitution C2.
#[derive(Debug, Deserialize)]
pub struct AssistantMessage {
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

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn deserialize_assistant_record() {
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
    fn ignores_unknown_fields() {
        let json = r#"{
            "type": "assistant",
            "timestamp": 1759331102535,
            "sessionId": "abc-123",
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
        let msg = record.message.expect("message missing");
        assert_eq!(msg.model.as_deref(), Some("claude-opus-4-6"));

        let usage = msg.usage.expect("usage missing");
        assert_eq!(usage.input_tokens, 10);
        assert_eq!(usage.output_tokens, 20);
    }
}
