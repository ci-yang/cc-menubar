# Module: app-shell

> Tauri application entry point and React root — wires AppState, IPC commands, file watcher, and React frontend together.

## Responsibilities

- Initialize Tauri application with `tauri::Builder`
- Register `AppState` as Tauri managed state (Mutex-protected)
- Register 10 IPC command handlers via `invoke_handler` (6 stats + 1 heatmap + 2 settings + 1 quota from commands, plus `open_dashboard`)
- Build system tray icon with `TrayIconBuilder` (tooltip, click toggle, position calculation)
- Manage popover window: toggle visibility, blur-to-hide, dynamic positioning
- Manage dashboard window: create or focus 800×600 resizable window
- Execute startup initialization in `setup()` hook: parse sessions, read stats cache, build tray, start watcher
- Mount React root with StrictMode and QueryClientProvider
- Configure React Router: `/` → PopoverView, `/dashboard` → DashboardPage
- Re-export `models`, `commands`, and `watcher` modules

## Key Files

<!-- prospec:auto-start -->

| File | Purpose | Lines |
|------|---------|-------|
| `src-tauri/src/main.rs` | Rust entry point — calls `cc_menubar::run()` | 6 |
| `src-tauri/src/lib.rs` | Tauri builder with tray icon, popover/dashboard window mgmt, IPC handlers, setup hook | 170 |
| `src-tauri/Cargo.toml` | Rust dependencies and features | 25 |
| `src-tauri/tauri.conf.json` | Tauri window/build/security configuration | 32 |
| `src-tauri/build.rs` | Tauri build script (`tauri_build::build()`) | 3 |
| `src/main.tsx` | React root mount with QueryClientProvider | 15 |
| `src/App.tsx` | Root component — useTheme + React Router (/, /dashboard) | 20 |
| `index.html` | Vite HTML entry point | 12 |
| `tsconfig.json` | TypeScript strict config with `@/*` path aliases | 24 |
| `package.json` | Frontend dependencies and npm scripts | 42 |

<!-- prospec:auto-end -->

## Public Interfaces

### Rust Side

```rust
// lib.rs
pub fn run()          // Initializes and runs the Tauri application
pub mod commands;     // Session parser, cost calculator, stats reader, IPC commands, AppState
pub mod models;       // Data types (pricing, responses, session, stats)
pub mod watcher;      // File system watcher
```

### Startup Flow (setup hook)

```
run() →
  1. manage(Mutex::new(AppState::new()))     // Register state with default pricing
  2. invoke_handler([11 IPC commands])         // Register IPC endpoints (10 from commands + open_dashboard)
  3. setup() →
     a. scan_all_sessions()                   // Find all .jsonl files
     b. parse_all_sessions()                  // Extract assistant messages
     c. aggregate_usage()                     // Group by day/model/session
     d. read_stats_cache().ok()               // Optional supplementary data
     e. TrayIconBuilder::with_id("main-tray") // Build system tray icon
     f. start_watcher(app.handle())           // Background file monitoring
  4. on_window_event() →
     - Hide "main" popover on blur (Focused(false))
  5. run(generate_context!())                 // Start event loop
```

### Registered IPC Commands

| Command | Module | Added in |
|---------|--------|----------|
| `get_quick_stats` | `commands::ipc` | S2 |
| `get_daily_stats` | `commands::ipc` | S2 |
| `get_model_usage` | `commands::ipc` | S2 |
| `get_hour_heatmap` | `commands::ipc` | S2 |
| `get_session_overview` | `commands::ipc` | S2 |
| `get_cache_efficiency` | `commands::ipc` | S2 |
| `get_weekly_heatmap` | `commands::ipc` | S4 |
| `get_settings` | `commands::ipc` | S4 |
| `save_settings` | `commands::ipc` | S4 |
| `get_quota_info` | `commands::ipc` | S4 (uses OAuth via quota_oauth) |
| `open_dashboard` | `lib.rs` | S3 |

### Tray Icon & Window Management (lib.rs)

```rust
pub fn calc_popover_position(cursor_x: f64, cursor_y: f64, win_width: u32) -> (i32, i32)
fn open_dashboard(app: AppHandle) -> Result<(), String>  // #[tauri::command]
```

- Tray icon: `icon_as_template(true)`, left-click toggles popover
- Popover: window "main", dynamic positioning centered on cursor
- Dashboard: window "dashboard", 800×600 resizable, route `/dashboard`
- Blur-hide: `on_window_event` hides popover on focus loss

### React Side

```typescript
// main.tsx — no exports, side-effect only (mounts React root)
// App.tsx
function App(): JSX.Element  // useTheme + React Router (/, /dashboard)
```

### Tauri Configuration (tauri.conf.json)

| Setting | Value | Purpose |
|---------|-------|---------|
| `app.windows[0].width` | 480 | Popover width (repositioned dynamically) |
| `app.windows[0].height` | 360 | Popover height |
| `build.beforeDevCommand` | `pnpm dev:fe` | Start Vite dev server |
| `build.devUrl` | `http://localhost:5173` | Dev server URL |
| `build.frontendDist` | `../dist` | Production build output |
| `app.withGlobalTauri` | true | Expose Tauri API globally |
| `bundle.targets` | all | Build for all platforms |

### npm Scripts

| Script | Command | Purpose |
|--------|---------|---------|
| `dev:fe` | `vite` | Frontend dev server only |
| `build:fe` | `tsc && vite build` | Frontend build (type check + bundle) |
| `dev` | `tauri dev` | Full Tauri dev mode |
| `build` | `tauri build` | Production .app/.dmg build |
| `test` | `vitest run` | Run frontend tests |

## Design Decisions

- **`lib.rs` as orchestrator**: All module imports, state management, and IPC registration happen here; individual modules remain focused
- **Mutex-protected AppState**: Simple, low-contention pattern (read-heavy, write on file change only); avoids async complexity
- **`setup()` for initialization**: Tauri's setup hook runs after the app is created but before event loop starts; ideal for data loading
- **Lock dropped before watcher**: Setup drops the AppState lock before calling `start_watcher()` to avoid deadlock (watcher also needs the lock)
- **`withGlobalTauri: true`**: Simplifies IPC access from React and enables DevTools console testing
- **QueryClient at root**: Initialized once in main.tsx, available to all components via context
- **Tray icon click toggle**: Left-click toggles popover; `calc_popover_position()` centers window on cursor for natural menubar UX
- **Blur-to-hide**: `on_window_event` hides popover on focus loss; `open_dashboard` explicitly hides popover before creating/focusing dashboard

## Dependencies

- **Internal**: `commands` (IPC commands + AppState), `models` (re-exported), `watcher` (file monitoring), `theme` (used by App.tsx), `popover` (PopoverView/DashboardPage pages)
- **External crates**: `tauri` (with tray-icon feature), `tauri-build`
- **External packages**: `react`, `react-dom`, `react-router-dom`, `@tanstack/react-query`, `@vitejs/plugin-react`, `vite`, `typescript`
- **Depended on by**: None (root module)

## Tests

| Test | What it verifies |
|------|-----------------|
| `popover_centered_on_cursor` | Standard position calculation |
| `popover_handles_edge_left` | Negative X for left-edge clicks |
| `popover_handles_fractional_cursor` | HiDPI fractional coordinates |
| `popover_zero_width_window` | Edge case: zero-width window |
