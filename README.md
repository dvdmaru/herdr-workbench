# Workbench for Herdr

English | [繁體中文](README.zh-TW.md) | [简体中文](README.zh-CN.md)

One list of everything your AI agents are doing, whichever company makes them. It shows who is waiting for you and for how long, so nothing sits unanswered for two days.

Workbench is a mod (an add-on panel) for [Herdr](https://herdr.dev). It was made by a non-engineer who runs many Claude Code, Codex and Antigravity sessions at once and kept forgetting which one had asked a question.

![Workbench](preview.png)

## What it does

- **One list for every agent.** Claude Code background sessions, plus every Codex, Antigravity or other agent open in Herdr.
- **Waiting first.** Work that needs you is on top, longest wait first, with the reason ("asks you to approve an action") and the wait time.
- **Hard to miss.** A waiting row pulses red. You get one notification the moment the wait starts and one more after 2 hours.
- **Two kinds of color.** The stripe on the left is the vendor (Claude orange, Codex green, Antigravity blue). The dot is the status (needs you, working, done, idle).
- **Keyboard only.** Up and Down to pick, Enter to go there. The selection wraps around: Up from the top lands on the bottom.
- **Back to the same window.** Enter takes you to the tab that already shows that session. It opens a new tab only when there is none.
- **Start new work.** Press `N` and pick a model. The list is a small file you can edit.
- **Weekly quota.** The bottom shows how much of the week's subscription quota Claude and Codex have used and when it resets.
- **Three languages.** English, Traditional Chinese, Simplified Chinese.

## Install

You need Herdr (desktop app) and `python3`, which macOS already has.

The easy way is to ask the agent in Herdr:

> Add the mod at github.com/dvdmaru/herdr-workbench

By hand:

1. Copy the folder `mods/workbench` into `~/.config/herdr-app/mods/`.
2. Open `~/.config/herdr-app/keys.json` and add this line to the `global` section. Pick another key if you already use `cmd-j`.

   ```json
   "cmd-j": "mod.open:workbench"
   ```

3. Run `herdr-app check ~/.config/herdr-app/mods/workbench`. It should say `check passed`.
4. Press `cmd-j`.

## Keys

| Key | What it does |
|---|---|
| Up / Down (or `K` / `J`) | Pick a row. Wraps around at both ends. |
| Enter | Go to that work |
| `N` | Start new work |
| `R` | Refresh now (it refreshes by itself every 15 seconds) |
| Esc | Close |

## Settings

Edit `mods/workbench/config.json`:

| Setting | Default | Meaning |
|---|---|---|
| `lang` | `"en"` | `"en"`, `"zh-TW"` or `"zh-CN"` |
| `notifyAtOnce` | `true` | Notify the moment work starts waiting for you |
| `nagHours` | `2` | Notify again after work has waited this many hours. `0` turns it off. |
| `doneHours` | `48` | Keep finished Claude sessions in the list for this many hours |
| `demo` | `false` | `true` shows made-up rows, to try the panel or take a screenshot |

Edit `mods/workbench/presets.json` to change the "Start new work" list. Each entry has a label, a vendor (for the color) and the command to run:

```json
{ "label": "Claude Code · Opus · high effort", "vendor": "Claude", "argv": ["claude", "--model", "opus", "--effort", "high"] }
```

## Keep it in the sidebar

The panel can also stay in Herdr's sidebar all the time. In a copy of your layout, set a block's content to:

```json
{ "mod": "workbench", "props": { "docked": true } }
```

The easy way is to ask the agent in Herdr: "Copy my layout and put the workbench mod, docked, where the Agents list is." When the sidebar is collapsed, the panel becomes a narrow strip: one small square per piece of work, with the number waiting at the top.

Copy the layout first. Herdr restores its own shipped layouts when it updates, and a copy is yours to keep.

## Weekly quota

- **Codex**: works with no setup. Codex writes its quota into its own session logs and Workbench reads the newest one.
- **Claude**: needs one small step, because Claude Code gives the quota only to its status line. Save the status line input to a file and Workbench will read it. If you have no status line yet, add this to `~/.claude/settings.json`:

  ```json
  "statusLine": { "type": "command", "command": "tee ~/.claude/usage-status.json > /dev/null" }
  ```

  If you already have a status line script, make it save its standard input to `~/.claude/usage-status.json`. The quota appears for subscription accounts. Without the file, the Claude line is simply not shown.

## What it reads and what it does

Workbench does not use the network and does not change your files. It:

- runs `python3 collect.py` (the file in this folder) every 15 seconds
- reads `~/.claude/jobs/*/state.json` (the names and status of Claude Code background sessions)
- reads `~/.claude/usage-status.json` and the newest files under `~/.codex/sessions/` (quota numbers only)
- asks Herdr to focus a pane or open a new tab when you press Enter

## Limits

- Antigravity quota is not shown. No source for it was found.
- Context usage per session is not shown. No reliable source for it was found.
- A Codex agent sitting at its "trust this folder" question does not count as waiting, because Codex reports no status at that moment.
- Made and tested on macOS with Herdr 0.1.21.

## About

Workbench is an independent mod. It is not made by or affiliated with the Herdr team. It contains no Herdr code: Herdr is a separate program you install yourself.

License: [MIT](LICENSE).
