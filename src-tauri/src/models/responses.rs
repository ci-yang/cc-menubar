use std::collections::HashMap;

use serde::Serialize;

/// Response for `get_quick_stats` IPC command.
/// Provides a snapshot of today's usage and all-time totals.
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct QuickStats {
    pub today_tokens: u64,
    pub today_cost: f64,
    pub today_sessions: u64,
    pub today_messages: u64,
    pub total_cost: f64,
}

/// Response entry for `get_daily_stats` IPC command.
/// One entry per day with per-model token breakdown.
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DailyStatsEntry {
    /// Date string in "YYYY-MM-DD" format.
    pub date: String,
    /// Token count broken down by model name.
    pub tokens_by_model: HashMap<String, u64>,
    pub total_tokens: u64,
    pub total_cost: f64,
}

/// Response entry for `get_model_usage` IPC command.
/// Aggregate usage for a single model family.
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ModelUsageEntry {
    pub model_name: String,
    pub input_tokens: u64,
    pub output_tokens: u64,
    pub cache_read_tokens: u64,
    pub cache_creation_tokens: u64,
    pub cost: f64,
    /// Percentage of total cost attributed to this model (0.0–100.0).
    pub percentage: f64,
}

/// Response for `get_hour_heatmap` IPC command.
/// 24-hour activity distribution.
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct HourHeatmap {
    /// Message counts per hour (index 0 = midnight, 23 = 11 PM). Always 24 elements.
    pub hours: Vec<u64>,
    /// Hour with the highest activity (0–23).
    pub peak_hour: u8,
}

/// Response for `get_session_overview` IPC command.
/// High-level session statistics.
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SessionOverview {
    pub total_sessions: u64,
    pub total_messages: u64,
    pub avg_messages_per_session: f64,
    pub longest_session_messages: u64,
}

/// Response entry for `get_cache_efficiency` IPC command.
/// Cache read ratio for a single model.
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CacheEfficiency {
    pub model: String,
    /// cache_read_tokens / total_input_tokens (0.0–1.0).
    pub ratio: f64,
    pub cache_read_tokens: u64,
    pub total_input_tokens: u64,
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn quick_stats_serializes_to_camel_case() {
        let stats = QuickStats {
            today_tokens: 1000,
            today_cost: 1.23,
            today_sessions: 5,
            today_messages: 42,
            total_cost: 100.50,
        };
        let json = serde_json::to_value(&stats).expect("serialize failed");
        assert_eq!(json["todayTokens"], 1000);
        assert_eq!(json["todayCost"], 1.23);
        assert_eq!(json["todaySessions"], 5);
        assert_eq!(json["todayMessages"], 42);
        assert_eq!(json["totalCost"], 100.50);
    }

    #[test]
    fn daily_stats_entry_serializes_tokens_by_model() {
        let mut tokens = HashMap::new();
        tokens.insert("claude-opus-4-6".to_string(), 5000u64);
        tokens.insert("claude-sonnet-4-5".to_string(), 3000u64);

        let entry = DailyStatsEntry {
            date: "2026-02-18".to_string(),
            tokens_by_model: tokens,
            total_tokens: 8000,
            total_cost: 2.50,
        };
        let json = serde_json::to_value(&entry).expect("serialize failed");
        assert_eq!(json["date"], "2026-02-18");
        assert_eq!(json["totalTokens"], 8000);
        assert_eq!(json["totalCost"], 2.50);
        assert_eq!(json["tokensByModel"]["claude-opus-4-6"], 5000);
    }

    #[test]
    fn model_usage_entry_serializes_all_fields() {
        let entry = ModelUsageEntry {
            model_name: "Opus".to_string(),
            input_tokens: 1000,
            output_tokens: 2000,
            cache_read_tokens: 50000,
            cache_creation_tokens: 10000,
            cost: 5.75,
            percentage: 65.3,
        };
        let json = serde_json::to_value(&entry).expect("serialize failed");
        assert_eq!(json["modelName"], "Opus");
        assert_eq!(json["inputTokens"], 1000);
        assert_eq!(json["outputTokens"], 2000);
        assert_eq!(json["cacheReadTokens"], 50000);
        assert_eq!(json["cacheCreationTokens"], 10000);
        assert_eq!(json["cost"], 5.75);
        assert_eq!(json["percentage"], 65.3);
    }

    #[test]
    fn hour_heatmap_serializes_correctly() {
        let mut hours = vec![0u64; 24];
        hours[14] = 42;
        hours[15] = 38;

        let heatmap = HourHeatmap {
            hours,
            peak_hour: 14,
        };
        let json = serde_json::to_value(&heatmap).expect("serialize failed");
        let arr = json["hours"].as_array().expect("hours should be array");
        assert_eq!(arr.len(), 24);
        assert_eq!(arr[14], 42);
        assert_eq!(json["peakHour"], 14);
    }

    #[test]
    fn session_overview_serializes_correctly() {
        let overview = SessionOverview {
            total_sessions: 100,
            total_messages: 5000,
            avg_messages_per_session: 50.0,
            longest_session_messages: 200,
        };
        let json = serde_json::to_value(&overview).expect("serialize failed");
        assert_eq!(json["totalSessions"], 100);
        assert_eq!(json["totalMessages"], 5000);
        assert_eq!(json["avgMessagesPerSession"], 50.0);
        assert_eq!(json["longestSessionMessages"], 200);
    }

    #[test]
    fn cache_efficiency_serializes_correctly() {
        let entry = CacheEfficiency {
            model: "Opus".to_string(),
            ratio: 0.85,
            cache_read_tokens: 850000,
            total_input_tokens: 1000000,
        };
        let json = serde_json::to_value(&entry).expect("serialize failed");
        assert_eq!(json["model"], "Opus");
        assert_eq!(json["ratio"], 0.85);
        assert_eq!(json["cacheReadTokens"], 850000);
        assert_eq!(json["totalInputTokens"], 1000000);
    }
}
