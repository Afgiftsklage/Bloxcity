"""Taste book: the editing rhythm and camera of finished Shorts in one table, so a new cut can be compared with the best ones BEFORE it ships.

  python3 -I tools/tastebook.py <a.mp4> [b.mp4 ...] [--md out.md] [--sheets dir] [--json out.json] [--lint a.json,b.json] [--per-shot] [--quiet]
  npm run tastebook -- episodes/dec18/out/dec18.mp4

Per video (measured from the picture alone, captions masked):
  shots / avg / median   hard cuts found in the MP4 (a cut = a one-frame change that towers over the frames around it)
  1st cut, longest shot
  new pictures           a cut that really changes the picture, OR a camera move / big action that has SETTLED on a different one:
                         a tiny thumbnail is compared (correlation) with the thumbnail at the last new picture; below NEW it counts as new
  every N s, longest gap the pace the VIEWER feels: a long take with good moves scores like cuts do, a static one doesn't
  close-ups / readable   share of shots with a face >= 34 % of the frame width / share of the time a face can be read. Only for our own episodes, from the real
                         3D heads: node tools/shotlint.mjs <ep> --json x.json, then --lint x.json,y.json here in the order of the videos ('-' = none)
  motion                 mean change per frame inside shots; travelling = share of the time the whole picture is
                         sliding so fast that there is nothing to read (a camera on its way from one subject to the next)
TARGETS (research/ notes in the project files): million-view Shorts show a new shot every 1-4 s, the 180K-like Reel every 1-1.5 s.
--sheets writes <name>_shots.jpg: first | last frame of every shot, to judge composition and eye trace with your own eyes.
Needs numpy, ffmpeg (and Pillow for --sheets). (Finding faces in the pixels by colour was tried and dropped: it agreed with the real heads on only half of the shots.)
"""
import json, os, subprocess, sys
import numpy as np

W, H, FPS = 180, 320, 30
CAP = slice(int(H * .60), int(H * .76))      # caption band: one word at 68 %
NEW = 0.62                                   # correlation with the last new picture below this = the viewer sees a new picture
GAP_WARN, FIRST_WARN = 3.0, 3.0


