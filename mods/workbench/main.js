// Workbench: one list of everything your agents are doing, whichever vendor runs them.
// Claude Code background sessions plus every Codex / Antigravity / other agent in Herdr.
// Whoever is waiting for you is on top, with why and how long they have waited. A waiting
// row pulses and sends one notification the moment the wait starts.
// Up/Down to pick (it wraps around), Enter to go there, N to start new work, R to refresh.
// Two ways to show it: a pop-up panel (bind a key to mod.open:workbench), or docked in
// a layout's sidebar with props { docked: true }.
// Data: collect.py (Claude sessions, weekly quota, presets, config) and Herdr's own
// agents() / terminals(). It only reads. The only things it does are "go to that work"
// and "open a new tab".

import { View, div } from "gpui-kit";
import { v_flex, h_flex, ScrollHandle } from "gpui-base";
import { agents, terminals, spaces, exec, run, theme, props, closeOverlay, openOverlay, notify, setBadge, window, appHome, checking, nextCommand, shared, setShared } from "herdr";

const MOD = "workbench"; // this folder's name under mods/
const REFRESH_MS = 15000;
const STALE_MS = 6 * 3600 * 1000; // quota older than this is marked as old
const FRESH_MS = 10 * 60 * 1000; // only a wait younger than this gets the "just started waiting" notification
const PULSE_MS = 1300; // one pulse of a waiting row's background
const SECTIONS = ["blocked", "working", "done", "idle"];
const VENDOR = { "claude-code": "Claude", claude: "Claude", codex: "Codex", gemini: "Gemini", antigravity: "Agy", agy: "Agy" };
// Vendor colors are fixed so they read apart from the status colors.
const VENDOR_COLOR = { Claude: "#D97757", Codex: "#19C39C", Agy: "#5B9DF9", Gemini: "#5B9DF9" };
const DEFAULT_PRESETS = [
  { label: "Claude Code", vendor: "Claude", argv: ["claude"] },
  { label: "Codex", vendor: "Codex", argv: ["codex"] },
];

