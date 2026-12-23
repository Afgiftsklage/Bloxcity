"""Shorts retention check: where viewers of a published Short left, and which spoken line was on at that moment.

  python3 -I tools/shorts-retention.py <curves.json> [--ep dec14] [--map id=ep,id=ep] [--json out.json]
  npm run retention -- research/retention/samples-2026-12-23.json

Why not the generic retention readers (e.g. yt-retention from youtube-agent-skill, tested 23 Dec 2026): they treat the first
30 s as "the hook" and expect the curve to start at 100 %. A Short is 40-70 s and its curve starts ABOVE 100 % because people
loop it, so they called our best Short (story-worse, 78 % still there at the end) a "severe hook leak".

INPUT (any of these):
  - Windsor youtube rows, as get_data returns them or saved to a file: fields video, elapsed_video_time_ratio,
    audience_watch_ratio (+ relative_retention_performance if pulled). One or many videos.
    Pull: connector youtube, fields [video, elapsed_video_time_ratio, audience_watch_ratio, relative_retention_performance],
    filter [["video","in","[\\"<id>\\",...]"]], any date range that covers the Short's life.
  - {"curves": {"<videoId>": [100 numbers, 1 % .. 100 %]}, "episodes": {"<videoId>": "dec14"}, "relative_end": {...}}
  - a Studio "Audience retention" CSV export (position, percent) with --id <videoId>.
  The ratio is viewers at that point / views. Above 1 = people looping.

WHAT IT CHECKS (thresholds are first guesses from 2 hits and 3 flops, Dec 2026; adjust as more Shorts come in):
  END        share of views still watching at the last frame. Hits 0.67-0.78, flops 0.24-0.37.     PASS >= 0.55, WEAK < 0.45
  LAST 10 %  how many of those still there at 90 % leave before the end. Hits 3 %, flops 10-54 %.
             A big number = the ending drags or people swipe before the loop point.                  FLAG > 15 %
  CLIFFS     single 1 % steps at least 3x steeper than the steps around them (a moment, not a slide).
             Hits have none; every flop had one at ~4-6 s. Printed with the second and the spoken line.
  STEEPEST   the 5 % stretch (after the first 5 % loop bump) where the largest share of viewers leaves, with its line.
             Information only: hits and flops both lose 14-25 % somewhere early, so it says WHERE to cut, not pass/fail.
  HALF-LIFE  the second where the curve is at half its 1 % value (shown only if reached).
  VS SIMILAR YouTube's own comparison with videos of similar length at the end (0 worst - 1 best), if pulled.

With an episode (from --ep, --map or the file's "episodes"), seconds come from episodes/<ep>/timeline.json and each cliff
names the caption of the voice line playing then (episodes/<ep>/script.json).
"""
import csv, json, os, statistics, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
END_PASS, END_WEAK, LAST_FLAG, CLIFF_X, CLIFF_MIN = 0.55, 0.45, 0.15, 3.0, 0.02


def load(path, vid=None):
    """-> curves {id: [100 floats]}, episodes {id: ep}, relative_end {id: float}"""
    if path.lower().endswith('.csv'):
        rows = []
        for r in csv.reader(open(path, newline='', encoding='utf-8-sig', errors='replace')):
            vals = []
            for c in r:
                try: vals.append(float(c.strip().replace('%', '').replace(',', '.')))
                except ValueError: pass
            if len(vals) >= 2: rows.append(vals[:2])
        if not rows: sys.exit('no numbers in ' + path)
        scale = 100.0 if max(y for _, y in rows) > 5 else 1.0     # percent or ratio
        xmax = max(x for x, _ in rows)
        pts = sorted((x / xmax, y / scale) for x, y in rows)
        return {vid or os.path.basename(path): resample(pts)}, {}, {}
    d = json.load(open(path, encoding='utf-8'))
    if isinstance(d, dict) and 'curves' in d:
        return d['curves'], d.get('episodes', {}), d.get('relative_end', {})
    rows = d.get('data', d) if isinstance(d, dict) else d
    by, rel = {}, {}
    for r in rows:
        v = r.get('video') or r.get('video_id')
        by.setdefault(v, []).append((float(r['elapsed_video_time_ratio']), float(r['audience_watch_ratio'])))
        if r.get('relative_retention_performance') is not None and float(r['elapsed_video_time_ratio']) >= 0.995:
            rel[v] = float(r['relative_retention_performance'])
    return {v: resample(sorted(p)) for v, p in by.items()}, {}, rel


def resample(pts):
    """points (0..1, ratio) -> 100 values at 1 %..100 % by linear interpolation"""
    out, j = [], 0
    for i in range(1, 101):
        x = i / 100
        while j < len(pts) - 2 and pts[j + 1][0] < x: j += 1
        (x0, y0), (x1, y1) = pts[j], pts[min(j + 1, len(pts) - 1)]
        out.append(y0 if x1 == x0 else y0 + (y1 - y0) * min(max((x - x0) / (x1 - x0), 0), 1))
    return out


def episode_info(ep):
    base = os.path.join(ROOT, 'episodes', ep)
    try: t = json.load(open(os.path.join(base, 'timeline.json')))
    except OSError: return None, []
    caps = {}
    try:
        for l in json.load(open(os.path.join(base, 'script.json'))).get('lines', []):
            caps[l.get('id')] = l.get('caption') or l.get('text') or ''
    except OSError: pass
    lines = [(v['start'], v['start'] + v.get('dur', 0), v['line'], caps.get(v['line'], '')) for v in t.get('voices', [])]
    return t.get('duration'), lines


