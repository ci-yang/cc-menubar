# Ralph SDD 品質閘門研究報告

> 日期：2026-02-18
> 狀態：研究完成，尚未實作

## 現有檔案結構

| 檔案 | 行數 | 狀態 |
|------|------|------|
| `.ralph/ralph-sdd.sh` | 759 行 | 需修改 |
| `.ralph/templates/prompt-template.md` | 23 行 | 不動 |
| `.ralph/templates/prompt-template.generic.md` | 存在 | 不動 |
| `.ralph/templates/review-phase.md` | — | **新建** |
| `.ralph/templates/review-final.md` | — | **新建** |
| `.ralph/templates/verify.md` | — | **新建** |
| `.ralph/templates/remediate.md` | — | **新建** |

## `ralph-sdd.sh` 關鍵結構（需修改的位置）

| 區域 | 行號 | 改動類型 |
|------|------|---------|
| **配置區** (L28-55) | L32 後 | 新增 `SKIP_REVIEW=false` 變數 |
| **Promise 常數** (L42-46) | L46 後 | 新增 6 個 review/verify promise 常數 |
| **`analyze_output()`** (L428-443) | L430-442 | 擴充：新 promise 優先檢查（`REVIEW PASSED/FAILED/BLOCKED`、`VERIFY PASSED/WARNED/FAILED`），注意 `REVIEW BLOCKED` 必須在 `BLOCKED` 之前匹配 |
| **新函式區** (L423 後) | 新區段 | 新增 `run_review()`、`run_remediation()`、`run_verify_gate()` 三個函式 |
| **`main_loop()` 的 `PHASE_COMPLETE` case** (L529-544) | L530-543 | 改寫：Phase 完成 → 呼叫 `run_review("phase")` → 通過才進下一 Phase；全部完成 → `run_review("final")` → `run_verify_gate()` |
| **參數解析** (L591-629) | L617 前 | 新增 `--skip-review` flag |
| **`show_help()`** (L80-130) | L107 前 | 新增 `--skip-review` 說明 |
| **`dry_run()`** (L635-681) | L672 前 | 新增審查配置顯示 |

## `run_claude()` 的複用策略

現有 `run_claude()` (L405-422) 接受 `phase` + `iteration`，用 `PROMPT_TEMPLATE` 建 prompt。新的 review/verify 函式需要**不同模板**呼叫 Claude，有兩種做法：

- **方案 A**：新增 `run_claude_with_template(template_file, phase, iteration)` 通用函式，`run_claude()` 變成它的 wrapper
- **方案 B**：`run_review()`/`run_verify_gate()` 各自直接呼叫 `claude --dangerously-skip-permissions -p "..."`

**建議用方案 A**，避免重複 `claude` CLI 呼叫邏輯。

## 新函式設計摘要

```
run_review(type, phase, iteration)
  ├─ type="phase" → 用 review-phase.md 模板
  ├─ type="final" → 用 review-final.md 模板
  ├─ 呼叫 run_claude_with_template()
  ├─ analyze_output() 判讀 REVIEW PASSED/FAILED/BLOCKED
  └─ 回傳 0=passed, 1=failed, 2=blocked

run_remediation(phase, iteration, max_retries, review_type)
  ├─ 迴圈最多 max_retries 次
  ├─ 用 remediate.md 模板呼叫修復
  ├─ 再呼叫 run_review(review_type) 重新審查
  └─ 回傳 0=fixed, 1=exhausted

run_verify_gate(phase, iteration)
  ├─ 用 verify.md 模板觸發 /prospec-verify
  ├─ 判讀 VERIFY PASSED/WARNED/FAILED
  ├─ WARNED(B 等級) → remediate → 重新 verify（最多 2 次）
  ├─ FAILED(C/D 等級) → remediate → 重新 verify（最多 2 次）
  └─ 回傳 0=passed, 1=failed
```

## `main_loop()` 改動後的 `PHASE_COMPLETE` case 邏輯

```
PHASE_COMPLETE:
  if SKIP_REVIEW:
    → 維持原邏輯（直接進下一 Phase 或完成）
  else:
    → run_review("phase", target_phase, iteration)
    → 失敗 → run_remediation(target_phase, iteration, 3, "phase")
    → 仍失敗 → EXIT 1

    → 檢查是否還有下一 Phase
    → 無 → run_review("final", ...) → run_verify_gate() → EXIT
    → 有 → 進入下一 Phase
```

## 4 個 Prompt Template 需要的變數

所有模板都支援現有的 `{{PHASE}}`、`{{ITERATION}}`、`{{MAX_ITERATIONS}}`、`{{TASKS_FILE}}`、`{{CHANGE_NAME}}`。額外需要：

| 模板 | 額外變數 | 說明 |
|------|---------|------|
| `review-phase.md` | `{{REVIEW_TYPE}}` | "phase" |
| `review-final.md` | 無 | 固定呼叫三個 agent |
| `verify.md` | 無 | 固定觸發 `/prospec-verify` |
| `remediate.md` | `{{REVIEW_REPORT}}` | 上次審查的輸出摘要 |

## 估算改動量

| 項目 | 預估行數 |
|------|---------|
| `ralph-sdd.sh` 新增/修改 | ~120-150 行 |
| `review-phase.md` | ~25 行 |
| `review-final.md` | ~30 行 |
| `verify.md` | ~20 行 |
| `remediate.md` | ~25 行 |
| **總計** | **~220-250 行** |

## 風險點

1. **`REVIEW BLOCKED` vs `BLOCKED` 匹配順序**：`analyze_output()` 必須先檢查 `REVIEW BLOCKED` 再檢查 `BLOCKED`，否則 review 的 blocked 會被誤判為 implement 的 blocked
2. **`remediate.md` 需要注入審查報告**：目前 `build_prompt_from_template()` 不支援 `{{REVIEW_REPORT}}` 變數，需要擴充替換邏輯
3. **向後相容**：`--skip-review` 預設 `false` 代表新行為是預設開啟審查。如果想維持舊行為為預設，應反過來用 `--enable-review`。計劃中用 `--skip-review`，表示**審查預設開啟**，這是正確的設計選擇
