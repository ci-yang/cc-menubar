# Module: models

> Rust data models for parsing `~/.claude/` statistics and computing costs.

## Responsibilities

- Define serde-compatible structs for `stats-cache.json` (version 2)
- Provide pricing configuration with embedded Feb 2026 rates
- Fuzzy-match arbitrary model ID strings to known model families
- Serve as the shared type foundation for all Tauri IPC commands (S2+)

## Key Files

<!-- prospec:auto-start -->

| File | Purpose | Lines |
|------|---------|-------|
| `src-tauri/src/models/mod.rs` | Module re-exports (stats, pricing) | 2 |
| `src-tauri/src/models/stats.rs` | StatsCache + nested structs + 6 unit tests | 173 |
| `src-tauri/src/models/pricing.rs` | PricingConfig + fuzzy matching + 7 unit tests | 134 |
| `src-tauri/tests/fixtures/stats-cache.json` | Test fixture covering all struct fields | 95 |

<!-- prospec:auto-end -->

## Public Interfaces

### StatsCache (stats.rs)

Top-level struct for `~/.claude/stats-cache.json`:

| Field | Type | serde | Description |
|-------|------|-------|-------------|
| `version` | `u32` | required | Schema version (expect 2) |
| `last_computed_date` | `Option<String>` | default | Last computation date |
| `daily_activity` | `Vec<DailyActivity>` | default | Per-day message/session/tool stats |
| `daily_model_tokens` | `Vec<DailyModelTokens>` | default | Per-day token breakdown by model |
| `model_usage` | `HashMap<String, ModelUsage>` | default | Aggregate per-model token usage |
| `total_sessions` | `u64` | default | Lifetime session count |
| `total_messages` | `u64` | default | Lifetime message count |
| `longest_session` | `Option<LongestSession>` | default | Metadata of longest session |
| `first_session_date` | `Option<DateTime<Utc>>` | default | Earliest session timestamp |
| `hour_counts` | `HashMap<String, u64>` | default | Activity distribution by hour |
| `total_speculation_time_saved_ms` | `u64` | default | Speculation time savings |

Nested structs: `DailyActivity`, `DailyModelTokens`, `ModelUsage`, `HourCounts`, `LongestSession`

### PricingConfig (pricing.rs)

| Method | Signature | Description |
|--------|-----------|-------------|
| `default_config()` | `fn default_config() -> PricingConfig` | Returns Feb 2026 embedded pricing |
| `get_pricing()` | `fn get_pricing(&self, model_id: &str) -> Option<&ModelPricing>` | Fuzzy-match model ID to pricing |

`ModelPricing` fields: `input`, `output`, `cache_read`, `cache_write` (all `f64`, USD per 1M tokens)

## Design Decisions

- **`serde(default)` everywhere**: stats-cache.json schema may evolve; missing fields fallback to zero/empty rather than crash
- **`serde(rename_all = "camelCase")`**: JSON uses camelCase, Rust uses snake_case
- **Fuzzy matching via `contains()`**: Model IDs include version suffixes (e.g., `claude-opus-4-7-20261231`); substring match on family keyword ("opus", "sonnet", "haiku") is sufficient
- **`costUSD` ignored**: The field is always 0 in real data; cost must be computed from tokens × pricing

## Dependencies

- **Internal**: None (leaf module)
- **External crates**: `serde` (derive), `serde_json` (testing), `chrono` (DateTime<Utc>)
- **Depended on by**: `app-shell` (re-exported via `lib.rs`), future `commands/` modules (S2)

## Tests

| Test | What it verifies |
|------|-----------------|
| `deserialize_stats_cache_from_fixture` | Top-level fields from real fixture |
| `deserialize_daily_activity` | First day entry field values |
| `deserialize_model_usage` | Opus token counts from fixture |
| `deserialize_longest_session` | Session ID, duration, timestamp |
| `deserialize_hour_counts` | Hour 0 and hour 23 counts |
| `deserialize_with_missing_optional_fields` | Minimal JSON `{"version": 2}` works |
| `default_config_opus/sonnet/haiku_pricing` | 3 tests verifying exact pricing values |
| `get_pricing_exact_match` | Known model IDs resolve correctly |
| `get_pricing_fuzzy_match` | Future model IDs match by family |
| `get_pricing_unknown_model` | gpt-4o, empty string → None |
| `get_pricing_case_insensitive` | Mixed-case IDs still match |
