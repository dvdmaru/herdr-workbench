# Herdr 工作台（Workbench）

[English](README.md) | [繁體中文](README.zh-TW.md) | 简体中文

把所有 AI agent 正在做的事列成一张清单，不管背后是哪一家。它会告诉你谁在等你、等了多久，不会再有问题被晾两天没人回。

工作台是 [Herdr](https://herdr.dev) 的一个 mod（插件面板）。作者不是工程师，平常同时开很多个 Claude Code、Codex、Antigravity 工作，常常忘记哪一个问了问题在等回复，所以做了这个。

![工作台](preview.png)

## 功能

- **一张清单看全部**：Claude Code 的后台工作，加上 Herdr 里开着的每一个 Codex、Antigravity 或其他 agent。
- **等你的排最上面**：等最久的在最前面，并显示原因（例如“要你同意一个动作”）与等了多久。
- **不容易漏看**：等你的那一行红底会一明一暗。一开始等就通知一次，超过 2 小时再通知一次。
- **两种颜色**：左边的色条是厂商（Claude 橙、Codex 绿、Antigravity 蓝），圆点是状态（等你、在跑、做完、闲置）。
- **只用键盘**：上下键选、Enter 切过去。选择会循环：在最上面再按上，会回到最下面。
- **回到原来的窗口**：Enter 会切到已经开着那个工作的标签页，没有才开新标签页。
- **开新工作**：按 `N` 选一个模型。清单是一个可以自己改的小文件。
- **周额度**：最下方显示 Claude 与 Codex 这周的订阅额度用了多少、何时重置。
- **三种语言**：英文、繁体中文、简体中文。

## 安装

需要 Herdr（桌面版）与 `python3`（macOS 自带）。

最简单的方式是请 Herdr 里的 agent 帮你装：

> Add the mod at github.com/dvdmaru/herdr-workbench

手动安装：

1. 把 `mods/workbench` 这个文件夹复制到 `~/.config/herdr-app/mods/`。
2. 打开 `~/.config/herdr-app/keys.json`，在 `global` 区加上这一行。`cmd-j` 已经有别的用途就换一个键。

   ```json
   "cmd-j": "mod.open:workbench"
   ```

3. 运行 `herdr-app check ~/.config/herdr-app/mods/workbench`，应该显示 `check passed`。
4. 按 `cmd-j`。

## 按键

| 按键 | 作用 |
|---|---|
| 上／下（或 `K`／`J`） | 选一行，到顶或到底会循环 |
| Enter | 切到那个工作 |
| `N` | 开新工作 |
| `R` | 立刻刷新（平常每 15 秒自动刷新） |
| Esc | 关闭 |

## 设置

改 `mods/workbench/config.json`：

| 设置 | 默认 | 意思 |
|---|---|---|
| `lang` | `"en"` | `"en"`、`"zh-TW"` 或 `"zh-CN"`。**要简体中文界面请改成 `"zh-CN"`** |
| `notifyAtOnce` | `true` | 有工作一开始等你就通知 |
| `nagHours` | `2` | 等超过几小时再通知一次。`0` 是关掉 |
| `doneHours` | `48` | 做完的 Claude 工作在清单里保留几小时 |
| `demo` | `false` | `true` 会显示假数据，用来试用或截图 |

改 `mods/workbench/presets.json` 可以调整“开新工作”的清单。每一项有名称、厂商（决定颜色）和要运行的命令：

```json
{ "label": "Claude Code · Opus · high effort", "vendor": "Claude", "argv": ["claude", "--model", "opus", "--effort", "high"] }
```

## 常驻在侧栏

面板也可以一直显示在 Herdr 的侧栏。在你自己复制的布局里，把某个区块的内容设成：

```json
{ "mod": "workbench", "props": { "docked": true } }
```

最简单的方式是请 Herdr 里的 agent 做：“复制我的布局，把 workbench mod 用 docked 模式放在 Agents 清单的位置”。侧栏收起时，面板会变成一条窄条：每个工作一个小方块，最上面是等你的数量。

请先复制布局再改。Herdr 更新时会还原它自己的出厂布局，复制出来的才是你的。

## 周额度

- **Codex**：不用设置。Codex 会把额度写进自己的工作记录，工作台读最新的一份。
- **Claude**：要多做一步，因为 Claude Code 只把额度交给状态栏。把状态栏收到的数据存成文件，工作台就读得到。还没有状态栏的话，在 `~/.claude/settings.json` 加上：

  ```json
  "statusLine": { "type": "command", "command": "tee ~/.claude/usage-status.json > /dev/null" }
  ```

  已经有状态栏脚本的话，让它把标准输入另存一份到 `~/.claude/usage-status.json`。订阅账号才会有额度数字。没有这个文件时，Claude 那一行就不显示。

## 它读什么、做什么

工作台不联网，也不会改你的文件。它会：

- 每 15 秒运行一次 `python3 collect.py`（就是这个文件夹里的文件）
- 读 `~/.claude/jobs/*/state.json`（Claude Code 后台工作的名称与状态）
- 读 `~/.claude/usage-status.json` 与 `~/.codex/sessions/` 下面最新的文件（只取额度数字）
- 你按 Enter 时，请 Herdr 切到某个窗格或开新标签页

## 限制

- 不显示 Antigravity 的额度，找不到来源。
- 不显示每个工作的 Context 用量，找不到可靠的来源。
- Codex 停在“是否信任这个文件夹”的提问时不算在等你，因为那时 Codex 没有上报状态。
- 在 macOS、Herdr 0.1.21 上制作与测试。

## 关于

工作台是独立制作的 mod，不是 Herdr 团队的作品，也没有合作关系。里面没有 Herdr 的代码，Herdr 要另外自行安装。

许可：[MIT](LICENSE)。
