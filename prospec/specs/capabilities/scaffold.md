# 能力規格：Scaffold

> 專案基礎建設 — Tauri 2 骨架、建置管線、主題系統、核心資料模型。

## 需求

### REQ-SCAFFOLD-001：Tauri 2 專案初始化

**描述：**
初始化 Tauri 2 專案，含 React 19 前端（Vite 打包、pnpm 套件管理）、Rust 後端啟用 `tray-icon` feature，以及後續 Story 所需的所有依賴。

**驗收條件：**
1. `pnpm tauri dev` 開啟原生 macOS 視窗並顯示 React 渲染的頁面
2. `cd src-tauri && cargo check` 編譯零錯誤
3. `Cargo.toml` 包含 tauri（含 tray-icon feature）、serde、serde_json、chrono、notify、dirs
4. `package.json` 使用 pnpm 並包含 scripts：dev:fe、build:fe、dev、build、test

**優先級：** 高

---

### REQ-SCAFFOLD-002：shadcn/ui 元件庫與主題系統

**描述：**
安裝 shadcn/ui（v3.5+）作為 UI 元件基礎，建立完整的 OKLCH 色彩主題系統，包含 light/dark 主題變數、圖表色彩變數（`--chart-1` ~ `--chart-5`），以及專案自訂模型色彩（Opus 紫色、Sonnet 藍色、Haiku 綠色）。

**驗收條件：**
1. `components.json` 已正確設定 Vite path aliases
2. `src/lib/utils.ts` 提供 `cn()` 工具函式（clsx + tailwind-merge）
3. `src/index.css` 包含 shadcn 主題變數（light + dark）與專案自訂色彩
4. 可透過 `pnpm dlx shadcn@latest add <component>` 安裝新元件

**優先級：** 高

---

### REQ-SCAFFOLD-003：Tailwind CSS v4 + 系統 Dark Mode

**描述：**
使用 `@tailwindcss/vite` plugin 設定 Tailwind CSS v4，搭配 shadcn 的 class-based dark mode（`.dark` class）。建立 `useTheme` hook 偵測 macOS 系統主題並自動切換。

**驗收條件：**
1. Tailwind utility classes 在 Tauri WebView 視窗中正確渲染
2. Dark mode 自動跟隨 macOS 系統外觀設定（透過 `matchMedia` API）
3. `useTheme` hook 監聽系統主題變化並即時切換 `<html>` 的 `.dark` class
4. 不需要 `tailwind.config.js` 檔案（v4 CSS-first 配置 + shadcn `@theme inline`）

**優先級：** 高

---

### REQ-SCAFFOLD-004：Rust StatsCache 資料模型

**描述：**
在 `src-tauri/src/models/stats.rs` 定義符合已驗證 `stats-cache.json` schema（version 2）的 Rust structs，使用 serde 反序列化搭配 camelCase 欄位重命名及預設值增加彈性。

**驗收條件：**
1. `StatsCache` struct 反序列化所有頂層欄位：version、dailyActivity、dailyModelTokens、modelUsage、hourCounts、longestSession
2. 所有巢狀 structs 正確解析其欄位
3. 可選欄位使用 `serde(default)` 處理缺失資料
4. 反序列化測試對照 fixture JSON 通過

**優先級：** 高

---

### REQ-SCAFFOLD-005：PricingConfig 含模糊模型匹配

**描述：**
在 `src-tauri/src/models/pricing.rs` 實作 `PricingConfig`，內嵌 2026 年 2 月定價，及從任意 model ID 字串擷取模型系列的模糊匹配函式。

**驗收條件：**
1. `PricingConfig::default_config()` 回傳正確定價：Opus ($5/$25/$0.50/$6.25)、Sonnet ($3/$15/$0.30/$3.75)、Haiku ($1/$5/$0.10/$1.25)
2. 模糊匹配：含 "opus" 的 model ID → Opus 定價
3. 未知模型 → 回傳 `None`
4. 至少 3 個單元測試涵蓋上述場景

**優先級：** 高

---

### REQ-SCAFFOLD-006：測試 Fixtures 與建置驗證

**描述：**
建立測試 fixture 並驗證完整雙層建置管線（Rust + React）在 macOS 上正常運作。

**驗收條件：**
1. `src-tauri/tests/fixtures/stats-cache.json` 涵蓋所有 struct 欄位
2. `cargo test` 通過至少 5 個測試
3. `pnpm build:fe` 零 TypeScript 錯誤
4. `.gitignore` 包含 Tauri 建置產物

**優先級：** 中

---

## 變更歷程

| 日期 | 變更 | 來源 |
|------|------|------|
| 2026-02-18 | 初次建立 — 新增全部 6 項需求 | scaffold-tauri-app |
| 2026-02-20 | REQ-SCAFFOLD-005 修正 — Opus 定價由 $15/$75 修正為 $5/$25 | fix-pricing-add-quota |
