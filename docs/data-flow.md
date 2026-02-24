# 資料流

## 啟動流程

應用程式啟動時依序執行以下步驟：

```
1. Tauri app 啟動
   |
2. 設定 Activation Policy = Accessory（隱藏 Dock 圖示）
   |
3. 初始化 NSPanel（將 main WebviewWindow 轉換為 NSPanel）
   |
4. 解析所有 Session JSONL
   |  scan_all_sessions()
   |    -> 掃描 ~/.claude/projects/**/*.jsonl
   |    -> 跳過 subagents/ 目錄
   |
   |  parse_all_sessions()
   |    -> BufReader 逐行讀取
   |    -> 只取 type="assistant" 的記錄
   |    -> 過濾 model="<synthetic>" 的記錄
   |    -> 擷取 messageId:requestId 作為去重鍵
   |
   |  aggregate_usage()
   |    -> HashSet 去重（messageId:requestId 複合鍵）
   |    -> 聚合至 SessionAggregates:
   |       - messages（去重後的完整訊息列表）
   |       - daily（日期 -> 模型 -> TokenUsage）
   |       - by_model（模型 -> TokenUsage）
   |       - session_counts（session_id -> 訊息數）
   |
5. 讀取 stats-cache.json（~12KB，包含 hourCounts 等）
   |
6. 建立 Tray Icon + 點擊事件處理器
   |
7. 啟動 File Watcher（背景執行緒）
   |  -> 優先使用原生 watcher（notify 8.x）
   |  -> 失敗時降級為 30 秒輪詢
   |  -> 500ms 去抖（debounce）
   |  -> 僅監聽 .jsonl 和 stats-cache.json 的變更
   |
[啟動完成，等待使用者互動]
```

## React 資料流

前端使用 TanStack Query 管理所有 IPC 資料的快取與更新：

```
使用者操作 (點擊 Tray Icon / 切換 Tab / ...)
    |
    v
TanStack Query hook (useQuickStats, useDailyStats, ...)
    |
    v
invoke<T>("command_name", { args })   // Tauri IPC 呼叫
    |
    v
Rust IPC command handler
    |  讀取 AppState（Mutex lock）
    |  回傳預先計算好的資料
    |
    v
JSON 回應（camelCase 序列化）
    |
    v
React 元件渲染
```

所有 IPC 回應均為 **預先計算好的資料**。Rust 端在啟動時和每次 File Watcher 觸發時完成所有聚合與成本計算，前端不做任何資料處理。

## stats-updated 事件流

當 `~/.claude/` 下的 `.jsonl` 或 `stats-cache.json` 檔案變更時：

```
檔案變更（.jsonl 或 stats-cache.json）
    |
    v
File Watcher 偵測到變更
    |  (500ms debounce 過濾重複事件)
    |
    v
refresh_state()
    |  scan_all_sessions()
    |  parse_all_sessions()
    |  aggregate_usage()
    |  read_stats_cache()
    |  更新 AppState（Mutex lock）
    |
    v
app.emit("stats-updated", ())    // Rust -> Frontend 事件
    |
    v
useStatsUpdated hook
    |  listen("stats-updated", callback)
    |
    v
queryClient.invalidateQueries()   // 使所有查詢失效
    |  quickStats, dailyStats, cacheEfficiency,
    |  quotaInfo, modelUsage, weeklyHeatmap,
    |  sessionOverview
    |
    v
TanStack Query 自動重新取得資料
    |
    v
React 元件重新渲染
```

## 成本計算

### 公式

```
cost = (input * inputPrice + output * outputPrice
      + cacheRead * cacheReadPrice
      + cacheCreation * cacheWritePrice) / 1,000,000
```

單位：各 token 數量乘以對應價格（USD per 1M tokens），再除以 1,000,000。

### 定價表（2026 年 2 月費率）

| 模型 | Input | Output | Cache Read | Cache Write | 單位 |
|------|-------|--------|------------|-------------|------|
| **Opus** | $5.00 | $25.00 | $0.50 | $6.25 | per 1M tokens |
| **Sonnet** | $3.00 | $15.00 | $0.30 | $3.75 | per 1M tokens |
| **Haiku** | $1.00 | $5.00 | $0.10 | $1.25 | per 1M tokens |

### 模型模糊匹配

系統使用 **大小寫不敏感的子字串匹配** 將模型 ID 對應到定價：

- 包含 `opus` -> Opus 定價（如 `claude-opus-4-6`, `Claude-OPUS-4-7-20261231`）
- 包含 `sonnet` -> Sonnet 定價（如 `claude-sonnet-4-5-20250929`, `claude-sonnet-4-6`）
- 包含 `haiku` -> Haiku 定價（如 `claude-haiku-4-5-20251001`）
- 皆不匹配 -> 成本為 $0.00（如 `gpt-4o`, `unknown-model`）

匹配順序為 opus -> sonnet -> haiku，先匹配者優先。

## Token 去重機制

### 問題

同一個 API 回應可能出現在多個 session 檔案中（跨專案目錄），且 `subagents/` 目錄下的 sub-agent 檔案會重複記錄父 session 的 token 消耗。

### 解決方案

1. **跳過 subagents/ 目錄**：`collect_jsonl_files()` 遞迴掃描時，遇到名為 `subagents` 的目錄直接跳過。

2. **messageId:requestId 複合去重鍵**：
   - 優先使用 `message.id` + `requestId` 組成複合鍵（格式：`{messageId}:{requestId}`）
   - 若缺少 messageId 或 requestId，降級使用 `uuid` 欄位
   - 若連 uuid 也沒有，則 `dedup_key = None`（該訊息永遠被計入）

3. **去重效果**：複合鍵去重命中率約 45.8%，與 ccusage 工具的計算結果偏差約 1%。

### 過濾條件

解析 JSONL 時套用以下過濾條件：

| 條件 | 動作 |
|------|------|
| `type != "assistant"` | 跳過（只處理 assistant 類型記錄） |
| `model == "<synthetic>"` | 跳過（內部工具結果佔位符，非真實 API 呼叫） |
| `message.usage` 缺失 | 跳過（無 token 使用資料） |
| `message.model` 缺失 | 跳過（無法判斷模型） |
| 路徑包含 `subagents/` | 整個目錄跳過 |

## 相關文件

- [架構概覽](./architecture.md) -- 系統架構與設計原則
- [IPC 介面參考](./ipc-reference.md) -- 指令與事件定義