const TEXT = {
  en: {
    title: "Workbench", newTitle: "Start new work", waiting: (n) => `${n} waiting for you`, none: "Nobody is waiting",
    newWork: "+ New", blocked: "Needs you", working: "Working", done: "Done", idle: "Idle", tag: "YOU",
    waited: (s) => `waited ${s}`, now: "now", min: (n) => `${n} min`, hour: (n) => `${n} h`, day: (n) => `${n} d`,
    older: (n) => `${n} older finished ones not shown`, helper: "Helper started by another agent",
    loading: "Loading…", error: (e) => `Could not read data: ${e}`, week: (n) => `${n}% of week`, resets: (s) => `resets in ${s}`,
    old: (s) => ` (as of ${s} ago)`, noQuota: "weekly quota not available", pick: "Pick one to start in a new tab",
    hint: "↑↓ pick   Enter open   N new   R refresh", hintNew: "↑↓ pick   Enter start   Esc back",
    nagTitle: "Work is waiting for you", nagBody: (name, vendor, s) => `${name} (${vendor}) has waited ${s}`,
    nowTitle: (name) => `${name} needs you`, asks: "is waiting for your reply", asksKind: (k) => `is waiting for you (${k})`, helperAsks: "started by another agent",
    why: { permission: "asks you to approve an action", question: "asked you a question", input: "is waiting for your input", plan: "wants you to review a plan", error: "hit an error" },
  },
  "zh-TW": {
    title: "工作台", newTitle: "開新工作", waiting: (n) => `${n} 個在等你`, none: "沒有人在等你",
    newWork: "＋ 新工作", blocked: "等你", working: "在跑", done: "做完", idle: "閒置", tag: "等你",
    waited: (s) => `等了 ${s}`, now: "剛剛", min: (n) => `${n} 分`, hour: (n) => `${n} 小時`, day: (n) => `${n} 天`,
    older: (n) => `另有 ${n} 個較早做完的沒列出`, helper: "別的 agent 叫出來的幫手",
    loading: "讀取中…", error: (e) => `讀不到資料：${e}`, week: (n) => `週用 ${n}%`, resets: (s) => `${s}後重置`,
    old: (s) => `（${s}前的數字）`, noQuota: "週額度讀不到", pick: "選一個，會在新分頁開始",
    hint: "↑↓ 選　Enter 開　N 新工作　R 更新", hintNew: "↑↓ 選　Enter 開　Esc 返回",
    nagTitle: "有工作在等你", nagBody: (name, vendor, s) => `${name}（${vendor}）已經等了 ${s}`,
    nowTitle: (name) => `${name} 在等你`, asks: "在等你回覆", asksKind: (k) => `在等你（${k}）`, helperAsks: "別的 agent 叫出來的",
    why: { permission: "要你同意一個動作", question: "問了你一個問題", input: "在等你輸入", plan: "要你看過計畫", error: "出錯了，要你看一下" },
  },
  "zh-CN": {
    title: "工作台", newTitle: "开新工作", waiting: (n) => `${n} 个在等你`, none: "没有人在等你",
    newWork: "＋ 新工作", blocked: "等你", working: "在跑", done: "做完", idle: "闲置", tag: "等你",
    waited: (s) => `等了 ${s}`, now: "刚刚", min: (n) => `${n} 分`, hour: (n) => `${n} 小时`, day: (n) => `${n} 天`,
    older: (n) => `另有 ${n} 个较早做完的没列出`, helper: "别的 agent 叫出来的帮手",
    loading: "读取中…", error: (e) => `读不到数据：${e}`, week: (n) => `周用 ${n}%`, resets: (s) => `${s}后重置`,
    old: (s) => `（${s}前的数字）`, noQuota: "周额度读不到", pick: "选一个，会在新标签页开始",
    hint: "↑↓ 选　Enter 开　N 新工作　R 刷新", hintNew: "↑↓ 选　Enter 开　Esc 返回",
    nagTitle: "有工作在等你", nagBody: (name, vendor, s) => `${name}（${vendor}）已经等了 ${s}`,
    nowTitle: (name) => `${name} 在等你`, asks: "在等你回复", asksKind: (k) => `在等你（${k}）`, helperAsks: "别的 agent 叫出来的",
    why: { permission: "要你同意一个动作", question: "问了你一个问题", input: "在等你输入", plan: "要你看过计划", error: "出错了，要你看一下" },
  },
};

// Drop the status glyphs agents put in front of a terminal title (spinner, [ ! ]).
const clean = (s) => (s ?? "").replace(/^(?:\[ [!.] \] |[^\p{L}\p{N}\p{Ps}\p{Pi}])+/u, "").trim();

export default class Workbench extends View {
  init(_props, cx) {
    this.jobs = [];
    this.older = 0;
    this.quota = {};
    this.config = {};
    this.presets = DEFAULT_PRESETS;
    this.error = "";
    this.loaded = false;
    this.mode = props()?.mode === "new" ? "new" : "list";
    this.selected = null; // key of the picked row
    this.newIndex = 0;
    this.firstSeen = {};
    this.handle = cx.focus_handle();
    this.scroll = ScrollHandle.new();
    // A pop-up takes the keyboard as soon as it opens. Focus may not be free yet at that
    // moment, so ask again shortly after. A docked copy never takes the keyboard.
    if (!this.docked()) {
      this.handle.focus();
      cx.timer.after(150, () => this.handle.focus());
      cx.timer.after(600, () => this.handle.focus());
    }
    if (checking()) return;
    cx.timer.every(REFRESH_MS, (cx) => {
      if (window()?.visible === false) return;
      this.refresh(cx);
    });
    this.refresh(cx);
    cx.spawn(async (cx) => {
      for (;;) {
        const c = await nextCommand();
        if (c === "focus" || c?.name === "focus") this.handle.focus();
        cx.notify();
      }
    });
  }

  docked() {
    return Boolean(props()?.docked);
  }

  t() {
    return TEXT[this.config?.lang] ?? TEXT.en;
  }

