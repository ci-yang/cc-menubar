# 能力規格：Data Layer

> Rust 資料處理層 — Session JSONL 解析、成本計算、IPC Commands、File Watcher。

## 需求

### REQ-DATA-001：Session JSONL 解析器

**描述：**
實作 streaming JSONL 解析器，從 `~/.claude/projects/*/**.jsonl` 提取所有 assistant messages 的 token usage metadata，作為成本計算的主要資料源。

**驗收條件：**
1. `scan_all_sessions()` 掃描 `~/.claude/projects/` 下所有 `.jsonl` 檔案路徑
2. `parse_session_file(path)` 逐行 streaming 解析，僅提取 `type == "assistant"` 的訊息
3. 從每筆 assistant message 提取：`timestamp`、`sessionId`、`message.model`、`message.usage`（input_tokens, output_tokens, cache_read_input_tokens, cache_creation_input_tokens）
4. **不讀取 `message.content`**（Constitution C2 合規）
5. JSONL 某行格式錯誤時，跳過該行繼續解析（streaming tolerant）
6. `~/.claude/projects/` 不存在時回傳空 Vec，不 panic
7. 使用 `serde(default)` 處理缺失欄位（如 cache_read_input_tokens 為 0）
8. timestamp 支援 ISO 8601 字串與 Unix ms 數字兩種格式（`deserialize_flexible_timestamp`）
9. `SessionRecord` 包含 `uuid: Option<String>` 欄位，用於訊息層級去重
10. `aggregate_usage()` 以 HashSet 追蹤已見 UUID，重複 UUID 的訊息僅計算一次（first-seen wins）
11. 無 UUID 的訊息始終被包含（向後相容）

**優先級：** 高

---

### REQ-DATA-002：成本計算引擎

**描述：**
實作成本計算函式，依 PricingConfig 定價表從每筆 assistant message 的 token usage 計算 USD 成本。

**驗收條件：**
1. `calculate_message_cost(usage, pricing) -> f64` 計算單筆訊息成本
2. 公式：`(input×inputPrice + output×outputPrice + cacheRead×cacheReadPrice + cacheCreation×cacheWritePrice) / 1_000_000`
3. Opus 範例（input=10000, output=50000, cacheRead=1000000, cacheCreation=200000）→ $9.15
4. 未知模型（`get_pricing()` 回傳 None）→ 成本為 $0.00
5. `calculate_daily_costs()` 將 messages 聚合為 per-day 維度，每天按模型拆分
6. `calculate_model_costs()` 將 messages 聚合為 per-model 維度，含佔比百分比
7. 至少 5 個單元測試涵蓋各模型 + edge cases

**優先級：** 高

---

### REQ-DATA-003：IPC 回應型別

**描述：**
定義 6 個 IPC command 的回應 structs，全部 derive `Serialize` 供 Tauri IPC 回傳前端。

**驗收條件：**
1. `QuickStats`：today_tokens, today_cost, today_sessions, today_messages, total_cost
2. `DailyStatsEntry`：date, tokens_by_model (HashMap), total_tokens, total_cost
3. `ModelUsageEntry`：model_name, input_tokens, output_tokens, cache_read_tokens, cache_creation_tokens, cost, percentage
4. `HourHeatmap`：hours (Vec<u64>, 24 元素), peak_hour
5. `SessionOverview`：total_sessions, total_messages, avg_messages_per_session, longest_session_messages
6. `CacheEfficiency`：per-model entries (model, ratio, cache_read_tokens, total_input_tokens)

**優先級：** 高

---

### REQ-DATA-004：Stats-Cache 讀取器（補充資料源）

**描述：**
實作 `read_stats_cache()` 函式，從 `~/.claude/stats-cache.json` 讀取活動統計資料（hourCounts、dailyActivity、session 摘要），作為 Session JSONL 的補充。

