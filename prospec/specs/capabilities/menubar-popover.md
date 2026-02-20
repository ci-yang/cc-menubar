# menubar-popover — Capability Spec

## Overview

Menubar popover UI capability — system tray icon, popover window management, Quick Stats panel, Dashboard window entry, theme system, and frontend routing. Provides the core user experience of "click menubar icon, see today's usage at a glance."

**Status**: Active
**Last Updated**: 2026-02-20
**Modules**: app-shell, commands, theme, popover

## Requirements

### ADDED in build-menubar-popover (2026-02-20)

### REQ-POPOVER-001: System Tray Icon

Uses Tauri 2 `tray::TrayIconBuilder` to create a macOS system tray icon in the Menubar, serving as the entry point for the popover window.

**Scenarios:**

- WHEN the app starts, THEN a CC Menubar icon appears in the macOS Menubar
- WHEN tray icon image fails to load, THEN Tauri default icon is used as fallback
- WHEN hovering over tray icon, THEN tooltip shows "CC Menubar"

**Added by**: build-menubar-popover (2026-02-20)

---

### REQ-POPOVER-002: Popover Window Management

Creates a 480x360 borderless, always-on-top, skip-taskbar popover window with tray icon toggle and blur-to-hide behavior.

**Scenarios:**

- WHEN clicking the tray icon, THEN popover toggles visible/hidden
- WHEN popover is open and user clicks elsewhere (blur), THEN popover auto-hides
- WHEN popover opens, THEN it appears within 500ms

**Added by**: build-menubar-popover (2026-02-20)

---

### REQ-POPOVER-003: Quick Stats Mini-Panel

Popover displays today's cost (hero), Today/Week/Period usage table, 7-day sparkline, and cache hit ratio via TanStack Query hooks calling existing IPC commands.

**Scenarios:**

- WHEN popover opens, THEN shows today's cost ($X.XX), tokens (K/M formatted), sessions count
- WHEN 7-day data available, THEN shows sparkline trend chart (Recharts LineChart, no axes)
- WHEN cache data available, THEN shows progress bar + percentage
- WHEN no data exists, THEN shows "No usage data yet" guidance
- WHEN `stats-updated` event fires, THEN numbers auto-update

**Added by**: build-menubar-popover (2026-02-20)

---

### REQ-POPOVER-004: Dashboard Window Entry

Popover footer provides "Open Dashboard" button that opens or focuses an 800x600 resizable Dashboard window and auto-hides the popover.

**Scenarios:**

- WHEN clicking "Open Dashboard" button, THEN opens 800x600 Dashboard window
- WHEN Dashboard window already open, THEN brings it to front and focuses
- WHEN Dashboard opens, THEN popover auto-hides

**Added by**: build-menubar-popover (2026-02-20)

---

### REQ-POPOVER-005: Developer Dark Theme

Updates OKLCH theme tokens to Developer Dark (Slate color system) with light/dark dual themes and model-specific colors (Opus purple, Sonnet blue, Haiku green).

**Scenarios:**

- WHEN app loads, THEN CSS variables match design-spec.md Hex values
- WHEN macOS dark mode toggles, THEN UI theme follows system setting
- WHEN displaying model-specific data, THEN uses correct model colors

**Added by**: build-menubar-popover (2026-02-20)

---

### REQ-POPOVER-006: Frontend Routing

Configures React Router with `/` mapping to PopoverView and `/dashboard` mapping to DashboardPage.

**Scenarios:**

- WHEN popover window loads, THEN renders PopoverView at `/`
- WHEN dashboard window loads, THEN renders DashboardPage at `/dashboard`
- WHEN route changes, THEN no full page reload

**Added by**: build-menubar-popover (2026-02-20)

---

## Edge Cases

- **Tray icon image missing**: Falls back to Tauri default icon
- **Popover position off-screen**: Multi-monitor support ensures popover appears on correct screen
- **All values zero** (new user): Shows $0.00, 0 tokens, 0 sessions (no error)
- **macOS dark mode mid-session**: UI theme follows system in real-time

## Success Criteria

- **SC-001**: Popover opens in < 500ms
- **SC-002**: User sees today's cost within 3 seconds of clicking tray icon
- **SC-003**: Blur-hide works without residual popover
- **SC-004**: Dashboard window creates/focuses without duplication

## Change History

| Date | Change | Impact | REQs |
|------|--------|--------|------|
| 2026-02-20 | build-menubar-popover | Initial creation — 6 requirements | REQ-POPOVER-001 ~ 006 |
