# Module: watcher

> File system watcher — monitors `~/.claude/` for changes and triggers re-parse of session data.

## Responsibilities

- Monitor `~/.claude/` directory (recursive) for file system events using `notify` crate
- Filter events to only relevant files (`.jsonl` and `stats-cache.json`)
- Debounce rapid file changes (500ms window) to avoid redundant re-parsing
- Re-parse all sessions and update AppState on relevant changes
- Emit `"stats-updated"` Tauri event to notify the frontend
- Fall back to 30-second polling when native watcher fails

## Key Files

<!-- prospec:auto-start -->

| File | Purpose | Lines |
|------|---------|-------|
| `src-tauri/src/watcher.rs` | `start_watcher()`, native watcher, polling fallback, event filtering + 6 tests | 204 |

<!-- prospec:auto-end -->

## Public Interfaces

### start_watcher (watcher.rs)

```rust
pub fn start_watcher(app: AppHandle)
```

- Spawns a background thread (returns immediately)
- Thread attempts native `RecommendedWatcher`, falls back to polling on failure
- Watcher thread panic does not crash the main application
- Requires `~/.claude/` to exist; silently skips if missing

### Internal Functions

| Function | Description |
|----------|-------------|
| `try_native_watcher(app, dir)` | Set up `RecommendedWatcher` with debounce callback |
| `run_polling_fallback(app)` | Loop: sleep 30s → refresh_state() |
| `refresh_state(app)` | Scan → parse → aggregate → update AppState → emit event |
| `is_relevant_event(event)` | Filter: Create/Modify/Remove on `.jsonl` or `stats-cache.json` |

### Constants

| Constant | Value | Purpose |
|----------|-------|---------|
| `DEBOUNCE_MS` | 500 | Minimum interval between re-parses |
| `POLL_INTERVAL_SECS` | 30 | Polling fallback interval |

### Emitted Events

| Event | Payload | When |
|-------|---------|------|
| `"stats-updated"` | `()` | After every successful AppState refresh |

## Design Decisions

- **Manual debounce over notify's built-in**: `notify` v8 does not have built-in debounce; using `Mutex<Instant>` with 500ms threshold
- **Full re-parse on change**: Currently re-parses all JSONL files on every change (simple & correct); incremental parsing is a future optimization
- **Background thread, not async**: File watching is long-lived blocking I/O; a dedicated thread is simpler than tokio and avoids async runtime dependency
- **`unwrap_or_else(|e| e.into_inner())` on Mutex**: Recovers from poisoned mutex (e.g., if a prior callback panicked)
- **Infinite sleep loop**: Native watcher thread blocks with `sleep(3600)` to keep the `Watcher` struct alive; dropping it would stop watching

## Dependencies

- **Internal**: `commands::session_parser` (scan, parse, aggregate), `commands::stats` (read_stats_cache), `commands::AppState`
- **External crates**: `notify` (RecommendedWatcher, Event, EventKind), `tauri` (AppHandle, Emitter, Manager), `dirs` (home_dir)
- **Depended on by**: `lib.rs` (called in setup hook)

## Tests

| Test | What it verifies |
|------|-----------------|
| `relevant_event_jsonl_create` | Create event on `.jsonl` → relevant |
| `relevant_event_stats_cache_modify` | Modify event on `stats-cache.json` → relevant |
| `relevant_event_remove_jsonl` | Remove event on `.jsonl` → relevant |
| `irrelevant_event_access` | Access event → not relevant |
| `irrelevant_event_wrong_extension` | Create event on `.md` → not relevant |
| `debounce_instant_tracking` | Instant arithmetic works for debounce threshold |
