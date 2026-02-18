# cc-menubar

> macOS Menubar 應用程式，即時追蹤 Claude Code CLI 的 token 用量、成本與開發效率

## 語言規定

- **AI 回應語言**：繁體中文
- **Commit message**：英文，conventional commits 格式
- **程式碼命名**：英文
- **程式碼註解**：英文
- **文件（.md）**：繁體中文

## Tech Stack

| 層次 | 技術 | 版本 | 說明 |
|------|------|------|------|
| **桌面框架** | Tauri 2 | 2.10.x | Rust 後端 + WebView 前端 |
| **後端語言** | Rust | 1.57+ | 資料解析、聚合、成本計算、file watcher |
| **前端框架** | React + TypeScript | 19.2 | UI 渲染 |
| **UI 元件庫** | shadcn/ui | 3.5+ | 基於 Radix UI 的可存取元件（Card、Tabs、Progress、Table 等） |
| **圖表** | Recharts (via shadcn Chart) | 3.3 | shadcn ChartContainer 包裝 Recharts，統一主題化 |
| **狀態管理** | TanStack Query | 5.84 | IPC 資料快取與自動更新 |
| **樣式** | Tailwind CSS v4 | 4.1 | CSS-first 配置，搭配 shadcn OKLCH 主題系統 |
| **Dark mode** | class-based (.dark) | — | `useTheme` hook 偵測 macOS 系統主題，自動切換 |
| **打包工具** | Vite | 7.3 | 前端開發伺服器與建置，搭配 `@tailwindcss/vite` plugin |
| **套件管理** | pnpm | 10.19+ | Node.js 依賴管理 |

## 架構原則

**Heavy Rust, Light JS** — 所有資料處理在 Rust 端，React 只負責渲染。

```
Rust (src-tauri/)          React (src/)
├── 讀取 ~/.claude/ 資料    ├── 呼叫 Tauri IPC
├── 解析 JSON/JSONL         ├── TanStack Query 快取
├── 成本計算                ├── shadcn/ui 元件（Card, Tabs, Progress...）
├── File watcher            ├── shadcn Chart（包裝 Recharts）
└── 透過 IPC 回傳前端       └── Tailwind CSS v4 + OKLCH 主題
```

**前端禁止直接存取檔案系統**，所有資料必須透過 Tauri IPC commands 取得。

## 常用指令

```bash
# 開發
pnpm tauri dev          # 啟動 Tauri 開發模式（Rust + React）
pnpm dev:fe             # 僅啟動前端 Vite dev server

# 測試
cd src-tauri && cargo test  # Rust 單元測試
pnpm test                   # React Vitest 測試

# 程式碼品質
cd src-tauri && cargo fmt   # Rust 格式化
cd src-tauri && cargo clippy # Rust lint
pnpm lint                   # TypeScript/React lint

# 建置
pnpm build              # 產出 .dmg / .app
```

## 開發流程

### 1. 開始前

- 閱讀 [`prospec/CONSTITUTION.md`](prospec/CONSTITUTION.md) 了解專案原則與硬約束
- 查閱 [`prospec/ai-knowledge/_index.md`](prospec/ai-knowledge/_index.md) 掌握模組架構
- 確認修改範圍，使用 `prospec/ai-knowledge/module-map.yaml` 檢查模組依賴

### 2. 實作階段（TDD）

遵循嚴格的 TDD 循環，**測試先行**：

```
1. 寫失敗的測試（Red）
2. 確認測試失敗
3. 寫最小實作讓測試通過（Green）
4. 確認測試通過
5. 重構（Refactor）
6. 確認測試仍通過
7. Commit（原子提交）
```

### 3. 提交規範（Atomic Commits）

每次 commit 只包含**一個完整的功能單元**：

```bash
# Format
<type>: <English description>

# Types
feat:     New feature
fix:      Bug fix
refactor: Refactoring
test:     Tests
docs:     Documentation
chore:    Maintenance
perf:     Performance

# Examples
feat: add cost calculation engine
test: add stats-cache.json parser tests
fix: correct cache efficiency ratio calculation
```

**規則：**
- 單一 commit 修改的檔案數 ≤ 5 個
- 禁止 WIP / misc changes 類型的 commit
- 完成小功能 → 測試通過 → 立即 commit
- TDD 的測試與實作可同一 commit，但不跨功能合併

### 4. 測試執行規則（強制）

**任何實作任務標記 `[x]` 前，必須執行對應測試並全部通過。測試失敗 = 任務未完成。**

