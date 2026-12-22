#!/usr/bin/env python3
"""Only the evidence is red: find every strongly red pixel in the given frames and list the blobs.
   python3 tools/squint-red-audit.py frame.png ... [--hue 20 --sat 0.5 --val 0.25] [--mask out_dir]
A blob is reported with its share of the frame, centre and box (0-1).  Someone still has to look: the script finds red, it does not know jam."""
import sys, os, numpy as np
from PIL import Image
a = sys.argv[1:]; opt = lambda k, d: type(d)(a[a.index('--' + k) + 1]) if '--' + k in a else d
H, S, V, M = opt('hue', 20.0), opt('sat', .5), opt('val', .25), opt('mask', '')
files = [x for i, x in enumerate(a) if x.endswith('.png') and not (i and a[i - 1].startswith('--'))]
for f in files:
    p = np.asarray(Image.open(f).convert('RGB')).astype(np.float32) / 255; mx, mn = p.max(2), p.min(2); d = np.maximum(mx - mn, 1e-6); r, g, b = p[..., 0], p[..., 1], p[..., 2]
    h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60; hd = np.minimum(h, 360 - h)
    m = (hd <= H) & (d / np.maximum(mx, 1e-6) >= S) & (mx >= V); R, C = m.shape
    q = 6; c = m[:R // q * q, :C // q * q].reshape(R // q, q, C // q, q).sum((1, 3)); seen = np.zeros_like(c, bool); out = []
    for y, x in zip(*np.nonzero(c)):
        if seen[y, x]: continue
        st, cells = [(y, x)], []; seen[y, x] = True
        while st:
            i, j = st.pop(); cells.append((i, j))
            for u in range(max(0, i - 1), min(c.shape[0], i + 2)):
                for v in range(max(0, j - 1), min(c.shape[1], j + 2)):
                    if c[u, v] and not seen[u, v]: seen[u, v] = True; st.append((u, v))
        k = np.array(cells); out.append((int(c[k[:, 0], k[:, 1]].sum()), k[:, 1].min() * q / C, k[:, 0].min() * q / R, (k[:, 1].max() + 1) * q / C, (k[:, 0].max() + 1) * q / R))
    print(f'{os.path.basename(f)}: {m.sum()} red px = {m.mean() * 100:.2f} % of the frame, {len(out)} blobs')
    for n, x0, y0, x1, y1 in sorted(out, reverse=True): print(f'    {n:6d} px  x {x0:.3f}-{x1:.3f}  y {y0:.3f}-{y1:.3f}')
    if M: os.makedirs(M, exist_ok=True); o = (p * .25 * 255).astype(np.uint8); o[m] = (255, 0, 0); Image.fromarray(o).save(f'{M}/{os.path.basename(f)}')
