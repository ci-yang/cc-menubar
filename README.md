# CC Menubar

macOS Menubar 應用程式，即時追蹤 Claude Code CLI 的 token 用量、成本與開發效率。從本機 `~/.claude/` 資料夾讀取 Claude Code 的統計數據，以視覺化儀表板呈現用量趨勢、模型分佈、成本分析與開發效率指標。零網路、零配置、完全離線運作。

## 目錄

- [功能特色](#功能特色)
- [技術棧](#技術棧)
- [環境需求](#環境需求)
- [快速開始](#快速開始)
- [架構概覽](#架構概覽)
- [專案結構](#專案結構)
- [資料流](#資料流)
- [資料源](#資料源)
- [IPC 介面](#ipc-介面)
- [常用指令](#常用指令)
- [測試](#測試)
- [建置與發佈](#建置與發佈)
- [主題與樣式](#主題與樣式)
- [疑難排解](#疑難排解)
- [授權條款](#授權條款)

---

## 功能特色

- **Menubar 常駐圖示**：點擊即可查看今日 token 用量、成本與 session 數
- **Token 用量趨勢**：堆疊面積圖顯示每日用量，按模型（Opus / Sonnet / Haiku）分色
- **模型使用分佈**：圓環圖呈現各模型佔比，附詳細 token 明細表格
- **成本追蹤**：自動計算每日成本趨勢，包含累計總成本、日均成本、月度預估
- **活動時間熱力圖**：GitHub contribution 風格的 24 小時使用分佈
- **Cache 效率分析**：按模型顯示 cache 命中率與趨勢
- **Session 統計**：總 session 數、message 數、最長 session、首次使用日期等 KPI
- **即時更新**：File watcher 監控資料變更，自動刷新儀表板
- **深色模式**：自動跟隨 macOS 系統主題切換
- **完全離線**：所有資料僅在本機讀取，不上傳任何資料到遠端

---

## 技術棧

| 層次 | 技術 | 版本 | 說明 |
|------|------|------|------|
| **桌面框架** | [Tauri 2](https://v2.tauri.app/) | 2.10.x | Rust 後端 + WebView 前端 |
| **後端語言** | [Rust](https://www.rust-lang.org/) | 1.57+ | 資料解析、聚合、成本計算、file watcher |
| **前端框架** | [React](https://react.dev/) + TypeScript | 19.2 | UI 渲染 |
| **UI 元件庫** | [shadcn/ui](https://ui.shadcn.com/) | 3.5+ | 基於 Radix UI 的可存取元件 |
| **圖表** | [Recharts](https://recharts.org/) | 3.3 | 包裝為 shadcn Chart 元件 |
| **狀態管理** | [TanStack Query](https://tanstack.com/query/) | 5.84 | IPC 資料快取與自動更新 |
| **樣式** | [Tailwind CSS v4](https://tailwindcss.com/) | 4.1 | CSS-first 配置，OKLCH 主題系統 |
| **打包工具** | [Vite](https://vite.dev/) | 7.3 | 前端開發伺服器與建置 |
| **套件管理** | [pnpm](https://pnpm.io/) | 10.19+ | Node.js 依賴管理 |

### Rust 依賴

| Crate | 用途 |
|-------|------|
| `tauri` 2.x | 桌面應用框架（含 tray-icon 功能） |
| `serde` + `serde_json` | JSON 序列化 / 反序列化 |
| `chrono` | 日期時間處理 |
| `notify` 8.x | 檔案系統變更監控 |
| `dirs` 6.x | 跨平台目錄路徑解析（如 `~/.claude/`） |

---

## 環境需求

開始之前，請確認以下工具已安裝：

| 工具 | 最低版本 | 安裝方式 |
|------|----------|----------|
| **Rust** | 1.57+ | [rustup.rs](https://rustup.rs/) |
| **Node.js** | 20+ | [nodejs.org](https://nodejs.org/) 或 `brew install node` |
| **pnpm** | 10.19+ | `npm install -g pnpm` 或 `brew install pnpm` |
| **Xcode Command Line Tools** | — | `xcode-select --install` |
| **Claude Code CLI** | — | 必須已安裝並使用過（以產生 `~/.claude/` 資料） |

### macOS 系統需求

- macOS 13 (Ventura) 或更新版本
- 支援 Apple Silicon (M1/M2/M3/M4) 及 Intel

---

## 快速開始

### 1. 複製專案

```bash
git clone <repository-url>
cd cc-menubar
```

### 2. 安裝前端依賴

```bash
pnpm install
```

這將安裝 React、Tailwind CSS、TanStack Query、Recharts 及其他前端套件。

### 3. 確認 Rust 工具鏈

```bash
rustc --version   # 應顯示 1.57 或更高
cargo --version
```

若尚未安裝 Rust，請執行：

```bash
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
```

### 4. 確認 Claude Code 資料存在

本應用讀取 `~/.claude/` 下的本地資料。請確認以下檔案存在：

```bash
ls ~/.claude/stats-cache.json
```

若檔案不存在，代表 Claude Code CLI 尚未產生統計資料。請先使用 Claude Code CLI 進行幾次互動。

### 5. 啟動開發模式

完整的 Tauri 開發模式（同時啟動 Rust 後端 + React 前端）：

```bash
pnpm dev
```

這等同於 `tauri dev`，會：
1. 啟動 Vite dev server（前端，port 5173）
2. 編譯 Rust 程式碼
3. 開啟 Tauri 視窗，載入 `http://localhost:5173`

首次編譯 Rust 會花費較長時間（約 2-5 分鐘），後續增量編譯會快很多。

若只需要開發前端 UI（不需 Rust 後端）：

```bash
pnpm dev:fe
```

開啟 [http://localhost:5173](http://localhost:5173) 即可在瀏覽器中預覽。

---

## 架構概覽

本專案遵循 **Heavy Rust, Light JS** 架構原則：所有資料讀取、解析、聚合與成本計算在 Rust 端完成，React 前端僅負責接收預計算資料並渲染 UI。

```
┌─────────────────────────────────────────┐
│  Tauri (Rust)                           │
│  ┌─────────────┐  ┌──────────────────┐  │
│  │ File Watcher │  │ Data Service     │  │
│  │ (notify)     │→ │ - parse JSON/JSONL│ │
│  └─────────────┘  │ - aggregate      │  │
│                    │ - cost calc      │  │
│                    │ - cache results  │  │
│                    └────────┬─────────┘  │
│                             │ IPC (JSON) │
├─────────────────────────────┼───────────┤
│  WebView (React)            │           │
│  ┌──────────────────────────▼────────┐  │
│  │ Dashboard UI (Recharts)           │  │
│  │ - receives pre-computed data      │  │
│  │ - pure rendering                  │  │
│  └───────────────────────────────────┘  │
└─────────────────────────────────────────┘
```

### 為何選擇重 Rust 後端

1. **效能**：`history.jsonl` 已達 3.4MB+ 且持續增長，必須使用 Rust streaming parser 避免阻塞 UI 執行緒
2. **記憶體**：記憶體 < 100MB 為硬約束，Rust 資料處理比 JS 節省更多記憶體
3. **一致性**：File watcher 與資料聚合在同一層，確保邏輯一致性
4. **簡化前端**：React 只需接收資料、渲染圖表，大幅降低前端複雜度

### 視窗架構

```
                macOS Menubar
    ┌──────────────────────────────────┐
    │  ...  Wi-Fi  Battery  [CC Icon]  │
    └───────────────────────┬──────────┘
                            │ click
                            ▼
              ┌─────────────────────────┐
              │  CC Menubar Popover     │
              │  480 x 360px            │
              │  Quick Stats + sparkline│
              │  [Open Dashboard ▶]     │
              └─────────────────────────┘
                            │ click
                            ▼
              ┌─────────────────────────┐
              │  Full Dashboard Window  │
              │  800 x 600px (resizable)│
              │  All charts & tabs      │
              └─────────────────────────┘
```

- **System Tray Icon**：使用 Tauri 2 的 `tray::TrayIconBuilder` 建立常駐 Menubar 圖示
- **Popover 視窗**：無邊框、置頂顯示、不顯示於工作列，失焦時自動隱藏
- **Dashboard 視窗**：標準視窗、可調整大小，從 Popover 中開啟

---

## 專案結構

```
cc-menubar/
├── src-tauri/                  # Rust 後端
│   ├── Cargo.toml              # Rust 依賴與專案設定
│   ├── Cargo.lock              # 鎖定的 Rust 依賴版本
│   ├── tauri.conf.json         # Tauri 設定（視窗、建置、安全性）
│   ├── build.rs                # Tauri 建置腳本
│   ├── icons/
│   │   └── icon.png            # 應用程式圖示
│   ├── gen/                    # Tauri 自動生成的 schema 檔
│   │   └── schemas/            # ACL manifests、capabilities 等
│   ├── src/
│   │   ├── main.rs             # Tauri 進入點（呼叫 lib::run()）
│   │   ├── lib.rs              # IPC commands 註冊 + state 管理
│   │   └── models/             # 資料模型（serde structs）
│   │       ├── mod.rs          # 模組匯出
│   │       ├── stats.rs        # StatsCache, DailyActivity, ModelUsage 等
│   │       └── pricing.rs      # ModelPricing 定價設定 + fuzzy match
│   └── tests/
│       └── fixtures/           # 測試用 JSON fixture 檔案
│           └── stats-cache.json
├── src/                        # React 前端
│   ├── main.tsx                # React 進入點（QueryClientProvider）
│   ├── App.tsx                 # 根元件（useTheme hook）
│   ├── index.css               # Tailwind CSS + OKLCH 主題變數
│   ├── hooks/
│   │   └── useTheme.ts         # macOS 深色模式偵測 + class 切換
│   └── lib/
│       └── utils.ts            # cn() 工具函式（clsx + tailwind-merge）
├── index.html                  # Vite HTML 進入點
├── package.json                # 前端依賴與 scripts
├── pnpm-lock.yaml              # 鎖定的前端依賴版本
├── vite.config.ts              # Vite 設定（React、Tailwind、路徑別名）
├── tsconfig.json               # TypeScript 設定
├── components.json             # shadcn/ui 設定（new-york style、lucide icons）
├── CLAUDE.md                   # Claude Code AI Agent 指引
├── prospec/                    # Prospec 設定與 AI Knowledge
│   ├── CONSTITUTION.md         # 專案原則與硬約束（7 項原則 + 7 項約束）
│   └── ai-knowledge/           # AI 知識庫
│       ├── _index.md           # 模組索引
│       └── _conventions.md     # 程式碼慣例
└── docs/                       # 設計與規格文件
    ├── requirements.md         # 完整需求規格
    └── plans/
        ├── 2026-02-17-cc-menubar-design.md          # 架構設計文件
        └── 2026-02-17-cc-menubar-implementation.md   # 實作計劃
```

### 目錄說明

| 目錄 | 說明 |
|------|------|
| `src-tauri/src/models/` | 使用 serde 定義的強型別資料模型，對應 `~/.claude/` 下的 JSON 結構 |
| `src-tauri/tests/fixtures/` | 真實資料的匿名化 fixture，用於整合測試 |
| `src/hooks/` | React hooks，包含 TanStack Query 的 IPC 封裝與主題偵測 |
| `src/lib/` | 共用工具函式 |
| `prospec/` | 專案治理文件，定義原則、約束與 AI 知識庫 |

---

## 資料流

### 啟動流程

```
1. Tauri app 啟動
   │
   ├─→ 讀取 ~/.claude/stats-cache.json（~12KB，一次性讀取）
   │   ├─ 解析為 StatsCache struct（serde）
   │   ├─ 計算各模型成本（因 costUSD 欄位永遠為 0）
   │   └─ 回傳 QuickStats、DailyStats、ModelUsage、HourHeatmap
   │
   ├─→ 啟動 File Watcher（notify crate）
   │   └─ 監聽 stats-cache.json 變更
   │       └─ 檔案變更 → 重新解析 → 發送 stats-updated 事件
   │
   └─→ React 前端初始化
       ├─ TanStack Query 發送 IPC 請求
       ├─ 接收預計算資料
       └─ 渲染圖表
```

### 成本計算

由於 `stats-cache.json` 的 `costUSD` 欄位永遠為 0，成本必須由 Rust 端自行計算：

```
cost = (inputTokens * inputPrice
      + outputTokens * outputPrice
      + cacheReadInputTokens * cacheReadPrice
      + cacheCreationInputTokens * cacheWritePrice) / 1,000,000
```

### 預設定價（2026 年 2 月）

| 模型 | Input ($/1M tokens) | Output ($/1M tokens) | Cache Read | Cache Write |
|------|---------------------|----------------------|------------|-------------|
| Opus 4.6 | $15 | $75 | $1.50 | $18.75 |
| Sonnet 4.5 | $3 | $15 | $0.30 | $3.75 |
| Haiku 4.5 | $1 | $5 | $0.10 | $1.25 |

模型 ID 採用 fuzzy match 機制：只要 ID 中包含 `opus`、`sonnet` 或 `haiku`（不分大小寫）即可匹配對應的定價。

---

## 資料源

本應用讀取 `~/.claude/` 下的本地資料，**零配置、零網路**：

| 檔案 | 內容 | 大小 | 說明 |
|------|------|------|------|
| `stats-cache.json` | 聚合統計（每日用量、模型分佈、session 統計） | ~12KB | Claude Code 自動維護 |
| `history.jsonl` | Prompt 歷史記錄（metadata） | 3.4MB+ | 持續增長，需 streaming 解析 |
| `usage-data/facets/*.json` | Session 品質分析 | 每檔 ~1KB | Phase 2 使用 |

### stats-cache.json 結構

```json
{
  "version": 2,
  "lastComputedDate": "2026-02-16",
  "dailyActivity": [
    {
      "date": "2026-01-07",
      "messageCount": 2009,
      "sessionCount": 6,
      "toolCallCount": 528
    }
  ],
  "dailyModelTokens": [
    {
      "date": "2026-02-16",
      "tokensByModel": {
        "claude-sonnet-4-5-20250929": 1053
      }
    }
  ],
  "modelUsage": {
    "claude-opus-4-6": {
      "inputTokens": 130268,
      "outputTokens": 538733,
      "cacheReadInputTokens": 457942554,
      "cacheCreationInputTokens": 39136970
    }
  },
  "totalSessions": 334,
  "totalMessages": 29065,
  "hourCounts": { "0": 9, "1": 5, "...": "..." , "23": 11 }
}
```

**重要注意事項**：
- `costUSD` 欄位值永遠為 0，成本須從 token 數 + 定價表自行計算
- `contextWindow` 和 `maxOutputTokens` 欄位值也永遠為 0

---

## IPC 介面

前端透過 Tauri IPC 與 Rust 後端通訊，所有資料處理在 Rust 端完成。

### Commands（前端 → Rust）

| Command | Input | Output | 說明 |
|---------|-------|--------|------|
| `get_daily_stats` | `{ days: number }` | `DailyStats[]` | 每日用量與成本 |
| `get_model_usage` | — | `ModelUsageWithCost[]` | 模型分佈與計算成本 |
| `get_quick_stats` | — | `QuickStats` | 今日摘要（4 個 KPI） |
| `get_hour_heatmap` | — | `HourHeatmap` | 24 小時活動分佈 |
| `get_session_overview` | — | `SessionOverview` | Session 統計 KPI |
| `get_cache_efficiency` | — | `CacheEfficiency[]` | 各模型快取命中率 |

### Events（Rust → 前端推送）

| Event | Payload | 觸發條件 |
|-------|---------|----------|
| `stats-updated` | `QuickStats` | `stats-cache.json` 檔案變更時 |

---

## 常用指令

### 開發

| 指令 | 說明 |
|------|------|
| `pnpm dev` | 啟動 Tauri 開發模式（Rust + React 同時啟動） |
| `pnpm dev:fe` | 僅啟動前端 Vite dev server（port 5173） |
| `pnpm preview` | 預覽前端建置結果 |

### 測試

| 指令 | 說明 |
|------|------|
| `cd src-tauri && cargo test` | 執行 Rust 單元測試 |
| `pnpm test` | 執行 React Vitest 測試 |

### 程式碼品質

| 指令 | 說明 |
|------|------|
| `cd src-tauri && cargo fmt` | Rust 程式碼格式化 |
| `cd src-tauri && cargo fmt --check` | 檢查 Rust 格式（CI 用） |
| `cd src-tauri && cargo clippy` | Rust 靜態分析（lint） |
| `pnpm build:fe` | 前端 TypeScript 型別檢查 + Vite 建置 |

### 建置

| 指令 | 說明 |
|------|------|
| `pnpm build` | 產出 `.dmg` / `.app`（等同 `tauri build`） |

### shadcn/ui 元件管理

```bash
# 安裝新的 shadcn/ui 元件
pnpm dlx shadcn@latest add <component-name>

# 範例
pnpm dlx shadcn@latest add card tabs progress table button
```

元件會被複製到 `src/components/ui/`，可自由修改。

---

## 測試

### 測試框架

| 範疇 | 框架 | 說明 |
|------|------|------|
| Rust | `cargo test` | 內建測試框架 |
| React | Vitest + React Testing Library | 元件渲染與行為測試 |

### 執行 Rust 測試

```bash
cd src-tauri && cargo test
```

Rust 測試位於各模組檔案內的 `#[cfg(test)] mod tests` 區塊。目前已有的測試：

**`src-tauri/src/models/stats.rs`**（6 個測試）：
- `deserialize_stats_cache_from_fixture` — 驗證 fixture JSON 反序列化
- `deserialize_daily_activity` — 驗證每日活動資料
- `deserialize_model_usage` — 驗證模型用量（含 cache tokens）
- `deserialize_longest_session` — 驗證最長 session 資料
- `deserialize_hour_counts` — 驗證小時分佈資料
- `deserialize_with_missing_optional_fields` — 驗證缺少欄位時的 graceful handling

**`src-tauri/src/models/pricing.rs`**（7 個測試）：
- `default_config_opus_pricing` — 驗證 Opus 定價
- `default_config_sonnet_pricing` — 驗證 Sonnet 定價
- `default_config_haiku_pricing` — 驗證 Haiku 定價
- `get_pricing_exact_match` — 精確模型 ID 匹配
- `get_pricing_fuzzy_match` — 模糊匹配未來版本模型
- `get_pricing_unknown_model` — 未知模型回傳 None
- `get_pricing_case_insensitive` — 大小寫不敏感

### 執行 React 測試

```bash
pnpm test
```

### 測試 Fixture

測試使用真實資料的匿名化版本，位於 `src-tauri/tests/fixtures/stats-cache.json`。

### TDD 流程

本專案嚴格遵循 TDD（Test-Driven Development）：

1. **Red**：寫失敗的測試
2. **Green**：寫最小實作讓測試通過
3. **Refactor**：重構程式碼
4. **Commit**：測試通過後立即提交

**任何實作任務標記完成前，必須執行對應測試並全部通過。**

---

## 建置與發佈

### 建置 macOS 應用程式

```bash
pnpm build
```

此指令會：
1. 執行 `tsc`（TypeScript 型別檢查）
2. 執行 `vite build`（前端建置）
3. 執行 `cargo build --release`（Rust 建置）
4. 打包為 `.dmg` 和 `.app`

建置產出位於 `src-tauri/target/release/bundle/`。

### 目標平台

- macOS 13+ (Ventura 及以上)
- Universal Binary（arm64 + x86_64）

### 自動更新

計畫使用 Tauri updater plugin + GitHub Releases 實現自動更新檢查。

---

## 主題與樣式

### 色彩系統

使用 OKLCH 色彩空間定義主題，在 `src/index.css` 中透過 CSS 變數管理：

| 變數 | 用途 |
|------|------|
| `--background` / `--foreground` | 基本背景與前景色 |
| `--card` / `--card-foreground` | 卡片元件色彩 |
| `--primary` / `--secondary` | 主要與次要品牌色 |
| `--chart-1` ~ `--chart-5` | 圖表色彩（shadcn 預設） |
| `--color-opus` | Opus 模型紫色 |
| `--color-sonnet` | Sonnet 模型藍色 |
| `--color-haiku` | Haiku 模型綠色 |

### 深色模式

採用 **class-based** dark mode，由 `useTheme` hook 管理：

1. 偵測 macOS 系統主題（`window.matchMedia('(prefers-color-scheme: dark)')`）
2. 使用 `useSyncExternalStore` 訂閱主題變更
3. 自動切換 `<html>` 元素的 `.dark` class
4. CSS 變數在 `.dark` 選擇器中重新定義為深色模式值

### Tailwind CSS v4

本專案使用 Tailwind CSS v4 的 CSS-first 配置：

- 無 `tailwind.config.js`，所有配置在 `src/index.css` 中透過 `@theme inline` 定義
- Vite plugin（`@tailwindcss/vite`）自動處理
- 自訂 variant：`@custom-variant dark (&:is(.dark *))`

### shadcn/ui 設定

- **Style**: new-york
- **Base Color**: neutral
- **Icon Library**: lucide
- **路徑別名**: `@/components`、`@/lib`、`@/hooks`

---

## 疑難排解

### `~/.claude/` 目錄不存在

**問題**：應用程式顯示「請先安裝 Claude Code」引導畫面

**解決方案**：
1. 安裝 Claude Code CLI
2. 執行至少一次 Claude Code 互動
3. 確認 `~/.claude/stats-cache.json` 存在

### `stats-cache.json` 不存在

**問題**：儀表板顯示空白狀態

**解決方案**：
```bash
# 檢查檔案是否存在
ls -la ~/.claude/stats-cache.json

# 若不存在，使用 Claude Code CLI 進行互動即可自動產生
```

### 首次 Rust 編譯時間長

**問題**：`pnpm dev` 首次啟動需要數分鐘

**說明**：這是正常現象。Rust 首次編譯需要下載並編譯所有 crate 依賴。後續增量編譯會快很多。

**加速方式**：
```bash
# 安裝 sccache 加速重複編譯
brew install sccache
export RUSTC_WRAPPER=sccache
```

### Vite dev server 無法啟動

**問題**：port 5173 已被佔用

**解決方案**：
```bash
# 找出佔用 port 的程序
lsof -i :5173

# 終止程序或修改 vite.config.ts 中的 port 設定
```

### Tauri 建置失敗

**問題**：缺少 macOS 開發工具

**解決方案**：
```bash
# 安裝 Xcode Command Line Tools
xcode-select --install

# 確認 Rust 工具鏈完整
rustup update
```

### 定價計算結果為 0

**問題**：成本顯示全部為 0

**說明**：這可能是因為 `stats-cache.json` 中的模型 ID 不包含 `opus`、`sonnet` 或 `haiku` 關鍵字，導致 fuzzy match 失敗。請檢查實際的模型 ID 格式。

---

## 授權條款

MIT License
