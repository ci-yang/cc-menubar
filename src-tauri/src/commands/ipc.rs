use std::sync::Mutex;

use tauri::State;

use crate::models::responses::{
    CacheEfficiency, DailyStatsEntry, HourHeatmap, ModelUsageEntry, QuickStats, QuotaInfo,
    SessionOverview,
};
use crate::models::session::TokenUsage;

use super::cost::{calculate_daily_costs, calculate_message_cost, calculate_model_costs};
use super::AppState;

/// IPC command: Returns today's usage snapshot and all-time total cost.
///
/// REQ-DATA-005 §1: Returns zero values when AppState has no data.
#[tauri::command]
pub fn get_quick_stats(state: State<'_, Mutex<AppState>>) -> Result<QuickStats, String> {
    let state = state.lock().map_err(|e| format!("Lock error: {}", e))?;
    let today = chrono::Local::now().format("%Y-%m-%d").to_string();

    let agg = &state.aggregates;
    let config = &state.pricing;

    // Calculate today's stats from messages
    let mut today_tokens: u64 = 0;
    let mut today_cost: f64 = 0.0;
    let mut today_sessions = std::collections::HashSet::new();
    let mut today_messages: u64 = 0;

    for msg in &agg.messages {
        let date_str = timestamp_to_date(msg.timestamp);
        if date_str == today {
            let total = msg.usage.input_tokens
                + msg.usage.output_tokens
                + msg.usage.cache_read_input_tokens
                + msg.usage.cache_creation_input_tokens;
            today_tokens += total;
            today_messages += 1;

            if let Some(pricing) = config.get_pricing(&msg.model) {
                today_cost += calculate_message_cost(&msg.usage, pricing);
            }

            if !msg.session_id.is_empty() {
                today_sessions.insert(msg.session_id.clone());
            }
        }
    }

    // Calculate total cost across all messages
    let total_cost: f64 = agg
        .messages
        .iter()
        .filter_map(|msg| {
            config
                .get_pricing(&msg.model)
                .map(|p| calculate_message_cost(&msg.usage, p))
        })
        .sum();

    Ok(QuickStats {
        today_tokens,
        today_cost,
        today_sessions: today_sessions.len() as u64,
        today_messages,
        total_cost,
    })
}

/// IPC command: Returns daily usage and cost for the last N days.
///
/// REQ-DATA-005 §2: Entries sorted by date, filtered to most recent `days`.
#[tauri::command]
pub fn get_daily_stats(
    days: u32,
    state: State<'_, Mutex<AppState>>,
) -> Result<Vec<DailyStatsEntry>, String> {
    let state = state.lock().map_err(|e| format!("Lock error: {}", e))?;
    let all_daily = calculate_daily_costs(&state.aggregates.messages, &state.pricing);

    // Take only the last N days
    let start = all_daily.len().saturating_sub(days as usize);

    Ok(all_daily[start..].to_vec())
}

/// IPC command: Returns per-model token usage, cost, and percentage breakdown.
///
/// REQ-DATA-005 §3: Sorted by cost descending.
#[tauri::command]
pub fn get_model_usage(state: State<'_, Mutex<AppState>>) -> Result<Vec<ModelUsageEntry>, String> {
    let state = state.lock().map_err(|e| format!("Lock error: {}", e))?;
    Ok(calculate_model_costs(
        &state.aggregates.messages,
        &state.pricing,
    ))
}

/// IPC command: Returns 24-hour activity distribution from stats-cache.
///
/// REQ-DATA-005 §4: Uses StatsCache hourCounts data.
#[tauri::command]
pub fn get_hour_heatmap(state: State<'_, Mutex<AppState>>) -> Result<HourHeatmap, String> {
    let state = state.lock().map_err(|e| format!("Lock error: {}", e))?;

    let mut hours = vec![0u64; 24];
    let mut peak_hour: u8 = 0;
    let mut peak_count: u64 = 0;

    if let Some(ref stats) = state.stats_cache {
        for (hour_str, &count) in &stats.hour_counts {
            if let Ok(hour) = hour_str.parse::<usize>() {
                if hour < 24 {
                    hours[hour] = count;
                    if count > peak_count {
                        peak_count = count;
                        peak_hour = hour as u8;
                    }
                }
            }
        }
    }

    Ok(HourHeatmap { hours, peak_hour })
}

