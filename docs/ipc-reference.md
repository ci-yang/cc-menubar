# IPC 介面參考

本文件列出所有前端（React）與後端（Rust）之間的 IPC 指令和事件。所有 JSON 回應使用 **camelCase** 命名慣例（由 serde 的 `rename_all = "camelCase"` 自動轉換）。

## 指令一覽（Frontend -> Rust）

| 指令 | 輸入 | 輸出 | 說明 |
|------|------|------|------|
| `get_quick_stats` | 無 | `QuickStats` | 今日用量快照與累計總成本 |
| `get_daily_stats` | `{ days: number }` | `DailyStatsEntry[]` | 最近 N 天的每日用量與成本 |
| `get_model_usage` | 無 | `ModelUsageEntry[]` | 各模型 token/成本/百分比，按成本降序 |
| `get_hour_heatmap` | 無 | `HourHeatmap` | 24 小時活動分佈（來自 stats-cache hourCounts） |
| `get_session_overview` | 無 | `SessionOverview` | Session 統計摘要 |
| `get_cache_efficiency` | 無 | `CacheEfficiency[]` | 各模型 cache 命中率 |
| `get_quota_info` | 無 | `QuotaInfo` | OAuth API 配額資訊（需啟用 networking） |
| `get_weekly_heatmap` | 無 | `WeeklyHeatmapEntry[]` | 7 天 x 6 時段活動熱力圖（本地時區） |
| `get_settings` | 無 | `SettingsConfig` | 讀取使用者設定 |
| `save_settings` | `{ config: SettingsConfig }` | `void` | 儲存使用者設定 |
| `open_dashboard` | 無 | `void` | 開啟/聚焦 Dashboard 視窗，隱藏 Popover |

## 指令詳細說明

### get_quick_stats

回傳今日的即時用量統計和所有時間的累計成本。今日的計算使用本地時區日期邊界。

```typescript
const stats = await invoke<QuickStats>("get_quick_stats");
```

當 AppState 無資料時，所有欄位回傳零值。

### get_daily_stats

回傳最近 N 天的每日統計資料，按日期升序排列。

```typescript
const daily = await invoke<DailyStatsEntry[]>("get_daily_stats", { days: 7 });
```

`tokensByModel` 記錄每個模型在該日的 token 消耗量。

### get_model_usage

回傳所有模型的 token 使用量、成本和百分比分佈，按成本降序排列。

```typescript
const models = await invoke<ModelUsageEntry[]>("get_model_usage");
```

`percentage` 為該模型成本佔總成本的百分比（0.0 ~ 100.0），所有模型的 percentage 總和為 100。

### get_hour_heatmap

回傳 24 小時的活動分佈，資料來自 stats-cache.json 的 `hourCounts`。

```typescript
const heatmap = await invoke<HourHeatmap>("get_hour_heatmap");
```

`hours` 陣列固定 24 個元素（index 0 = 午夜，23 = 晚上 11 點）。無 stats-cache 時全部為零。

### get_session_overview

回傳 session 統計摘要。

```typescript
const overview = await invoke<SessionOverview>("get_session_overview");
```

`avgMessagesPerSession` 為所有 session 的平均訊息數。`longestSessionMessages` 為單一 session 最多訊息數。

### get_cache_efficiency

回傳各模型的 cache 讀取效率比率，按比率降序排列。

```typescript
const efficiency = await invoke<CacheEfficiency[]>("get_cache_efficiency");
```

`ratio` = `cacheReadTokens / totalInputTokens`（0.0 ~ 1.0）。其中 `totalInputTokens` = `inputTokens + cacheReadTokens + cacheCreationTokens`。

### get_quota_info

回傳訂閱配額使用狀態。當 `networkingEnabled = true` 時嘗試從 OAuth API 取得即時配額；否則回傳離線狀態。

```typescript
const quota = await invoke<QuotaInfo>("get_quota_info");
```

`available = false` 表示配額資料不可用（networking 關閉或無 API token）。

### get_weekly_heatmap

