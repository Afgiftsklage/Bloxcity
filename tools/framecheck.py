"""Frame-to-frame check of a finished Short (or a folder of frames), plus a camera-calm number.

Why: a contact sheet and one watch-through miss one-frame glitches (a prop blinking out, a hand popping through a
head for a frame, a doubled frame). Ported from the frame-diff tool in Afgiftsklage/afgiftsklage-media
(pipeline3d/looktest/framediff.py, same owner) and tuned for our 9:16 / 30 fps Shorts.

Every frame is compared with its neighbours cell by cell (a 9 x 16 grid, so a glitch in one corner is not averaged away):
  BROKEN  frame n differs from both n-1 and n+1 while n-1 and n+1 agree: a frame that does not belong (pop, flash, missing part)
  JUMP    the change n -> n+1 is far bigger than just before and after it (a hitch in motion)
  FREEZE  nothing changes n -> n+1 while the frames around keep moving (a held or doubled frame)
  HOLD    the whole picture is still for 0.5 s or more (our camera always drifts, so this is usually a stuck render)
  BLACK   an (almost) black frame inside a shot, or a single black frame flashed between two frames that belong together
Hard cuts are recognised and skipped. Each flag gets a strip (n-2 .. n+2 side by side, changed cells outlined in red).

MOTION: the mean frame-to-frame change inside shots (cuts left out). Compare a new cut with the best Short so far
(--ref <mp4>). Much higher than the reference = the camera moves too much (QUALITY.md, "Calm camera").

  python3 -I tools/framecheck.py <video.mp4 | frames dir> [out dir] [--ref best.mp4] [--start s] [--end s] [--fps 30]
  npm run framecheck -- episodes/ep09/out/ep09.mp4
Writes <out>/flags.json, <out>/summary.txt and <out>/strip_<time>_<kind>.png (default out: <video dir>/framecheck/).
Needs numpy and ffmpeg only. The script finds candidates; a person (or Claude) looks at every strip and decides.
"""
import json, os, struct, subprocess, sys, zlib
import numpy as np

GX, GY = 9, 16          # grid for 9:16
W = 216                 # analysis width (height follows the aspect)
CUT = 40                # mean change above this between two frames = a hard cut


def parse():
    a = sys.argv[1:]
    o = {'start': None, 'end': None, 'fps': 30.0, 'ref': None, 'ffmpeg': os.environ.get('FFMPEG', 'ffmpeg')}
    pos, i = [], 0
    while i < len(a):
        if a[i] == '--keep-captions':
            o['keep-captions'] = True; i += 1
        elif a[i].startswith('--'):
            o[a[i][2:]] = a[i + 1]; i += 2
        else:
            pos.append(a[i]); i += 1
    if not pos:
        print(__doc__); sys.exit(1)
    o['src'] = pos[0]
    base = pos[0] if os.path.isdir(pos[0]) else os.path.dirname(os.path.abspath(pos[0]))
    o['out'] = pos[1] if len(pos) > 1 else os.path.join(base, 'framecheck')
    o['fps'] = float(o['fps'])
    return o


def frames(src, o, start=None, end=None):
    """yields (index, HxWx3 uint8)"""
    H = int(round(W * 16 / 9 / 2)) * 2
    if os.path.isdir(src):
        files = sorted(f for f in os.listdir(src) if f.lower().endswith('.png'))
        lst = os.path.join(o['out'], '_list.txt')
        with open(lst, 'w') as fh:
            fh.write(''.join("file '%s'\n" % os.path.abspath(os.path.join(src, f)) for f in files))
        cmd = [o['ffmpeg'], '-v', 'error', '-f', 'concat', '-safe', '0', '-i', lst]
        first = 0
    else:
        cmd = [o['ffmpeg'], '-v', 'error']
        if start: cmd += ['-ss', str(start)]
        cmd += ['-i', src]
        if end: cmd += ['-t', str(float(end) - float(start or 0))]
        first = int(round(float(start or 0) * o['fps']))
    cmd += ['-vf', 'scale=%d:%d:flags=area' % (W, H), '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']
    p = subprocess.Popen(cmd, stdout=subprocess.PIPE)
    n, i = W * H * 3, 0
    while True:
        b = p.stdout.read(n)
        if len(b) < n: break
        yield first + i, np.frombuffer(b, np.uint8).reshape(H, W, 3); i += 1


