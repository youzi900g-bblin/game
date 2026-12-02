# Claude Code 串接 Gemini

Claude Code 透過 `.mcp.json` 的 `gemini-cli` 伺服器（套件 `gemini-mcp-tool`），呼叫本機的 Gemini CLI。用途：請 Gemini 給第二意見、看圖、審稿。

## 一次性設定（在你自己的電腦）

1. 安裝 Gemini CLI：`npm install -g @google/gemini-cli`
2. 取得 API 金鑰：到 Google AI Studio（aistudio.google.com）建立 Gemini API key。
3. 設定環境變數（不要寫進 repo）：`export GEMINI_API_KEY="你的金鑰"`
   - 也可執行 `gemini` 後用 Google 帳號登入，不必金鑰。
4. 重開 Claude Code，專案會詢問是否信任 `.mcp.json`，選允許。
5. 在 Claude Code 輸入 `/mcp`，確認 `gemini-cli` 顯示已連線。

## 使用

直接對 Claude 說「請 Gemini 看這張圖」「請 Gemini 審這份文案」，Claude 會呼叫 MCP 工具轉交。

## 注意

- 金鑰只放環境變數或 GitHub Secrets，不要提交。
- 送給 Gemini 的內容會離開本機，機敏內容不要轉交。
- 雲端 Claude Code 工作階段需在環境設定加入金鑰與對應網路主機，才能使用。
