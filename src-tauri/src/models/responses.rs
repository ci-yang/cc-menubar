use std::collections::HashMap;

use serde::{Deserialize, Serialize};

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

/// Response for `get_quota_info` IPC command.
/// Quota usage data from API rate-limit headers or local estimation.
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct QuotaInfo {
    /// Whether quota data is available (false = networking off or no API key).
    pub available: bool,
    /// Quota slots (e.g. Requests/min, Input Tokens/min, Output Tokens/min).
    pub quotas: Vec<QuotaSlot>,
}

/// A single quota dimension with label, usage percentage, and reset time.
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct QuotaSlot {
    /// Display label (e.g. "Requests/min", "Input Tokens/min").
    pub label: String,
    /// Usage percentage (0.0–100.0).
    pub pct: f64,
    /// Human-readable reset time (e.g. "45s", "2m 30s", or "—").
    pub reset: String,
}

/// Subscription plan type for cost/quota calculations.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum PlanType {
    Max,
    Pro,
    Api,
}

impl Default for PlanType {
    fn default() -> Self {
        PlanType::Pro
    }
}

/// Response entry for `get_weekly_heatmap` IPC command.
/// Activity data for a single day × time-block cell.
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct WeeklyHeatmapEntry {
    /// Day of week (0 = Monday, 6 = Sunday).
    pub day: u8,
    /// 4-hour time block (0 = 00:00–04:00, 5 = 20:00–24:00).
    pub block: u8,
    /// Number of sessions in this cell.
    pub sessions: u32,
    /// Total tokens consumed in this cell.
    pub tokens: u64,
}

/// User settings persisted to app_data_dir/config.json.
#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SettingsConfig {
    /// Subscription plan type.
    #[serde(default)]
    pub plan: PlanType,
    /// Billing cycle start date in "YYYY-MM-DD" format.
    #[serde(default)]
    pub start_date: Option<String>,
    /// Whether networking is enabled for quota API calls.
    #[serde(default)]
    pub networking_enabled: bool,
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
    fn quota_info_serializes_with_slots() {
        let quota = QuotaInfo {
            available: true,
            quotas: vec![
                QuotaSlot {
                    label: "Requests/min".to_string(),
                    pct: 42.5,
                    reset: "45s".to_string(),
                },
                QuotaSlot {
                    label: "Input Tokens/min".to_string(),
                    pct: 78.3,
                    reset: "1m 12s".to_string(),
                },
                QuotaSlot {
                    label: "Output Tokens/min".to_string(),
                    pct: 55.0,
                    reset: "1m 12s".to_string(),
                },
            ],
        };
        let json = serde_json::to_value(&quota).expect("serialize failed");
        assert_eq!(json["available"], true);
        let quotas = json["quotas"].as_array().expect("quotas should be array");
        assert_eq!(quotas.len(), 3);
        assert_eq!(quotas[0]["label"], "Requests/min");
        assert_eq!(quotas[0]["pct"], 42.5);
        assert_eq!(quotas[0]["reset"], "45s");
        assert_eq!(quotas[1]["label"], "Input Tokens/min");
        assert_eq!(quotas[2]["label"], "Output Tokens/min");
    }

    #[test]
    fn quota_info_unavailable_has_empty_quotas() {
        let quota = QuotaInfo {
            available: false,
            quotas: vec![],
        };
        let json = serde_json::to_value(&quota).expect("serialize failed");
        assert_eq!(json["available"], false);
        let quotas = json["quotas"].as_array().expect("quotas should be array");
        assert!(quotas.is_empty());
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

    #[test]
    fn weekly_heatmap_entry_serializes_to_camel_case() {
        let entry = WeeklyHeatmapEntry {
            day: 0,
            block: 3,
            sessions: 5,
            tokens: 12000,
        };
        let json = serde_json::to_value(&entry).expect("serialize failed");
        assert_eq!(json["day"], 0);
        assert_eq!(json["block"], 3);
        assert_eq!(json["sessions"], 5);
        assert_eq!(json["tokens"], 12000);
    }

    #[test]
    fn plan_type_serializes_to_lowercase() {
        let json = serde_json::to_value(&PlanType::Max).expect("serialize failed");
        assert_eq!(json, "max");
        let json = serde_json::to_value(&PlanType::Pro).expect("serialize failed");
        assert_eq!(json, "pro");
        let json = serde_json::to_value(&PlanType::Api).expect("serialize failed");
        assert_eq!(json, "api");
    }

    #[test]
    fn plan_type_deserializes_from_lowercase() {
        let max: PlanType = serde_json::from_str("\"max\"").expect("deserialize failed");
        assert_eq!(max, PlanType::Max);
        let pro: PlanType = serde_json::from_str("\"pro\"").expect("deserialize failed");
        assert_eq!(pro, PlanType::Pro);
        let api: PlanType = serde_json::from_str("\"api\"").expect("deserialize failed");
        assert_eq!(api, PlanType::Api);
    }

    #[test]
    fn settings_config_serializes_to_camel_case() {
        let config = SettingsConfig {
            plan: PlanType::Max,
            start_date: Some("2026-01-15".to_string()),
            networking_enabled: true,
        };
        let json = serde_json::to_value(&config).expect("serialize failed");
        assert_eq!(json["plan"], "max");
        assert_eq!(json["startDate"], "2026-01-15");
        assert_eq!(json["networkingEnabled"], true);
    }

    #[test]
    fn settings_config_deserializes_with_defaults() {
        // Empty JSON object should produce defaults
        let config: SettingsConfig = serde_json::from_str("{}").expect("deserialize failed");
        assert_eq!(config.plan, PlanType::Pro);
        assert_eq!(config.start_date, None);
        assert!(!config.networking_enabled);
    }

    #[test]
    fn settings_config_roundtrip() {
        let original = SettingsConfig {
            plan: PlanType::Api,
            start_date: Some("2026-02-01".to_string()),
            networking_enabled: false,
        };
        let json_str = serde_json::to_string(&original).expect("serialize failed");
        let restored: SettingsConfig = serde_json::from_str(&json_str).expect("deserialize failed");
        assert_eq!(original, restored);
    }

    #[test]
    fn settings_config_default_values() {
        let config = SettingsConfig::default();
        assert_eq!(config.plan, PlanType::Pro);
        assert_eq!(config.start_date, None);
        assert!(!config.networking_enabled);
    }
}
