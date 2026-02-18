use std::path::PathBuf;
use std::sync::Mutex;
use std::time::{Duration, Instant};

use notify::{Event, EventKind, RecommendedWatcher, RecursiveMode, Watcher};
use tauri::{AppHandle, Emitter, Manager};

use crate::commands::session_parser::{aggregate_usage, parse_all_sessions, scan_all_sessions};
use crate::commands::stats::read_stats_cache;
use crate::commands::AppState;

/// Minimum interval between re-parses (debounce window).
const DEBOUNCE_MS: u64 = 500;

/// Polling interval when the native watcher fails to start.
const POLL_INTERVAL_SECS: u64 = 30;

/// Start a file watcher on `~/.claude/` (including recursive `projects/` subdirectories).
///
/// On file changes the watcher re-parses all sessions, updates `AppState`,
/// and emits a `"stats-updated"` event so the frontend can refresh.
///
/// If the native watcher cannot be created, falls back to a polling loop
/// that checks every 30 seconds (REQ-DATA-007 §4).
///
/// This function spawns a background thread and returns immediately.
/// The watcher thread will not panic the main application (REQ-DATA-007 §5).
pub fn start_watcher(app: AppHandle) {
    let Some(home) = dirs::home_dir() else {
        eprintln!("[watcher] cannot resolve home directory, skipping");
        return;
    };
    let claude_dir = home.join(".claude");
    if !claude_dir.is_dir() {
        eprintln!("[watcher] ~/.claude/ does not exist, skipping");
        return;
    }

    std::thread::spawn(move || {
        if let Err(e) = try_native_watcher(&app, &claude_dir) {
            eprintln!("[watcher] native watcher failed ({e}), falling back to polling");
            run_polling_fallback(&app);
        }
    });
}

/// Attempt to set up a native file-system watcher.
fn try_native_watcher(app: &AppHandle, claude_dir: &PathBuf) -> Result<(), String> {
    let app_handle = app.clone();
    let last_update = Mutex::new(Instant::now() - Duration::from_secs(60));

    let mut watcher = RecommendedWatcher::new(
        move |result: Result<Event, notify::Error>| {
            let event = match result {
                Ok(e) => e,
                Err(_) => return,
            };

            // Only react to create/modify/remove events on relevant files
            if !is_relevant_event(&event) {
                return;
            }

            // Manual debounce: skip if less than DEBOUNCE_MS since last update
            {
                let mut last = last_update.lock().unwrap_or_else(|e| e.into_inner());
                let now = Instant::now();
                if now.duration_since(*last) < Duration::from_millis(DEBOUNCE_MS) {
                    return;
                }
                *last = now;
            }

            refresh_state(&app_handle);
        },
        notify::Config::default(),
    )
    .map_err(|e| format!("{e}"))?;

    watcher
        .watch(claude_dir.as_ref(), RecursiveMode::Recursive)
        .map_err(|e| format!("{e}"))?;

    // Keep the watcher alive — this thread blocks forever.
    loop {
        std::thread::sleep(Duration::from_secs(3600));
    }
}

/// Fallback: poll every 30 seconds when native watching is unavailable.
fn run_polling_fallback(app: &AppHandle) {
    loop {
        std::thread::sleep(Duration::from_secs(POLL_INTERVAL_SECS));
        refresh_state(app);
    }
}

/// Re-parse all sessions, update AppState, and emit a frontend event.
fn refresh_state(app: &AppHandle) {
    let paths = scan_all_sessions();
    let messages = parse_all_sessions(&paths);
    let aggregates = aggregate_usage(&messages);
    let stats_cache = read_stats_cache().ok();

    let state = app.state::<Mutex<AppState>>();
    {
        let mut state = match state.lock() {
            Ok(s) => s,
            Err(e) => {
                eprintln!("[watcher] failed to lock AppState: {e}");
                return;
            }
        };
        state.aggregates = aggregates;
        state.stats_cache = stats_cache;
    }

    // Notify the frontend (ignore emit errors — window may not be open)
    let _ = app.emit("stats-updated", ());
}

/// Returns `true` if the event is relevant (create/modify/remove on .jsonl or stats-cache.json).
fn is_relevant_event(event: &Event) -> bool {
    match event.kind {
        EventKind::Create(_) | EventKind::Modify(_) | EventKind::Remove(_) => {}
        _ => return false,
    }

    event.paths.iter().any(|p| {
        let name = p.file_name().and_then(|n| n.to_str()).unwrap_or("");
        let ext = p.extension().and_then(|e| e.to_str()).unwrap_or("");
        ext == "jsonl" || name == "stats-cache.json"
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use notify::event::{CreateKind, ModifyKind, RemoveKind};

    fn make_event(kind: EventKind, paths: Vec<PathBuf>) -> Event {
        Event {
            kind,
            paths,
            attrs: Default::default(),
        }
    }

    #[test]
    fn relevant_event_jsonl_create() {
        let event = make_event(
            EventKind::Create(CreateKind::File),
            vec![PathBuf::from(
                "/home/user/.claude/projects/abc/session.jsonl",
            )],
        );
        assert!(is_relevant_event(&event));
    }

    #[test]
    fn relevant_event_stats_cache_modify() {
        let event = make_event(
            EventKind::Modify(ModifyKind::Data(notify::event::DataChange::Content)),
            vec![PathBuf::from("/home/user/.claude/stats-cache.json")],
        );
        assert!(is_relevant_event(&event));
    }

    #[test]
    fn relevant_event_remove_jsonl() {
        let event = make_event(
            EventKind::Remove(RemoveKind::File),
            vec![PathBuf::from("/tmp/test.jsonl")],
        );
        assert!(is_relevant_event(&event));
    }

    #[test]
    fn irrelevant_event_access() {
        let event = make_event(
            EventKind::Access(notify::event::AccessKind::Read),
            vec![PathBuf::from("/tmp/test.jsonl")],
        );
        assert!(!is_relevant_event(&event));
    }

    #[test]
    fn irrelevant_event_wrong_extension() {
        let event = make_event(
            EventKind::Create(CreateKind::File),
            vec![PathBuf::from("/tmp/readme.md")],
        );
        assert!(!is_relevant_event(&event));
    }

    #[test]
    fn debounce_instant_tracking() {
        // Verify that Instant arithmetic works as expected for debounce
        let start = Instant::now();
        let threshold = Duration::from_millis(DEBOUNCE_MS);
        // Immediately after, duration should be less than threshold
        assert!(start.elapsed() < threshold);
    }
}