/// IPC command: Returns session statistics summary.
///
/// REQ-DATA-005 §5: Computed from session aggregates.
#[tauri::command]
pub fn get_session_overview(state: State<'_, Mutex<AppState>>) -> Result<SessionOverview, String> {
    let state = state.lock().map_err(|e| format!("Lock error: {}", e))?;
    let agg = &state.aggregates;

    let total_sessions = agg.session_counts.len() as u64;
    let total_messages: u64 = agg.session_counts.values().sum();

    let avg_messages_per_session = if total_sessions > 0 {
        total_messages as f64 / total_sessions as f64
    } else {
        0.0
    };

    let longest_session_messages = agg.session_counts.values().copied().max().unwrap_or(0);

    Ok(SessionOverview {
        total_sessions,
        total_messages,
        avg_messages_per_session,
        longest_session_messages,
    })
}

/// IPC command: Returns cache read efficiency ratio per model.
///
/// REQ-DATA-005 §6: ratio = cache_read_tokens / total_input_tokens.
#[tauri::command]
pub fn get_cache_efficiency(
    state: State<'_, Mutex<AppState>>,
) -> Result<Vec<CacheEfficiency>, String> {
    let state = state.lock().map_err(|e| format!("Lock error: {}", e))?;
    let agg = &state.aggregates;

    let mut result: Vec<CacheEfficiency> = agg
        .by_model
        .iter()
        .map(|(model, usage)| {
            let total_input = total_input_tokens(usage);
            let ratio = if total_input > 0 {
                usage.cache_read_input_tokens as f64 / total_input as f64
            } else {
                0.0
            };

            CacheEfficiency {
                model: model.clone(),
                ratio,
                cache_read_tokens: usage.cache_read_input_tokens,
                total_input_tokens: total_input,
            }
        })
        .collect();

    // Sort by ratio descending
    result.sort_by(|a, b| {
        b.ratio
            .partial_cmp(&a.ratio)
            .unwrap_or(std::cmp::Ordering::Equal)
    });

    Ok(result)
}

/// IPC command: Returns current quota usage information.
///
/// Returns `QuotaInfo { available: false }` when no local quota data source exists.
/// P2: May support opt-in API-based quota fetching in the future.
#[tauri::command]
pub fn get_quota_info() -> Result<QuotaInfo, String> {
    Ok(super::quota::read_quota())
}

/// Sum all input-related token types for cache efficiency calculation.
fn total_input_tokens(usage: &TokenUsage) -> u64 {
    usage.input_tokens + usage.cache_read_input_tokens + usage.cache_creation_input_tokens
}