回傳 7 天 x 6 個 4 小時時段的活動熱力圖資料，使用本地時區。

```typescript
const heatmap = await invoke<WeeklyHeatmapEntry[]>("get_weekly_heatmap");
```

`day`: 0 = 週一 ~ 6 = 週日。`block`: 0 = 00:00-04:00 ~ 5 = 20:00-24:00。

### get_settings / save_settings

讀取和儲存使用者設定。設定檔路徑為 `app_data_dir/config.json`。

```typescript
const settings = await invoke<SettingsConfig>("get_settings");
await invoke("save_settings", { config: newSettings });
```

檔案不存在時回傳預設值（`plan: "pro"`, `startDate: null`, `networkingEnabled: false`）。

### open_dashboard

開啟或聚焦 Dashboard 視窗（800x600, 可調整大小），同時隱藏 Popover 面板，並將 Activation Policy 切換為 Regular（在 Dock 顯示圖示）。

```typescript
await invoke("open_dashboard");
```

## 事件（Rust -> Frontend）

### stats-updated

```typescript
// Rust 端觸發
app.emit("stats-updated", ());
```

當 `.jsonl` 或 `stats-cache.json` 檔案發生變更，File Watcher 完成重新解析後觸發。

**前端處理**：`useStatsUpdated` hook 監聽此事件，收到後使所有 TanStack Query 查詢失效，觸發自動重新取得資料：

```typescript
import { useStatsUpdated } from "@/hooks/useStatsUpdated";

// 在 App 或 Page 元件中使用
useStatsUpdated();
```

被失效的查詢鍵：
- `quickStats`
- `dailyStats`
- `cacheEfficiency`
- `quotaInfo`
- `modelUsage`
- `weeklyHeatmap`
- `sessionOverview`

## TypeScript 型別定義

以下型別定義對應 Rust 端的 `src-tauri/src/models/responses.rs`，前端定義位於 `src/types/stats.ts` 和 `src/types/dashboard.ts`：

```typescript
/** 今日用量快照 */
interface QuickStats {
  todayTokens: number;
  todayCost: number;
  todaySessions: number;
  todayMessages: number;
  totalCost: number;
}

/** 每日統計條目 */
interface DailyStatsEntry {
  date: string;                          // "YYYY-MM-DD"
  tokensByModel: Record<string, number>; // 模型 -> token 數
  totalTokens: number;
  totalCost: number;
}

/** 模型用量條目 */
interface ModelUsageEntry {
  modelName: string;
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
  cacheCreationTokens: number;
  cost: number;
  percentage: number;     // 0.0 ~ 100.0
}

/** 24 小時活動分佈 */
interface HourHeatmap {
  hours: number[];        // 24 個元素
  peakHour: number;       // 0 ~ 23
}

/** Session 統計摘要 */
interface SessionOverview {
  totalSessions: number;
  totalMessages: number;
  avgMessagesPerSession: number;
  longestSessionMessages: number;
}

/** Cache 效率 */
interface CacheEfficiency {
  model: string;
  ratio: number;          // 0.0 ~ 1.0
  cacheReadTokens: number;
  totalInputTokens: number;
}

/** 配額資訊 */
interface QuotaInfo {
  available: boolean;
  quotas: QuotaSlot[];
}

interface QuotaSlot {
  label: string;          // "Requests/min", "Input Tokens/min", ...
  pct: number;            // 0.0 ~ 100.0
  reset: string;          // "45s", "2m 30s", ...
}

/** 週間熱力圖條目 */
interface WeeklyHeatmapEntry {
  day: number;            // 0=Mon ~ 6=Sun
  block: number;          // 0=00:00-04:00 ~ 5=20:00-24:00
  sessions: number;
  tokens: number;
}

/** 使用者設定 */
interface SettingsConfig {
  plan: "max" | "pro" | "api";
  startDate: string | null;     // "YYYY-MM-DD" or null
  networkingEnabled: boolean;
}
```

## 相關文件

- [架構概覽](./architecture.md) -- 系統整體架構
- [資料流](./data-flow.md) -- 啟動流程與資料更新機制
