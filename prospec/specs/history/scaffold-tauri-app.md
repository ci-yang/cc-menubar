# 歸檔摘要：scaffold-tauri-app

## 概述

建立 cc-menubar 的 Tauri 2 + React 專案基礎骨架。此變更建立了雙層建置管線（Rust + React）、整合 shadcn/ui 與 OKLCH 主題系統及系統 dark mode，並定義核心 Rust 資料模型用於統計解析與成本計算。

## 變更中繼資料

| 欄位 | 值 |
|------|-----|
| **名稱** | scaffold-tauri-app |
| **建立日期** | 2026-02-17 |
| **歸檔日期** | 2026-02-18 |
| **驗證等級** | A（可部署） |
| **任務完成率** | 17/17（100%） |

## 使用者故事

- **US-1**：初始化 Tauri 2 + React 專案，建立可運作的建置管線
- **US-2**：設定 Tailwind CSS v4 搭配系統 dark mode 與 OKLCH 主題
- **US-3**：定義 Rust 資料模型（StatsCache、PricingConfig）與測試 fixture

## 交付需求

| 需求 ID | 描述 | 優先級 |
|---------|------|--------|
| REQ-SCAFFOLD-001 | Tauri 2 專案初始化（Rust + React + Vite + pnpm） | 高 |
| REQ-SCAFFOLD-002 | shadcn/ui 元件庫與 OKLCH 主題系統 | 高 |
| REQ-SCAFFOLD-003 | Tailwind CSS v4 + 系統 dark mode（class-based .dark） | 高 |
| REQ-SCAFFOLD-004 | Rust StatsCache 資料模型與 serde 反序列化 | 高 |
| REQ-SCAFFOLD-005 | PricingConfig 含模糊模型匹配 | 高 |
| REQ-SCAFFOLD-006 | 測試 fixture 與雙層建置驗證 | 中 |

## 變更檔案

### 新增

| 檔案 | 用途 |
|------|------|
| `src-tauri/Cargo.toml` | Rust 依賴（tauri、serde、chrono、notify、dirs） |
| `src-tauri/Cargo.lock` | Rust 依賴鎖定檔 |
| `src-tauri/build.rs` | Tauri 建置腳本 |
| `src-tauri/src/main.rs` | Tauri 應用進入點 |
| `src-tauri/src/lib.rs` | 模組匯出與 Tauri builder |
| `src-tauri/src/models/mod.rs` | Models 模組再匯出 |
| `src-tauri/src/models/stats.rs` | StatsCache + 巢狀 structs（6 個測試） |
| `src-tauri/src/models/pricing.rs` | PricingConfig + 模糊匹配（7 個測試） |
| `src-tauri/tauri.conf.json` | Tauri 視窗/建置/安全設定 |
| `src-tauri/gen/schemas/` | Tauri ACL 與安全 schemas（4 個檔案） |
| `src-tauri/icons/icon.png` | 開發用佔位圖示 |
| `src-tauri/tests/fixtures/stats-cache.json` | 涵蓋所有 struct 欄位的測試 fixture |
| `index.html` | Vite HTML 進入點 |
| `tsconfig.json` | TypeScript 設定含路徑別名 |
| `vite.config.ts` | Vite + React + Tailwind CSS plugin |
| `components.json` | shadcn/ui 設定檔 |
| `src/index.css` | OKLCH 主題變數（light/dark）+ 模型色彩 |
| `src/lib/utils.ts` | cn() 工具函式（clsx + tailwind-merge） |
| `src/hooks/useTheme.ts` | macOS 系統主題偵測 hook |
| `src/main.tsx` | React 進入點含 QueryClientProvider |
| `src/App.tsx` | 佔位應用元件 |
| `package.json` | 前端依賴與腳本 |

### 修改

| 檔案 | 變更內容 |
|------|----------|
| `.gitignore` | 新增 Tauri 建置產物（src-tauri/target/、dist/） |

## 測試摘要

| 類別 | 數量 | 狀態 |
|------|------|------|
| Rust 單元測試 — stats 反序列化 | 6 | 全部通過 |
| Rust 單元測試 — pricing 匹配 | 7 | 全部通過 |
| 前端型別檢查（tsc） | — | 通過 |
| Rust lint（clippy） | — | 零警告 |
| Rust 格式化（fmt） | — | 零差異 |
| **合計** | **13** | **全部通過** |

## Commit 記錄

| Hash | 訊息 |
|------|------|
| `56b2870` | chore: initialize project with prospec, constitution, and developer guide |
| `26595a5` | feat: add Rust data models for StatsCache and PricingConfig |
| `1addbe9` | feat: add shadcn/ui theme system with Tailwind CSS v4 and dark mode |
| `f88968c` | feat: integrate QueryClientProvider and useTheme in React entry points |
| `5cba1e4` | chore: add frontend dependencies for Tailwind CSS v4 and shadcn/ui |
| `3a61d08` | chore: add Tauri 2 project skeleton with Rust entry point and config |
| `11b464f` | chore: add frontend entry points and build configuration |
| `4ff02df` | chore: add Tauri generated schemas and app icon |
| `8141979` | docs: add mandatory test execution rules and C7 constraint |

## Constitution 合規

7 項原則和 7 項約束全部驗證通過。原則平均分：4.86/5。

## 備註

- AI Knowledge 模組已生成（models、theme、app-shell）
- `useTheme.ts` 缺少獨立單元測試（partial UI scope 可接受；完整 UI 測試在 S3）
- `stats-cache.json` 的 costUSD 欄位永遠為 0；成本須從 token 數 × PricingConfig 自行計算