  ago(ms) {
    const T = this.t();
    if (ms == null) return "";
    const m = Math.max(0, Math.floor(ms / 60000));
    if (m < 1) return T.now;
    if (m < 60) return T.min(m);
    const h = Math.floor(m / 60);
    return h < 24 ? T.hour(h) : T.day(Math.floor(h / 24));
  }

  refresh(cx) {
    cx.spawn(async (cx) => {
      try {
        const r = await exec("python3", [`${appHome()}/mods/${MOD}/collect.py`], { timeout: 10000 });
        const d = JSON.parse(r.stdout);
        this.jobs = d.jobs ?? [];
        this.older = d.older_done ?? 0;
        this.quota = d.quota ?? {};
        this.config = d.config ?? {};
        if (Array.isArray(d.presets) && d.presets.length) this.presets = d.presets;
        this.error = "";
      } catch (e) {
        this.error = String(e?.message ?? e).slice(0, 120);
      }
      this.loaded = true;
      this.nag();
      cx.notify();
    });
  }

  // Every row: Claude background sessions plus the terminals in Herdr that report a status.
  rows() {
    const T = this.t();
    const now = Date.now();
    const jobNames = new Set(this.jobs.map((j) => j.name));
    const out = this.jobs.map((j) => ({
      key: `c:${j.id}`, kind: "job", id: j.id, name: j.name, vendor: j.vendor ?? "Claude", model: j.model,
      status: j.status, since: j.since, wait: now - j.since, detail: j.detail, reason: j.reason ? T.why[j.reason] ?? j.reason : "",
    }));
    if (!this.config?.demo) {
      // What each terminal reported as the reason it is blocked (permission, question, ...).
      const reports = new Map(terminals().map((k) => [k.address, k.report]));
      const why = (address) => { const kind = reports.get(address)?.kind; return kind ? T.why[kind] ?? T.asksKind(kind) : T.asks; };
      // A session whose state file does not say it is waiting, shown in a tab that does: trust the tab.
      const paneOf = new Map();
      for (const a of agents()) {
        if (a.app !== "claude-code") continue;
        const t = clean(a.title);
        if (!paneOf.has(t) || a.status === "blocked") paneOf.set(t, a);
      }
      for (const r of out) {
        const a = paneOf.get(r.name);
        if (r.status !== "blocked" && a?.status === "blocked") { r.status = "blocked"; r.reason = why(a.address); }
        if (r.status === "blocked" && r.reason) r.detail = [r.reason, r.detail].filter(Boolean).join(" · ");
      }
      for (const a of agents()) {
        const title = clean(a.title);
        // A Claude terminal that is showing one of the background sessions: already listed above.
        if (a.app === "claude-code" && jobNames.has(title)) continue;
        const tab = a.tab_name && a.tab_name !== a.program?.name ? a.tab_name : "";
        out.push({
          key: `h:${a.address}`, kind: "pane", pane: a.pane, address: a.address,
          name: a.pane_name || title || tab || a.address,
          vendor: VENDOR[a.app] ?? VENDOR[a.program?.key] ?? a.program?.name ?? a.app ?? "agent", model: "",
          status: a.status, since: a.since, wait: a.since == null ? null : now - a.since,
          detail: [a.status === "blocked" ? why(a.address) : "", [a.space_name, tab].filter(Boolean).join(" / ")].filter(Boolean).join(" · "),
          reason: a.status === "blocked" ? why(a.address) : "",
        });
      }
      // Agents another agent started without a pane of their own (hc run): not in agents().
      const listed = new Set(agents().map((a) => a.address));
      for (const k of terminals()) {
        if (k.state !== "live" || listed.has(k.address)) continue;
        const status = k.status === "error" ? "blocked" : k.status === "done" ? "idle" : k.status;
        if (status !== "blocked" && status !== "working") continue; // a resting helper gets no row
        const mark = `${k.address}:${status}`;
        this.firstSeen[mark] ??= now; // the core gives no start time here: count from first sight
        out.push({
          key: `h:${k.address}`, kind: "helper", address: k.address,
          name: k.name || k.template || k.address,
          vendor: VENDOR[k.agent ?? k.report?.app] ?? VENDOR[k.program?.key] ?? k.program?.name ?? "agent", model: "",
          status, since: this.firstSeen[mark], wait: now - this.firstSeen[mark],
          detail: status === "blocked" ? `${why(k.address)} · ${T.helperAsks}` : T.helper,
          reason: status === "blocked" ? why(k.address) : "",
        });
      }
    }
    const rank = Object.fromEntries(SECTIONS.map((s, i) => [s, i]));
    out.sort((x, y) => {
      const r = (rank[x.status] ?? 9) - (rank[y.status] ?? 9);
      if (r) return r;
      // Waiting: longest wait first. Everything else: most recent first.
      const sx = x.since ?? 0, sy = y.since ?? 0;
      return x.status === "blocked" ? sx - sy : sy - sx;
    });
    // Only the latest finished ones get a row; the rest fold into one line.
    const keep = this.docked() ? 6 : 12;
    const done = out.filter((r) => r.status === "done");
    this.hiddenDone = Math.max(0, done.length - keep);
    const drop = new Set(done.slice(keep).map((r) => r.key));
    return out.filter((r) => !drop.has(r.key));
  }

