# 測試指南

## 測試框架

| 層級 | 框架 | 環境 | 說明 |
|------|------|------|------|
| **Rust 後端** | `cargo test` | 原生 | 單元測試與整合測試 |
| **React 前端** | Vitest + React Testing Library | jsdom | 元件測試與工具函式測試 |

## 執行測試

### Rust 測試

```bash
# 執行所有 Rust 測試
cd src-tauri && cargo test

# 執行特定模組的測試
cd src-tauri && cargo test --lib commands::ipc
cd src-tauri && cargo test --lib commands::cost
cd src-tauri && cargo test --lib commands::session_parser
cd src-tauri && cargo test --lib models::pricing
```

### React 測試

```bash
# 執行所有前端測試
pnpm test

# 監看模式
pnpm test -- --watch
```

## 測試涵蓋範圍

### Rust 端（112+ 測試）

| 模組 | 測試檔案 | 涵蓋內容 |
|------|---------|---------|
| `models/stats` | `models/stats.rs` | StatsCache 反序列化、彈性時間戳記解析 |
| `models/pricing` | `models/pricing.rs` | 定價設定、模糊匹配、大小寫不敏感 |
| `models/responses` | `models/responses.rs` | camelCase 序列化、PlanType 列舉、SettingsConfig roundtrip |
| `models/session` | `models/session.rs` | SessionRecord 反序列化、TokenUsage 預設值 |
| `commands/ipc` | `commands/ipc.rs` | QuickStats/DailyStats/ModelUsage/HourHeatmap/SessionOverview/CacheEfficiency/WeeklyHeatmap 計算邏輯、Settings CRUD |
| `commands/cost` | `commands/cost.rs` | 訊息成本計算、每日成本聚合、模型成本百分比、ccusage 交叉驗證 |
| `commands/session_parser` | `commands/session_parser.rs` | JSONL 掃描、解析、去重、subagents 排除、跨專案去重 |
| `commands/quota` | `commands/quota.rs` | 離線配額回傳 |
| `watcher` | `watcher.rs` | 事件相關性判斷、debounce 邏輯 |
| `lib` | `lib.rs` | Popover 位置計算 |

### React 端（73+ 測試）

| 元件/模組 | 測試檔案 | 涵蓋內容 |
|-----------|---------|---------|
| `PopoverView` | `pages/PopoverView.test.tsx` | 頁面渲染、loading/error 狀態 |
| `PopoverHeader` | `components/popover/PopoverHeader.test.tsx` | 標題顯示、Dashboard 按鈕 |
| `HeroCost` | `components/popover/HeroCost.test.tsx` | 成本數字格式化 |
| `UsageTable` | `components/popover/UsageTable.test.tsx` | 模型用量表格 |
| `PopoverFooter` | `components/popover/PopoverFooter.test.tsx` | 頁尾資訊 |
| `SparklineRow` | `components/popover/SparklineRow.test.tsx` | 迷你圖列 |
| `QuotaBarRow` | `components/popover/QuotaBarRow.test.tsx` | 配額進度條 |
| `QuotaUnavailable` | `components/popover/QuotaUnavailable.test.tsx` | 配額不可用狀態 |
| `QuotaSection` | `components/popover/QuotaSection.test.tsx` | 配額區塊整合 |
| Dashboard 元件 | `components/dashboard/OverviewWidgets.test.tsx` | Dashboard 概覽元件 |
| Dashboard 元件 | `components/dashboard/ActivityQuotaSettings.test.tsx` | 活動/配額/設定頁面 |
| `format` | `lib/format.test.ts` | 數字/成本/token 格式化工具函式 |

## 測試設定

### React 測試環境（src/test/setup.ts）

測試設定檔提供以下 mock：

```typescript
// ResizeObserver mock（Recharts ResponsiveContainer 在 jsdom 中需要）
class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}
global.ResizeObserver = ResizeObserverMock;

// Tauri IPC mock
vi.mock("@tauri-apps/api/core", () => ({
  invoke: vi.fn(),
}));

// Tauri Event mock
vi.mock("@tauri-apps/api/event", () => ({
  listen: vi.fn(() => Promise.resolve(() => {})),
}));
```

測試中可透過 `vi.mocked(invoke).mockResolvedValue(...)` 模擬 IPC 回應。

### Rust 測試 Fixtures

測試用 JSON 資料位於 `src-tauri/tests/fixtures/stats-cache.json`，模擬真實的 stats-cache.json 結構。

部分整合測試使用 `tempfile::TempDir` 建立臨時目錄結構和 JSONL 檔案。

## TDD 工作流程

本專案遵循嚴格的 TDD 循環：

```
1. Red    -- 寫一個會失敗的測試
2.        -- 確認測試確實失敗
3. Green  -- 寫最小實作讓測試通過
4.        -- 確認測試通過
5. Refactor -- 重構程式碼
6.        -- 確認測試仍通過
7. Commit -- 原子提交（測試 + 實作可同一 commit）
```

## 程式碼品質指令

在完成任務或提交程式碼前，必須執行以下品質檢查：

| 改動範圍 | 指令 | 說明 | 失敗處理 |
|----------|------|------|---------|
| Rust (`src-tauri/`) | `cd src-tauri && cargo test` | 執行所有 Rust 測試 | 修復後重跑 |
| Rust (`src-tauri/`) | `cd src-tauri && cargo clippy` | Rust lint 檢查 | 修復警告 |
| Rust (`src-tauri/`) | `cd src-tauri && cargo fmt --check` | Rust 格式檢查 | 執行 `cargo fmt` |
| React/TS (`src/`) | `pnpm test` | 執行所有 Vitest 測試 | 修復後重跑 |
| React/TS (`src/`) | `pnpm build:fe` | TypeScript 型別檢查 + 建置 | 修復 type errors |

**規則：任何實作任務標記完成前，必須執行對應測試並全部通過。測試失敗 = 任務未完成。**

## 相關文件

- [架構概覽](./architecture.md) -- 系統整體架構
- [IPC 介面參考](./ipc-reference.md) -- 前後端通訊介面（測試時需 mock）
