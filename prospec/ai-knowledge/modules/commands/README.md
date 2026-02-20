# Module: commands

> Rust data processing layer — session JSONL parsing with cross-file dedup, cost calculation, stats-cache reading, and 7 Tauri IPC commands.

## Responsibilities

- Parse `~/.claude/projects/*/**.jsonl` session files to extract assistant message token usage (C2 compliant: no content)
- Exclude `subagents/` directories from scanning (parent session usage already includes sub-agent tokens)
- Deduplicate messages across files using `{message.id}:{requestId}` composite key (matching ccusage approach)
- Filter out `<synthetic>` model records (internal tool-result placeholders, not real API calls)
- Use system local timezone for date boundaries (matching user's wall clock, not UTC)
- Calculate per-message, per-day, and per-model USD cost from token usage × PricingConfig
- Read `~/.claude/stats-cache.json` for supplementary activity statistics (hourCounts, dailyActivity)
- Define `AppState` struct holding pre-parsed aggregates, pricing config, and optional stats cache
- Expose 7 `#[tauri::command]` IPC endpoints for the React frontend (6 stats + 1 quota)
- Provide quota information via `get_quota_info` command (returns unavailable for Vertex AI)

## Key Files

<!-- prospec:auto-start -->

| File | Purpose | Lines |
|------|---------|-------|
| `src-tauri/src/commands/mod.rs` | Module re-exports + `AppState` struct (Mutex-protected shared state) | 35 |
| `src-tauri/src/commands/session_parser.rs` | `scan_all_sessions()`, `parse_session_file()`, `aggregate_usage()` with messageId:requestId dedup, subagents exclusion, synthetic filter + 15 tests | 655 |
| `src-tauri/src/commands/cost.rs` | `calculate_message_cost()`, `calculate_daily_costs()`, `calculate_model_costs()` + ccusage reference tests + 14 tests | 402 |
| `src-tauri/src/commands/stats.rs` | `read_stats_cache()`, `read_stats_cache_from()` + 4 tests | 105 |
| `src-tauri/src/commands/ipc.rs` | 7 `#[tauri::command]` functions + 17 integration tests | 571 |
| `src-tauri/src/commands/quota.rs` | `read_quota()` — returns unavailable for Vertex AI + 1 test | 34 |

<!-- prospec:auto-end -->

## Public Interfaces

### AppState (mod.rs)

```rust
pub struct AppState {
    pub aggregates: SessionAggregates,
    pub pricing: PricingConfig,
    pub stats_cache: Option<StatsCache>,
}
impl AppState {
    pub fn new() -> Self  // Default pricing, empty aggregates
}
```

### Session Parser (session_parser.rs)

| Function | Signature | Description |
|----------|-----------|-------------|
| `scan_all_sessions()` | `fn() -> Vec<PathBuf>` | Recursively find all `.jsonl` in `~/.claude/projects/`, skipping `subagents/` dirs |
| `scan_sessions_in(dir)` | `fn(&Path) -> Vec<PathBuf>` | Same but for custom root (testing) |
| `parse_session_file(path)` | `fn(&Path) -> Vec<ParsedMessage>` | Stream-parse one JSONL, extract assistant usage; filters `<synthetic>` model; computes dedup_key |
| `parse_all_sessions(paths)` | `fn(&[PathBuf]) -> Vec<ParsedMessage>` | Parse multiple files, sort by timestamp |
| `aggregate_usage(messages)` | `fn(&[ParsedMessage]) -> SessionAggregates` | Deduplicate by dedup_key, group by day/model/session, store only deduped messages |

`ParsedMessage` fields: `timestamp: u64`, `session_id: String`, `model: String`, `usage: TokenUsage`, `dedup_key: Option<String>`

`SessionAggregates` fields: `messages` (deduped), `daily` (date→model→TokenUsage), `by_model`, `session_counts`

### Cost Calculator (cost.rs)

| Function | Signature | Description |
|----------|-----------|-------------|
| `calculate_message_cost()` | `fn(&TokenUsage, &ModelPricing) -> f64` | Single message USD cost |
| `calculate_daily_costs()` | `fn(&[ParsedMessage], &PricingConfig) -> Vec<DailyStatsEntry>` | Per-day cost, sorted by date |
| `calculate_model_costs()` | `fn(&[ParsedMessage], &PricingConfig) -> Vec<ModelUsageEntry>` | Per-model cost, sorted by cost desc |

Cost formula: `(input×inputPrice + output×outputPrice + cacheRead×cacheReadPrice + cacheCreation×cacheWritePrice) / 1_000_000`

### Stats Reader (stats.rs)

| Function | Signature | Description |
|----------|-----------|-------------|
| `read_stats_cache()` | `fn() -> Result<StatsCache, String>` | Read from `~/.claude/stats-cache.json` |
| `read_stats_cache_from(path)` | `fn(&PathBuf) -> Result<StatsCache, String>` | Read from custom path (testing) |

### IPC Commands (ipc.rs)

| Command | Return Type | Data Source |
|---------|-------------|-------------|
| `get_quick_stats` | `QuickStats` | Session aggregates (today + total) |
| `get_daily_stats(days)` | `Vec<DailyStatsEntry>` | Session aggregates (last N days) |
| `get_model_usage` | `Vec<ModelUsageEntry>` | Session aggregates (per-model) |
| `get_hour_heatmap` | `HourHeatmap` | StatsCache hourCounts |
| `get_session_overview` | `SessionOverview` | Session aggregates (session counts) |
| `get_cache_efficiency` | `Vec<CacheEfficiency>` | Session aggregates (by_model) |
| `get_quota_info` | `QuotaInfo` | Quota reader (unavailable for Vertex AI) |

All commands accept `State<'_, Mutex<AppState>>` and return `Result<T, String>`. Empty state returns zero values, not errors.

## Design Decisions

- **Session JSONL as primary data source**: Per-message granularity enables precise cost calculation (vs stats-cache.json which has `costUSD: 0`)
- **Streaming parse with error tolerance**: `BufReader::lines()` + per-line `serde_json::from_str()`, skip malformed lines
- **Flexible timestamp deserialization**: Real JSONL uses ISO 8601 strings; custom `deserialize_flexible_timestamp` Visitor handles both string and numeric formats
- **AppState in `commands/mod.rs`** (not `lib.rs`): Keeps state definition close to the code that uses it; `lib.rs` only imports
- **Pre-computed aggregates**: All aggregation happens at startup and on file-change events; IPC commands just read from cache
- **Unknown model → $0 cost**: `get_pricing()` returns None for unknown models; cost functions treat this as zero
- **messageId:requestId deduplication**: `aggregate_usage()` uses HashSet to track seen `{message.id}:{requestId}` composite keys (matching ccusage approach); falls back to `uuid` when message.id or requestId unavailable; messages without any dedup key always included for backward compatibility
- **Subagents directory exclusion**: `collect_jsonl_files()` skips directories named `subagents` — parent session usage already includes sub-agent token consumption
- **Synthetic model filter**: Records with `model == "<synthetic>"` are excluded during parsing — these are Claude Code internal placeholders, not real API calls
- **Local timezone for date boundaries**: All `timestamp_to_date()` functions use `chrono::Local` instead of UTC, ensuring daily aggregation matches the user's wall clock (aligned with ccusage behavior)
- **Quota unavailable for Vertex AI**: Investigation (2026-02-20) found no local quota files in `~/.claude/`; Vertex AI manages quotas via GCP IAM; `read_quota()` returns `available: false` until opt-in API is implemented

## Dependencies

- **Internal**: `models::pricing` (PricingConfig, ModelPricing), `models::session` (SessionRecord, TokenUsage), `models::responses` (IPC return types), `models::stats` (StatsCache)
- **External crates**: `serde_json` (JSONL parsing), `chrono` (timestamp→date), `dirs` (home directory), `tauri` (State, command macro), `tempfile` (dev, testing)
- **Depended on by**: `lib.rs` (imports IPC commands + AppState), `watcher.rs` (imports scan/parse/aggregate + AppState)

## Tests

| Test | What it verifies |
|------|-----------------|
| **session_parser.rs (15 tests)** | |
| `scan_sessions_in_nonexistent_dir` | Returns empty Vec for missing directory |
| `scan_sessions_finds_jsonl_recursively_but_skips_subagents` | Finds .jsonl recursively, skips subagents/ dirs |
| `scan_sessions_skips_subagents_directory` | Dedicated test: subagents/ directory excluded |
| `scan_sessions_handles_empty_subagents_directory` | Empty subagents/ dir doesn't affect scan |
| `parse_session_file_extracts_assistant_messages` | Extracts only assistant-type records with usage |
| `parse_session_file_skips_synthetic_model` | `<synthetic>` model records filtered out |
| `parse_session_file_skips_invalid_lines` | Malformed JSON lines silently skipped |
| `parse_session_file_nonexistent_returns_empty` | Missing file returns empty Vec |
| `parse_session_file_computes_dedup_key_from_message_id_and_request_id` | Dedup key = `{msg.id}:{requestId}` |
| `aggregate_usage_groups_by_day_and_model` | Per-day/model/session grouping correct |
| `aggregate_usage_deduplicates_by_dedup_key` | Duplicate dedup_keys counted once |
| `aggregate_usage_no_dedup_key_messages_always_included` | No-key messages never deduped |
| `aggregate_usage_empty_input` | Empty input produces empty aggregates |
| `subagents_excluded_from_full_pipeline` | Integration: scan→parse→aggregate excludes subagents |
| `cross_project_dedup_by_message_id_request_id` | Cross-project messageId:requestId dedup |
| **cost.rs (14 tests)** | |
| `calculate_message_cost_opus_example` | Opus $3.05 exact verification |
| `calculate_message_cost_opus_ccusage_reference` | Opus $27.55 ccusage cross-validation |
| `calculate_message_cost_sonnet` | Sonnet $1.83 exact verification |
| `calculate_message_cost_haiku` | Haiku $0.61 exact verification |
| `calculate_message_cost_zero_tokens` | Zero tokens → $0.00 |
| `unknown_model_costs_zero` | Unknown model → $0.00 |
| `calculate_daily_costs_groups_by_date` | Groups messages by date correctly |
| `calculate_model_costs_percentage` | Percentages sum to 100% |
| `calculate_model_costs_sorted_by_cost_desc` | Sorted by cost descending |
| `ccusage_reference_sonnet` | Sonnet cost matches ccusage reference |
| `ccusage_reference_haiku` | Haiku cost matches ccusage reference |
| `ccusage_reference_total_cost_multi_model` | Multi-model total within 1% of ccusage |
| **stats.rs (4 tests)** | |
| `read_stats_cache_from_valid_file` | Parses minimal valid JSON |
| `read_stats_cache_from_nonexistent_file` | Returns descriptive error |
| `read_stats_cache_from_invalid_json` | Returns parse error message |
| `read_real_fixture_if_available` | Parses real fixture if present |
| **ipc.rs (17 tests)** | |
| `quick_stats_empty_state_returns_zeros` | Empty state → zero values |
| `quick_stats_with_data_computes_total_cost` | Opus+Sonnet total cost computed |
| `daily_stats_empty_returns_empty` | No messages → empty Vec |
| `daily_stats_with_data_groups_by_date` | Multiple days grouped correctly |
| `daily_stats_respects_days_limit` | Last N days filter works |
| `model_usage_empty_returns_empty` | No messages → empty Vec |
| `model_usage_with_data_sorted_by_cost_desc` | Opus before Sonnet |
| `hour_heatmap_no_stats_cache_returns_zeros` | No cache → all hours zero |
| `hour_heatmap_with_stats_cache_computes_peak` | Peak hour detection correct |
| `session_overview_empty_returns_zeros` | Empty → zero values |
| `session_overview_with_data_computes_correctly` | avg, longest computed |
| `cache_efficiency_empty_returns_empty` | No data → empty Vec |
| `cache_efficiency_with_data_computes_ratio` | 9000/10000 = 0.9 |
| `cache_efficiency_zero_input_returns_zero_ratio` | Division by zero handled |
| `quota_info_returns_unavailable` | Quota returns available=false |
| **quota.rs (1 test)** | |
| `read_quota_returns_unavailable` | Quota returns available=false |
