# 歸檔摘要：build-rust-data-layer

## 概述

建立 cc-menubar 的完整 Rust 資料處理層。以 Session JSONL 檔案（`~/.claude/projects/*/**.jsonl`）為主要資料源，實作 per-message 粒度的 token 用量解析與精確成本計算（精確度等同 ccusage），搭配 stats-cache.json 的活動統計補充。提供 6 個 Tauri IPC commands 供前端呼叫，以及 file watcher 即時更新機制。

## 變更中繼資料

| 欄位 | 值 |
|------|-----|
| **名稱** | build-rust-data-layer |
| **建立日期** | 2026-02-17 |
| **歸檔日期** | 2026-02-19 |
| **驗證等級** | S（優秀） |
| **任務完成率** | 28/28（100%） |

## 使用者故事

- **US-1**：從 Session JSONL 檔案解析每筆 API 呼叫的 token 用量並計算精確成本
- **US-2**：提供 6 個預計算的 Tauri IPC Commands 供前端直接使用
- **US-3**：File watcher 即時監聽變更並自動更新統計

## 交付需求

| 需求 ID | 描述 | 優先級 |
|---------|------|--------|
| REQ-DATA-001 | Session JSONL 解析器（streaming 逐行解析 assistant messages） | 高 |
| REQ-DATA-002 | 成本計算引擎（依 PricingConfig 從 token usage 計算 USD 成本） | 高 |
| REQ-DATA-003 | IPC 回應型別（6 個 Serialize + Clone structs） | 高 |
| REQ-DATA-004 | Stats-Cache 讀取器（補充 hourCounts / dailyActivity） | 中 |
| REQ-DATA-005 | 6 個 Tauri IPC Commands（get_quick_stats 等） | 高 |
| REQ-DATA-006 | AppState 與 Tauri 整合（Mutex 保護 + setup hook） | 高 |
| REQ-DATA-007 | File Watcher 即時更新（debounce 500ms + polling 30s fallback） | 中 |
| MOD-DATA-001 | lib.rs 重構（AppState + invoke_handler + setup hook） | — |
| MOD-DATA-002 | models/mod.rs 擴充（新增 session + responses 模組） | — |

## 變更檔案

### 新增

| 檔案 | 用途 |
|------|------|
| `src-tauri/src/models/session.rs` | SessionRecord + AssistantMessage + TokenUsage + 彈性 timestamp 反序列化（支援 ISO 8601 + Unix ms） |
| `src-tauri/src/models/responses.rs` | 6 個 IPC 回應 structs：QuickStats、DailyStatsEntry、ModelUsageEntry、HourHeatmap、SessionOverview、CacheEfficiency |
| `src-tauri/src/commands/session_parser.rs` | scan_all_sessions() + parse_session_file() + aggregate_usage() |
| `src-tauri/src/commands/cost.rs` | calculate_message_cost() + calculate_daily_costs() + calculate_model_costs() |
| `src-tauri/src/commands/stats.rs` | read_stats_cache() + read_stats_cache_from() |
| `src-tauri/src/commands/ipc.rs` | 6 個 #[tauri::command] 函式 + 整合測試 |
| `src-tauri/src/commands/mod.rs` | AppState struct（Mutex<SessionAggregates + PricingConfig + Option<StatsCache>>）+ Default impl |
| `src-tauri/src/watcher.rs` | start_watcher() + RecommendedWatcher + 手動 debounce + polling fallback |

### 修改

| 檔案 | 變更內容 |
|------|----------|
| `src-tauri/src/lib.rs` | 重構為 AppState management + invoke_handler + setup() hook |
| `src-tauri/src/models/mod.rs` | 新增 `pub mod session` + `pub mod responses` |
| `src-tauri/Cargo.toml` | 新增 serde_json + tempfile（dev-dependency） |
| `src-tauri/Cargo.lock` | 對應依賴更新 |

## 測試摘要

| 類別 | 數量 | 狀態 |
|------|------|------|
| models/session.rs — 反序列化 + 彈性 timestamp | 8 | 全部通過 |
| models/responses.rs — 序列化 camelCase 驗證 | 6 | 全部通過 |
| commands/session_parser.rs — 掃描 + 解析 + 聚合 | 6 | 全部通過 |
| commands/cost.rs — 成本計算精確值 | 8 | 全部通過 |
| commands/stats.rs — stats-cache 讀取 | 4 | 全部通過 |
| commands/ipc.rs — IPC 指令整合測試 | 15 | 全部通過 |
| watcher.rs — debounce + 事件篩選 | 6 | 全部通過 |
| models/stats.rs + pricing.rs（S1 既有） | 12 | 全部通過 |
| Rust lint（clippy） | — | 零警告 |
| Rust 格式化（fmt） | — | 零差異 |
| 前端建置（pnpm build:fe） | — | 通過 |
| **合計** | **65** | **全部通過** |

## Commit 記錄

| Hash | 訊息 |
|------|------|
| `f191039` | feat: add session JSONL and IPC response type definitions |
| `f2f9c90` | feat: add session parser, cost calculator, and stats reader modules |
| `eb2c840` | chore: add tempfile dev-dependency and register commands module |
| `90fa90e` | feat: add six IPC commands and AppState for Tauri data layer |
| `1e2f7b7` | feat: integrate AppState, IPC commands, and setup hook in Tauri builder |
| `deb7406` | feat: add file watcher with debounce and polling fallback |
| `93c26b1` | test: add IPC commands integration tests for all six endpoints |
| `1aa9a90` | fix: support ISO 8601 string timestamps in session JSONL parser |

## Constitution 合規

7 項原則和 7 項約束全部驗證通過。原則平均分：5.0/5。

## 備註

- 實際資料驗證：1,763 個 JSONL 檔案 → 55,427 筆 assistant messages → 368 個 sessions → 5 個模型
- 開發過程中發現並修復 timestamp 格式 bug：實際 JSONL 使用 ISO 8601 字串而非 Unix ms 數字，新增 `deserialize_flexible_timestamp` 自訂反序列化器同時支援兩種格式
- AI Knowledge 模組尚未更新（新增模組：commands、watcher；修改模組：models、app-shell）
- 前端目前僅顯示 `<h1>cc-menubar</h1>` 佔位元件，資料呈現在 S3 實作