  // Two notifications per wait at most: one when it starts, one once it passes nagHours.
  // Both are marked in shared state so the docked and pop-up copies do not both send them.
  nag() {
    const T = this.t();
    const limit = (this.config?.nagHours ?? 2) * 3600 * 1000;
    const waiting = this.rows().filter((r) => r.status === "blocked");
    setBadge(waiting.length ? String(waiting.length) : null);
    if (this.config?.demo) return;
    for (const r of waiting) {
      if (this.config?.notifyAtOnce !== false && r.wait != null && r.wait < FRESH_MS) {
        const first = `workbench.now:${r.key}:${r.since}`;
        if (!shared(first)) {
          setShared(first, true);
          notify({ title: T.nowTitle(r.name), body: `${r.vendor}: ${r.reason || r.detail || T.asks}`, level: "warning" });
        }
      }
      if (limit <= 0 || r.wait == null || r.wait < limit) continue;
      const mark = `workbench.nag:${r.key}:${r.since}`;
      if (shared(mark)) continue;
      setShared(mark, true);
      notify({ title: T.nagTitle, body: T.nagBody(r.name, r.vendor, this.ago(r.wait)), level: "warning" });
    }
  }

  close() {
    const overlay = props()?.overlay;
    if (overlay) closeOverlay(overlay);
  }

  // Go to a Claude background session: first the Claude terminal already showing it (any space,
  // named tab or not), then a tab with its name, and only then a new tab that attaches to it.
  openJob(id, name) {
    const showing = agents().find((a) => a.app === "claude-code" && clean(a.title) === name);
    if (showing) return run("pane.focus", { pane: showing.pane });
    for (const s of spaces()) {
      const tab = (s.tabs ?? []).find((t) => t.name === name);
      if (tab) {
        run("space.select", { id: s.id });
        return run("tab.select", { id: tab.id });
      }
    }
    run("tab.new", { name, argv: ["claude", "attach", id], focus: true });
  }

  open(row) {
    if (!row || this.config?.demo) return;
    this.close();
    if (row.kind === "pane") return run("pane.focus", { pane: row.pane });
    if (row.kind === "helper") return run("terminal.peek", { terminal: row.address });
    this.openJob(row.id, row.name);
  }

  launch(preset) {
    if (!preset) return;
    this.close();
    this.mode = "list";
    run("tab.new", { argv: preset.argv, focus: true });
  }

  // Wraps around: up from the top lands on the bottom, down from the bottom on the top.
  move(rows, step) {
    if (!rows.length) return;
    const i = rows.findIndex((r) => r.key === this.selected);
    const next = i < 0 ? (step > 0 ? 0 : rows.length - 1) : (i + step + rows.length) % rows.length;
    this.selected = rows[next].key;
    this.reveal = this.selected;
  }

