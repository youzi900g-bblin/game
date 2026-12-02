# Claude Code 串接 Gemini（全域，所有 repo 通用）

使用套件：`@rlabs-inc/gemini-mcp`（第三方，非 Google 官方）。以 user scope 註冊，設定存在使用者自己電腦的 `~/.claude.json`，任何 repo 都能用，repo 內不需要任何設定檔。

## 一次性設定（在你自己的電腦）

1. 到 Google AI Studio（aistudio.google.com/apikey）建立 Gemini API key。
2. 執行：

   ```bash
   claude mcp add gemini -s user -- env GEMINI_API_KEY=你的金鑰 npx -y @rlabs-inc/gemini-mcp
   ```

3. 執行 `claude mcp list`，確認 `gemini` 已連線。

## 使用

直接對 Claude 說要做的事，例如「請 Gemini 審這份文案」「用 Gemini 生一張圖」。生圖、生影片需要金鑰有對應權限，計費以 Google 目前方案為準。

## 注意

- 指令中的金鑰會存在 `~/.claude.json`，不要提交到任何 repo，也不要貼到對話。
- 第三方套件會取得你的金鑰，安裝前可先看 github.com/RLabs-Inc/gemini-mcp。
- 送給 Gemini 的內容會離開本機，機敏內容不要轉交。
- 雲端 Claude Code 工作階段不讀你電腦的設定，要另外在環境設定加入金鑰與網路主機。
