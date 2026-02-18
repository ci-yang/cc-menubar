# Coding Conventions: cc-menubar

> AI Agents reference this document to maintain consistency across the codebase.

## Naming Conventions

### Rust (`src-tauri/`)

- **Files**: snake_case (`stats.rs`, `pricing.rs`)
- **Structs/Enums**: PascalCase (`StatsCache`, `ModelPricing`)
- **Functions**: snake_case (`get_pricing`, `default_config`)
- **Constants**: UPPER_SNAKE_CASE
- **Modules**: snake_case, match file name

### TypeScript/React (`src/`)

- **Files**: camelCase for utilities (`utils.ts`), PascalCase for components (`App.tsx`)
- **Hooks**: camelCase with `use` prefix (`useTheme.ts`)
- **Variables/Functions**: camelCase
- **Types/Interfaces**: PascalCase (no `I` prefix)
- **Constants**: UPPER_SNAKE_CASE for true constants, camelCase for config objects
- **CSS variables**: kebab-case with `--` prefix (`--color-opus`)

## Code Patterns (Follow)

### Rust

- Use `serde(rename_all = "camelCase")` for JSON ↔ Rust struct mapping
- Use `serde(default)` on all optional/nullable fields for resilience
- Use `#[cfg(test)] mod tests` inline for unit tests
- Use `assert_eq!` for exact comparisons, `assert!` for boolean predicates
- Prefer `Option<T>` over sentinel values (0, "", etc.)

### TypeScript/React

- Use `useSyncExternalStore` for external state subscriptions (not useState + useEffect)
- Use `@/` path alias for all imports from `src/`
- Use `cn()` for all conditional class merging
- Use Tailwind utility classes — no inline styles or CSS modules
- Wrap app in `React.StrictMode` + `QueryClientProvider`

## Code Patterns (Avoid)

### Rust

- Avoid `unwrap()` in production code (OK in tests)
- Avoid reading files directly in model code — keep models as pure data structs
- Avoid `clone()` when a reference suffices

### TypeScript/React

- Avoid `any` type — use proper type annotations
- Avoid direct filesystem access — all data via Tauri IPC (Constitution C4)
- Avoid `useEffect` for subscriptions — prefer `useSyncExternalStore`
- Avoid CSS-in-JS or inline styles — use Tailwind classes

## Error Handling

### Rust

- Use `expect("descriptive message")` only at top-level entry points (main.rs, lib.rs)
- Use `Result<T, E>` with `?` operator in all business logic
- Use `thiserror` for custom error types (to be added in S2)

### TypeScript

- Let TanStack Query handle async error states
- Use TypeScript strict mode (`strict: true` in tsconfig.json)

## Testing Conventions

### Rust

- Test files: inline `#[cfg(test)] mod tests` in each source file
- Fixtures: `src-tauri/tests/fixtures/` directory
- Run: `cargo test` (must pass before every commit)
- Lint: `cargo clippy` (zero warnings)
- Format: `cargo fmt --check` (must pass)

### TypeScript/React

- Framework: Vitest + React Testing Library
- Run: `pnpm test` (must pass before every commit)
- Type check: `pnpm build:fe` includes `tsc`

## Git Conventions

- Commit format: `<type>: <English description>`
- Types: feat, fix, refactor, test, docs, chore, perf, ci
- Max 5 files per commit (Constitution P7)
- No WIP or misc commits
- TDD: test + implementation can be same commit, but never cross-feature

## Import Ordering

### Rust

1. `std` library imports
2. External crate imports (`serde`, `chrono`, etc.)
3. Internal module imports (`use crate::models::*`)

### TypeScript

1. React / framework imports
2. Third-party library imports (`@tanstack/react-query`, `clsx`, etc.)
3. Internal `@/` imports (hooks, lib, components)
4. Relative imports (same directory)
5. CSS/style imports last

## Directory Conventions

```
src-tauri/src/          — Rust source (models/, commands/, watcher)
src-tauri/tests/        — Rust test fixtures
src/components/ui/      — shadcn/ui generated components (don't modify structure)
src/components/         — Custom application components
src/hooks/              — React hooks
src/lib/                — Utility functions
src/types/              — TypeScript type definitions
```