def line_at(lines, s):
    on = [l for l in lines if l[0] - 0.3 <= s <= l[1] + 0.3]
    if on: return on[0]
    before = [l for l in lines if l[1] < s]
    return before[-1] if before else None


def check(vid, w, dur, lines, rel):
    end = w[-1]
    last = 1 - w[-1] / w[89] if w[89] else 0
    steps = [w[i - 1] - w[i] for i in range(1, 100)]          # step i-1 = drop between point i and i+1 (1-based %)
    cliffs = []
    for k, s in enumerate(steps):
        around = [abs(x) for x in steps[max(0, k - 5):k] + steps[k + 1:k + 6]]
        base = statistics.median(around) if around else 0
        if s >= CLIFF_MIN and s >= CLIFF_X * max(base, 0.004):
            cliffs.append((k + 2, s, s / max(base, 0.004)))   # at the (k+2) % point the drop has happened
    # merge neighbours into one moment
    merged = []
    for c in cliffs:
        if merged and c[0] - merged[-1][1] <= 2: merged[-1] = (merged[-1][0], c[0], merged[-1][2] + c[1])
        else: merged.append((c[0], c[0], c[1]))
    half = next((i + 1 for i, y in enumerate(w) if y <= w[0] / 2), None)
    # steepest stretch of 5 points after the loop bump (from 5 %): share of the viewers there who leave within it
    k = max(range(4, 94), key=lambda i: (w[i] - w[i + 5]) / w[i])
    steep = {'from_pct': k + 1, 'to_pct': k + 6, 'lost_share': round((w[k] - w[k + 5]) / w[k], 3)}
    sec = (lambda p: p / 100 * dur) if dur else None
    r = {'video': vid, 'end': round(end, 3), 'last10_lost': round(last, 3), 'start': round(w[0], 3),
         'cliffs': [], 'half_at_pct': half, 'relative_end': rel, 'steepest': steep}
    if sec:
        steep['second'] = round(sec(k + 1), 1)
        l = line_at(lines, sec(k + 1)) if lines else None
        if l: steep['line'], steep['caption'] = l[2], l[3]
    for a, b, lost in merged:
        c = {'from_pct': a - 1, 'to_pct': b, 'lost': round(lost, 3)}
        if sec:
            c['second'] = round(sec(a - 1), 1)
            l = line_at(lines, sec(a - 1)) if lines else None
            if l: c['line'], c['caption'] = l[2], l[3]
        r['cliffs'].append(c)
    if sec and half: r['half_at_s'] = round(sec(half), 1)
    v = []
    v.append('PASS' if end >= END_PASS else 'WEAK' if end < END_WEAK else 'MIDDLE')
    if last > LAST_FLAG: v.append('ENDING-LEAK')
    if r['cliffs']: v.append('CLIFF')
    r['verdict'] = ' '.join(v)
    return r


def show(r, ep):
    print('\n  %s%s   verdict: %s' % (r['video'], '  (%s)' % ep if ep else '', r['verdict']))
    print('    END        %4.0f %% of views still watching at the last frame   (hits 67-78, flops 24-37)' % (r['end'] * 100))
    print('    LAST 10 %%  %4.0f %% of those still there at 90 %% left before the end%s' % (r['last10_lost'] * 100, '   <- the ending drags or the loop point comes too late' if r['last10_lost'] > LAST_FLAG else ''))
    if r['cliffs']:
        for c in r['cliffs']:
            where = '%5.1f s' % c['second'] if 'second' in c else '%3d %%' % c['from_pct']
            said = '   %s "%s"' % (c.get('line', ''), c.get('caption', '')[:70]) if c.get('line') else ''
            print('    CLIFF      at %s  -%2.0f points in one step%s' % (where, c['lost'] * 100, said))
    else:
        print('    CLIFFS     none: the loss is a smooth slide, no single moment')
    st = r['steepest']
    where = '%.1f s' % st['second'] if 'second' in st else '%d %%' % st['from_pct']
    print('    STEEPEST   %2.0f %% of those watching leave in the 5 %% from %s%s' % (st['lost_share'] * 100, where, ('   %s "%s"' % (st['line'], st.get('caption', '')[:70])) if st.get('line') else ''))
    if r.get('half_at_s') is not None: print('    HALF-LIFE  half of the start is gone at %.1f s' % r['half_at_s'])
    elif r['half_at_pct']: print('    HALF-LIFE  half of the start is gone at %d %%' % r['half_at_pct'])
    if r['relative_end'] is not None: print('    VS SIMILAR %.2f at the end (YouTube: 0 = worst, 1 = best of similar-length videos)' % r['relative_end'])


def main():
    a = sys.argv[1:]
    if not a or a[0] in ('-h', '--help'): print(__doc__); return
    opt = lambda k: a[a.index(k) + 1] if k in a else None
    curves, eps, rel = load(a[0], opt('--id'))
    if opt('--map'): eps.update(dict(p.split('=', 1) for p in opt('--map').split(',')))
    if opt('--ep') and len(curves) == 1: eps[next(iter(curves))] = opt('--ep')
    dur_cli = float(opt('--duration')) if opt('--duration') else None
    out = []
    for vid, w in curves.items():
        if len(w) != 100: print('skip %s: %d points, need 100' % (vid, len(w))); continue
        ep = eps.get(vid)
        dur, lines = episode_info(ep) if ep else (None, [])
        r = check(vid, w, dur_cli or dur, lines, rel.get(vid))
        if ep: r['episode'] = ep
        show(r, ep); out.append(r)
    print()
    if opt('--json'): json.dump(out, open(opt('--json'), 'w'), indent=1)


if __name__ == '__main__':
    main()
