# Workbench

One list of everything the person's agents are doing, from every vendor: Claude Code background sessions plus every agent open in Herdr. Work that waits for the person is on top with how long it has waited. They pick a row with Up and Down and press Enter to go there.

![Workbench](preview.png)

## What you see

A pop-up panel 520px wide, 80% of the window high, 40px from the top. It can also sit docked in a sidebar. Text is 12.5px; second lines and labels are 11px. Top to bottom:

1. **Header**, 34px, bottom border. Left: the title "Workbench" in semibold. Right: "2 waiting for you" in the theme's blocked color, or "Nobody is waiting" in dim; then a small bordered button "+ New".
2. **List**, scrolls. Up to four sections in this order, each only when it has rows: Needs you, Working, Done, Idle. A section heading is 11px semibold in the status color, followed by its count in dim.
3. **Row**, two lines.
   - A 3px vertical stripe on the far left in the vendor color.
   - Line 1: a status mark, the name, and the time on the right. For "Needs you" the mark is a small pill reading "YOU" (blocked color on a 15% tint of it), the name is semibold, and the time reads "waited 3 h". Other statuses get a 7px dot in the status color (hollow for idle) and a plain time such as "4 min".
   - Line 2, indented 21px: the vendor name in semibold in the vendor color, then model and detail in dim, truncated.
   - The picked row has the theme's selected background.
4. Under the Done section, one dim line: "12 older finished ones not shown".
5. **Quota**, top border, one line per vendor that has data: the vendor name in its color (46px wide), ten cells `▰▱` filled to the nearest 10%, then "42% of week · resets in 2 d". At 80% or more the cells and text turn to the blocked color. Data older than 6 hours gets " (as of 7 h ago)".
6. **Footer**, 26px, pop-up only: key hints on the left, a three-dot legend "Claude Codex Agy" on the right.

Vendor colors are fixed so they never look like a status: Claude `#D97757`, Codex `#19C39C`, Antigravity and Gemini `#5B9DF9`. Status colors come from the theme: `blocked`, `working`, `done`, `dim`.

**Start new work** replaces the list: a dim hint line, then one row per preset with the vendor stripe and the label.

**Docked and narrower than 160px**, the panel becomes a strip: a round badge with the number waiting (blocked color when above zero), then one 26px square per piece of work with a 2px frame in the vendor color and the status dot in the middle ("!" on a tinted background for waiting work), then "C42%" and "X15%" at the bottom.

## How it behaves

- **blocked**: section "Needs you", sorted longest wait first. The second line starts with the reason, from the `kind` the agent reported: permission reads "asks you to approve an action". The row has a 8% tint of the blocked color and, above it, a 30% layer whose opacity loops from 0 to 1 every 1300ms, so the row pulses. The picked row does not pulse. One warning notification is sent when the wait starts (only for waits younger than 10 minutes, so opening Herdr does not send a burst). Once the wait passes `nagHours` (default 2) the time turns semibold in the blocked color and one more notification is sent.
- **working**, **done**, **idle**: most recent first. Only the 12 newest done rows are shown (6 when docked); the rest are counted in the "older" line.
- The window badge shows the number waiting, or nothing.
- Up / Down or K / J pick a row and wrap around at both ends. The list scrolls to keep the picked row in view.
- Enter or a click goes to the work:
  - a Claude background session: focus the Claude pane whose terminal title equals the session name; else select a tab with that name; else open a new tab running `claude attach <id>`
  - an agent in a pane: focus that pane
  - an agent without a pane: peek at its terminal
- N or the "+ New" button opens "Start new work". Enter or a click starts the preset in a new tab. Esc goes back. When docked, "+ New" opens the same mod as a 460 by 380 dialog with `props.mode = "new"`.
- R refreshes now. It refreshes by itself every 15 seconds while the window is visible.
- Esc closes the pop-up.
- A pop-up takes the keyboard when it opens. A docked copy never takes it.

## Built from

