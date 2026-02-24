<div align="center">
  <img src="src-tauri/icons/128x128@2x.png" alt="CC Menubar" width="120" />

  <h1>CC Menubar</h1>

  <p><strong>Claude Code CLI 即時 token 用量與成本追蹤器</strong></p>

  <p>
    <img src="https://img.shields.io/badge/Tauri-2.10-FFC131?style=for-the-badge&logo=tauri&logoColor=white" alt="Tauri" />
    <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React" />
    <img src="https://img.shields.io/badge/Rust-1.77+-DEA584?style=for-the-badge&logo=rust&logoColor=black" alt="Rust" />
    <img src="https://img.shields.io/badge/TypeScript-5.x-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
    <img src="https://img.shields.io/badge/macOS-13+-000000?style=for-the-badge&logo=apple&logoColor=white" alt="macOS" />
  </p>

  <p>
    <a href="#功能特色">功能特色</a>&nbsp;&nbsp;|&nbsp;&nbsp;<a href="#展示影片">展示影片</a>&nbsp;&nbsp;|&nbsp;&nbsp;<a href="#快速開始">快速開始</a>&nbsp;&nbsp;|&nbsp;&nbsp;<a href="docs/">文件</a>&nbsp;&nbsp;|&nbsp;&nbsp;<a href="README.md">English</a>
  </p>
</div>

<br />

原生 macOS Menubar 應用程式，讀取本機 `~/.claude/` 資料，以視覺化儀表板呈現 token 用量趨勢、模型分佈、成本分析與開發效率指標。**零配置、零網路、完全離線運作。**

---

## 展示影片

https://github.com/user-attachments/assets/3c4f93a9-19cd-4ded-a289-d219684b7ab8


---

## 功能特色

### Menubar Popover（480 x 440px）

- **常駐 Tray 圖示** -- 點擊即可透過 NSPanel 切換輕量 Popover
- **今日成本大字** -- 一眼掌握今日花費
- **用量摘要表格** -- Today / Week / Period 的 token 數與成本，含帳期剩餘天數
- **Quota 用量條** -- 透過 OAuth 即時查詢 API 配額（或離線降級）
- **7 天趨勢 Sparkline** -- 成本走勢搭配 cache 命中率
- **完整狀態處理** -- 載入骨架屏、錯誤、空白狀態

### Dashboard 視窗（800 x 600px，可調整大小）

| 分頁 | 元件 |
|------|------|
| **Overview** | 快速統計 KPI、Token 趨勢堆疊面積圖、模型分佈圓環圖、成本追蹤（日均 / 累計 / 月估） |
| **Activity** | 週間 7x6 活動熱力圖、每日趨勢長條圖、各模型 Cache 效率、Session 統計 |
| **Quota** | Gauge 儀表、Quota Dashboard（配額使用率、重置倒數） |
| **Settings** | 訂閱方案選擇、帳期起始日、網路開關 |

### 通用功能

- **即時更新** -- File watcher 監控 `~/.claude/`，資料變更自動刷新
- **深色模式** -- 自動跟隨 macOS 系統主題
- **全螢幕支援** -- NSPanel + FullScreenAuxiliary 行為
- **Token 去重** -- `messageId:requestId` 複合鍵，避免跨 session 重複計算

---

## 快速開始

### 環境需求