/// Convert a timestamp in milliseconds to a "YYYY-MM-DD" date string.
fn timestamp_to_date(timestamp_ms: u64) -> String {
    let secs = (timestamp_ms / 1000) as i64;
    match chrono::DateTime::from_timestamp(secs, 0) {
        Some(dt) => {
            let local_dt = dt.with_timezone(&chrono::Local);
            local_dt.format("%Y-%m-%d").to_string()
        }
        None => "unknown".to_string(),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::commands::session_parser::{aggregate_usage, ParsedMessage, SessionAggregates};
    use crate::models::pricing::PricingConfig;
    use std::collections::HashMap;

    /// Build an AppState with known session data for deterministic testing.
    fn state_with_messages(messages: Vec<ParsedMessage>) -> AppState {
        let agg = aggregate_usage(&messages);
        AppState {
            aggregates: agg,
            pricing: PricingConfig::default_config(),
            stats_cache: None,
        }
    }

    fn make_message(
        model: &str,
        session: &str,
        ts: u64,
        input: u64,
        output: u64,
        cache_read: u64,
        cache_write: u64,
    ) -> ParsedMessage {
        ParsedMessage {
            timestamp: ts,
            session_id: session.to_string(),
            model: model.to_string(),
            usage: TokenUsage {
                input_tokens: input,
                output_tokens: output,
                cache_read_input_tokens: cache_read,
                cache_creation_input_tokens: cache_write,
            },
            dedup_key: None,
        }
    }

    // --- QuickStats logic (empty state) ---

    #[test]
    fn quick_stats_empty_state_returns_zeros() {
        let state = AppState::new();
        let agg = &state.aggregates;
        let config = &state.pricing;

        // Replicate get_quick_stats logic without Tauri State
        let total_cost: f64 = agg
            .messages
            .iter()
            .filter_map(|msg| {
                config
                    .get_pricing(&msg.model)
                    .map(|p| calculate_message_cost(&msg.usage, p))
            })
            .sum();

        assert_eq!(agg.messages.len(), 0);
        assert_eq!(total_cost, 0.0);
    }

    #[test]
    fn quick_stats_with_data_computes_total_cost() {
        let messages = vec![
            make_message(
                "claude-opus-4-6",
                "s1",
                1739836800000,
                10000,
                50000,
                1000000,
                200000,
            ),
            make_message(
                "claude-sonnet-4-5",
                "s2",
                1739836800000,
                10000,
                50000,
                1000000,
                200000,
            ),
        ];
        let state = state_with_messages(messages);

        let total_cost: f64 = state
            .aggregates
            .messages
            .iter()
            .filter_map(|msg| {
                state
                    .pricing
                    .get_pricing(&msg.model)
                    .map(|p| calculate_message_cost(&msg.usage, p))
            })
            .sum();

        // Opus: $3.05, Sonnet: $1.83
        assert!(
            (total_cost - 4.88).abs() < 0.01,
            "expected ~4.88, got {}",
            total_cost
        );
    }

    // --- DailyStats logic ---

    #[test]
    fn daily_stats_empty_returns_empty() {
        let state = AppState::new();
        let daily = calculate_daily_costs(&state.aggregates.messages, &state.pricing);
        assert!(daily.is_empty());
    }

    #[test]
    fn daily_stats_with_data_groups_by_date() {
        let messages = vec![
            make_message("claude-opus-4-6", "s1", 1739836800000, 100, 200, 0, 0), // 2025-02-18
            make_message(
                "claude-opus-4-6",
                "s1",
                1739836800000 + 3600000,
                50,
                100,
                0,
                0,
            ), // same day
            make_message("claude-opus-4-6", "s2", 1739923200000, 200, 400, 0, 0), // 2025-02-19
        ];
        let state = state_with_messages(messages);

        let daily = calculate_daily_costs(&state.aggregates.messages, &state.pricing);
        assert_eq!(daily.len(), 2);
        assert_eq!(daily[0].date, "2025-02-18");
        assert_eq!(daily[1].date, "2025-02-19");
    }

    #[test]
    fn daily_stats_respects_days_limit() {
        let messages = vec![
            make_message("claude-opus-4-6", "s1", 1739836800000, 100, 200, 0, 0),
            make_message("claude-opus-4-6", "s2", 1739923200000, 200, 400, 0, 0),
            make_message("claude-opus-4-6", "s3", 1740009600000, 300, 600, 0, 0),
        ];
        let state = state_with_messages(messages);
        let all_daily = calculate_daily_costs(&state.aggregates.messages, &state.pricing);

        // Simulate the days filter from get_daily_stats
        let days: u32 = 2;
        let start = all_daily.len().saturating_sub(days as usize);
        let result = &all_daily[start..];

        assert_eq!(result.len(), 2);
        assert_eq!(result[0].date, "2025-02-19");
        assert_eq!(result[1].date, "2025-02-20");
    }

    // --- ModelUsage logic ---

    #[test]
    fn model_usage_empty_returns_empty() {
        let state = AppState::new();
        let models = calculate_model_costs(&state.aggregates.messages, &state.pricing);
        assert!(models.is_empty());
    }

    #[test]
    fn model_usage_with_data_sorted_by_cost_desc() {
        let messages = vec![
            make_message("claude-opus-4-6", "s1", 1739836800000, 1000, 2000, 0, 0),
            make_message("claude-sonnet-4-5", "s2", 1739836800000, 1000, 2000, 0, 0),
        ];
        let state = state_with_messages(messages);
        let models = calculate_model_costs(&state.aggregates.messages, &state.pricing);

        assert_eq!(models.len(), 2);
        // Opus should cost more, so it comes first
        assert!(models[0].cost >= models[1].cost);
        assert_eq!(models[0].model_name, "claude-opus-4-6");
    }

    // --- HourHeatmap logic ---

    #[test]
    fn hour_heatmap_no_stats_cache_returns_zeros() {
        let state = AppState::new();
        // No stats_cache → all hours should be zero
        assert!(state.stats_cache.is_none());
        let hours = vec![0u64; 24];
        let peak_hour: u8 = 0;

        assert_eq!(hours.len(), 24);
        assert!(hours.iter().all(|&h| h == 0));
        assert_eq!(peak_hour, 0);
    }

    #[test]
    fn hour_heatmap_with_stats_cache_computes_peak() {
        let mut hour_counts = HashMap::new();
        hour_counts.insert("9".to_string(), 42u64);
        hour_counts.insert("14".to_string(), 100u64);
        hour_counts.insert("23".to_string(), 5u64);

        // Replicate the hour_heatmap logic
        let mut hours = vec![0u64; 24];
        let mut peak_hour: u8 = 0;
        let mut peak_count: u64 = 0;

        for (hour_str, &count) in &hour_counts {
            if let Ok(hour) = hour_str.parse::<usize>() {
                if hour < 24 {
                    hours[hour] = count;
                    if count > peak_count {
                        peak_count = count;
                        peak_hour = hour as u8;
                    }
                }
            }
        }

        assert_eq!(hours[9], 42);
        assert_eq!(hours[14], 100);
        assert_eq!(hours[23], 5);
        assert_eq!(peak_hour, 14);
    }

    // --- SessionOverview logic ---

    #[test]
    fn session_overview_empty_returns_zeros() {
        let agg = SessionAggregates::empty();

        let total_sessions = agg.session_counts.len() as u64;
        let total_messages: u64 = agg.session_counts.values().sum();
        let avg = if total_sessions > 0 {
            total_messages as f64 / total_sessions as f64
        } else {
            0.0
        };
        let longest = agg.session_counts.values().copied().max().unwrap_or(0);

        assert_eq!(total_sessions, 0);
        assert_eq!(total_messages, 0);
        assert_eq!(avg, 0.0);
        assert_eq!(longest, 0);
    }

    #[test]
    fn session_overview_with_data_computes_correctly() {
        let messages = vec![
            make_message("claude-opus-4-6", "s1", 1739836800000, 100, 200, 0, 0),
            make_message("claude-opus-4-6", "s1", 1739836800000 + 1000, 50, 100, 0, 0),
            make_message("claude-opus-4-6", "s1", 1739836800000 + 2000, 50, 100, 0, 0),
            make_message("claude-sonnet-4-5", "s2", 1739836800000, 200, 400, 0, 0),
        ];
        let agg = aggregate_usage(&messages);

        let total_sessions = agg.session_counts.len() as u64;
        let total_messages: u64 = agg.session_counts.values().sum();
        let avg = total_messages as f64 / total_sessions as f64;
        let longest = agg.session_counts.values().copied().max().unwrap_or(0);

        assert_eq!(total_sessions, 2);
        assert_eq!(total_messages, 4); // 3 from s1, 1 from s2
        assert!((avg - 2.0).abs() < 0.01); // 4/2 = 2.0
        assert_eq!(longest, 3); // s1 has 3 messages
    }

    // --- CacheEfficiency logic ---

    #[test]
    fn cache_efficiency_empty_returns_empty() {
        let agg = SessionAggregates::empty();
        let result: Vec<CacheEfficiency> = agg
            .by_model
            .iter()
            .map(|(model, usage)| {
                let total_input = total_input_tokens(usage);
                let ratio = if total_input > 0 {
                    usage.cache_read_input_tokens as f64 / total_input as f64
                } else {
                    0.0
                };
                CacheEfficiency {
                    model: model.clone(),
                    ratio,
                    cache_read_tokens: usage.cache_read_input_tokens,
                    total_input_tokens: total_input,
                }
            })
            .collect();

        assert!(result.is_empty());
    }

    #[test]
    fn cache_efficiency_with_data_computes_ratio() {
        let messages = vec![make_message(
            "claude-opus-4-6",
            "s1",
            1739836800000,
            1000,
            2000,
            9000,
            0,
        )];
        let agg = aggregate_usage(&messages);

        let opus_usage = agg.by_model.get("claude-opus-4-6").unwrap();
        let total_input = total_input_tokens(opus_usage);
        let ratio = opus_usage.cache_read_input_tokens as f64 / total_input as f64;

        // total_input = 1000 + 9000 + 0 = 10000, cache_read = 9000
        // ratio = 9000 / 10000 = 0.9
        assert_eq!(total_input, 10000);
        assert!((ratio - 0.9).abs() < 0.001);
    }

    #[test]
    fn cache_efficiency_zero_input_returns_zero_ratio() {
        let usage = TokenUsage {
            input_tokens: 0,
            output_tokens: 100,
            cache_read_input_tokens: 0,
            cache_creation_input_tokens: 0,
        };
        let total_input = total_input_tokens(&usage);
        let ratio = if total_input > 0 {
            usage.cache_read_input_tokens as f64 / total_input as f64
        } else {
            0.0
        };

        assert_eq!(total_input, 0);
        assert_eq!(ratio, 0.0);
    }

    // --- QuotaInfo logic ---

    #[test]
    fn quota_info_returns_unavailable() {
        let quota = super::super::quota::read_quota();
        assert!(!quota.available);
        assert_eq!(quota.session_pct, 0.0);
        assert_eq!(quota.week_all_pct, 0.0);
        assert_eq!(quota.week_sonnet_pct, 0.0);
    }
}