def read(src):
    p = subprocess.Popen([os.environ.get('FFMPEG', 'ffmpeg'), '-nostdin', '-v', 'error', '-i', src, '-vf', 'fps=%d,scale=%d:%d:flags=area' % (FPS, W, H), '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
    n = W * H * 3
    while True:
        b = p.stdout.read(n)
        if len(b) < n: break
        yield np.frombuffer(b, np.uint8).reshape(H, W, 3)


def thumb(f):
    """20 x 36 colour thumbnail without the caption band, zero mean: what the picture looks like from across the room"""
    t = f
    t = t[:315].reshape(35, 9, 20, 9, 3).mean(axis=(1, 3))
    t = np.concatenate([t[:21], t[27:]])
    t = np.sqrt(t / 255.0)                   # lifts dark rooms so a night scene and a day scene are judged alike
    return (t - t.mean(axis=(0, 1))).ravel()


def corr(a, b):
    return float(a @ b / (np.linalg.norm(a) * np.linalg.norm(b) + 1e-9))


def measure(src):
    prev, D, T, L = None, [0.0], [], []
    body = np.ones((H, W), bool); body[CAP] = False
    for i, f in enumerate(read(src)):
        g = f.astype(np.float32).mean(axis=2)
        if prev is not None:
            d = np.abs(g - prev); D.append(float(d[body].mean()))
        prev = g; T.append(thumb(f)); L.append(float(g.mean()))
    n = len(T); D = np.array(D)
    cuts = []
    for i in range(1, n):
        near = np.concatenate([D[max(1, i - 6):i], D[i + 1:i + 7]])
        if D[i] > 5 and D[i] > 2.6 * (np.percentile(near, 75) if len(near) else 0) + 1 and corr(T[i], T[i - 1]) < .93 and (not cuts or i - cuts[-1] > 5): cuts.append(i)
    # a new picture has to be READABLE: it counts at a cut, or when a camera move settles (the picture of 0.17 s ago is still about the same one)
    slow = np.array([1.0] * min(5, n) + [corr(T[i], T[i - 5]) for i in range(5, n)])
    for c in cuts: slow[c:c + 5] = 1.0
    edges = [0] + cuts + [n]
    shots = []
    for a, b in zip(edges[:-1], edges[1:]):
        inner = slice(a + 1, b)
        shots.append({'a': a, 'b': b, 'dur': (b - a) / FPS,
                      'motion': float(D[inner].mean()) if b - a > 1 else 0.0, 'moving': float((slow[a:b] < .90).mean()) if b - a > 1 else 0.0,
                      'turn': corr(T[a], T[b - 1])})
    ref, news = T[0], [0]
    for i in range(1, n):
        if corr(T[i], ref) < NEW and (slow[i] > .90 or i in cuts) and i - news[-1] >= 8: news.append(i); ref = T[i]
    gaps = np.diff(news + [n]) / FPS
    durs = np.array([s['dur'] for s in shots]); k = int(np.argmax(gaps))
    ins = [i for i in range(n) if i not in cuts and i]
    big = sorted([(round(news[j] / FPS, 2), round(float(gaps[j]), 2)) for j in range(len(gaps)) if gaps[j] > GAP_WARN], key=lambda x: -x[1])
    return {'file': os.path.basename(src), 'secs': n / FPS, 'shots': len(shots), 'avg': float(durs.mean()), 'median': float(np.median(durs)), 'first_cut': (cuts[0] / FPS if cuts else None),
            'longest_shot': float(durs.max()), 'new': len(news), 'new_every': n / FPS / len(news), 'longest_gap': float(gaps[k]), 'gap_at': news[k] / FPS, 'gaps': big,
            'first_new': (news[1] / FPS if len(news) > 1 else None), 'new_first10': sum(x < 10 * FPS for x in news), 'motion': float(D[ins].mean()), 'moving': float((slow < .90).mean()),
            'luma0': L[0], 'per_shot': shots, 'news': [round(x / FPS, 2) for x in news]}


HEAD = ['video', 'length', 'shots', 'avg shot', 'median', '1st cut', 'longest shot', 'new picture every', 'in first 10 s', 'longest without a new picture', 'close-ups', 'readable face', 'motion', 'camera travelling']


def row(r):
    l = r.get('lint')
    return [r['file'].replace('.mp4', ''), '%.1f s' % r['secs'], str(r['shots']), '%.2f s' % r['avg'], '%.2f s' % r['median'], '-' if r['first_cut'] is None else '%.2f s' % r['first_cut'], '%.1f s' % r['longest_shot'],
            '%.2f s' % r['new_every'], str(r['new_first10']), '%.1f s (at %.1f)' % (r['longest_gap'], r['gap_at']), *(['%d %%' % round(100 * l['close']), '%d %%' % round(100 * l['readable'])] if l else ['-', '-']), '%.2f' % r['motion'], '%d %%' % round(100 * r['moving'])]


def table(rs):
    rows = [HEAD] + [row(r) for r in rs]
    for name, d in (('*million-view Shorts*', {1: '13-165 s', 3: '1-4 s', 7: '1-4 s'}), ('*180K-like Reel*', {3: '1-1.5 s', 7: '1-1.5 s', 10: 'mostly faces'})): rows.append([name] + [d.get(i, '') for i in range(1, len(HEAD))])
    w = [max(len(x[i]) for x in rows) for i in range(len(HEAD))]
    line = lambda x: '| ' + ' | '.join(v.ljust(w[i]) for i, v in enumerate(x)) + ' |'
    return '\n'.join([line(rows[0]), '|' + '|'.join('-' * (v + 2) for v in w) + '|'] + [line(x) for x in rows[1:]])


def sheet(src, r, out, cols=8):
    from PIL import Image, ImageDraw
    want = {}
    for i, s in enumerate(r['per_shot']): want.setdefault(min(s['a'] + 1, s['b'] - 1), []).append((i, 0)); want.setdefault(max(s['b'] - 2, s['a']), []).append((i, 1))
    n = len(r['per_shot']); tw, th = 180, 320; rows = -(-n // cols)
    im = Image.new('RGB', (cols * (2 * tw + 10), rows * (th + 24)), (18, 18, 22)); d = ImageDraw.Draw(im)
    for k, f in enumerate(read(src)):
        for i, e in want.get(k, []):
            x, y = (i % cols) * (2 * tw + 10) + e * tw, (i // cols) * (th + 24)
            im.paste(Image.fromarray(f), (x, y + 20))
            if not e: s = r['per_shot'][i]; d.text((x + 4, y + 4), '%d  at %.2f s, %.1f s long' % (i + 1, s['a'] / FPS, s['dur']), fill=(255, 255, 255))
    im.save(out, quality=88)


def main():
    a, o, pos = sys.argv[1:], {}, []
    while a:
        x = a.pop(0)
        if x in ('--per-shot', '--quiet'): o[x[2:]] = True
        elif x.startswith('--'): o[x[2:]] = a.pop(0)
        else: pos.append(x)
    if not pos: print(__doc__); sys.exit(1)
    rs = []
    for f in pos:
        r = measure(f); rs.append(r); lint = o.get('lint', '').split(','); k = len(rs) - 1
        if k < len(lint) and lint[k] not in ('', '-'): r['lint'] = json.load(open(lint[k]))
        if 'sheets' in o: os.makedirs(o['sheets'], exist_ok=True); sheet(f, r, os.path.join(o['sheets'], r['file'].replace('.mp4', '') + '_shots.jpg'))
    t = table(rs); print(t)
    for r in rs:
        if 'quiet' in o: break
        print('\n' + r['file'])
        if r['first_new'] is None or r['first_new'] > FIRST_WARN: print('  WARN: the first new picture comes at %s: a scrolling viewer has already decided (aim for < %.0f s)' % ('never' if r['first_new'] is None else '%.1f s' % r['first_new'], FIRST_WARN))
        for at, g in r['gaps'][:8]: print('  WARN: nothing new on screen for %.1f s from %.1f s: add an insert, a reaction close-up or a real camera move' % (g, at))
        if r['moving'] > .15: print('  WARN: the picture is sliding %d %% of the time (best Short: 6 %%): cut between subjects, or shorten the moves' % round(100 * r['moving']))
        if 'per-shot' in o:
            for i, s in enumerate(r['per_shot']): print('  %3d  %6.2f-%6.2f  %4.1f s  motion %.2f  travelling %3d %%  first/last likeness %.2f' % (i + 1, s['a'] / FPS, s['b'] / FPS, s['dur'], s['motion'], 100 * s['moving'], s['turn']))
    if 'md' in o: open(o['md'], 'w').write(t + '\n')
    if 'json' in o: json.dump(rs, open(o['json'], 'w'))


if __name__ == '__main__': main()
