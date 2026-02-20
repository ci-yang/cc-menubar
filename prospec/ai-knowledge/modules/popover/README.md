# Module: popover

> React frontend popover UI — menubar quick stats panel with TanStack Query data hooks, Recharts sparkline, and multi-state rendering.

## Responsibilities

- Render popover UI: hero cost, usage table (Today/Week/Period), 7-day sparkline, cache efficiency bar
- Fetch Rust IPC data via TanStack Query hooks (useQuickStats, useDailyStats, useCacheEfficiency)
- Listen to `stats-updated` Tauri event for real-time data invalidation
- Handle 4 UI states: Loading (skeleton), Error (retry), Empty (onboarding), Loaded (full stats)
- Provide "Open Dashboard" button invoking `open_dashboard` IPC command
- Define TypeScript interfaces matching Rust IPC response types
- Wrap Tauri IPC calls in typed utility functions

## Key Files

<!-- prospec:auto-start -->

| File | Purpose | Lines |
|------|---------|-------|
| `src/pages/PopoverView.tsx` | Main orchestrator — state switching (Loading/Error/Empty/Loaded) | ~80 |
| `src/pages/DashboardPage.tsx` | Placeholder for S4 dashboard content | ~15 |
| `src/components/popover/PopoverHeader.tsx` | Status dot + "CC Menubar" + "Updated X ago" | ~35 |
| `src/components/popover/HeroCost.tsx` | 32px hero cost number + "Today's Cost" label | ~30 |
| `src/components/popover/UsageTable.tsx` | 3-row table (Today/Week/Period) × tokens/cost | ~60 |
| `src/components/popover/SparklineRow.tsx` | Recharts mini sparkline + cache progress bar | ~70 |
| `src/components/popover/PopoverFooter.tsx` | "Open Dashboard" button via Tauri invoke | ~25 |
| `src/components/popover/LoadingState.tsx` | Skeleton placeholders (shadcn Skeleton) | ~40 |
| `src/components/popover/EmptyState.tsx` | "No usage data yet" onboarding message | ~30 |
| `src/components/popover/ErrorState.tsx` | "Unable to load stats" + retry indicator | ~25 |
| `src/hooks/useQuickStats.ts` | TanStack Query hook → `get_quick_stats` IPC | ~25 |
| `src/hooks/useDailyStats.ts` | TanStack Query hook → `get_daily_stats` IPC | ~25 |
| `src/hooks/useCacheEfficiency.ts` | TanStack Query hook → `get_cache_efficiency` IPC | ~25 |
| `src/hooks/useStatsUpdated.ts` | Tauri event listener → query cache invalidation | ~30 |
| `src/types/stats.ts` | TypeScript interfaces (QuickStats, DailyStatsEntry, etc.) | ~40 |
| `src/lib/tauri.ts` | Typed Tauri IPC wrappers (getQuickStats, getDailyStats, etc.) | ~20 |
| `src/lib/format.ts` | Number formatters (formatTokens, formatCost, formatTimeAgo) | ~30 |
| `src/App.tsx` | React Router: `/` → PopoverView, `/dashboard` → DashboardPage | ~15 |

<!-- prospec:auto-end -->

## Public Interfaces

### TanStack Query Hooks

| Hook | Query Key | IPC Command | Return Type | Config |
|------|-----------|-------------|-------------|--------|
| `useQuickStats()` | `["quickStats"]` | `get_quick_stats` | `QuickStats` | staleTime: 30s, retry: 2 |
| `useDailyStats(days)` | `["dailyStats", days]` | `get_daily_stats` | `DailyStatsEntry[]` | staleTime: 30s, retry: 2 |
| `useCacheEfficiency()` | `["cacheEfficiency"]` | `get_cache_efficiency` | `CacheEfficiency[]` | staleTime: 30s, retry: 2 |
| `useStatsUpdated()` | — | — | void | Invalidates all stats queries on `stats-updated` event |

### TypeScript Types (types/stats.ts)

| Type | Fields |
|------|--------|
| `QuickStats` | todayTokens, todayCost, todaySessions, todayMessages, totalCost |
| `DailyStatsEntry` | date, tokensByModel, totalTokens, totalCost |
| `CacheEfficiency` | model, ratio, cacheReadTokens, totalInputTokens |
| `ModelUsageEntry` | modelName, inputTokens, outputTokens, cacheReadTokens, cacheCreationTokens, cost, percentage |

### Component Hierarchy

```
PopoverView (480×360 container)
├── PopoverHeader (always visible)
├── [Conditional Content]
│   ├── LoadingState (skeleton)
│   ├── ErrorState (retry message)
│   ├── EmptyState (onboarding)
│   └── HeroCost + UsageTable + SparklineRow (loaded)
└── PopoverFooter (always visible)
```

## Design Decisions

- **Stateless components**: All popover components are purely presentational; data flows from hooks via props
- **Event-driven updates**: Rust watcher emits `stats-updated` → React hooks invalidate TanStack Query cache
- **Centralized formatting**: `lib/format.ts` provides formatTokens (K/M), formatCost ($X.XX), formatTimeAgo
- **4-state rendering**: PopoverView checks isLoading → isError → isEmpty → Loaded, always renders Header+Footer

## Dependencies

- **Internal**: `theme` (useTheme, cn, CSS variables), `commands` (IPC endpoints via lib/tauri.ts)
- **External packages**: `@tanstack/react-query`, `@tauri-apps/api`, `recharts`, `lucide-react`, shadcn/ui (Button, Separator, Skeleton)
- **Depended on by**: `app-shell` (App.tsx routes to PopoverView/DashboardPage)

## Tests

| Test File | Tests | Coverage |
|-----------|-------|----------|
| `PopoverView.test.tsx` | 13 | Loading, error, empty, loaded states |
| `PopoverHeader.test.tsx` | 5 | Rendering, time-ago, isUpdating pulse |
| `HeroCost.test.tsx` | 3 | Cost formatting, zero, label |
| `UsageTable.test.tsx` | 7 | Headers, rows, formatting, reset counter |
| `SparklineRow.test.tsx` | 7 | Labels, cache %, chart rendering |
| `PopoverFooter.test.tsx` | 2 | Button render, invoke call |

<!-- prospec:user-start -->
<!-- Add custom notes here. This section is preserved on regeneration. -->
<!-- prospec:user-end -->
