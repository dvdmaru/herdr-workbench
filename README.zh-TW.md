# Herdr 工作台（Workbench）

[English](README.md) | 繁體中文 | [简体中文](README.zh-CN.md)

把所有 AI agent 正在做的事列成一張清單，不管背後是哪一家。它會告訴你誰在等你、等了多久，不會再有問題被晾兩天沒人回。

工作台是 [Herdr](https://herdr.dev) 的一個 mod（外掛面板）。作者不是工程師，平常同時開很多個 Claude Code、Codex、Antigravity 工作，常常忘記哪一個問了問題在等回覆，所以做了這個。

![工作台](preview.png)

## 功能

- **一張清單看全部**：Claude Code 的背景工作，加上 Herdr 裡開著的每一個 Codex、Antigravity 或其他 agent。
- **等你的排最上面**：等最久的在最前面，並顯示原因（例如「要你同意一個動作」）與等了多久。
- **不容易漏看**：等你的那一列紅底會一明一暗。一開始等就通知一次，超過 2 小時再通知一次。
- **兩種顏色**：左邊的色條是廠商（Claude 橘、Codex 綠、Antigravity 藍），圓點是狀態（等你、在跑、做完、閒置）。
- **只用鍵盤**：上下鍵選、Enter 切過去。選取會循環：在最上面再按上，會回到最下面。
- **回到原本的視窗**：Enter 會切到已經開著那個工作的分頁，沒有才開新分頁。
- **開新工作**：按 `N` 選一個模型。清單是一個可以自己改的小檔案。
- **週額度**：最下方顯示 Claude 與 Codex 這週的訂閱額度用了多少、何時重置。
- **三種語言**：英文、繁體中文、簡體中文。

## 安裝

需要 Herdr（桌面版）與 `python3`（macOS 內建）。

最簡單的方式是請 Herdr 裡的 agent 幫你裝：

> Add the mod at github.com/dvdmaru/herdr-workbench

手動安裝：

1. 把 `mods/workbench` 這個資料夾複製到 `~/.config/herdr-app/mods/`。
2. 打開 `~/.config/herdr-app/keys.json`，在 `global` 區加上這一行。`cmd-j` 已經有別的用途就換一個鍵。

   ```json
   "cmd-j": "mod.open:workbench"
   ```

3. 執行 `herdr-app check ~/.config/herdr-app/mods/workbench`，應該顯示 `check passed`。
4. 按 `cmd-j`。

## 按鍵

| 按鍵 | 作用 |
|---|---|
| 上／下（或 `K`／`J`） | 選一列，到頂或到底會循環 |
| Enter | 切到那個工作 |
| `N` | 開新工作 |
| `R` | 立刻更新（平常每 15 秒自動更新） |
| Esc | 關閉 |

## 設定

改 `mods/workbench/config.json`：

| 設定 | 預設 | 意思 |
|---|---|---|
| `lang` | `"en"` | `"en"`、`"zh-TW"` 或 `"zh-CN"`。**要中文介面請改成 `"zh-TW"`** |
| `notifyAtOnce` | `true` | 有工作一開始等你就通知 |
| `nagHours` | `2` | 等超過幾小時再通知一次。`0` 是關掉 |
| `doneHours` | `48` | 做完的 Claude 工作在清單裡保留幾小時 |
| `demo` | `false` | `true` 會顯示假資料，用來試用或截圖 |

改 `mods/workbench/presets.json` 可以調整「開新工作」的清單。每一項有名稱、廠商（決定顏色）和要執行的指令：

```json
{ "label": "Claude Code · Opus · high effort", "vendor": "Claude", "argv": ["claude", "--model", "opus", "--effort", "high"] }
```

## 常駐在側欄

面板也可以一直顯示在 Herdr 的側欄。在你自己複製的版面裡，把某個區塊的內容設成：

```json
{ "mod": "workbench", "props": { "docked": true } }
```

最簡單的方式是請 Herdr 裡的 agent 做：「複製我的版面，把 workbench mod 用 docked 模式放在 Agents 清單的位置」。側欄收合時，面板會變成一條窄條：每個工作一個小方塊，最上面是等你的數量。

請先複製版面再改。Herdr 更新時會還原它自己的出廠版面，複製出來的才是你的。

## 週額度

- **Codex**：不用設定。Codex 會把額度寫進自己的工作紀錄，工作台讀最新的一份。
- **Claude**：要多做一步，因為 Claude Code 只把額度交給狀態列。把狀態列收到的資料存成檔案，工作台就讀得到。還沒有狀態列的話，在 `~/.claude/settings.json` 加上：

  ```json
  "statusLine": { "type": "command", "command": "tee ~/.claude/usage-status.json > /dev/null" }
  ```

  已經有狀態列腳本的話，讓它把標準輸入另存一份到 `~/.claude/usage-status.json`。訂閱帳號才會有額度數字。沒有這個檔案時，Claude 那一行就不顯示。

## 它讀什麼、做什麼

工作台不連網路，也不會改你的檔案。它會：

- 每 15 秒執行一次 `python3 collect.py`（就是這個資料夾裡的檔案）
- 讀 `~/.claude/jobs/*/state.json`（Claude Code 背景工作的名稱與狀態）
- 讀 `~/.claude/usage-status.json` 與 `~/.codex/sessions/` 底下最新的檔案（只取額度數字）
- 你按 Enter 時，請 Herdr 切到某個窗格或開新分頁

## 限制

- 不顯示 Antigravity 的額度，找不到來源。
- 不顯示每個工作的 Context 用量，找不到可靠的來源。
- Codex 停在「是否信任這個資料夾」的提問時不算在等你，因為那時 Codex 沒有回報狀態。
- 在 macOS、Herdr 0.1.21 上製作與測試。

## 關於

工作台是獨立製作的 mod，不是 Herdr 團隊的作品，也沒有合作關係。裡面沒有 Herdr 的程式碼，Herdr 要另外自行安裝。

授權：[MIT](LICENSE)。
