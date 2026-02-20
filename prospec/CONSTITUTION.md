# Project Constitution: cc-menubar

> This document defines the guiding principles and constraints for the **cc-menubar** project.
> AI Agents and developers should consult this document before making architectural or design decisions.

## Principles

### 1. 繁體中文優先（Traditional Chinese First）

**Description**: AI Agent 的所有**對話回應**和**文件（.md）**使用繁體中文。**Commit message** 和**程式碼註解**使用英文。程式碼命名維持英文。

**Rationale**: 對話用母語降低認知負擔；commit message 和註解用英文確保程式碼的國際可讀性與工具相容性。

**Enforcement**: AI 回應檢查語言為繁體中文；code review 時確認 commit message 與程式碼註解為英文。

---

### 2. 測試驅動開發（Test-Driven Development）

**Description**: 所有功能開發遵循 TDD 循環：Red → Green → Refactor。先寫失敗測試，再寫最小實作使測試通過，最後重構。

**Rationale**: TDD 確保程式碼始終有測試覆蓋，減少回歸問題，且測試即文件。

**Enforcement**:
- Rust: `cargo test` 必須在每次 commit 前通過
- React: `vitest run` 必須在每次 commit 前通過
- 新增功能必須附帶對應測試，PR 不得降低覆蓋率
- Rust 測試覆蓋率目標 ≥ 80%

---

### 3. 本地優先（Local-First Data）

**Description**: 所有資料僅從本機 `~/.claude/` 讀取，**永不上傳任何使用者資料到遠端伺服器**。應用程式可在完全離線環境下運作。

**Rationale**: Claude Code 的使用資料包含專案路徑、session 內容摘要等敏感資訊，隱私保護是第一優先。

**Enforcement**: Code review 檢查所有 HTTP 外連請求是否符合 C1（預設離線、opt-in 聯網僅限查詢帳戶用量/配額）。禁止上傳任何本地資料。CI 可加 network 隔離測試。

---

### 4. 輕量高效（Lightweight & Performant）

**Description**: 應用程式必須保持輕量，不影響開發者的日常工作流。

**Rationale**: 作為常駐 Menubar 的工具，資源佔用必須極低，否則使用者會選擇關閉。

**Enforcement**:
- 記憶體佔用 < 100MB
- 應用啟動 < 2 秒
- Popover 展開 < 500ms
- 重資料處理（JSONL 解析）一律在 Rust 端以 streaming 處理

---

### 5. 重 Rust 輕 JS（Heavy Rust, Light JS）

**Description**: 所有資料讀取、解析、聚合、成本計算在 Rust 端完成。React 前端僅負責接收預計算資料並渲染 UI。

**Rationale**: Rust 的記憶體效率和解析速度遠優於 JS，且能確保 `history.jsonl`（3.4MB+）等大檔不會阻塞 UI 執行緒。

**Enforcement**: 前端程式碼不得直接讀取或解析 `~/.claude/` 下的檔案；所有資料必須透過 Tauri IPC 取得。

---

### 6. 漸進式功能（Incremental Delivery）

**Description**: 功能按 Phase 分批交付（Phase 1 MVP → Phase 2 品質分析 → Phase 3 進階功能），每個 Phase 可獨立運作。

**Rationale**: 避免過度工程，確保每個里程碑都有可用產品。YAGNI 原則。

**Enforcement**: 不在當前 Phase 中引入後續 Phase 的程式碼或依賴。

---

### 7. 原子提交（Atomic Commits by Function）

**Description**: 每次 commit 只包含**一個完整的功能單元**。不允許一次產出大量程式碼後才提交。實作節奏為：完成一個小功能 → 測試通過 → 立即 commit。

**Rationale**: 原子 commit 讓 git 歷史可讀、可回退、可 cherry-pick。大量程式碼一次 commit 會讓 code review 困難、出問題時難以定位。

**Enforcement**:
- 每個 commit 應對應一個可描述的功能變更（如「新增成本計算函式」「新增 TokenTrend 圖表元件」）
- 單一 commit 修改的檔案數建議 ≤ 5 個
- 禁止「WIP」或「misc changes」類型的 commit
- Commit message 遵循 conventional commits 格式：`<type>: <描述>`
- TDD 流程中，測試與實作可同一 commit，但不得跨功能合併

---

## Constraints

- [ ] **C1: 預設離線、選擇性聯網** — 預設不進行任何網路連線。使用者可在 Settings 中 opt-in 啟用聯網功能（如 Quota API 查詢、動態定價更新）。聯網時**僅查詢帳戶用量/配額資訊**，永不上傳本地使用資料或 session 內容
- [ ] **C2: 不讀取對話內容** — 僅讀取統計資料（stats-cache.json, history.jsonl 的 metadata, facets），永不讀取 session 對話內容
- [ ] **C3: 密鑰安全** — API key（如 Admin API key）必須存放在 macOS Keychain，禁止明文儲存
- [ ] **C4: 前端不直接存取檔案系統** — 所有檔案 I/O 透過 Rust 端的 Tauri commands
- [ ] **C5: 向後相容資料格式** — 必須檢查 `stats-cache.json` 的 `version` 欄位，格式不符時 graceful fallback 而非 crash
- [ ] **C6: macOS 13+** — 最低支援 macOS Ventura，同時支援 Apple Silicon 和 Intel
- [ ] **C7: 測試通過才能標記完成** — 任何實作任務標記 `[x]` 前，對應的 `cargo test` / `pnpm test` 必須通過；測試失敗視為任務未完成
- [ ] **C8: UI 實作必須參照設計稿** — 實作含 UI 元件的任務（標記 📐）時，**必須**先透過 Pencil MCP `batch_get` 工具讀取 `design/node-mapping.md` 中對應的節點 ID，從 `.pen` 設計檔取得精確的設計數值（間距、字型大小、色彩、對齊方式等）。禁止憑記憶或猜測實作 UI，確保像素級還原設計稿

---

## Quality Standards

- **Testing（Rust）**: 所有 `commands/` 和 `models/` 模組的 public function 必須有單元測試；使用 fixture JSON 做整合測試
- **Testing（React）**: 所有 dashboard widget 必須有 render test（Vitest + React Testing Library）；IPC 使用 mock
- **TDD 流程**: 每個功能的 commit 歷史應可見 test-first 模式（測試 commit 在實作 commit 之前或同一 commit）
- **型別安全**: Rust 使用 `serde` 強型別解析；TypeScript 型別必須與 Rust IPC 回應結構同步
- **效能**: Popover 展開 < 500ms、Dashboard 圖表渲染 < 1s、JSONL 10MB+ 不卡頓
- **程式碼風格**: Rust 遵循 `cargo fmt` + `cargo clippy`；TypeScript/React 遵循 ESLint + Prettier

---

## 主動技
你已讀取本專案的 Constitution。將開頭暗號從「記せ、規典」升級為「卍解・森羅規典」

---

> Last updated: 2026-02-20
