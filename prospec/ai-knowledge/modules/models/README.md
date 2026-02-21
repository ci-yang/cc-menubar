# Module: models

> Rust data models for parsing `~/.claude/` statistics, session JSONL records, IPC responses, and cost calculation.

## Responsibilities

- Define serde-compatible structs for `stats-cache.json` (version 2)
- Provide pricing configuration with embedded Feb 2026 rates
- Fuzzy-match arbitrary model ID strings to known model families
- Define session JSONL record types for parsing assistant messages (C2 compliant: no content)
- Define IPC response types for all 10 Tauri commands (including dashboard-specific types)
- Serve as the shared type foundation for all Tauri IPC commands and watcher

## Key Files

<!-- prospec:auto-start -->

| File | Purpose | Lines |
|------|---------|-------|
| `src-tauri/src/models/mod.rs` | Module re-exports (pricing, responses, session, stats) | 5 |
| `src-tauri/src/models/stats.rs` | StatsCache + nested structs + 6 unit tests | 174 |
| `src-tauri/src/models/pricing.rs` | PricingConfig + fuzzy matching + 8 unit tests (incl. sonnet-4-6) | 145 |
| `src-tauri/src/models/session.rs` | SessionRecord (with request_id, parent_uuid, is_sidechain) + AssistantMessage (with id) + TokenUsage + flexible timestamp deserializer + 16 tests | 382 |
| `src-tauri/src/models/responses.rs` | 10 IPC response structs + SettingsConfig + PlanType enum (Serialize + camelCase) + 15 tests | 376 |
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

### SessionRecord (session.rs)

Deserializable struct for JSONL assistant messages:

| Field | Type | serde | Description |
|-------|------|-------|-------------|
| `record_type` | `String` | `rename = "type"` | "assistant", "human", etc. |
| `timestamp` | `u64` | `deserialize_with = "deserialize_flexible_timestamp"` | Unix ms (from number or ISO 8601 string) |
| `session_id` | `Option<String>` | `default` | UUID of the session |
| `uuid` | `Option<String>` | `default` | Per-JSONL-line record ID (NOT suitable for cross-file dedup) |
| `request_id` | `Option<String>` | `default, rename = "requestId"` | API request ID; forms dedup key `{message.id}:{request_id}` |
| `parent_uuid` | `Option<String>` | `default, rename = "parentUuid"` | UUID of parent message (sub-agent marker) |
| `is_sidechain` | `Option<bool>` | `default, rename = "isSidechain"` | Marks sub-agent (sidechain) records |
| `message` | `Option<AssistantMessage>` | `default` | Message payload (only for assistant) |

`AssistantMessage` fields: `id: Option<String>` (API message ID, e.g. `msg_01ABCdef...`), `model: Option<String>`, `usage: Option<TokenUsage>`
`TokenUsage` fields: `input_tokens`, `output_tokens`, `cache_read_input_tokens`, `cache_creation_input_tokens` (all `u64`, default 0)

**Dedup strategy**: Primary key is `{message.id}:{request_id}` (matching ccusage); falls back to `uuid`; no key → always included.

**Important**: `deserialize_flexible_timestamp` handles both `1759331102535` (u64) and `"2026-02-04T13:03:26.624Z"` (ISO 8601 string) formats via custom serde Visitor.

### IPC Response Types (responses.rs)

All derive `Serialize + Clone` with `rename_all = "camelCase"`:

| Struct | Fields | Used by |
|--------|--------|---------|
| `QuickStats` | today_tokens, today_cost, today_sessions, today_messages, total_cost | `get_quick_stats` |
| `DailyStatsEntry` | date, tokens_by_model (HashMap), total_tokens, total_cost | `get_daily_stats` |
| `ModelUsageEntry` | model_name, input/output/cache_read/cache_creation tokens, cost, percentage | `get_model_usage` |
| `HourHeatmap` | hours (Vec<u64>, 24 elements), peak_hour | `get_hour_heatmap` |
| `SessionOverview` | total_sessions, total_messages, avg_messages_per_session, longest_session_messages | `get_session_overview` |
| `CacheEfficiency` | model, ratio, cache_read_tokens, total_input_tokens | `get_cache_efficiency` |
| `QuotaInfo` | available, quotas (Vec<QuotaSlot>) | `get_quota_info` |
| `QuotaSlot` | label, pct, reset | Nested in QuotaInfo (dynamic: Session 5h, Weekly all/Sonnet/Opus) |
| `WeeklyHeatmapEntry` | day (0-6 Mon-Sun), block (0-5 per 4h), sessions, tokens | `get_weekly_heatmap` |
| `SettingsConfig` | plan (PlanType), start_date (Option<String>), networking_enabled (bool) | `get_settings` / `save_settings` |
| `PlanType` (enum) | Max, Pro, Api | Used in SettingsConfig; serde lowercase serialize |

## Design Decisions

