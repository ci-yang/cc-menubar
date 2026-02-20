# AI Knowledge Index

> This index helps AI Agents quickly understand the project structure.
> Read this file first, then load specific module READMEs as needed.

## Modules

<!-- prospec:auto-start -->

| Module | Keywords | Status | Description | Files | Depends On |
|--------|----------|--------|-------------|-------|------------|
| [models](modules/models/README.md) | rust, serde, stats-cache, pricing, session, responses, fuzzy-match, timestamp | active | Rust data models for stats parsing, session JSONL records, IPC responses, and cost calculation | readme | — |
| [theme](modules/theme/README.md) | css, oklch, dark-mode, shadcn, tailwind, useTheme, developer-dark | active | OKLCH theme system with Developer Dark Slate palette and macOS dark mode detection | readme | — |
| [commands](modules/commands/README.md) | rust, ipc, session-parser, cost, stats, tauri-command, AppState | active | Session JSONL parsing, cost calculation, stats reading, and 6 Tauri IPC commands | readme | models |
| [watcher](modules/watcher/README.md) | rust, notify, file-watcher, debounce, polling, stats-updated | active | File system watcher with debounce and polling fallback | readme | commands |
| [popover](modules/popover/README.md) | react, tanstack-query, recharts, sparkline, popover, quick-stats, hooks | active | Menubar popover UI with TanStack Query hooks, 4-state rendering, and Recharts sparkline | readme | theme, commands |
| [app-shell](modules/app-shell/README.md) | tauri, react, entry-point, vite, tray-icon, popover-window, dashboard, router | active | Tauri app entry with tray icon, popover/dashboard windows, IPC handlers, and React root | readme | models, commands, watcher, theme, popover |

<!-- prospec:auto-end -->

## Project Info

- **Language**: Rust + TypeScript (Tauri 2 hybrid desktop app)
- **Knowledge Base**: `prospec/ai-knowledge/`
- **Constitution**: `prospec/CONSTITUTION.md`

## How to Use

1. Start by reading this index to understand available modules
2. Load the specific module's `README.md` for detailed information
3. Check `_conventions.md` for coding patterns and standards
4. Consult `CONSTITUTION.md` for architectural constraints
5. Use `module-map.yaml` for dependency relationships