| 改動範圍 | 必跑指令 | 失敗處理 |
|----------|---------|---------|
| Rust (`src-tauri/`) | `cd src-tauri && cargo test` | 修復後重跑 |
| Rust (`src-tauri/`) | `cd src-tauri && cargo clippy` | 修復警告 |
| Rust (`src-tauri/`) | `cd src-tauri && cargo fmt --check` | 執行 `cargo fmt` |
| React/TS (`src/`) | `pnpm test`（測試檔案存在時） | 修復後重跑 |
| React/TS (`src/`) | `pnpm build:fe` | 修復 type errors |

適用於所有情境：手動開發、`/prospec-implement`、Ralph 自動化。

### 5. 程式碼品質

| 工具 | 用途 | 何時執行 |
|------|------|----------|
| `cargo test` | Rust 單元測試 | 每個任務完成時 + 每次 commit 前 |
| `cargo clippy` | Rust lint | 每個任務完成時 + 每次 commit 前 |
| `cargo fmt` | Rust 格式化 | 每個任務完成時 + 每次 commit 前 |
| `vitest` | React 測試 | 每個任務完成時 + 每次 commit 前 |
| ESLint + Prettier | TS/React lint | 每次 commit 前 |

## 專案結構

```
cc-menubar/
├── src-tauri/                # Rust 後端
│   ├── src/
│   │   ├── main.rs           # Tauri 進入點
│   │   ├── lib.rs            # IPC commands + state 管理
│   │   ├── watcher.rs        # File watcher
│   │   ├── commands/         # IPC 指令處理器
│   │   │   ├── stats.rs      # stats-cache.json 解析
│   │   │   └── cost.rs       # 成本計算引擎
│   │   └── models/           # 資料模型 (serde structs)
│   │       ├── stats.rs      # StatsCache, DailyActivity, ModelUsage
│   │       └── pricing.rs    # 定價設定
│   └── tests/fixtures/       # 測試用 JSON fixtures
├── src/                      # React 前端
│   ├── components/
│   │   ├── ui/               # shadcn/ui 元件（自動生成，勿手動修改結構）
│   │   ├── popover/          # Menubar popover 元件
│   │   ├── dashboard/        # Dashboard 圖表元件
│   │   ├── settings/         # 設定頁面
│   │   └── layout/           # 共用版面
│   ├── hooks/                # TanStack Query hooks + useTheme
│   ├── lib/
│   │   ├── utils.ts          # cn() 工具函式（clsx + tailwind-merge）
│   │   └── tauri.ts          # Tauri IPC wrapper
│   └── types/stats.ts        # TypeScript 型別定義
├── components.json           # shadcn/ui 設定檔
├── docs/
│   ├── requirements.md       # 完整需求規格
│   └── plans/                # 設計與實作計劃
└── prospec/                  # Prospec 設定與 AI Knowledge
```

## shadcn/ui 使用指南

### 安裝新元件

```bash
pnpm dlx shadcn@latest add <component-name>
# 範例：pnpm dlx shadcn@latest add card tabs progress table button
```

元件會被複製到 `src/components/ui/`，可自由修改。

### 主題系統

- 主題定義在 `src/index.css`，使用 OKLCH 色彩空間
- Light/dark 主題透過 CSS 變數 + `.dark` class 切換
- 圖表色彩：`--chart-1` ~ `--chart-5`（shadcn 預設）
- 專案自訂色彩：`--color-opus`（紫色）、`--color-sonnet`（藍色）、`--color-haiku`（綠色）

### Dark Mode

採用 **class-based** dark mode，由 `useTheme` hook 管理：
- 偵測 macOS 系統主題（`window.matchMedia('(prefers-color-scheme: dark)')`）
- 自動切換 `<html>` 元素的 `.dark` class
- 監聯 `matchMedia` change 事件即時跟隨系統切換

### Chart 元件

shadcn 的 Chart 元件是 Recharts 的包裝層：
- `ChartContainer`：提供 responsive 容器與主題整合
- `ChartTooltip` + `ChartTooltipContent`：統一的 tooltip 樣式
- 圖表色彩自動使用 `--chart-*` CSS 變數，確保 light/dark 主題一致

## 資料源

本應用讀取 `~/.claude/` 下的本地資料，**零配置、零網路**：

| 檔案 | 內容 | 大小 |
|------|------|------|
| `stats-cache.json` | 聚合統計（每日用量、模型分佈、session 統計） | ~12KB |
| `history.jsonl` | Prompt 歷史記錄 | 3.4MB+（持續增長） |
| `usage-data/facets/*.json` | Session 品質分析 | 每檔 ~1KB |

**重要注意事項：**
- `stats-cache.json` 的 `costUSD` 欄位永遠為 0，成本須從 token 數 + 定價表自行計算
- `history.jsonl` 檔案大且持續增長，必須用 Rust streaming parser 處理

## 核心參考文件

