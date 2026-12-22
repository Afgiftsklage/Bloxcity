#!/usr/bin/env python3
"""Finishing steps for the Inspector Squint v2 look test (PIL + numpy only).
  python3 tools/squint2-finish.py aa <in dir> <out dir> <first> <last>    smooth stair-stepped edges (FXAA 1), f_00075.png -> f_00000.png ...
  python3 tools/squint2-finish.py down <in dir> <out dir> <first> <last>  frames drawn larger (?ss=1.5) scaled down to 1080x1920 (Lanczos)
  python3 tools/squint2-finish.py sheets <panel dir> <deliver dir>        sheet-squint-v2.png and v1-vs-v2.png from tools/squint2-sheets.mjs
"""
import sys, os
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image, ImageDraw, ImageFont

def fxaa(im):
    a = np.asarray(im.convert('RGB')).astype(np.float32) / 255; H, W, _ = a.shape; L = a @ np.array([0.299, 0.587, 0.114], np.float32)
    p = np.pad(L, 1, mode='edge'); nw, ne, sw, se, m = p[:-2, :-2], p[:-2, 2:], p[2:, :-2], p[2:, 2:], L
    lo = np.minimum.reduce([nw, ne, sw, se, m]); hi = np.maximum.reduce([nw, ne, sw, se, m]); y, x = np.nonzero(hi - lo > np.maximum(0.045, hi * 0.11))
    g = lambda q: q[y, x]
    dx = -((g(nw) + g(ne)) - (g(sw) + g(se))); dy = (g(nw) + g(sw)) - (g(ne) + g(se)); red = np.maximum((g(nw) + g(ne) + g(sw) + g(se)) * 0.03125, 1 / 128)
    k = 1 / (np.minimum(abs(dx), abs(dy)) + red); dx = np.clip(dx * k, -8, 8); dy = np.clip(dy * k, -8, 8)
    def s(t):
        X = np.clip(x + dx * t, 0, W - 1.001); Y = np.clip(y + dy * t, 0, H - 1.001); i = X.astype(int); j = Y.astype(int); u = (X - i)[:, None]; v = (Y - j)[:, None]
        return (a[j, i] * (1 - u) + a[j, i + 1] * u) * (1 - v) + (a[j + 1, i] * (1 - u) + a[j + 1, i + 1] * u) * v
    A = 0.5 * (s(-1 / 6) + s(1 / 6)); B = A * 0.5 + 0.25 * (s(-0.5) + s(0.5)); lb = B @ np.array([0.299, 0.587, 0.114], np.float32)
    out = a.copy(); out[y, x] = np.where(((lb < g(lo)) | (lb > g(hi)))[:, None], A, B); return Image.fromarray((out * 255 + 0.5).clip(0, 255).astype(np.uint8))

def one(j): fxaa(Image.open(j[0])).save(j[1], compress_level=1)

def small(j): Image.open(j[0]).convert('RGB').resize((1080, 1920), Image.LANCZOS).save(j[1], compress_level=1)

def font(n):
    for f in ('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'):
        if os.path.exists(f): return ImageFont.truetype(f, n)
    return ImageFont.load_default()

def grid(src, rows, w, box, title, head=90):
    """rows = [[(panel, label)]], every panel cropped to box (share of the panel: x0, y0, x1, y1) and set to width w"""
    cells = []; W = 0
    for row, bx in zip(rows, box):
        r = []
        for name, label in row:
            im = fxaa(Image.open(f'{src}/{name}.png')); a, b = im.size; im = im.crop((int(bx[0] * a), int(bx[1] * b), int(bx[2] * a), int(bx[3] * b))); r.append((im, label))
        cells.append(r); W = max(W, len(r) * w)
    ims = [[(im.resize((W // len(r), round(im.height * (W // len(r)) / im.width)), Image.LANCZOS), l) for im, l in r] for r in cells]
    H = head + sum(r[0][0].height + 54 for r in ims); o = Image.new('RGB', (W, H), '#1d2b30'); d = ImageDraw.Draw(o); d.text((28, 24), title, font=font(40), fill='#efe7d2'); y = head
    for r in ims:
        for i, (im, l) in enumerate(r): o.paste(im, (i * im.width, y)); d.text((i * im.width + 24, y + im.height + 10), l, font=font(28), fill='#c9d6cf')
        y += r[0][0].height + 54
    return o

if __name__ == '__main__':
    cmd, src, dst = sys.argv[1:4]; os.makedirs(dst, exist_ok=True)
    if cmd in ('aa', 'down'):
        a, b = int(sys.argv[4]), int(sys.argv[5])
        with ProcessPoolExecutor(4) as ex: list(ex.map(one if cmd == 'aa' else small, [(f'{src}/f_{f:05d}.png', f'{dst}/f_{f - a:05d}.png') for f in range(a, b + 1)]))
    elif cmd == 'sheets':
        body, close = (0.12, 0.07, 0.88, 0.93), (0.0, 0.20, 1.0, 0.86)
        grid(src, [[('front', 'front'), ('three', 'three-quarter'), ('side', 'side'), ('black_front', 'silhouette'), ('black_three', 'silhouette'), ('black_side', 'silhouette'), ('black_clear', 'silhouette, glass clear')],
                   [('eye_rest', 'eye at rest'), ('eye_smug', 'satisfied'), ('eye_big', 'full swell, mouth visible'), ('eye_big38', 'full swell from the side')]], 620, (body, close), 'INSPECTOR SQUINT v2').save(f'{dst}/sheet-squint-v2.png')
        grid(src, [[('cmp_a_old', 'v1, at rest'), ('cmp_a_squint', 'v2, at rest')], [('cmp_b_old', 'v1, full swell'), ('cmp_b_squint', 'v2, full swell')]], 1000, ((0.0, 0.05, 1.0, 0.95), close), 'v1 beside v2: same pose, same light').save(f'{dst}/v1-vs-v2.png')