**驗收條件：**
1. 檔案存在且格式正確時，回傳 `Ok(StatsCache)`
2. 檔案不存在時，回傳描述性 `Err(String)`
3. JSON 格式錯誤時，回傳包含 serde 錯誤訊息的 `Err`
4. 使用 `dirs::home_dir()` 解析 `~` 路徑

**優先級：** 中

---

### REQ-DATA-005：6 個 Tauri IPC Commands

**描述：**
實作 6 個 `#[tauri::command]` 函式，從 `AppState` 讀取快取的 session 聚合資料並回傳預計算結果。

**驗收條件：**
1. `get_quick_stats` → `Result<QuickStats, String>`（今日 tokens、成本、sessions、messages + 全部總成本）
2. `get_daily_stats(days: u32)` → `Result<Vec<DailyStatsEntry>, String>`（最近 N 天每日成本，按模型拆分）
3. `get_model_usage` → `Result<Vec<ModelUsageEntry>, String>`（各模型 token 用量、成本與佔比）
4. `get_hour_heatmap` → `Result<HourHeatmap, String>`（24 小時活動分佈 + 尖峰時段）
5. `get_session_overview` → `Result<SessionOverview, String>`（session 統計摘要）
6. `get_cache_efficiency` → `Result<Vec<CacheEfficiency>, String>`（各模型 cache read ratio）
7. AppState 無資料時，回傳零值結果而非 error

**優先級：** 高

---

### REQ-DATA-006：AppState 與 Tauri 整合

**描述：**
定義 `AppState`（含解析後的 session 聚合資料 + PricingConfig + 可選 StatsCache），在 Tauri Builder 中註冊 state 與所有 IPC commands。建立 tray icon，主視窗改為 popover 模式，支援動態建立 dashboard 視窗。

**驗收條件：**
1. `AppState` 使用 `Mutex` 保護共享狀態
2. `lib.rs` 的 `run()` 註冊 `.manage()` + `.invoke_handler(generate_handler![...])`
3. 啟動時 `setup()` hook 自動解析所有 session JSONL 填入 AppState
4. Session 解析失敗時 AppState 使用空資料（不 crash）
5. stats-cache.json 讀取失敗時 graceful fallback（stats 部分為 None）
6. Tauri builder 額外註冊 `show_popover`、`open_dashboard` IPC 指令
7. 建立 tray icon，主視窗改為 popover 模式（480x360 無邊框）
8. 支援動態建立 dashboard 視窗（800x600 可調整大小）

**優先級：** 高

**Modified by**: build-menubar-popover (2026-02-20)
**Before**: 6 IPC commands, single window 400x600
**After**: 8 IPC commands, tray icon + popover + dynamic dashboard window

---

### REQ-DATA-007：File Watcher 即時更新

**描述：**
使用 `notify` crate 監聽 `~/.claude/projects/` 及 `~/.claude/stats-cache.json` 變更，重新解析後更新 AppState 並 emit 事件通知前端。

**驗收條件：**
1. 使用 `RecommendedWatcher` 監聯 `~/.claude/` 目錄（含 recursive projects/ 子目錄）
2. 手動 debounce（500ms）過濾重複事件
3. 變更時重新解析 session JSONL → 更新 `AppState` → `app.emit("stats-updated", payload)`
4. watcher 啟動失敗時自動退回 30 秒輪詢機制
5. watcher 線程 panic 不影響主程式

**優先級：** 中

---

## 變更歷程

| 日期 | 變更 | 來源 |
|------|------|------|
| 2026-02-19 | 初次建立 — 新增 7 項需求 + 2 項修改 | build-rust-data-layer |
| 2026-02-19 | REQ-DATA-001 §8 追加 — 彈性 timestamp 反序列化 | 1aa9a90 bug fix |
| 2026-02-20 | REQ-DATA-006 擴充 — tray icon + 多視窗支援 | build-menubar-popover |
| 2026-02-20 | REQ-DATA-001 §9-11 追加 — UUID 去重 + QuotaInfo IPC | fix-pricing-add-quota |