  key(e, cx, rows) {
    const k = e.key;
    if (this.mode === "new") {
      const n = this.presets.length;
      if (k === "down" || k === "j") this.newIndex = (this.newIndex + 1) % n;
      else if (k === "up" || k === "k") this.newIndex = (this.newIndex - 1 + n) % n;
      else if (k === "enter") this.launch(this.presets[this.newIndex]);
      else if (k === "escape") { if (props()?.mode === "new") this.close(); else this.mode = "list"; }
      else return;
    } else if (k === "down" || k === "j") this.move(rows, 1);
    else if (k === "up" || k === "k") this.move(rows, -1);
    else if (k === "enter") this.open(rows.find((r) => r.key === this.selected));
    else if (k === "r") this.refresh(cx);
    else if (k === "n") { this.mode = "new"; this.newIndex = 0; }
    else if (k === "escape" && props()?.overlay) this.close();
    else return;
    cx.stop_propagation();
    cx.notify();
  }

  quotaLines(t) {
    const T = this.t();
    const now = Date.now();
    const lines = [];
    for (const name of ["Claude", "Codex"]) {
      const q = this.quota?.[name];
      if (!q && !this.config?.showMissingQuota) continue;
      const head = div().flex_none().w(46).font_semibold().text_color(VENDOR_COLOR[name]).child(name);
      if (!q) { lines.push(h_flex().gap(6).items_center().child(head).child(div().text_color(t.dim).child(T.noQuota))); continue; }
      const used = Math.max(0, Math.min(100, Math.round(q.used)));
      const cells = Math.round(used / 10);
      const hot = used >= 80;
      const left = q.resets > now ? T.resets(this.ago(q.resets - now)) : "";
      const stale = now - q.seen > STALE_MS ? T.old(this.ago(now - q.seen)) : "";
      lines.push(h_flex().gap(6).items_center()
        .child(head)
        .child(div().flex_none().text_color(hot ? t.blocked : VENDOR_COLOR[name]).child("▰".repeat(cells) + "▱".repeat(10 - cells)))
        .child(div().flex_1().min_w(0).truncate().text_color(hot ? t.blocked : t.muted).child(`${T.week(used)}${left ? " · " + left : ""}${stale}`)));
    }
    return lines;
  }

  renderNew(t) {
    return v_flex().flex_1().min_h(0).px(4).py(6).overflow_y_scrollbar()
      .child(div().px(10).pt(4).pb(6).text_size(11).text_color(t.dim).child(this.t().pick))
      .children(this.presets.map((p, i) => {
        const on = i === this.newIndex;
        return h_flex().id(`preset-${i}`).px(10).py(7).gap(8).items_center().rounded(6).cursor_pointer()
          .bg(on ? t.selected : t.chrome + "00").hover((s) => s.bg(on ? t.selected : t.hover))
          .on_click((_e, cx) => { this.newIndex = i; this.launch(p); cx.notify(); })
          .child(div().flex_none().w(3).h(16).rounded(2).bg(VENDOR_COLOR[p.vendor] ?? t.dim))
          .child(div().flex_1().min_w(0).truncate().text_color(on ? t.foreground : t.muted).child(p.label));
      }));
  }

