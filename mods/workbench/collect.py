#!/usr/bin/env python3
"""Workbench data: prints one JSON object. Read-only; it changes nothing.

- jobs: Claude Code background sessions (~/.claude/jobs/*/state.json).
  Finished ones are kept for `doneHours` hours.
- quota: weekly usage per subscription.
  Codex: the rate_limits record in the newest session log under ~/.codex/sessions.
  Claude: ~/.claude/usage-status.json, if a status line script saves the
  status line input there (see README). Missing file = not shown.
- presets / config: presets.json and config.json next to this file.
"""
import glob
import json
import os
import sys
import time
from datetime import datetime, timezone

HOME = os.path.expanduser('~')
HERE = os.path.dirname(os.path.abspath(__file__))


def load(name, default):
    try:
        with open(os.path.join(HERE, name), encoding='utf-8') as f:
            return json.load(f)
    except Exception:
        return default


def ms(iso):
    try:
        t = datetime.strptime(iso[:19], '%Y-%m-%dT%H:%M:%S').replace(tzinfo=timezone.utc)
        return int(t.timestamp() * 1000)
    except Exception:
        return None


def model(d):
    flags = d.get('respawnFlags') or []
    if '--model' in flags and flags.index('--model') + 1 < len(flags):
        return flags[flags.index('--model') + 1]
    return ''


def jobs(now, done_hours):
    out, older = [], 0
    for path in glob.glob(HOME + '/.claude/jobs/*/state.json'):
        try:
            with open(path, encoding='utf-8') as f:
                d = json.load(f)
        except Exception:
            continue
        state, tempo = d.get('state'), d.get('tempo')
        if not state or not d.get('name'):
            continue
        upd = ms(d.get('updatedAt') or '') or int(os.path.getmtime(path) * 1000)
        # Waiting for you: state or tempo is blocked, or `needs` is set. A permission prompt is
        # state=working, tempo=blocked, needs="approve ..."; only a question in text is state=blocked.
        needs = (d.get('needs') or '').replace('\n', ' ').strip()
        if state == 'blocked' or tempo == 'blocked' or needs:
            status = 'blocked'
        elif state == 'working':
            status = 'working'
        else:
            status = 'done'
        reason = ''
        if status == 'blocked':
            reason = 'permission' if needs.lower().startswith('approve') else needs[:80]
        if status == 'done' and now - upd > done_hours * 3600 * 1000:
            older += 1
            continue
        out.append({
            'id': d.get('daemonShort') or os.path.basename(os.path.dirname(path)),
            'name': d['name'], 'status': status, 'since': upd,
            'detail': (d.get('detail') or '').replace('\n', ' ')[:160],
            'model': model(d), 'reason': reason,
        })
    return out, older


def claude_quota():
    p = HOME + '/.claude/usage-status.json'
    try:
        with open(p, encoding='utf-8') as f:
            d = json.load(f)
        w = (d.get('rate_limits') or {}).get('seven_day') or {}
        if w.get('used_percentage') is None:
            return None
        return {'used': w['used_percentage'], 'resets': (w.get('resets_at') or 0) * 1000,
                'seen': int(os.path.getmtime(p) * 1000)}
    except Exception:
        return None


def find_limits(x):
    if isinstance(x, dict):
        if isinstance(x.get('rate_limits'), dict):
            return x['rate_limits']
        for v in x.values():
            r = find_limits(v)
            if r:
                return r
    return None


def codex_quota():
    files = sorted(glob.glob(HOME + '/.codex/sessions/*/*/*/rollout-*.jsonl'), key=os.path.getmtime)[-8:]
    for f in reversed(files):
        last = None
        try:
            with open(f, encoding='utf-8', errors='ignore') as fh:
                for line in fh:
                    if '"rate_limits"' in line:
                        last = line
            lim = find_limits(json.loads(last)) if last else None
        except Exception:
            lim = None
        for key in ('primary', 'secondary'):
            w = (lim or {}).get(key)
            if w and w.get('window_minutes') == 10080 and w.get('used_percent') is not None:
                return {'used': w['used_percent'], 'resets': (w.get('resets_at') or 0) * 1000,
                        'seen': int(os.path.getmtime(f) * 1000)}
    return None


def demo(now):
    """Made-up rows for screenshots and for trying the panel without any sessions."""
    m, h = 60 * 1000, 3600 * 1000
    rows = [
        ('Client newsletter', 'blocked', 3 * h + 20 * m, 'opus', 'asked you a question · Which subject line do you prefer, A or B?', 'Claude'),
        ('Invoice checker', 'blocked', 25 * m, '', 'asks you to approve an action · read the March export', 'Codex'),
        ('Website copy review', 'working', 1 * m, 'opus', 'Checking the pricing page against the style guide', 'Claude'),
        ('Travel plan', 'working', 4 * m, '', 'Comparing three train routes', 'Agy'),
        ('Podcast notes', 'done', 35 * m, 'sonnet', 'Episode 12 summary saved, three quotes picked', 'Claude'),
        ('Spreadsheet cleanup', 'done', 2 * h, '', 'Removed 41 duplicate rows, report written', 'Codex'),
        ('Reading list', 'done', 5 * h, 'opus', 'Sorted 28 articles into four themes', 'Claude'),
        ('Recipe index', 'idle', 40 * m, '', 'Home / notes', 'Codex'),
    ]
    return {
        'jobs': [{'id': 'demo%d' % i, 'name': n, 'status': s, 'since': now - age, 'model': mo, 'detail': d, 'vendor': v}
                 for i, (n, s, age, mo, d, v) in enumerate(rows)],
        'older_done': 12,
        'quota': {'Claude': {'used': 42, 'resets': now + 3 * 24 * h, 'seen': now},
                  'Codex': {'used': 15, 'resets': now + 4 * 24 * h, 'seen': now}},
    }


config = load('config.json', {})
now = int(time.time() * 1000)
if config.get('demo'):
    data = demo(now)
else:
    js, older = jobs(now, config.get('doneHours', 48))
    data = {'jobs': js, 'older_done': older, 'quota': {'Claude': claude_quota(), 'Codex': codex_quota()}}
data.update({'now': now, 'presets': load('presets.json', None), 'config': config})
json.dump(data, sys.stdout, ensure_ascii=False)
