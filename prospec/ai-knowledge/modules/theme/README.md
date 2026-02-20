# Module: theme

> Frontend theme system — OKLCH color tokens, shadcn/ui integration, and macOS dark mode detection.

## Responsibilities

- Define OKLCH color variables for light and dark themes (shadcn standard + project custom)
- Detect macOS system appearance via `matchMedia` API
- Toggle `.dark` class on `<html>` element for class-based dark mode
- Provide `cn()` utility for conditional class merging (clsx + tailwind-merge)
- Map CSS variables to Tailwind via `@theme inline` (no tailwind.config.js)

## Key Files

<!-- prospec:auto-start -->

| File | Purpose | Lines |
|------|---------|-------|
| `src/index.css` | OKLCH theme variables (light/dark) + Tailwind config + base styles | 134 |
| `src/hooks/useTheme.ts` | macOS system theme detection hook | 29 |
| `src/lib/utils.ts` | `cn()` utility (clsx + tailwind-merge) | 6 |
| `components.json` | shadcn/ui configuration (style, aliases, icon library) | 21 |
| `vite.config.ts` | Vite plugins (React, Tailwind CSS) + path aliases | 24 |

<!-- prospec:auto-end -->

## Public Interfaces

### useTheme (hooks/useTheme.ts)

```typescript
function useTheme(): "dark" | "light"
```

- Uses `useSyncExternalStore` for tear-free reads
- Subscribes to `matchMedia('(prefers-color-scheme: dark)')` change events
- Toggles `document.documentElement.classList.toggle('dark')` via `useEffect`
- Server snapshot defaults to `"light"`

### cn (lib/utils.ts)

```typescript
function cn(...inputs: ClassValue[]): string
```

- Merges class names via `clsx`, resolves Tailwind conflicts via `twMerge`

## Theme Variables

### Project Custom Colors (Developer Dark Slate Palette)

| Variable | Light | Dark | Usage |
|----------|-------|------|-------|
| `--color-opus` | `oklch(0.606 0.25 292.717)` | `oklch(0.702 0.183 293.541)` | Opus model (purple) |
| `--color-sonnet` | `oklch(0.623 0.214 259.815)` | `oklch(0.718 0.165 254.624)` | Sonnet model (blue) |
| `--color-haiku` | `oklch(0.696 0.17 162.48)` | `oklch(0.765 0.177 163.223)` | Haiku model (green) |

### Chart Colors

`--chart-1` through `--chart-5` — shadcn standard chart palette, different values for light/dark.

### shadcn Standard Colors

Full set: background, foreground, card, popover, primary, secondary, muted, accent, destructive, border, input, ring, sidebar variants.

## Design Decisions

- **class-based dark mode** (not `prefers-color-scheme` media query): shadcn requires `.dark` class for `@custom-variant dark` to work
- **`useSyncExternalStore`** over `useState` + `useEffect`: avoids tearing in concurrent React 19, cleaner subscription model
- **OKLCH color space**: perceptually uniform, shadcn v3.5 default — model colors share same lightness/chroma, differ only in hue
- **No `tailwind.config.js`**: Tailwind CSS v4 CSS-first config via `@theme inline` block

## Dependencies

- **Internal**: None (leaf module)
- **External packages**: `clsx`, `tailwind-merge`, `tailwindcss`, `@tailwindcss/vite`, `tw-animate-css`
- **Depended on by**: `app-shell` (App.tsx imports useTheme, main.tsx imports index.css)

## Tests

No independent unit tests for useTheme (visual verification via `pnpm build:fe`).
Theme colors validated visually through popover component rendering in S3.