  // Collapsed sidebar: one small tile per piece of work. Frame = vendor, dot = status.
  renderRail(t, rows, waiting, color) {
    const live = rows.filter((r) => r.status === "blocked" || r.status === "working");
    const rest = rows.filter((r) => r.status === "done" || r.status === "idle").slice(0, Math.max(0, 12 - live.length));
    const tile = (r) => {
      const vc = VENDOR_COLOR[r.vendor] ?? t.dim;
      const blocked = r.status === "blocked";
      return div().id(`rail-${r.key}`).flex_none().size(26).rounded(7).border(2).relative().border_color(vc).bg(blocked ? t.blocked + "1a" : t.chrome + "00")
        .when(blocked, (el) => el.child(div().absolute().inset_0().rounded(5).bg(t.blocked + "66").loop("opacity", { from: 0, to: 1, period: PULSE_MS })))
        .flex().items_center().justify_center().cursor_pointer().hover((s) => s.bg(t.hover))
        .on_click(() => this.open(r))
        .child(blocked
          ? div().text_size(12).font_semibold().text_color(t.blocked).child("!")
          : div().size(7).rounded(4).bg(r.status === "idle" ? t.chrome + "00" : color[r.status] ?? t.dim).border(1.5).border_color(color[r.status] ?? t.dim));
    };
    const pct = (name, letter) => {
      const q = this.quota?.[name];
      return div().text_size(10.5).text_color(q.used >= 80 ? t.blocked : VENDOR_COLOR[name]).child(`${letter}${Math.round(q.used)}%`);
    };
    return v_flex().id("workbench").size_full().min_h(0).bg(t.chrome).items_center().pt(8).gap(6)
      .on_size_change((size, cx) => { if (size.width !== this.width) { this.width = size.width; cx.notify(); } })
      .child(div().flex_none().min_w(22).h(22).px(5).rounded(11).flex().items_center().justify_center().text_size(12).font_semibold()
        .bg(waiting ? t.blocked : t.raised).text_color(waiting ? t.background : t.dim).child(String(waiting)))
      .child(v_flex().id("rail-list").flex_1().min_h(0).items_center().gap(6).overflow_y_scrollbar().children([...live, ...rest].map(tile)))
      .child(v_flex().flex_none().items_center().pb(6).gap(1)
        .when(Boolean(this.quota?.Claude), (el) => el.child(pct("Claude", "C")))
        .when(Boolean(this.quota?.Codex), (el) => el.child(pct("Codex", "X"))));
  }

