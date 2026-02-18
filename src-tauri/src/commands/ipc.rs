use std::sync::Mutex;

use chrono::Utc;
use tauri::State;

use crate::models::responses::{
    CacheEfficiency, DailyStatsEntry, HourHeatmap, ModelUsageEntry, QuickStats, SessionOverview,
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
    let today = Utc::now().format("%Y-%m-%d").to_string();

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

/// Sum all input-related token types for cache efficiency calculation.
fn total_input_tokens(usage: &TokenUsage) -> u64 {
    usage.input_tokens + usage.cache_read_input_tokens + usage.cache_creation_input_tokens
}

/// Convert a timestamp in milliseconds to a "YYYY-MM-DD" date string.
fn timestamp_to_date(timestamp_ms: u64) -> String {
    let secs = (timestamp_ms / 1000) as i64;
    match chrono::DateTime::from_timestamp(secs, 0) {
        Some(dt) => dt.date_naive().format("%Y-%m-%d").to_string(),
        None => "unknown".to_string(),
    }
}
