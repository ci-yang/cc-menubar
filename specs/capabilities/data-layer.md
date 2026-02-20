# data-layer — 能力規格

## 概述

資料層能力，負責讀取、解析、聚合 Claude Code 本地 session 資料（`~/.claude/projects/`）並計算成本。涵蓋 JSONL session 解析、token 聚合、成本計算、定價設定及檔案監控。

**狀態**: 啟用中
**最後更新**: 2026-02-20
**模組**: commands, models

## 需求

### REQ-DATA-001：Session JSONL 解析器

Session 解析器掃描 `~/.claude/projects/` 目錄，收集、解析並聚合 JSONL session 檔案中的 token 用量。

**情境：**

- 當掃描 session 目錄時，`collect_jsonl_files()` 遞迴遍歷所有子目錄，**但跳過**名為 `subagents` 的目錄
- 當一個 session 同時有父和子 agent 記錄時，僅計算父 session 的 usage（不雙重計算）
- 當多個專案的 JSONL 檔案包含相同 API 回應（相同 `message.id` + `requestId`）時，使用組合鍵 `{message.id}:{requestId}` 去重
- 當記錄缺少 `message.id` 或 `requestId` 時，回退至 `uuid` 欄位進行去重
- 當記錄完全沒有去重鍵時，一律納入計算（不靜默遺失資料）
- 當記錄的 model 為 `<synthetic>` 時，予以過濾（內部佔位符，非真實 API 呼叫）
- 當將 timestamp 轉換為日期進行每日聚合時，使用系統本地時區（對齊使用者的牆鐘時間，非 UTC）
- 當比較 cc-menubar 與 ccusage 參考工具的總計時，token 和成本比率在 1.05x 以內

**新增於**: build-rust-data-layer (2026-02-19)
**修改於**: fix-token-double-counting (2026-02-20)

---

### REQ-DATA-002：成本計算引擎

根據 token 用量和模型專屬定價計算 USD 成本。

**情境：**

- 當計算訊息成本時，公式為 `(input×inputPrice + output×outputPrice + cacheRead×cacheReadPrice + cacheCreation×cacheWritePrice) / 1_000_000`
- 當模型為未知（非 opus/sonnet/haiku 家族）時，成本預設為 $0.00
- 當計算每日成本時，條目按本地日期分組並遞增排序
- 當計算模型成本時，條目包含百分比分佈並按成本遞減排序

**新增於**: build-rust-data-layer (2026-02-19)

---

### REQ-DATA-008：新模型版本定價覆蓋

確保新發佈的 Claude 模型版本透過模糊匹配正確對應至定價 tier。

**情境：**

- 當 JSONL 記錄包含模型 ID `claude-sonnet-4-6` 時，匹配至 Sonnet tier 定價
- 當 JSONL 記錄包含模型 ID `claude-opus-4-6` 時，匹配至 Opus tier 定價
- 當出現不屬於 opus/sonnet/haiku 的模型家族時，`get_pricing()` 回傳 `None`（$0.00）
- 當某模型家族的定價變更時，僅需在 `PricingConfig` 單一位置更新即可全域生效

**新增於**: fix-token-double-counting (2026-02-20)

---

## 邊界情況

- 空 `subagents/` 目錄：不影響掃描
- 深層巢狀的非 subagent 目錄：照常遞迴掃描
- 混合 UUID/無 UUID 記錄：向後相容（uuid 回退，再無鍵則一律納入）
- 跨專案子 agent（位於 `-subtask-workspaces-`）：視為獨立頂層專案
- Token 數為零的記錄：納入聚合（成本 = $0.00）

## 成功標準

- **SC-001**：Token 計數比率 vs ccusage ≤ 1.05x
- **SC-002**：成本比率 vs ccusage ≤ 1.05x
- **SC-003**：所有既有測試通過（無迴歸）
- **SC-004**：新模型版本在單元測試中正確定價

## 變更歷史

| 日期 | 變更 | 影響 | REQs |
|------|------|------|------|
| 2026-02-19 | build-rust-data-layer | 初始 session 解析器、成本引擎、定價設定 | REQ-DATA-001, REQ-DATA-002 |
| 2026-02-20 | fix-token-double-counting | subagents 排除、messageId:requestId 去重、synthetic 過濾、本地時區、sonnet-4-6 定價 | REQ-DATA-001, REQ-DATA-008 |
