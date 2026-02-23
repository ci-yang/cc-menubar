// Suppress warnings from tauri_panel! macro expansion (unused_unit in event handler return type)
#![allow(clippy::unused_unit)]

use objc2_app_kit::NSScreen;
use tauri::{AppHandle, Manager};
use tauri_nspanel::{
    tauri_panel, CollectionBehavior, ManagerExt, PanelLevel, StyleMask, WebviewWindowExt,
};

// Define NSPanel subclass and event handler
tauri_panel! {
    panel!(MenubarPanel {
        config: {
            can_become_key_window: true,
            can_become_main_window: false,
            is_floating_panel: true
        }
    })

    panel_event!(MenubarPanelEventHandler {
        window_did_resign_key(notification: &NSNotification) -> (),
    })
}

/// Return the macOS menubar height in physical pixels.
///
/// Uses NSScreen's frame vs visibleFrame to compute the exact height,
/// which correctly handles both standard (24pt) and notch (~37pt) displays.
pub fn menubar_height_px(scale_factor: f64) -> i32 {
    // Called from Tauri event handlers which always run on the main thread
    let height_pt = MainThreadMarker::new().map_or(24.0, |mtm| {
        NSScreen::mainScreen(mtm).map_or(24.0, |screen| {
            let frame = screen.frame();
            let visible = screen.visibleFrame();
            // macOS coords: origin at bottom-left, y increases upward
            // menubar_height = screen_top - visible_top
            let screen_top = frame.origin.y + frame.size.height;
            let visible_top = visible.origin.y + visible.size.height;
            let h = screen_top - visible_top;
            if h > 0.0 { h } else { 24.0 }
        })
    });
    (height_pt * scale_factor) as i32
}

/// Convert the "main" WebviewWindow into an NSPanel with fullscreen-compatible behavior.
///
/// This is the core fix for showing the popover above fullscreen apps:
/// - FullScreenAuxiliary: panel can appear above fullscreen spaces
/// - CanJoinAllSpaces: panel follows across all desktops/spaces
/// - NonactivatingPanel: panel won't steal focus from the active app
pub fn init_menubar_panel(app_handle: &AppHandle) {
    let window = app_handle
        .get_webview_window("main")
        .expect("Failed to get main webview window");

    // Convert WebviewWindow -> NSPanel
    let panel = window
        .to_panel::<MenubarPanel>()
        .expect("Failed to convert main window to NSPanel");

    // Event handler: hide panel when it loses key window status (blur)
    let handler = MenubarPanelEventHandler::new();
    let handle = app_handle.clone();
    handler.window_did_resign_key(move |_notification| {
        if let Ok(p) = handle.get_webview_panel("main") {
            p.hide();
        }
    });

    // Status-level: above menu bar and other floating windows
    panel.set_level(PanelLevel::Status.value());

    // NonactivatingPanel: don't activate the app when panel appears
    panel.set_style_mask(StyleMask::empty().nonactivating_panel().into());

    // FullScreenAuxiliary + CanJoinAllSpaces: the core fullscreen fix
    // Transient: auxiliary panel lifecycle, not persisted across app restarts
    // IgnoresCycle: exclude from Cmd+Tab / Mission Control window cycling
    panel.set_collection_behavior(
        CollectionBehavior::new()
            .full_screen_auxiliary()
            .can_join_all_spaces()
            .transient()
            .ignores_cycle()
            .into(),
    );

    // Don't auto-hide when app is deactivated; we control hiding via event handler
    panel.set_hides_on_deactivate(false);

    // Attach the event handler to the panel
    panel.set_event_handler(Some(handler.as_ref()));
}