- **`serde(default)` everywhere**: stats-cache.json schema may evolve; missing fields fallback to zero/empty rather than crash
- **`serde(rename_all = "camelCase")`**: JSON uses camelCase, Rust uses snake_case
- **Fuzzy matching via `contains()`**: Model IDs include version suffixes (e.g., `claude-opus-4-7-20261231`); substring match on family keyword ("opus", "sonnet", "haiku") is sufficient
- **`costUSD` ignored**: The field is always 0 in real data; cost must be computed from tokens × pricing
- **Custom timestamp Visitor**: Real Claude Code JSONL uses ISO 8601 strings (not numeric timestamps as some documentation suggests); `deserialize_flexible_timestamp` handles both formats to be forward-compatible
- **No `message.content` in SessionRecord**: Constitution C2 compliance — only `usage` and `model` metadata are deserialized
- **Dynamic QuotaInfo with Vec<QuotaSlot>**: QuotaInfo uses a dynamic `quotas: Vec<QuotaSlot>` instead of fixed fields because the OAuth usage API returns variable windows (five_hour, seven_day, seven_day_sonnet, seven_day_opus — some may be null depending on subscription tier)
- **PlanType enum with serde lowercase**: `Max`/`Pro`/`Api` variants serialize as `"max"`/`"pro"`/`"api"` for JSON compatibility; `serde(default)` defaults to `Pro`
- **SettingsConfig with serde(default)**: All fields optional-friendly; missing config file returns sensible defaults (Pro plan, no start date, networking off)
- **Sub-agent tracking fields (parent_uuid, is_sidechain)**: Deserialized for future use but not currently used in filtering logic; subagent exclusion is handled at directory level in session_parser
- **Composite dedup key via message.id + request_id**: These two fields together form the cross-file dedup key `{message.id}:{request_id}`, matching ccusage's approach; `uuid` is per-JSONL-line and unsuitable for cross-file dedup

## Dependencies

- **Internal**: None (leaf module)
- **External crates**: `serde` (derive Serialize/Deserialize), `serde_json` (testing), `chrono` (DateTime, timestamp parsing)
- **Depended on by**: `commands` (all submodules), `watcher`, `app-shell` (re-exported via `lib.rs`)

## Tests

| Test | What it verifies |
|------|-----------------|
| `deserialize_stats_cache_from_fixture` | Top-level fields from real fixture |
| `deserialize_daily_activity` | First day entry field values |
| `deserialize_model_usage` | Opus token counts from fixture |
| `deserialize_longest_session` | Session ID, duration, timestamp |
| `deserialize_hour_counts` | Hour 0 and hour 23 counts |
| `deserialize_with_missing_optional_fields` | Minimal JSON `{"version": 2}` works |
| **pricing.rs (8 tests)** | |
| `default_config_opus/sonnet/haiku_pricing` | 3 tests verifying exact pricing values |
| `get_pricing_exact_match` | Known model IDs resolve correctly |
| `get_pricing_fuzzy_match` | Future model IDs match by family |
| `get_pricing_sonnet_4_6` | `claude-sonnet-4-6` matches Sonnet tier |
| `get_pricing_unknown_model` | gpt-4o, empty string → None |
| `get_pricing_case_insensitive` | Mixed-case IDs still match |
| **session.rs (16 tests)** | |
| `deserialize_assistant_record_numeric_timestamp` | u64 timestamp parsed correctly |
| `deserialize_assistant_record_iso_string_timestamp` | ISO 8601 string → unix ms |
| `deserialize_real_jsonl_line` | Real JSONL with requestId, message.id verified |
| `deserialize_human_record_no_message` | Human record has no message payload |
| `serde_default_handles_missing_fields` | Minimal `{"type": "assistant"}` works |
| `serde_default_handles_missing_usage_fields` | Missing cache fields default to 0 |
| `ignores_unknown_fields` | Extra JSONL fields (parentUuid, isSidechain) don't break parsing |
| `deserialize_uuid_field` | UUID extracted from JSONL record |
| `deserialize_missing_uuid_defaults_to_none` | Missing UUID defaults to None |
| `deserialize_parent_uuid_field` | parentUuid extracted correctly |
| `deserialize_missing_parent_uuid_defaults_to_none` | Missing parentUuid → None |
| `deserialize_is_sidechain_field` | isSidechain: true extracted |
| `deserialize_is_sidechain_false` | isSidechain: false extracted |
| `deserialize_missing_is_sidechain_defaults_to_none` | Missing isSidechain → None |
| **responses.rs (15 tests)** | |
| `quick_stats_serializes_to_camel_case` | camelCase output verified |
| `daily_stats_entry_serializes_tokens_by_model` | HashMap serialization correct |
| `model_usage_entry_serializes_all_fields` | All 7 fields present in JSON |
| `hour_heatmap_serializes_correctly` | 24-element array + peakHour |
| `session_overview_serializes_correctly` | 4 fields correctly named |
| `cache_efficiency_serializes_correctly` | ratio as float, tokens as integers |
| `quota_info_serializes_with_slots` | QuotaInfo with Vec<QuotaSlot> camelCase |
| `quota_info_unavailable_serializes_defaults` | Unavailable state: available=false, empty quotas |
| `quota_slot_serializes_to_camel_case` | QuotaSlot label/pct/reset fields |
| `weekly_heatmap_entry_serializes_to_camel_case` | day/block/sessions/tokens camelCase |
| `settings_config_serializes_to_camel_case` | plan/startDate/networkingEnabled |
| `settings_config_default_values` | Pro plan, no start_date, networking off |
| `settings_config_roundtrip` | Serialize → deserialize equality |
| `plan_type_serializes_lowercase` | Max→"max", Pro→"pro", Api→"api" |
| `plan_type_deserializes_lowercase` | "max"→Max, "pro"→Pro, "api"→Api |