MASK = None             # grid rows to ignore (the word-by-word caption band in a finished MP4)


def cells(a, b):
    d = np.abs(a.astype(np.int16) - b.astype(np.int16)).mean(axis=2)
    H, Wd = d.shape; ch, cw = H // GY, Wd // GX
    c = d[:ch * GY, :cw * GX].reshape(GY, ch, GX, cw).mean(axis=(1, 3))
    raw = c.mean()                          # cut detection uses the whole picture
    if MASK is not None: c[MASK] = 0
    return c, raw


def png(path, img):
    h, w, _ = img.shape
    raw = b''.join(b'\x00' + img[y].tobytes() for y in range(h))
    def chunk(t, d): return struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    with open(path, 'wb') as fh:
        fh.write(b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(raw, 6)) + chunk(b'IEND', b''))


def strip(o, buf, i, kind, mask):
    seq = [buf.get(i + k) for k in range(-2, 3)]
    seq = [s if s is not None else np.zeros_like(buf[i]) for s in seq]
    f = seq[2].copy(); H, Wd, _ = f.shape; ch, cw = H // GY, Wd // GX
    for y, x in zip(*np.nonzero(mask)):
        y0, x0 = y * ch, x * cw
        f[y0, x0:x0 + cw] = f[min(H - 1, y0 + ch - 1), x0:x0 + cw] = (255, 40, 40)
        f[y0:y0 + ch, x0] = f[y0:y0 + ch, min(Wd - 1, x0 + cw - 1)] = (255, 40, 40)
    seq[2] = f
    gap = np.full((H, 4, 3), 255, np.uint8)
    row = np.concatenate(sum([[s, gap] for s in seq], [])[:-1], axis=1)
    name = 'strip_%07.2f_%s.png' % (i / o['fps'], kind)
    png(os.path.join(o['out'], name), row)
    return name


def analyse(src, o, flag=True):
    buf, D, R, flags, motion, cuts, still = {}, {}, {}, [], [], 0, 0
    n_frames = 0
    for i, f in frames(src, o, o['start'], o['end']):
        buf[i] = f; n_frames += 1
        if i - 1 in buf:
            D[i - 1], g = cells(buf[i - 1], f); R[i - 1] = g
            if g > CUT: cuts += 1
            else: motion.append(float(D[i - 1].mean()))
            still = still + 1 if g < 0.15 else 0
            if flag and still == 15:
                flags.append({'t': round((i - 15) / o['fps'], 3), 'f': i - 15, 'kind': 'HOLD', 'note': 'whole picture still for 0.5 s or more'})
        if flag and i - 2 in buf:
            n = i - 1
            a, b, D2 = D[n - 1], D[n], cells(buf[n - 1], f)[0]
            cut = R[n - 1] > CUT or R[n] > CUT
            score = np.minimum(a, b) - D2
            m = score > 14
            if not cut and m.sum() >= 1 and score.max() > 18:
                flags.append({'t': round(n / o['fps'], 3), 'f': n, 'kind': 'BROKEN', 'score': round(float(score.max()), 1), 'cells': int(m.sum()), 'strip': strip(o, buf, n, 'BROKEN', m)})
            # BLACK: an (almost) black frame inside a shot, or a one-frame black flash between two frames that belong together
            # (that reads as two hard cuts, so the inside-a-shot test alone never saw it). A planned cut or fade to black has
            # dark frames before or after it, or changes the picture, so it is not flagged.
            flash = R[n - 1] > CUT and R[n] > CUT and min(buf[n - 1].mean(), buf[n + 1].mean()) > 20 and cells(buf[n - 1], buf[n + 1])[1] < CUT
            if buf[n].mean() < 6 and (not cut or flash):
                flags.append({'t': round(n / o['fps'], 3), 'f': n, 'kind': 'BLACK', 'score': round(float(buf[n].mean()), 1)})
        n = i - 2
        if flag and n - 1 in D and n in D and n + 1 in D:
            before, now, after = D[n - 1], D[n], D[n + 1]
            if max(R[n - 1], R[n], R[n + 1]) < CUT:
                ref = np.maximum(np.minimum(before, after), 0.6)
                m = (now / ref > 3.5) & (now > 20)
                if m.sum() >= 4 and float((now - ref)[m].max()) > 40:   # stricter than the source: lip sync flips the mouth every few frames
                    flags.append({'t': round(n / o['fps'], 3), 'f': n, 'kind': 'JUMP', 'score': round(float((now - ref)[m].max()), 1), 'cells': int(m.sum()), 'strip': strip(o, buf, n, 'JUMP', m)})
                frz = (before > 3) & (after > 3) & (now < 0.25)
                if frz.sum() >= 6:
                    flags.append({'t': round(n / o['fps'], 3), 'f': n, 'kind': 'FREEZE', 'cells': int(frz.sum()), 'strip': strip(o, buf, n, 'FREEZE', frz)})
        for k in [k for k in buf if k < i - 4]: del buf[k]
        for k in [k for k in D if k < i - 6]: del D[k]; del R[k]
    mot = float(np.mean(motion)) if motion else 0.0
    return {'frames': n_frames, 'cuts': cuts, 'motion': round(mot, 2), 'motion_p90': round(float(np.percentile(motion, 90)), 2) if motion else 0.0, 'flags': flags}