  render(cx) {
    const t = theme();
    const T = this.t();
    const docked = this.docked();
    const overlay = props()?.overlay;
    const rows = this.rows();
    if ((this.selected == null || !rows.some((r) => r.key === this.selected)) && rows.length) this.selected = rows[0].key;
    const waiting = rows.filter((r) => r.status === "blocked").length;
    const color = { blocked: t.blocked, working: t.working, done: t.done, idle: t.dim };
    const limit = (this.config?.nagHours ?? 2) * 3600 * 1000;

    if (docked && (this.width ?? Infinity) < 160) return this.renderRail(t, rows, waiting, color);

    const mark = (r) =>
      r.status === "blocked"
        ? div().flex_none().px(5).h(17).rounded(4).bg(t.blocked + "26").text_size(10.5).font_semibold().text_color(t.blocked).flex().items_center().child(T.tag)
        : div().flex_none().size(7).mx(3).rounded(4).bg(r.status === "idle" ? t.dim + "00" : color[r.status] ?? t.dim).border(1.5).border_color(color[r.status] ?? t.dim);

    const row = (r) => {
      const on = r.key === this.selected && !docked;
      const late = r.status === "blocked" && r.wait != null && limit > 0 && r.wait >= limit;
      const vc = VENDOR_COLOR[r.vendor] ?? t.dim;
      const pulse = r.status === "blocked" && !on;
      return h_flex().id(`row-${r.key}`).relative().pr(10).rounded(6).cursor_pointer()
        .bg(on ? t.selected : pulse ? t.blocked + "14" : t.chrome + "00").hover((s) => s.bg(on ? t.selected : t.hover))
        // A waiting row pulses: a tinted layer animated natively, never with a timer.
        .when(pulse, (el) => el.child(div().absolute().inset_0().rounded(6).bg(t.blocked + "4d").loop("opacity", { from: 0, to: 1, period: PULSE_MS })))
        .on_click((_e, cx) => { this.selected = r.key; this.open(r); cx.notify(); })
        .child(div().flex_none().self_stretch().w(3).my(5).ml(3).mr(6).rounded(2).bg(vc)) // vendor stripe
        .child(v_flex().flex_1().min_w(0).py(6).gap(2)
          .child(h_flex().gap(7).items_center()
            .child(mark(r))
            .child(div().flex_1().min_w(0).truncate().text_color(on || r.status === "blocked" ? t.foreground : t.muted).when(r.status === "blocked", (el) => el.font_semibold()).child(r.name))
            .child(div().flex_none().text_size(11).text_color(late ? t.blocked : t.dim).when(late, (x) => x.font_semibold()).child(r.status === "blocked" ? T.waited(this.ago(r.wait)) : this.ago(r.wait))))
          .child(h_flex().pl(21).gap(5).text_size(11)
            .child(div().flex_none().font_semibold().text_color(vc).child(r.vendor))
            .child(div().flex_1().min_w(0).truncate().text_color(t.dim).child([r.model, r.detail].filter(Boolean).join(" · ")))));
    };

    const body = [];
    let revealIndex = -1;
    for (const s of SECTIONS) {
      const members = rows.filter((r) => r.status === s);
      if (!members.length) continue;
      body.push(h_flex().px(10).pt(10).pb(3).gap(6).items_center().text_size(11).font_semibold().text_color(color[s] ?? t.dim)
        .child(T[s]).child(div().text_color(t.dim).child(String(members.length + (s === "done" ? this.hiddenDone : 0)))));
      for (const r of members) {
        if (r.key === this.reveal) revealIndex = body.length;
        body.push(row(r));
      }
      if (s === "done" && this.hiddenDone + this.older > 0)
        body.push(div().px(12).pt(2).text_size(11).text_color(t.dim).child(T.older(this.hiddenDone + this.older)));
    }
    if (revealIndex >= 0) { this.scroll.scroll_to_item(revealIndex); this.reveal = null; }

    const legend = h_flex().gap(8).children(["Claude", "Codex", "Agy"].map((v) =>
      h_flex().gap(3).items_center().child(div().size(6).rounded(3).bg(VENDOR_COLOR[v])).child(v)));
    const quota = this.quotaLines(t);

    return v_flex().id("workbench").size_full().min_h(0).bg(overlay ? t.popover : t.chrome).text_size(12.5)
      .on_size_change((size, cx) => { if (size.width !== this.width) { this.width = size.width; cx.notify(); } })
      .track_focus(this.handle)
      .on_key_down((e, cx) => this.key(e, cx, rows))
      .child(h_flex().flex_none().px(12).h(34).items_center().gap(8).border_b(1).border_color(t.border)
        .child(div().font_semibold().text_color(t.foreground).child(this.mode === "new" ? T.newTitle : T.title))
        .child(div().flex_1())
        .when(this.mode !== "new", (el) => el
          .child(div().text_size(11).text_color(waiting ? t.blocked : t.dim).child(waiting ? T.waiting(waiting) : T.none))
          .child(div().id("new-work").px(6).h(20).flex().items_center().rounded(5).border(1).border_color(t.border).text_size(11).text_color(t.muted).cursor_pointer().hover((s) => s.bg(t.hover))
            .on_click((_e, cx) => {
              if (docked) openOverlay({ mod: MOD, props: { mode: "new" }, kind: "dialog", width: 460, height: 380 });
              else { this.mode = "new"; this.newIndex = 0; cx.notify(); }
            })
            .child(T.newWork))))
      .when(this.mode === "new", (el) => el.child(this.renderNew(t)))
      .when(this.mode !== "new", (el) => el.child(v_flex().id("workbench-list").flex_1().min_h(0).px(4).pb(6).overflow_y_scrollbar().track_scroll(this.scroll)
        .when(!this.loaded, (x) => x.child(div().p(12).text_color(t.dim).child(T.loading)))
        .when(Boolean(this.error), (x) => x.child(div().p(12).text_color(t.blocked).child(T.error(this.error))))
        .children(body)))
      .when(this.mode !== "new" && quota.length > 0, (el) => el.child(v_flex().flex_none().px(12).py(6).gap(3).border_t(1).border_color(t.border).text_size(11)
        .children(quota)))
      .when(!docked, (el) => el.child(h_flex().flex_none().px(12).h(26).items_center().gap(10).border_t(1).border_color(t.border).text_size(11).text_color(t.dim)
        .child(this.mode === "new" ? T.hintNew : T.hint)
        .child(div().flex_1())
        .child(legend)));
  }
}