| 文件 | 說明 |
|------|------|
| [`prospec/CONSTITUTION.md`](prospec/CONSTITUTION.md) | 專案原則與硬約束（7 項原則 + 6 項約束） |
| [`docs/requirements.md`](docs/requirements.md) | 完整需求規格（資料源、功能、非功能需求） |
| [`docs/plans/2026-02-17-cc-menubar-design.md`](docs/plans/2026-02-17-cc-menubar-design.md) | 架構設計文件 |
| [`docs/plans/2026-02-17-cc-menubar-implementation.md`](docs/plans/2026-02-17-cc-menubar-implementation.md) | 實作計劃（16 個 Tasks） |
| [`prospec/ai-knowledge/_conventions.md`](prospec/ai-knowledge/_conventions.md) | 程式碼慣例 |

## Available Prospec Skills

透過 `/skill-name` 觸發專用工作流程：

| Skill | 用途 | 類型 |
|-------|------|------|
| `/prospec-explore` | 釐清需求、調查問題、比較方案 | Lifecycle |
| `/prospec-new-story` | 建立新的變更需求 | Planning |
| `/prospec-plan` | 生成實作計劃 | Planning |
| `/prospec-design` | 視覺與互動規格 | Planning |
| `/prospec-tasks` | 拆分為可執行任務清單 | Planning |
| `/prospec-ff` | 快速前進（story → plan → tasks 一次完成） | Planning |
| `/prospec-implement` | 按 tasks.md 逐項實作 | Execution |
| `/prospec-verify` | 驗證實作符合規格 | Execution |
| `/prospec-knowledge-generate` | 生成模組 AI Knowledge | Lifecycle |
| `/prospec-knowledge-update` | 增量更新 AI Knowledge | Lifecycle |
| `/prospec-archive` | 歸檔已完成的變更 | Lifecycle |

## 知識分層載入（Critical）

本專案採用**漸進式知識載入**，避免一次讀取所有文件造成 context window 浪費。AI Agent **必須**按層次讀取：

```
Layer 0 ─ CLAUDE.md（本檔案）
  │       Always loaded，提供全局方向與入口指引
  │       ⚠️ 不要在這層做任何實作決策
  │
  ├─ Layer 1 ─ 按需載入，每次任務開始前讀取
  │   │
  │   ├─ prospec/CONSTITUTION.md        ← 原則與硬約束
  │   │   何時讀：每次 session 開始、做架構決策前、code review 時
  │   │   為什麼：確保不違反專案原則（如 Local-First、TDD、Atomic Commit）
  │   │
  │   └─ prospec/ai-knowledge/_index.md ← 模組索引
  │       何時讀：需要了解專案結構、模組依賴關係時
  │       為什麼：快速定位要修改的模組，避免改錯地方
  │
  └─ Layer 2 ─ 按工作範圍載入，只讀需要的部分
      │
      ├─ prospec/ai-knowledge/modules/<name>/README.md  ← 特定模組詳情
      │   何時讀：實際修改該模組的程式碼時
      │   為什麼：了解模組的 API、內部結構、測試方式
      │
      ├─ prospec/ai-knowledge/_conventions.md            ← 程式碼慣例
      │   何時讀：寫新程式碼或 code review 時
      │   為什麼：確保命名、pattern、錯誤處理風格一致
      │
      ├─ docs/requirements.md                            ← 需求規格
      │   何時讀：確認功能範圍、驗證實作是否符合需求時
      │   為什麼：避免實作 Phase 2/3 的功能或遺漏 Phase 1 需求
      │
      └─ docs/plans/*.md                                 ← 設計與實作計劃
          何時讀：開始實作特定 Task 時
          為什麼：取得該 Task 的完整步驟與預期程式碼
```

### 載入規則

1. **每次新 session 開始**：讀 CLAUDE.md（自動）→ 讀 Constitution → 讀 _index.md
2. **開始實作任務前**：讀該任務涉及的模組 README + _conventions.md
3. **做架構或設計決策前**：重讀 Constitution 的相關原則
4. **禁止一次全讀**：不要在 session 開始時把所有 Layer 2 文件都讀進來，浪費 context window
5. **修改多個模組時**：逐一讀取涉及的模組 README，不要一次全部載入

### 為什麼這很重要

- Claude Code 的 context window 有限，全部載入會擠壓實際工作空間
- 漸進式載入確保每次讀取的都是**當下需要的**知識
- Constitution 必須頻繁重讀，因為它定義了不可違反的硬約束

## 注意事項

- 此檔案為 Layer 0（always loaded），保持簡潔，詳細資訊指向其他文件
- 修改架構前必須先讀 Constitution
- 新增功能前必須先讀 requirements.md 確認是否在 Phase 1 MVP 範圍內
- Phase 2/3 功能不在當前實作範圍，不得提前引入

## 主動技
為了確保你有讀到這個檔案，每次執行任務時開頭都說「記せ、規典」（始解）