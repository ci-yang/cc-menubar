# build-menubar-popover — Archive Summary

- **Archived**: 2026-02-20
- **Original Created**: 2026-02-17
- **Quality Grade**: Unverified

## User Story

As a Claude Code developer,
I want a menubar icon that opens a popover showing today's token usage, cost, 7-day sparkline, and cache efficiency,
So that I can monitor AI development costs in 3 seconds without opening a full application.

## Affected Modules

| Module | Impact | Description |
|--------|--------|-------------|
| app-shell | High | Tray icon setup, popover window config, dashboard window management |
| commands | Medium | Added `show_popover`, `open_dashboard` IPC commands |
| theme | Medium | Updated CSS tokens to Developer Dark Slate palette, model colors |
| popover (new) | High | 5 React components + 3 TanStack Query hooks + routing |
| watcher | Low | No changes — frontend listens to existing `stats-updated` event |
| models | Low | No changes — uses existing IPC response types |

## Requirements

| REQ ID | Status | Description |
|--------|--------|-------------|
| REQ-POPOVER-001 | ADDED | System Tray Icon via TrayIconBuilder |
| REQ-POPOVER-002 | ADDED | Popover window management (toggle, blur-hide, 480x360) |
| REQ-POPOVER-003 | ADDED | Quick Stats panel (hero cost, usage table, sparkline, cache bar) |
| REQ-POPOVER-004 | ADDED | Dashboard window entry (800x600, create/focus) |
| REQ-POPOVER-005 | ADDED | Developer Dark theme (OKLCH Slate + model colors) |
| REQ-POPOVER-006 | ADDED | Frontend routing (/ -> PopoverView, /dashboard -> DashboardPage) |
| REQ-DATA-006 | MODIFIED | AppState extended with tray + multi-window support |

## Completion

- **Tasks**: 24/24 (100%)
- **Design Artifacts**: design-spec.md, interaction-spec.md (full UI scope)
- **Acceptance Criteria**: Not formally verified (status was `tasks`)

## Knowledge Update

The following module documentation may need updating:
- `prospec/ai-knowledge/modules/app-shell/README.md` — tray icon + multi-window
- `prospec/ai-knowledge/modules/commands/README.md` — 2 new IPC commands
- `prospec/ai-knowledge/modules/theme/README.md` — Developer Dark palette
- New module needed: `prospec/ai-knowledge/modules/popover/README.md`
