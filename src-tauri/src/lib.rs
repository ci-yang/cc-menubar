use std::sync::Mutex;

use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{Manager, PhysicalPosition, WebviewUrl, WebviewWindowBuilder};
use tauri_nspanel::ManagerExt;

/// Calculate popover position: horizontally centered on cursor x, directly below cursor y.
pub fn calc_popover_position(cursor_x: f64, cursor_y: f64, win_width: u32) -> (i32, i32) {
    let x = cursor_x as i32 - (win_width as i32 / 2);
    let y = cursor_y as i32;
    (x, y)
}

pub mod commands;
pub mod models;
pub mod panel;
pub mod watcher;

use commands::ipc::{
    get_cache_efficiency, get_daily_stats, get_hour_heatmap, get_model_usage, get_quick_stats,
    get_quota_info, get_session_overview, get_settings, get_weekly_heatmap, save_settings,
};
use commands::session_parser::{aggregate_usage, parse_all_sessions, scan_all_sessions};
use commands::stats::read_stats_cache;
use commands::AppState;

/// IPC command: open or focus the dashboard window (800×600, resizable).
#[tauri::command]
fn open_dashboard(app: tauri::AppHandle) -> Result<(), String> {
    // Hide the popover panel first
    if let Ok(panel) = app.get_webview_panel("main") {
        panel.hide();
    }

    // Show app in Dock when dashboard is open
    #[cfg(target_os = "macos")]
    let _ = app.set_activation_policy(tauri::ActivationPolicy::Regular);

    if let Some(dashboard) = app.get_webview_window("dashboard") {
        // Dashboard exists — bring to front
        dashboard.show().map_err(|e| e.to_string())?;
        dashboard.set_focus().map_err(|e| e.to_string())?;
    } else {
        // Create new dashboard window
        WebviewWindowBuilder::new(&app, "dashboard", WebviewUrl::App("/dashboard".into()))
            .title("CC Menubar — Dashboard")
            .inner_size(800.0, 600.0)
            .resizable(true)
            .build()
            .map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_nspanel::init())
        .manage(Mutex::new(AppState::new()))
        .invoke_handler(tauri::generate_handler![
            get_quick_stats,
            get_daily_stats,
            get_model_usage,
            get_hour_heatmap,
            get_session_overview,
            get_cache_efficiency,
            get_quota_info,
            get_weekly_heatmap,
            get_settings,
            save_settings,
            open_dashboard,
        ])
        .setup(|app| {
            // macOS: hide from Dock, pure menubar app
            #[cfg(target_os = "macos")]
            app.set_activation_policy(tauri::ActivationPolicy::Accessory);

            // Convert main window to NSPanel for fullscreen support
            panel::init_menubar_panel(app.handle());

            // Parse all session JSONL files (REQ-DATA-006 §3)
            let state = app.state::<Mutex<AppState>>();
            let mut state = state.lock().expect("Failed to lock AppState during setup");
            let paths = scan_all_sessions();
            let messages = parse_all_sessions(&paths);
            state.aggregates = aggregate_usage(&messages);
            state.stats_cache = read_stats_cache().ok();
            drop(state);

            // Create tray icon (REQ-POPOVER-001)
            let icon = tauri::image::Image::from_bytes(include_bytes!("../icons/tray-icon.png"))
                .expect("Failed to load tray icon")
                .to_owned();

            let _tray = TrayIconBuilder::with_id("main-tray")
                .icon(icon)
                .icon_as_template(true)
                .tooltip("CC Menubar")
                .show_menu_on_left_click(false)
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        position,
                        ..
                    } = event
                    {
                        let app = tray.app_handle();
                        if let Ok(panel) = app.get_webview_panel("main") {
                            if panel.is_visible() {
                                panel.hide();
                            } else {
                                // Position via WebviewWindow (same underlying NSWindow)
                                if let Some(window) = app.get_webview_window("main") {
                                    if let Ok(win_size) = window.outer_size() {
                                        let scale = window.scale_factor().unwrap_or(2.0);
                                        let (x, _) = calc_popover_position(
                                            position.x,
                                            position.y,
                                            win_size.width,
                                        );
                                        // Place popover directly below menubar
                                        let y = panel::menubar_height_px(scale);
                                        let _ = window.set_position(PhysicalPosition::new(x, y));
                                    }
                                }
                                // order_front_regardless works even when app isn't active
                                // (e.g., fullscreen space owned by another app)
                                panel.order_front_regardless();
                                panel.make_key_window();
                            }
                        }
                    }
                })
                .build(app)?;

            // Start file watcher in background thread (REQ-DATA-007)
            watcher::start_watcher(app.handle().clone());

            Ok(())
        })
        .on_window_event(|window, event| {
            // Note: "main" blur-to-hide is handled by NSPanel's window_did_resign_key event
            // Hide from Dock when dashboard is closed
            if window.label() == "dashboard" {
                if let tauri::WindowEvent::Destroyed = event {
                    #[cfg(target_os = "macos")]
                    let _ = window
                        .app_handle()
                        .set_activation_policy(tauri::ActivationPolicy::Accessory);
                }
            }
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn popover_centered_on_cursor() {
        // Cursor at x=500, y=30; window width=480
        let (x, y) = calc_popover_position(500.0, 30.0, 480);
        assert_eq!(x, 500 - 240); // 260
        assert_eq!(y, 30);
    }

    #[test]
    fn popover_handles_edge_left() {
        // Cursor near left edge: x=100, window 480px → negative x is ok (OS clips)
        let (x, y) = calc_popover_position(100.0, 25.0, 480);
        assert_eq!(x, 100 - 240); // -140
        assert_eq!(y, 25);
    }

    #[test]
    fn popover_handles_fractional_cursor() {
        // Cursor has fractional position from HiDPI
        let (x, y) = calc_popover_position(750.5, 24.8, 480);
        assert_eq!(x, 750 - 240); // 510
        assert_eq!(y, 24);
    }

    #[test]
    fn popover_zero_width_window() {
        let (x, y) = calc_popover_position(300.0, 30.0, 0);
        assert_eq!(x, 300);
        assert_eq!(y, 30);
    }
}
