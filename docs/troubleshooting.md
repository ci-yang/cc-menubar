# 疑難排解

## ~/.claude/ 目錄不存在

**症狀**：應用啟動後 Popover 顯示空狀態，終端機出現 `[watcher] ~/.claude/ does not exist, skipping`。

**原因**：尚未安裝或使用過 Claude Code CLI。

**解決方案**：
1. 安裝 Claude Code CLI：`npm install -g @anthropic-ai/claude-code`
2. 執行一次 `claude` 命令，CLI 會自動建立 `~/.claude/` 目錄和 `projects/` 子目錄
3. 進行至少一次對話，產生 `.jsonl` session 檔案
4. 重新啟動 CC Menubar

## Popover 顯示空狀態

**症狀**：點擊 tray icon 後 Popover 顯示 "No data"，所有數值為零。

**可能原因**：

1. **無 session 檔案**：確認 `~/.claude/projects/` 下有 `.jsonl` 檔案
   ```bash
   find ~/.claude/projects -name "*.jsonl" | head -5
   ```

2. **JSONL 格式問題**：確認檔案包含 `type: "assistant"` 的記錄
   ```bash
   head -5 ~/.claude/projects/*/session*.jsonl
   ```

3. **所有記錄被過濾**：如果所有 assistant 記錄的 model 都是 `<synthetic>`，它們會被過濾掉

4. **File Watcher 未啟動**：檢查終端機是否有 `[watcher]` 開頭的錯誤訊息

## 首次 Rust 編譯耗時很長

**症狀**：第一次執行 `pnpm tauri dev` 時，Rust 編譯需要數分鐘。

**原因**：Rust 首次編譯需要下載和編譯所有依賴 crate。後續增量編譯會快很多。

**加速方案**：安裝 `sccache` 來快取編譯產物：
```bash
# 安裝 sccache
brew install sccache

# 設定環境變數（加到 ~/.zshrc）
export RUSTC_WRAPPER=sccache
```

設定後，跨專案的 Rust 編譯會共享快取，顯著加速。

## Vite Dev Server 連接埠衝突

**症狀**：`pnpm tauri dev` 啟動失敗，提示 port 5173 already in use。

**解決方案**：

1. 關閉佔用 5173 連接埠的程序：
   ```bash
   lsof -i :5173
   kill -9 <PID>
   ```

2. 或者修改 Vite 開發伺服器連接埠。在 `vite.config.ts` 中加入：
   ```typescript
   server: {
     port: 5174,
   }
   ```
   同時更新 `src-tauri/tauri.conf.json` 中的 `devUrl`：
   ```json
   "devUrl": "http://localhost:5174"
   ```

## Tauri 建置失敗

**症狀**：`pnpm build` 失敗，出現 Xcode 相關錯誤。

**前提條件**：
1. 確認已安裝 Xcode Command Line Tools：
   ```bash
   xcode-select --install
   ```

2. 確認 Rust 已安裝且為最新版：
   ```bash
   rustup update
   ```

3. 確認 Tauri CLI 版本與專案相容：
   ```bash
   cargo install tauri-cli
   ```

## NSPanel 相關錯誤

**症狀**：應用啟動時 panic，訊息包含 "Failed to convert main window to NSPanel" 或類似 NSPanel 錯誤。

**原因**：`tauri_nspanel` 需要啟用 macOS Private API。

**解決方案**：確認 `src-tauri/tauri.conf.json` 中有以下設定：
```json
{
  "app": {
    "macOSPrivateApi": true
  }
}
```

如果已有此設定仍出錯，可能是 `tauri_nspanel` 版本與 Tauri 版本不相容。檢查 `src-tauri/Cargo.toml` 中的版本相容性。

## 成本顯示 $0.00

**症狀**：有 token 使用量但成本始終顯示 $0.00。

**可能原因**：

1. **未知模型名稱**：模型 ID 不包含 `opus`、`sonnet` 或 `haiku` 關鍵字，無法匹配到定價。

2. **除錯步驟**：
   ```bash
   # 查看 session 檔案中的模型名稱
   grep -o '"model":"[^"]*"' ~/.claude/projects/*/session*.jsonl | sort -u
   ```
   確認模型名稱包含 `opus`、`sonnet` 或 `haiku`（大小寫不敏感）。

3. **注意**：`stats-cache.json` 中的 `costUSD` 欄位永遠為 0，這是 Claude Code CLI 的已知行為，不是 bug。CC Menubar 從 token 數和定價表自行計算成本。

## 配額顯示 "不可用"

**症狀**：配額區域顯示 "unavailable" 或 `available: false`。

**原因**：配額查詢需要滿足以下條件：

1. **Settings 中啟用 networking**：在 Dashboard -> Settings 頁面將 "Networking" 開關開啟。

2. **macOS Keychain 中有 OAuth token**：CC Menubar 讀取 Claude Code CLI 儲存的 OAuth token。如果未透過 CLI 登入過，token 不存在。

3. **網路連線正常**：需要能存取 Anthropic API。

**解決方案**：
1. 開啟 Dashboard -> Settings -> 啟用 Networking
2. 確認已透過 `claude` CLI 登入
3. 確認網路連線正常

## File Watcher 未偵測到變更

**症狀**：使用 Claude Code CLI 後，Popover 數據未自動更新。

**可能原因與解決方案**：

1. **原生 watcher 失敗**：檢查終端機是否有 `[watcher] native watcher failed, falling back to polling` 訊息。降級到輪詢模式後，更新延遲最多 30 秒。

2. **debounce 窗口**：File Watcher 有 500ms 的 debounce 機制，短時間內的連續變更會被合併。

3. **監聽範圍**：Watcher 只監聽 `~/.claude/` 目錄，且只對 `.jsonl` 和 `stats-cache.json` 的建立/修改/刪除事件做出反應。其他檔案類型的變更會被忽略。

4. **手動觸發更新**：關閉並重新開啟 Popover（點擊兩次 tray icon）可重新觸發資料載入。

## 相關文件

- [架構概覽](./architecture.md) -- 了解系統結構有助於診斷問題
- [資料流](./data-flow.md) -- 了解資料處理流程
- [主題與樣式](./theming.md) -- 主題相關問題
