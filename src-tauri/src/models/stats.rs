use std::collections::HashMap;

use chrono::{DateTime, Utc};
use serde::Deserialize;

/// Top-level structure for ~/.claude/stats-cache.json (version 2).
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StatsCache {
    pub version: u32,
    #[serde(default)]
    pub last_computed_date: Option<String>,
    #[serde(default)]
    pub daily_activity: Vec<DailyActivity>,
    #[serde(default)]
    pub daily_model_tokens: Vec<DailyModelTokens>,
    #[serde(default)]
    pub model_usage: HashMap<String, ModelUsage>,
    #[serde(default)]
    pub total_sessions: u64,
    #[serde(default)]
    pub total_messages: u64,
    #[serde(default)]
    pub longest_session: Option<LongestSession>,
    #[serde(default)]
    pub first_session_date: Option<DateTime<Utc>>,
    #[serde(default)]
    pub hour_counts: HashMap<String, u64>,
    #[serde(default)]
    pub total_speculation_time_saved_ms: u64,
}

/// Per-day activity summary (message count, session count, tool calls).
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DailyActivity {
    pub date: String,
    #[serde(default)]
    pub message_count: u64,
    #[serde(default)]
    pub session_count: u64,
    #[serde(default)]
    pub tool_call_count: u64,
}

/// Per-day token breakdown by model.
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DailyModelTokens {
    pub date: String,
    #[serde(default)]
    pub tokens_by_model: HashMap<String, u64>,
}

/// Aggregate token usage for a single model.
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ModelUsage {
    #[serde(default)]
    pub input_tokens: u64,
    #[serde(default)]
    pub output_tokens: u64,
    #[serde(default)]
    pub cache_read_input_tokens: u64,
    #[serde(default)]
    pub cache_creation_input_tokens: u64,
    #[serde(default)]
    pub web_search_requests: u64,
    #[serde(default)]
    pub cost_usd: f64,
    #[serde(default)]
    pub context_window: u64,
    #[serde(default)]
    pub max_output_tokens: u64,
}

/// Metadata for the longest recorded session.
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LongestSession {
    pub session_id: String,
    #[serde(default)]
    pub duration: u64,
    #[serde(default)]
    pub message_count: u64,
    #[serde(default)]
    pub timestamp: Option<DateTime<Utc>>,
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn deserialize_stats_cache_from_fixture() {
        let fixture =
            std::fs::read_to_string("tests/fixtures/stats-cache.json").expect("fixture not found");
        let stats: StatsCache = serde_json::from_str(&fixture).expect("deserialization failed");

        assert_eq!(stats.version, 2);
        assert_eq!(stats.last_computed_date.as_deref(), Some("2026-02-16"));
        assert_eq!(stats.total_sessions, 334);
        assert_eq!(stats.total_messages, 29065);
        assert!(stats.total_speculation_time_saved_ms > 0);
    }

    #[test]
    fn deserialize_daily_activity() {
        let fixture =
            std::fs::read_to_string("tests/fixtures/stats-cache.json").expect("fixture not found");
        let stats: StatsCache = serde_json::from_str(&fixture).expect("deserialization failed");

        assert!(!stats.daily_activity.is_empty());
        let first = &stats.daily_activity[0];
        assert_eq!(first.date, "2026-01-07");
        assert_eq!(first.message_count, 2009);
        assert_eq!(first.session_count, 6);
        assert_eq!(first.tool_call_count, 528);
    }

    #[test]
    fn deserialize_model_usage() {
        let fixture =
            std::fs::read_to_string("tests/fixtures/stats-cache.json").expect("fixture not found");
        let stats: StatsCache = serde_json::from_str(&fixture).expect("deserialization failed");

        let opus = stats
            .model_usage
            .get("claude-opus-4-6")
            .expect("opus not found");
        assert_eq!(opus.input_tokens, 130268);
        assert_eq!(opus.output_tokens, 538733);
        assert_eq!(opus.cache_read_input_tokens, 457942554);
        assert_eq!(opus.cache_creation_input_tokens, 39136970);
    }

    #[test]
    fn deserialize_longest_session() {
        let fixture =
            std::fs::read_to_string("tests/fixtures/stats-cache.json").expect("fixture not found");
        let stats: StatsCache = serde_json::from_str(&fixture).expect("deserialization failed");

        let session = stats.longest_session.expect("longest_session missing");
        assert_eq!(session.session_id, "fd227ae3-d24c-437e-b839-a77a67004938");
        assert_eq!(session.duration, 1713076915);
        assert_eq!(session.message_count, 3700);
        assert!(session.timestamp.is_some());
    }

    #[test]
    fn deserialize_hour_counts() {
        let fixture =
            std::fs::read_to_string("tests/fixtures/stats-cache.json").expect("fixture not found");
        let stats: StatsCache = serde_json::from_str(&fixture).expect("deserialization failed");

        assert!(!stats.hour_counts.is_empty());
        assert_eq!(stats.hour_counts.get("0"), Some(&9));
        assert_eq!(stats.hour_counts.get("23"), Some(&11));
    }

    #[test]
    fn deserialize_with_missing_optional_fields() {
        let json = r#"{"version": 2}"#;
        let stats: StatsCache = serde_json::from_str(json).expect("deserialization failed");

        assert_eq!(stats.version, 2);
        assert!(stats.last_computed_date.is_none());
        assert!(stats.daily_activity.is_empty());
        assert!(stats.model_usage.is_empty());
        assert_eq!(stats.total_sessions, 0);
        assert!(stats.longest_session.is_none());
    }
}
