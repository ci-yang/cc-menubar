# fix-token-double-counting — 歸檔摘要

- **歸檔日期**: 2026-02-20
- **原始建立**: 2026-02-20
- **品質等級**: A（經 ccusage 交叉驗證，93/93 測試通過，0 clippy 警告）

## 使用者故事

身為**監控 API 成本的開發者**，
我希望 cc-menubar 的 token 計數與 ccusage 參考工具在 5% 容差內對齊，
以便我能信賴顯示的數字來做預算決策。

## 受影響模組

| 模組 | 影響程度 | 說明 |
|------|---------|------|
| commands | 高 | Session 解析器：subagents 排除、messageId:requestId 去重、synthetic 模型過濾、本地時區 |
| models | 中 | SessionRecord：新增 parentUuid、isSidechain、requestId、message.id 欄位 |

## 需求

| REQ ID | 狀態 | 說明 |
|--------|------|------|
| REQ-DATA-001 | 修改 | Session JSONL 解析器 — 排除 subagents/、依 messageId:requestId 去重、過濾 synthetic、本地時區 |
| REQ-DATA-008 | 新增 | 新模型版本定價覆蓋（sonnet-4-6 模糊匹配） |

## 完成狀態

- **任務**: 17/17 (100%)
- **驗收標準**: 4/4 達成
- **測試**: 93/93 通過，0 clippy 警告
- **驗證**: 今日 tokens 偏差 1.0%，今日成本偏差 1.0%（對比 ccusage）

## 提交記錄

1. `b33cc3e` feat: add parentUuid and isSidechain fields to SessionRecord
2. `5f1da65` fix: exclude subagents directory from session scanning
3. `9a56a90` fix: switch dedup strategy from uuid to messageId:requestId
4. `4803608` fix: store only deduped messages in SessionAggregates
5. `b005932` fix: filter out synthetic model records from token counting
6. `1cb4195` fix: use system local timezone for date calculations

## Knowledge 更新

以下模組文件可能需要更新：
- `prospec/ai-knowledge/modules/commands/README.md`
- `prospec/ai-knowledge/modules/models/README.md`
