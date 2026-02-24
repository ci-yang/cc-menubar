# 架構概覽

## 設計原則：Heavy Rust, Light JS

CC Menubar 採用 **重 Rust、輕 JS** 的架構原則。所有資料處理（檔案掃描、JSONL 解析、去重、聚合、成本計算）均在 Rust 後端完成，React 前端僅負責 UI 渲染與使用者互動。

這意味著前端不直接存取檔案系統，所有資料透過 Tauri IPC 從 Rust 端取得。

## 系統架構圖

```
+-------------------------------------------------------------+
|                     macOS Menubar                            |
|  [Tray Icon] ────click────> Toggle Popover                   |
+-------------------------------------------------------------+
         |                                    |
         v                                    v
+-------------------+          +----------------------------+
|  NSPanel          |          |  Dashboard Window          |
|  (Popover)        |          |  (Standard Window)         |
|                   |          |                            |
|  Route: /         |          |  Route: /dashboard         |
|  480 x 440 px     |          |  800 x 600 px              |
|  Non-activating   |          |  Resizable                 |
|  Borderless       |          |  Standard decorations      |
|  FullScreenAux    |          |  Shows in Dock             |
+-------------------+          +----------------------------+
         |                                    |
         +------------------------------------+
                          |
              +-----------v-----------+
              |     WebView (React)   |
              |                       |
              |  TanStack Query       |
              |    invoke<T>()        |
              |  shadcn/ui + Recharts |
              |  Tailwind CSS v4      |
              +-----------+-----------+
                          |
                    IPC (JSON, camelCase)
                    + stats-updated event
                          |
              +-----------v-----------+
              |   Tauri Rust Backend  |
              |                       |
              |  +------------------+ |
              |  | File Watcher     | |
              |  | notify 8.x      | |
              |  | 500ms debounce   | |
              |  +------------------+ |
              |                       |
              |  +------------------+ |
              |  | Data Service     | |
              |  | scan -> parse -> | |
              |  | dedup -> agg ->  | |
              |  | cost calc        | |
              |  +------------------+ |
              |                       |
              |  AppState (Mutex)     |
              |  - SessionAggregates  |
              |  - PricingConfig      |
              |  - StatsCache         |
              +-----------------------+
                          |
              +-----------v-----------+
              |  ~/.claude/           |
              |  - projects/**/*.jsonl|
              |  - stats-cache.json   |
              +-----------------------+
```

## 為什麼選擇重 Rust 後端

| 考量面 | 說明 |
|--------|------|
| **效能** | JSONL 檔案可達 3.4MB 以上且持續增長，Rust 的 BufReader 逐行串流解析比 JavaScript 快數倍 |
| **去重** | `messageId:requestId` 複合鍵去重需要 HashSet 操作，Rust 原生集合效能更高 |
| **記憶體** | 應用記憶體限制 < 100MB，Rust 精確控制記憶體配置，不依賴 GC |
| **一致性** | 所有 IPC 指令從同一份 `AppState` 讀取，避免前後端資料不同步 |
| **簡化前端** | React 端只需 `invoke<T>()` 取得已計算好的資料，不需要任何解析邏輯 |

## 視窗架構

| 屬性 | Popover (NSPanel) | Dashboard (標準視窗) |
|------|-------------------|---------------------|
| **路由** | `/` | `/dashboard` |
| **視窗類型** | NSPanel (轉換自 WebviewWindow) | 標準 WebviewWindow |
| **尺寸** | 480 x 440 px (固定) | 800 x 600 px (可調整) |
| **裝飾** | 無邊框 (`decorations: false`) | 標準標題列與控制按鈕 |
| **Resizable** | 否 | 是 |
| **啟動方式** | 點擊 Tray Icon 切換顯示 | 從 Popover 按鈕開啟 |
| **焦點行為** | Non-activating（不搶走前景 app 焦點） | 標準焦點行為 |
| **Taskbar** | 隱藏 (`skipTaskbar: true`) | 顯示在 Dock |

## NSPanel 行為

Popover 視窗透過 `tauri_nspanel` 將標準 `WebviewWindow` 轉換為 macOS 原生 `NSPanel`，以支援全螢幕空間上方顯示。核心設定：

| 行為 | 說明 |
|------|------|
| **FullScreenAuxiliary** | 允許面板在全螢幕應用程式上方顯示 |
| **CanJoinAllSpaces** | 面板會跟隨使用者跨所有桌面/空間 |
| **NonactivatingPanel** | 面板出現時不會啟動（activate）應用程式，不搶焦點 |
| **IgnoresCycle** | 從 Cmd+Tab 和 Mission Control 視窗循環中排除 |
| **Transient** | 輔助面板生命週期，不跨應用重啟持久化 |
| **Status Level** | 視窗層級設為 Status，高於選單列和其他浮動視窗 |
| **HidesOnDeactivate = false** | 應用失去啟動狀態時不自動隱藏，由事件處理器控制 |
| **ResignKey -> Hide** | 面板失去 Key Window 狀態時自動隱藏（如點擊外部區域） |

NSPanel 需要在 `tauri.conf.json` 中啟用 `macOSPrivateApi: true`。

## Activation Policy 切換

應用程式在兩種 macOS Activation Policy 之間動態切換：

| Policy | 觸發時機 | 行為 |
|--------|---------|------|
| **Accessory** | 應用啟動時、Dashboard 視窗關閉時 | 純 Menubar 應用，不出現在 Dock |
| **Regular** | Dashboard 視窗開啟時 | 出現在 Dock，可透過 Dock 切換到 Dashboard |

這確保使用者在只使用 Popover 時不會在 Dock 看到應用圖示，但開啟 Dashboard 後能透過 Dock 管理視窗。

## 相關文件

- [資料流](./data-flow.md) -- 啟動流程與資料更新機制
- [IPC 介面參考](./ipc-reference.md) -- 前後端通訊介面
- [主題與樣式](./theming.md) -- OKLCH 主題系統
