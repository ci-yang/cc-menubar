# Module: app-shell

> Tauri application entry point and React root — the outermost shell that wires everything together.

## Responsibilities

- Initialize Tauri application with `tauri::Builder`
- Configure Tauri window (400×600, devUrl, frontendDist)
- Mount React root with StrictMode and QueryClientProvider
- Re-export `models` module for use by future IPC commands

## Key Files

<!-- prospec:auto-start -->

| File | Purpose | Lines |
|------|---------|-------|
| `src-tauri/src/main.rs` | Rust entry point — calls `cc_menubar::run()` | 6 |
| `src-tauri/src/lib.rs` | Tauri builder + module re-exports | 8 |
| `src-tauri/Cargo.toml` | Rust dependencies and features | 22 |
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
pub fn run()  // Initializes and runs the Tauri application
pub mod models;  // Re-exports models module
```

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

- **Minimal lib.rs**: Only `tauri::Builder::default().run()` — no IPC commands registered yet (added in S2)
- **`withGlobalTauri: true`**: Simplifies IPC access from React; for S1 scaffold this avoids import complexity
- **QueryClient at root**: Initialized once in main.tsx, available to all components via context
- **400×600 window**: Sized for menubar popover; will be reconfigured in S3 for actual popover behavior

## Dependencies

- **Internal**: `models` (re-exported), `theme` (used by App.tsx)
- **External crates**: `tauri` (with tray-icon feature), `tauri-build`
- **External packages**: `react`, `react-dom`, `@tanstack/react-query`, `@vitejs/plugin-react`, `vite`, `typescript`
- **Depended on by**: None (root module)

## Future Changes (S2+)

- S2: Register IPC commands in `lib.rs` via `.invoke_handler(tauri::generate_handler![...])`
- S2: Add `commands/` module for stats and cost IPC handlers
- S3: Reconfigure window for menubar popover behavior (borderless, pinned to tray)
- S3: Add tray icon setup in `lib.rs`
