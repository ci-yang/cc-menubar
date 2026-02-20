# 能力規格：Quota Display

> 訂閱配額顯示 — 配額資料模型、IPC 指令、Popover UI 元件。

## 概述

**狀態**: Active
**最後更新**: 2026-02-20
**模組**: models, commands, popover

## 需求

### REQ-QUOTA-001：配額資料模型

**描述：**
定義 `QuotaInfo` 回應結構用於訂閱配額百分比，包含 session 使用量、每週全模型使用量、每週 Sonnet 專用使用量及其各自的重置時間。

**驗收條件：**
1. `QuotaInfo` struct 包含欄位：available (bool)、session_pct (f64)、session_reset (String)、week_all_pct (f64)、week_all_reset (String)、week_sonnet_pct (f64)、week_sonnet_reset (String)
2. derive `Serialize + Clone`，`rename_all = "camelCase"`
3. 配額資料不可用時，`available` 為 `false`，百分比欄位為 0.0
4. TypeScript `QuotaInfo` 介面與 Rust struct 同步

**優先級：** 中

---

### REQ-QUOTA-002：配額 IPC 指令

**描述：**
新增 `get_quota_info` Tauri IPC 指令，從本地來源回傳訂閱配額百分比。

**驗收條件：**
1. `get_quota_info` 回傳 `Result<QuotaInfo, String>`
2. 資料來源不可用時，回傳 `QuotaInfo { available: false, ... }`（非錯誤）
3. 優雅降級：應用程式在無配額資料時正常運作
4. Vertex AI 環境無本地配額檔案，回傳 unavailable
5. TanStack Query hook `useQuotaInfo()` 包裝 IPC 呼叫（staleTime: 30s, retry: 2）

**優先級：** 中

---

### REQ-QUOTA-003：配額顯示 UI

**描述：**
在 PopoverView 中新增 `QuotaSection` 元件，顯示 3 個進度條用於訂閱配額使用量，高使用量時帶警告色彩。

**驗收條件：**
1. 三個進度條：session %、每週全模型 %、每週 Sonnet 專用 %
2. 每個進度條顯示百分比標籤與重置時間（title tooltip）
3. 進度條色彩：<80% → bg-chart-1（綠）、80-95% → bg-warning（琥珀）、>95% → bg-destructive（紅）
4. `available: false` 時顯示「Quota unavailable」回退文字
5. QuotaSection 放置在 PopoverView 中 UsageTable 與 SparklineRow 之間
6. LoadingState 包含 skeleton quota section
7. 百分比超過 100% 時，進度條寬度 clamp 在 100%，文字顯示實際值

**優先級：** 中

---

## 邊界情況

- **Vertex AI 用戶**: 無本地配額檔案，顯示 "Quota unavailable"（預期行為）
- **不同 Max 方案**: 百分比由伺服器回報，不受方案層級影響
- **配額 100%+**: 進度條 clamp，文字顯示真實值（如 "120%"）

## 成功標準

- **SC-001**: 配額可用時，3 個進度條正確顯示
- **SC-002**: 配額不可用時，優雅顯示回退訊息
- **SC-003**: 色彩閾值在 0%、42%、80%、96% 各正確顯示

## 變更歷程

| 日期 | 變更 | 來源 |
|------|------|------|
| 2026-02-20 | 初次建立 — 新增 3 項配額相關需求 | fix-pricing-add-quota |