| 工具 | 版本 | 安裝方式 |
|------|------|----------|
| Rust | 1.77+ | [rustup.rs](https://rustup.rs/) |
| Node.js | 20+ | [nodejs.org](https://nodejs.org/) |
| pnpm | 10.19+ | `npm i -g pnpm` |
| Xcode CLI Tools | -- | `xcode-select --install` |
| Claude Code CLI | -- | 需已產生 `~/.claude/` 資料 |

### 安裝與執行

```bash
# 複製專案
git clone https://github.com/ci-yang/cc-menubar.git
cd cc-menubar

# 安裝前端依賴
pnpm install

# 啟動開發模式（Rust + React 同時啟動）
pnpm dev
```

首次 Rust 編譯約需 2-5 分鐘，後續增量編譯約 5-15 秒。

### 驗證環境

```bash
cd src-tauri && cargo test   # 112+ 個 Rust 測試
pnpm test                    # 73+ 個 React 測試
```

---

## 技術棧

| 層次 | 技術 | 用途 |
|------|------|------|
| **桌面框架** | [Tauri 2](https://v2.tauri.app/) | Rust 後端 + WebView 前端 |
| **後端** | [Rust](https://www.rust-lang.org/) | 資料解析、聚合、成本計算、File watcher |
| **前端** | [React 19](https://react.dev/) + TypeScript | UI 渲染 |
| **UI 元件** | [shadcn/ui](https://ui.shadcn.com/) | 基於 Radix UI 的可存取元件 |
| **圖表** | [Recharts](https://recharts.org/) via shadcn Chart | 統一主題化圖表包裝 |
| **狀態管理** | [TanStack Query](https://tanstack.com/query/) | IPC 資料快取與自動更新 |
| **樣式** | [Tailwind CSS v4](https://tailwindcss.com/) | OKLCH 主題系統 |
| **視窗** | [tauri-nspanel](https://github.com/ahkohd/tauri-nspanel) | NSPanel 全螢幕 Popover |

### 架構原則

**Heavy Rust, Light JS** -- 所有資料處理在 Rust 端完成，React 只負責渲染預計算結果。

```
~/.claude/ ──> Rust（掃描、解析、去重、聚合、成本計算）
                 │
                 │  IPC（JSON, camelCase）
                 ▼
              React（TanStack Query → shadcn/ui + Recharts）
```

---

## 專案結構

```
cc-menubar/
├── src-tauri/                # Rust 後端
│   └── src/
│       ├── lib.rs            # 應用核心：IPC 註冊、Tray icon、NSPanel
│       ├── panel.rs          # NSPanel 設定
│       ├── watcher.rs        # 檔案系統監控
│       ├── commands/         # IPC 指令處理器
│       │   ├── ipc.rs        # 所有 #[tauri::command] 函式
│       │   ├── session_parser.rs  # JSONL 掃描、解析、去重
│       │   ├── cost.rs       # 成本計算引擎
│       │   └── ...
│       └── models/           # Serde 資料模型
├── src/                      # React 前端
│   ├── components/
│   │   ├── ui/               # shadcn/ui 元件
│   │   ├── popover/          # Menubar Popover 元件
│   │   └── dashboard/        # Dashboard 圖表元件
│   ├── hooks/                # TanStack Query + 主題 hooks
│   └── types/                # TypeScript 型別定義
└── video/                    # Remotion 展示影片專案
```

---

## 文件

| 文件 | 說明 |
|------|------|
| [架構概覽](docs/architecture.md) | 系統設計、視窗架構、NSPanel 細節 |
| [資料流](docs/data-flow.md) | 啟動流程、成本計算、Token 去重機制 |
| [IPC 介面參考](docs/ipc-reference.md) | 11 個 IPC 指令的完整型別與範例 |
| [測試指南](docs/testing-guide.md) | 測試框架、覆蓋率、TDD 流程 |
| [主題與樣式](docs/theming.md) | OKLCH 色彩、深色模式、Tailwind CSS v4、shadcn/ui |
| [疑難排解](docs/troubleshooting.md) | 常見問題與解決方案 |

---

## 開發指令

```bash
pnpm dev                        # 完整 Tauri 開發模式（Rust + React）
pnpm dev:fe                     # 僅前端（Vite, port 5173）
cd src-tauri && cargo test      # Rust 測試
pnpm test                       # React 測試
cd src-tauri && cargo clippy    # Rust 靜態分析
pnpm build                      # 建置 .dmg / .app
```

---

## 貢獻

歡迎貢獻！請遵循 [Conventional Commits](https://www.conventionalcommits.org/) 格式：

```
feat: add new dashboard widget
fix: correct cost calculation for cached tokens
test: add session parser edge cases
```

---

## 授權條款

[MIT](LICENSE)