def events(flags, fps, gap=0.25):
    """groups flags closer than `gap` s into one event; returns events sorted by time"""
    ev = []
    for fl in sorted(flags, key=lambda x: x['t']):
        if ev and fl['t'] - ev[-1]['end'] <= gap:
            e = ev[-1]; e['end'] = fl['t']; e['kinds'][fl['kind']] = e['kinds'].get(fl['kind'], 0) + 1
            if fl.get('score', 0) > e['score'] and fl.get('strip'): e['score'], e['strip'] = fl['score'], fl['strip']
        else:
            ev.append({'start': fl['t'], 'end': fl['t'], 'kinds': {fl['kind']: 1}, 'score': fl.get('score', 0), 'strip': fl.get('strip')})
    return ev


def main():
    global MASK
    o = parse(); os.makedirs(o['out'], exist_ok=True)
    if not os.path.isdir(o['src']) and 'keep-captions' not in o:
        MASK = slice(9, 13)   # 56-81 % of the height: captions sit at 68 %, so a new word is not a 'glitch'
    r = analyse(o['src'], o)
    by = {}
    for fl in r['flags']: by.setdefault(fl['kind'], []).append(fl)
    ev = events(r['flags'], o['fps']); r['events'] = ev
    keep = {e['strip'] for e in ev if e['strip']}
    for fl in r['flags']:                      # one strip per event (its strongest flag) keeps the review short
        if fl.get('strip') and fl['strip'] not in keep:
            os.remove(os.path.join(o['out'], fl['strip'])); fl['strip'] = None
    secs = r['frames'] / o['fps']
    lines = ['%d frames (%.1f s), %d cuts (one every %.1f s)' % (r['frames'], secs, r['cuts'], secs / max(1, r['cuts'] + 1)),
             'MOTION inside shots: mean %.2f, 90th percentile %.2f' % (r['motion'], r['motion_p90'])]
    if o['ref']:
        ref = analyse(o['ref'], dict(o, start=None, end=None), flag=False)
        ratio = r['motion'] / max(ref['motion'], 1e-6)
        lines.append('reference %s: mean %.2f -> this cut is %.2fx the reference%s' % (os.path.basename(o['ref']), ref['motion'], ratio,
                     '  CALM THE CAMERA (see QUALITY.md)' if ratio > 1.5 else ''))
        r['ref'] = {'file': o['ref'], 'motion': ref['motion'], 'ratio': round(ratio, 2)}
    lines += ['%s: %d' % (k, len(v)) for k, v in sorted(by.items())]
    lines.append('%d events to look at (strongest first):' % len(ev))
    for e in sorted(ev, key=lambda e: -e['score']):
        lines.append('  %6.2f-%6.2fs  %-28s score %5.1f  %s' % (e['start'], e['end'], ' '.join('%s x%d' % kv for kv in sorted(e['kinds'].items())), e['score'], e['strip'] or ''))
    if not r['flags']: lines.append('no flags')
    with open(os.path.join(o['out'], 'flags.json'), 'w') as fh: json.dump(r, fh, indent=1)
    with open(os.path.join(o['out'], 'summary.txt'), 'w') as fh: fh.write('\n'.join(lines) + '\n')
    print('\n'.join(lines)); print('strips and flags.json in', o['out'])


if __name__ == '__main__':
    main()
