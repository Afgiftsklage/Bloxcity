#!/usr/bin/env python3
"""Lays the panels from tools/squint-sheets.mjs out as sheets:  python3 tools/squint-compose.py <panel dir> <deliver dir>"""
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFont
src, dst = sys.argv[1:3]; BG = None
F = lambda s: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', s)
def load(n): return Image.open(f'{src}/{n}.png').convert('RGB')
def black(n): a = np.asarray(load(n).convert('L')); return Image.fromarray(np.where(a < 128, 0, 255).astype(np.uint8)).convert('RGB')
def row(panels, h, crop, pad=16, lab=44):
    ims = []
    for im, t in panels:
        W, H = im.size; im = im.crop((0, int(H * crop[0]), W, int(H * crop[1]))); w = int(im.width * h / im.height); c = Image.new('RGB', (w, h + lab), '#22313a'); c.paste(im.resize((w, h), Image.LANCZOS), (0, 0))
        ImageDraw.Draw(c).text((12, h + 8), t, font=F(24), fill='#efe3c8'); ims.append(c)
    o = Image.new('RGB', (sum(i.width for i in ims) + pad * (len(ims) + 1), h + lab + pad), '#22313a'); x = pad
    for i in ims: o.paste(i, (x, pad)); x += i.width + pad
    return o
def stack(rows, out):
    o = Image.new('RGB', (max(r.width for r in rows), sum(r.height for r in rows) + 16), '#22313a'); y = 0
    for r in rows: o.paste(r, (0, y)); y += r.height
    o.save(f'{dst}/{out}'); print(out, o.size)
full = (.10, .90)
stack([row([(load('squint_front'), 'front'), (load('squint_three'), 'three-quarter'), (load('squint_side'), 'side'), (black('squint_black0'), 'silhouette, front'), (black('squint_black38'), 'silhouette, three-quarter')], 900, full),
       row([(load('squint_eye1'), 'eye at rest'), (load('squint_eye2'), 'eye at full swell')], 1000, (.17, .85))], 'sheet-squint.png')
stack([row([(load('memo_front'), 'front (belly = doodle area)'), (load('memo_three'), 'three-quarter'), (load('memo_side'), 'side'), (black('memo_black0'), 'silhouette, front'), (black('memo_black38'), 'silhouette, three-quarter')], 900, full)], 'sheet-memo.png')
L = {'rest': 'rest', 'smug': 'sure of himself', 'swell': 'full swell'}
stack([row([(load(f'layout_lens_{k}'), 'A mouth in the lens (CHOSEN): ' + v if k == 'rest' else 'A: ' + v) for k, v in L.items()], 700, (.17, .85)), row([(load(f'layout_rim_{k}'), 'B mouth on the rim: ' + v if k == 'rest' else 'B: ' + v) for k, v in L.items()], 700, (.17, .85))], 'face-layouts.png')
