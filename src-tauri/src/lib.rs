use std::sync::Mutex;

use tauri::Manager;

pub mod commands;
pub mod models;
pub mod watcher;

use commands::ipc::{
    get_cache_efficiency, get_daily_stats, get_hour_heatmap, get_model_usage, get_quick_stats,
    get_session_overview,
};
use commands::session_parser::{aggregate_usage, parse_all_sessions, scan_all_sessions};
use commands::stats::read_stats_cache;
use commands::AppState;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(Mutex::new(AppState::new()))
        .invoke_handler(tauri::generate_handler![
            get_quick_stats,
            get_daily_stats,
            get_model_usage,
            get_hour_heatmap,
            get_session_overview,
            get_cache_efficiency,
        ])
        .setup(|app| {
            let state = app.state::<Mutex<AppState>>();
            let mut state = state.lock().expect("Failed to lock AppState during setup");

            // Parse all session JSONL files (REQ-DATA-006 §3)
            let paths = scan_all_sessions();
            let messages = parse_all_sessions(&paths);
            state.aggregates = aggregate_usage(&messages);

            // Read stats-cache.json as supplementary data (REQ-DATA-006 §5)
            state.stats_cache = read_stats_cache().ok();

            // Drop the lock before starting the watcher (it needs its own access)
            drop(state);

            // Start file watcher in background thread (REQ-DATA-007)
            watcher::start_watcher(app.handle().clone());

            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
