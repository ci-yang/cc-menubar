# Summary: fix-pricing-add-quota

> Archived: 2026-02-20
> Status: completed (17/17 tasks, Grade S)
> Duration: 2026-02-20 (single day)

## Overview

Fixed critical Opus pricing error (3x overcharge) and added subscription quota display to the menubar popover. Also introduced UUID-based message deduplication to reduce token overcounting.

## User Stories Delivered

| ID | Title | Priority | Status |
|----|-------|----------|--------|
| US-1 | Accurate cost calculation | P1 | Delivered |
| US-2 | Accurate token counting | P1 | Partial — UUID dedup reduced 1.87x→1.73x; recursive scanning fix deferred to fix-token-double-counting |
| US-3 | Subscription quota percentage display | P2 | Delivered (UI complete, data returns unavailable for Vertex AI) |
| US-4 | Quota data source integration | P2 | Delivered (stub — Vertex AI has no local quota files) |

## Requirements Addressed

### MODIFIED

- **REQ-SCAFFOLD-005**: Opus pricing corrected from $15/$75 to $5/$25 per 1M tokens
- **REQ-DATA-001**: SessionRecord gained `uuid` field; `aggregate_usage()` deduplicates by UUID

### ADDED

- **REQ-QUOTA-001**: QuotaInfo response struct (7 fields, camelCase serialization)
- **REQ-QUOTA-002**: `get_quota_info` IPC command with graceful degradation
- **REQ-QUOTA-003**: QuotaSection UI with 3 progress bars, threshold colors, loading skeleton

## Key Files Changed

| File | Change Type | Description |
|------|-------------|-------------|
| `src-tauri/src/models/pricing.rs` | Modified | Opus pricing constants corrected |
| `src-tauri/src/models/session.rs` | Modified | Added uuid field to SessionRecord |
| `src-tauri/src/models/responses.rs` | Modified | Added QuotaInfo struct |
| `src-tauri/src/commands/session_parser.rs` | Modified | UUID extraction + HashSet dedup in aggregate_usage() |
| `src-tauri/src/commands/cost.rs` | Modified | Updated test values + ccusage reference tests |
| `src-tauri/src/commands/ipc.rs` | Modified | Added get_quota_info command |
| `src-tauri/src/commands/quota.rs` | Added | Quota reader (returns unavailable for Vertex AI) |
| `src/types/stats.ts` | Modified | Added QuotaInfo TypeScript interface |
| `src/hooks/useQuotaInfo.ts` | Added | TanStack Query hook for quota data |
| `src/components/popover/QuotaBarRow.tsx` | Added | Progress bar with threshold colors |
| `src/components/popover/QuotaSection.tsx` | Added | QUOTA section with 3 bars |
| `src/components/popover/QuotaUnavailable.tsx` | Added | Fallback message component |
| `src/components/popover/LoadingState.tsx` | Modified | Added skeleton quota section |
| `src/pages/PopoverView.tsx` | Modified | Integrated quota components |
| `src/index.css` | Modified | Added warning/destructive color tokens |

## Test Coverage

- **Rust**: 82 tests passing (was 69 before this change)
- **React**: 49 tests passing (was 36 before this change)
- **Total**: 131 tests, all passing

## Design Artifacts

- `design-spec.md` — Visual specifications for QuotaSection, QuotaBarRow, QuotaUnavailable, Skeleton
- `interaction-spec.md` — Interaction flows for quota states and transitions
- `design/node-mapping.md` — Pencil MCP node IDs for design-to-code reference

## Commits

| Hash | Message |
|------|---------|
| a172423 | fix: correct Opus pricing and add UUID-based message deduplication |
| 374d1bd | feat: add quota info data model and IPC command |
| 6480ec4 | feat: add quota UI infrastructure and theme colors |
| 03b7d43 | feat: add quota display components with threshold colors |
| ea90d80 | feat: integrate quota section into PopoverView with tests |

## Verification

- **Grade**: A → S (after atomic commits restructure)
- **Dimensions**: 5+1 all PASS (1 initial WARN on P7 resolved)
- **Deployment**: Ready to deploy

## Known Limitations

1. **Token overcounting (~1.73x)**: UUID dedup only handles message-level duplicates. Recursive sub-agent scanning still causes aggregation-level double-counting. Deferred to `fix-token-double-counting` story.
2. **Quota unavailable for Vertex AI**: No local quota files exist for Vertex AI users. Quota display requires either Anthropic direct API or opt-in network access (C1 constraint).
3. **sonnet-4-6 model**: New model ID appeared in ccusage output. Current fuzzy matcher handles it via "sonnet" keyword, but explicit pricing entry may be needed if rates differ.

## Follow-up Stories

- `fix-token-double-counting` — Fix recursive scanning, align tokens with ccusage within 5%
