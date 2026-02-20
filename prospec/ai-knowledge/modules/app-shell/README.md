# Module: app-shell

> Tauri application entry point and React root — wires AppState, IPC commands, file watcher, and React frontend together.

## Responsibilities

- Initialize Tauri application with `tauri::Builder`
- Register `AppState` as Tauri managed state (Mutex-protected)
- Register 6 IPC command handlers via `invoke_handler`
- Execute startup initialization in `setup()` hook: parse sessions, read stats cache, start watcher
- Configure Tauri window (400x600, devUrl, frontendDist)
- Mount React root with StrictMode and QueryClientProvider
- Re-export `models`, `commands`, and `watcher` modules

## Key Files

<!-- prospec:auto-start -->

| File | Purpose | Lines |
|------|---------|-------|
| `src-tauri/src/main.rs` | Rust entry point — calls `cc_menubar::run()` | 6 |
| `src-tauri/src/lib.rs` | Tauri builder with AppState, IPC handlers, setup hook, watcher | 52 |
| `src-tauri/Cargo.toml` | Rust dependencies and features | 25 |
| `src-tauri/tauri.conf.json` | Tauri window/build/security configuration | 32 |
| `src-tauri/build.rs` | Tauri build script (`tauri_build::build()`) | 3 |
| `src/main.tsx` | React root mount with QueryClientProvider | 15 |
| `src/App.tsx` | Root component — useTheme + placeholder UI | 13 |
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
  2. invoke_handler([6 IPC commands])         // Register IPC endpoints
  3. setup() →
     a. scan_all_sessions()                   // Find all .jsonl files
     b. parse_all_sessions()                  // Extract assistant messages
     c. aggregate_usage()                     // Group by day/model/session
     d. read_stats_cache().ok()               // Optional supplementary data
     e. start_watcher(app.handle())           // Background file monitoring
  4. run(generate_context!())                 // Start event loop
```

### Registered IPC Commands

| Command | Module |
|---------|--------|
| `get_quick_stats` | `commands::ipc` |
| `get_daily_stats` | `commands::ipc` |
| `get_model_usage` | `commands::ipc` |
| `get_hour_heatmap` | `commands::ipc` |
| `get_session_overview` | `commands::ipc` |
| `get_cache_efficiency` | `commands::ipc` |

### React Side

```typescript
// main.tsx — no exports, side-effect only (mounts React root)
// App.tsx
function App(): JSX.Element  // Root component
```

### Tauri Configuration (tauri.conf.json)

| Setting | Value | Purpose |
|---------|-------|---------|
| `app.windows[0].width` | 400 | Menubar popover width |
| `app.windows[0].height` | 600 | Menubar popover height |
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
- **400x600 window**: Sized for menubar popover; will be reconfigured in S3 for actual popover behavior

## Dependencies

- **Internal**: `commands` (IPC commands + AppState), `models` (re-exported), `watcher` (file monitoring), `theme` (used by App.tsx)
- **External crates**: `tauri` (with tray-icon feature), `tauri-build`
- **External packages**: `react`, `react-dom`, `@tanstack/react-query`, `@vitejs/plugin-react`, `vite`, `typescript`
- **Depended on by**: None (root module)

## Future Changes (S3+)

- S3: Reconfigure window for menubar popover behavior (borderless, pinned to tray)
- S3: Add tray icon setup in `lib.rs`
- S3: Frontend will call IPC commands and display data
