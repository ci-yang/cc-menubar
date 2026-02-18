use std::collections::HashMap;

use chrono::NaiveDate;

use crate::models::pricing::{ModelPricing, PricingConfig};
use crate::models::responses::{DailyStatsEntry, ModelUsageEntry};
use crate::models::session::TokenUsage;

use super::session_parser::ParsedMessage;

/// Calculate the USD cost of a single message's token usage.
///
/// Formula (REQ-DATA-002 §2):
/// `(input×inputPrice + output×outputPrice + cacheRead×cacheReadPrice + cacheCreation×cacheWritePrice) / 1_000_000`
pub fn calculate_message_cost(usage: &TokenUsage, pricing: &ModelPricing) -> f64 {
    let input_cost = usage.input_tokens as f64 * pricing.input;
    let output_cost = usage.output_tokens as f64 * pricing.output;
    let cache_read_cost = usage.cache_read_input_tokens as f64 * pricing.cache_read;
    let cache_write_cost = usage.cache_creation_input_tokens as f64 * pricing.cache_write;
    (input_cost + output_cost + cache_read_cost + cache_write_cost) / 1_000_000.0
}

/// Calculate per-day cost and token breakdown from parsed messages.
///
/// Returns entries sorted by date ascending.
pub fn calculate_daily_costs(
    messages: &[ParsedMessage],
    config: &PricingConfig,
) -> Vec<DailyStatsEntry> {
    // Group by date
    let mut daily: HashMap<String, DailyEntry> = HashMap::new();

    for msg in messages {
        let date_str = timestamp_to_date(msg.timestamp);
        let entry = daily.entry(date_str).or_default();

        let total = msg.usage.input_tokens
            + msg.usage.output_tokens
            + msg.usage.cache_read_input_tokens
            + msg.usage.cache_creation_input_tokens;

        *entry.tokens_by_model.entry(msg.model.clone()).or_default() += total;
        entry.total_tokens += total;

        let pricing = config.get_pricing(&msg.model);
        if let Some(p) = pricing {
            entry.total_cost += calculate_message_cost(&msg.usage, p);
        }
    }

    let mut result: Vec<DailyStatsEntry> = daily
        .into_iter()
        .map(|(date, entry)| DailyStatsEntry {
            date,
            tokens_by_model: entry.tokens_by_model,
            total_tokens: entry.total_tokens,
            total_cost: entry.total_cost,
        })
        .collect();

    result.sort_by(|a, b| a.date.cmp(&b.date));
    result
}

/// Calculate per-model usage with cost and percentage breakdown.
pub fn calculate_model_costs(
    messages: &[ParsedMessage],
    config: &PricingConfig,
) -> Vec<ModelUsageEntry> {
    // Accumulate per-model
    let mut model_data: HashMap<String, ModelAccum> = HashMap::new();

    for msg in messages {
        let accum = model_data.entry(msg.model.clone()).or_default();
        accum.input_tokens += msg.usage.input_tokens;
        accum.output_tokens += msg.usage.output_tokens;
        accum.cache_read_tokens += msg.usage.cache_read_input_tokens;
        accum.cache_creation_tokens += msg.usage.cache_creation_input_tokens;

        if let Some(pricing) = config.get_pricing(&msg.model) {
            accum.cost += calculate_message_cost(&msg.usage, pricing);
        }
    }

    let total_cost: f64 = model_data.values().map(|a| a.cost).sum();

    let mut result: Vec<ModelUsageEntry> = model_data
        .into_iter()
        .map(|(model, accum)| {
            let percentage = if total_cost > 0.0 {
                (accum.cost / total_cost) * 100.0
            } else {
                0.0
            };
            ModelUsageEntry {
                model_name: model,
                input_tokens: accum.input_tokens,
                output_tokens: accum.output_tokens,
                cache_read_tokens: accum.cache_read_tokens,
                cache_creation_tokens: accum.cache_creation_tokens,
                cost: accum.cost,
                percentage,
            }
        })
        .collect();

    // Sort by cost descending
    result.sort_by(|a, b| {
        b.cost
            .partial_cmp(&a.cost)
            .unwrap_or(std::cmp::Ordering::Equal)
    });
    result
}

#[derive(Default)]
struct DailyEntry {
    tokens_by_model: HashMap<String, u64>,
    total_tokens: u64,
    total_cost: f64,
}

#[derive(Default)]
struct ModelAccum {
    input_tokens: u64,
    output_tokens: u64,
    cache_read_tokens: u64,
    cache_creation_tokens: u64,
    cost: f64,
}