- One mod, `mods/workbench/`: `main.js`, `collect.py`, `presets.json`, `config.json`, `mod.json`. No layout file and no shipped mods.
- `mod.json`: `place: "none"`, `focusable: true`, an `overlay` of kind `popup` at the top, and one palette entry running `mod.open {name: "workbench"}`.
- `keys.json`: `cmd-j` runs `mod.open:workbench`.
- Props: `docked` (true in a layout block), `mode` ("new" opens on the start list), `overlay` (set by Herdr for a pop-up).
- From `herdr`: `agents`, `terminals`, `spaces`, `exec`, `run`, `theme`, `props`, `closeOverlay`, `openOverlay`, `notify`, `setBadge`, `window`, `appHome`, `checking`, `nextCommand`, `shared`, `setShared`.
- Commands: `pane.focus`, `terminal.peek`, `space.select`, `tab.select`, `tab.new`.
- Programs: `python3 collect.py`, 10 second timeout. It prints one JSON object: `jobs`, `older_done`, `quota`, `presets`, `config`, `now`. It reads
  - `~/.claude/jobs/*/state.json`: `name`, `state`, `tempo`, `detail`, `updatedAt`, `daemonShort`, `respawnFlags`. `tempo == "active"` is working, `state == "blocked"` is blocked, anything else is done. Done sessions older than `doneHours` are only counted.
  - `~/.claude/usage-status.json`: `rate_limits.seven_day.used_percentage` and `resets_at` (seconds).
  - the 8 newest `~/.codex/sessions/*/*/*/rollout-*.jsonl`: the last line holding `rate_limits`, the window whose `window_minutes` is 10080, its `used_percent` and `resets_at`.
- Rows are Claude sessions, then `agents()`, then entries of `terminals()` that are live, not in `agents()`, and blocked or working.

## Watch out

- `herdr-app check` does not run `collect.py` (`checking()` is true), so a check proves the frame only. Open the panel to see rows. Set `"demo": true` in `config.json` for made-up rows.
- `terminals()` entries have no start time. Count their wait from the first time the mod sees them in that status.
- A Claude pane showing a background session appears in both sources. Skip an `agents()` entry whose app is `claude-code` and whose cleaned title equals a session name.
- Terminal titles start with status glyphs. Strip leading non-letter characters before comparing a title to a session name.
- To go back to a session, compare terminal titles first. Tab names alone miss unnamed tabs and a second tab gets opened.
- Focus is not free at the moment a pop-up opens. Call `focus()` in `init`, then again after 150ms and 600ms, or the keys go to the pane behind it.
- The notification must fire once per wait, not once per copy of the mod. Mark it with `setShared("workbench.nag:<key>:<since>")`, and `workbench.now:<key>:<since>` for the one sent at the start.
- Pulse with `.loop("opacity", { from: 0, to: 1, period: 1300 })` on a layer that is `absolute().inset_0()` inside a `relative()` row. A timer that flips a flag and calls `cx.notify()` redraws the whole window and did not animate in testing.
- The reason comes from `terminals()`: each entry's `report.kind`. `agents()` entries carry no reason, so look the address up there.
- Scroll to the picked row by its index among all rendered children (headings included), not its index among rows.
- A docked copy learns its width from `on_size_change`. Until the first call, draw the wide version.
- A mod folder under another name must change the `MOD` constant in `main.js`, which builds the path to `collect.py`.
- Codex shows no status while it asks whether to trust a folder, so that question is not listed as waiting.
- No Antigravity quota and no per-session context usage: no source was found for either.
- Tested on macOS, Herdr 0.1.21.

## Done when

- `herdr-app check mods/workbench` passes.
- With `"demo": true`, `cmd-j` shows eight rows in four sections, two quota lines and the footer legend, as in the preview.
- Up on the first row picks the last row; Down on the last row picks the first.
- Enter on a Claude session that is already open in a tab focuses that tab, and the number of terminals stays the same.
- N lists the presets; Enter on one opens a new tab running it.
- An agent that asks for permission moves to "Needs you" within 15 seconds with its reason on the second line, its row pulses, the window badge shows the count and one notification appears.
- With `"lang": "zh-TW"` every label is in Traditional Chinese.
