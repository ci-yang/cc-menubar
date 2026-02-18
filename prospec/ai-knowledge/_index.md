# AI Knowledge Index

> This index helps AI Agents quickly understand the project structure.
> Read this file first, then load specific module READMEs as needed.

## Modules

<!-- prospec:auto-start -->

| Module | Keywords | Status | Description | Files | Depends On |
|--------|----------|--------|-------------|-------|------------|
| [models](modules/models/README.md) | rust, serde, stats-cache, pricing, fuzzy-match | active | Rust data models for stats parsing and cost calculation | readme | — |
| [theme](modules/theme/README.md) | css, oklch, dark-mode, shadcn, tailwind, useTheme | active | OKLCH theme system with macOS dark mode detection | readme | — |
| [app-shell](modules/app-shell/README.md) | tauri, react, entry-point, vite, query-client | active | Tauri app entry + React root with QueryClientProvider | readme | models, theme |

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