fn timestamp_to_date(timestamp_ms: u64) -> String {
    let secs = (timestamp_ms / 1000) as i64;
    let dt = chrono::DateTime::from_timestamp(secs, 0);
    match dt {
        Some(dt) => {
            let date: NaiveDate = dt.date_naive();
            date.format("%Y-%m-%d").to_string()
        }
        None => "unknown".to_string(),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn opus_message(input: u64, output: u64, cache_read: u64, cache_write: u64) -> ParsedMessage {
        ParsedMessage {
            timestamp: 1739836800000, // 2025-02-18 00:00:00 UTC
            session_id: "s1".to_string(),
            model: "claude-opus-4-6".to_string(),
            usage: TokenUsage {
                input_tokens: input,
                output_tokens: output,
                cache_read_input_tokens: cache_read,
                cache_creation_input_tokens: cache_write,
            },
        }
    }

    fn sonnet_message(input: u64, output: u64) -> ParsedMessage {
        ParsedMessage {
            timestamp: 1739836800000,
            session_id: "s1".to_string(),
            model: "claude-sonnet-4-5".to_string(),
            usage: TokenUsage {
                input_tokens: input,
                output_tokens: output,
                cache_read_input_tokens: 0,
                cache_creation_input_tokens: 0,
            },
        }
    }

    #[test]
    fn calculate_message_cost_opus_example() {
        // REQ-DATA-002 §3: Opus with input=10000, output=50000,
        // cacheRead=1000000, cacheCreation=200000 → $9.15
        let config = PricingConfig::default_config();
        let usage = TokenUsage {
            input_tokens: 10000,
            output_tokens: 50000,
            cache_read_input_tokens: 1000000,
            cache_creation_input_tokens: 200000,
        };
        let cost = calculate_message_cost(&usage, &config.opus);
        // (10000*15 + 50000*75 + 1000000*1.5 + 200000*18.75) / 1_000_000
        // = (150000 + 3750000 + 1500000 + 3750000) / 1000000
        // = 9150000 / 1000000 = 9.15
        assert!((cost - 9.15).abs() < 0.001, "expected 9.15, got {}", cost);
    }

    #[test]
    fn calculate_message_cost_sonnet() {
        let config = PricingConfig::default_config();
        let usage = TokenUsage {
            input_tokens: 10000,
            output_tokens: 50000,
            cache_read_input_tokens: 1000000,
            cache_creation_input_tokens: 200000,
        };
        let cost = calculate_message_cost(&usage, &config.sonnet);
        // (10000*3 + 50000*15 + 1000000*0.3 + 200000*3.75) / 1_000_000
        // = (30000 + 750000 + 300000 + 750000) / 1000000
        // = 1830000 / 1000000 = 1.83
        assert!((cost - 1.83).abs() < 0.001, "expected 1.83, got {}", cost);
    }

    #[test]
    fn calculate_message_cost_haiku() {
        let config = PricingConfig::default_config();
        let usage = TokenUsage {
            input_tokens: 10000,
            output_tokens: 50000,
            cache_read_input_tokens: 1000000,
            cache_creation_input_tokens: 200000,
        };
        let cost = calculate_message_cost(&usage, &config.haiku);
        // (10000*1 + 50000*5 + 1000000*0.1 + 200000*1.25) / 1_000_000
        // = (10000 + 250000 + 100000 + 250000) / 1000000
        // = 610000 / 1000000 = 0.61
        assert!((cost - 0.61).abs() < 0.001, "expected 0.61, got {}", cost);
    }

    #[test]
    fn calculate_message_cost_zero_tokens() {
        let config = PricingConfig::default_config();
        let usage = TokenUsage {
            input_tokens: 0,
            output_tokens: 0,
            cache_read_input_tokens: 0,
            cache_creation_input_tokens: 0,
        };
        let cost = calculate_message_cost(&usage, &config.opus);
        assert_eq!(cost, 0.0);
    }

    #[test]
    fn unknown_model_costs_zero() {
        // REQ-DATA-002 §4: unknown model → $0.00
        let config = PricingConfig::default_config();
        let msg = ParsedMessage {
            timestamp: 1739836800000,
            session_id: "s1".to_string(),
            model: "unknown-model".to_string(),
            usage: TokenUsage {
                input_tokens: 10000,
                output_tokens: 50000,
                cache_read_input_tokens: 0,
                cache_creation_input_tokens: 0,
            },
        };

        let results = calculate_model_costs(&[msg], &config);
        assert_eq!(results.len(), 1);
        assert_eq!(results[0].cost, 0.0);
    }

    #[test]
    fn calculate_daily_costs_groups_by_date() {
        let config = PricingConfig::default_config();
        let messages = vec![opus_message(100, 200, 0, 0), sonnet_message(50, 100)];

        let daily = calculate_daily_costs(&messages, &config);
        assert_eq!(daily.len(), 1);
        assert_eq!(daily[0].date, "2025-02-18");
        assert!(daily[0].total_cost > 0.0);
        assert_eq!(daily[0].tokens_by_model.len(), 2);
    }

    #[test]
    fn calculate_model_costs_percentage() {
        let config = PricingConfig::default_config();
        let messages = vec![opus_message(1000, 2000, 0, 0), sonnet_message(1000, 2000)];

        let models = calculate_model_costs(&messages, &config);
        assert_eq!(models.len(), 2);

        let total_pct: f64 = models.iter().map(|m| m.percentage).sum();
        assert!(
            (total_pct - 100.0).abs() < 0.01,
            "percentages should sum to 100, got {}",
            total_pct
        );
    }

    #[test]
    fn calculate_model_costs_sorted_by_cost_desc() {
        let config = PricingConfig::default_config();
        let messages = vec![opus_message(1000, 2000, 0, 0), sonnet_message(1000, 2000)];

        let models = calculate_model_costs(&messages, &config);
        // Opus should cost more than Sonnet
        assert!(models[0].cost >= models[1].cost);
    }
}
