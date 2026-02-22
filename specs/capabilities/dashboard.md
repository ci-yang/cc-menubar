# dashboard — 能力規格

## 概述

Dashboard 能力，提供完整的資料視覺化儀表板，包含四分頁導航（Overview / Activity / Quota / Settings）、token 趨勢圖表、活動熱力圖、訂閱 ROI 追蹤、以及偏好設定管理。

**狀態**: 啟用中
**最後更新**: 2026-02-22
**模組**: commands, models, popover, app-shell, theme

## 需求

### REQ-DASHBOARD-001：四分頁 Dashboard 佈局

DashboardLayout 元件提供 Overview / Activity / Quota / Settings 四分頁導航，使用 shadcn Tabs。僅渲染活躍分頁內容以優化效能。

**情境：**

- 當 Dashboard 開啟時，預設顯示 Overview 分頁
- 當使用者切換分頁時，以 crossfade 轉場渲染正確內容（200ms）
- 當分頁指示器移動時，滑動至活躍分頁位置
- 當視窗寬度變化時，佈局具備響應式：compact（640px）與 standard（900px+）

**新增於**: build-dashboard-charts (2026-02-22)

---

### REQ-DASHBOARD-002：Overview 分頁 Widgets

Overview 分頁包含 QuickStatsRow（KPI 卡片列）、TokenTrend（堆疊面積圖）、ModelDistribution（圓環圖 + 表格）、CostTracker（折線圖 + KPI 卡片）。所有資料來自既有 IPC commands。

**情境：**

- 當渲染 TokenTrend 時，顯示堆疊面積圖，各模型著色（Opus 紫、Sonnet 藍、Haiku 綠）
- 當使用者切換範圍時，支援 7d / 30d / All 範圍切換，客戶端篩選
- 當渲染 ModelDistribution 時，顯示 donut chart 含 hover 展開及對應資料表格（含 Total 列）
- 當渲染 CostTracker 時，顯示每日成本折線圖 + 累計/日均/月預估 KPI
- 當渲染圖表時，使用 shadcn ChartContainer + ChartTooltip 統一主題化

**新增於**: build-dashboard-charts (2026-02-22)

---

### REQ-DASHBOARD-003：Activity 分頁 Widgets

Activity 分頁包含 WeeklyActivityHeatmap（7×6 CSS grid）、DailyTrend（長條圖）、CacheEfficiency（各模型進度條）、SessionStats（KPI 卡片）。

**情境：**

- 當渲染 WeeklyActivityHeatmap 時，渲染 7 天 × 6 區塊矩陣，格子以色階著色
- 當使用者 hover 熱力圖格子時，顯示 tooltip（星期、時段、session 數、token 用量）
- 當渲染 DailyTrend 時，以長條圖顯示過去 7 天資料
- 當渲染 CacheEfficiency 時，以各模型色彩顯示進度條
- 當渲染 SessionStats 時，以 2×2 格局顯示 4 個 KPI

**新增於**: build-dashboard-charts (2026-02-22)

---

### REQ-DASHBOARD-004：Quota 分頁 Widgets

Quota 分頁包含 MaxValueGauge（SVG 半圓弧燃料表顯示訂閱 ROI）和 QuotaDashboard（環形圖含倒數計時器）。支援狀態：Loaded、NotConfigured、Offline、Unavailable。

**情境：**

- 當渲染 MaxValueGauge 時，顯示半圓弧，指針位置 = (月 API 等值 / 訂閱費) 比率
- 當顯示燃料表色階時，紅色（<100%）、黃色（100-150%）、綠色（>150%），含狀態文字
- 當渲染 QuotaDashboard 時，以環形圖顯示 session 與週配額，順時針填充
- 當顯示倒數時，以「Xd Xh Xm」格式顯示距下次重置時間
- 當未設定訂閱方案時，顯示導向 Settings 分頁的 CTA
- 當配額超過 70% 時，環形色彩變為 `--quota-warn`
- 當配額超過 90% 時，環形色彩變為 destructive 並啟動脈動動畫

**新增於**: build-dashboard-charts (2026-02-22)

---

### REQ-DASHBOARD-005：Settings 分頁

Settings 分頁提供訂閱方案選擇、聯網開關、唯讀定價表。設定透過 Rust IPC 持久化至本地設定檔。

**情境：**

- 當渲染訂閱區塊時，顯示 MAX（$200）/ Pro（$20）/ API radio buttons + 帳單起始日期選擇器
- 當使用者切換聯網開關時，on/off switch 控制 Quota API 存取（符合 C1 Local-First）
- 當啟用聯網時，OAuth token 自動從 Claude Code Keychain 偵測（無需手動輸入 API key）
- 當渲染定價表時，唯讀顯示目前各模型定價費率
- 當使用者變更設定時，自動儲存至 app_data_dir/config.json

**新增於**: build-dashboard-charts (2026-02-22)

---

### REQ-COMMANDS-008：週熱力圖 IPC Command

新增 Rust IPC command `get_weekly_heatmap`，將 session 資料聚合為 7 天 × 6 區塊矩陣（Mon-Sun × 4 小時時段）。

**情境：**

- 當呼叫 get_weekly_heatmap 時，回傳 Vec<WeeklyHeatmapEntry>，包含 day (0-6)、block (0-5)、sessions、tokens
- 當推導星期幾時，使用 session 時間戳的本地時區
- 當分配時段區塊時，對應 0-4h、4-8h、8-12h、12-16h、16-20h、20-24h
- 當無 session 資料時，回傳空 Vec

**新增於**: build-dashboard-charts (2026-02-22)

---

### REQ-COMMANDS-009：設定持久化 IPC Commands

新增 Rust IPC commands `get_settings` 與 `save_settings`，將使用者偏好持久化至本地 JSON 設定檔。

**情境：**

- 當呼叫 get_settings 時，回傳 SettingsConfig，包含方案類型（PlanType enum）、起始日期、聯網旗標
- 當呼叫 save_settings 時，持久化至 app_data_dir 中的 config.json
- 當設定檔不存在時，回傳預設值（Pro plan, no start date, networking off）
- 當檔案 I/O 錯誤時，回傳優雅的錯誤回應，不可 panic

**新增於**: build-dashboard-charts (2026-02-22)

---

## 邊界情況

- 無 session 資料：Overview/Activity 顯示空狀態，Quota 根據設定狀態顯示 NotConfigured/Unavailable
- OAuth token 不存在：Quota tab 顯示 Unavailable 狀態，Settings networking toggle 提示
- 設定檔損毀：回退至預設值
- 長時間未活動：圖表顯示最後已知資料，sparkline 可能為平線

## 成功標準

- **SC-001**：22/22 任務全部完成
- **SC-002**：112 Rust + 73 Vitest 測試全部通過
- **SC-003**：所有 4 個分頁渲染正確且具響應式
- **SC-004**：Quota tab 正確處理 4 種狀態（Loaded/NotConfigured/Offline/Unavailable）

## 變更歷史

| 日期 | 變更 | 影響 | REQs |
|------|------|------|------|
| 2026-02-22 | build-dashboard-charts | 完整 Dashboard 視覺化：4 分頁、13 個 React 元件、3 個新 IPC commands、OAuth quota、設定持久化 | REQ-DASHBOARD-001~005, REQ-COMMANDS-008~009 |
