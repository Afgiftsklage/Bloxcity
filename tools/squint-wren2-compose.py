#!/usr/bin/env python3
"""Sheets of the second Wren from the stills of tools/squint-wren2-stills.mjs (drawn at --ss 1.5):  python3 tools/squint-wren2-compose.py <stills dir> <out dir>"""
import sys, os, glob, numpy as np
from PIL import Image, ImageDraw, ImageFont
src, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True); BG, INK, SUB, TEAL = '#EFE8D8', '#26343A', '#5E6B68', '#2F7F80'
def font(n, bold=True): return ImageFont.truetype(glob.glob('/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf' % ('-Bold' if bold else ''))[0], n)
def pic(name, w, h, zoom=1.0, cy=.5):
    im = Image.open(f'{src}/{name}.png').convert('RGB'); W, H = im.size; k = min(W / w, H / h) / zoom; cw, ch = w * k, h * k; x, y = (W - cw) / 2, min(max(H * cy - ch / 2, 0), H - ch); im = im.resize((w, h), Image.LANCZOS, (x, y, x + cw, y + ch))
    return Image.fromarray((np.asarray(im.convert('L')) > 90).astype(np.uint8) * 255).convert('RGB') if 'black' in name else im
def sheet(file, title, sub, rows, w=2400, m=48, g=18):
    H = 170; lay = []
    for h, cells in rows: lay.append((H, h, cells)); H += h + 70
    im = Image.new('RGB', (w, H + 10), BG); d = ImageDraw.Draw(im); d.text((m, 34), title, INK, font(58)); d.text((m, 108), sub, SUB, font(28, False))
    for y, h, cells in lay:
        pw = (w - 2 * m - g * (len(cells) - 1)) // len(cells)
        for i, c in enumerate(cells): x = m + i * (pw + g); im.paste(pic(c[0], pw, h, **(c[2] if len(c) > 2 else {})), (x, y)); d.text((x + 4, y + h + 12), c[1], INK, font(28, False))
    im.save(f'{out}/{file}')
O = [('a', 'A  High puff: CHOSEN', ['Brown skin, round puff in a teal band, broad nose,', 'heavy straight brows. Moss cardigan.']), ('b', 'B  Odd bunches', ['Mid-brown, parted, one bunch high and one low.', 'Closer-set eyes, long nose. Plum cardigan.']), ('c', 'C  Ash crop', ['Short ash hair pushed to one side, ears out.', 'Wide-set grey eyes, snub nose. Slate cardigan.'])]
w, m, g = 2400, 48, 36; cw = (w - 2 * m - 2 * g) // 3; half = (cw - 10) // 2; im = Image.new('RGB', (w, 1220), BG); d = ImageDraw.Draw(im); d.text((m, 34), 'Wren, second design: three options', INK, font(58)); d.text((m, 108), 'No bob, no fringe, no thin legs, no big round eyes. Same kitchen and light as the lift test.', SUB, font(28, False))
for i, (v, t, l) in enumerate(O):
    x = m + i * (cw + g); im.paste(pic(f'opt_{v}_full', half, 820, 1.03, .50), (x, 230)); im.paste(pic(f'opt_{v}_face', half, 820, 1.06, .44), (x + half + 10, 230)); d.text((x + 4, 176), t, TEAL if v == 'a' else INK, font(34))
    for j, q in enumerate(l): d.text((x + 4, 1068 + j * 40), q, INK, font(26, False))
    if v == 'a': d.rectangle([x - 12, 218, x + cw + 10, 1160], outline=TEAL, width=9)
im.save(f'{out}/wren-options.png')
z = dict(zoom=1.12); f = dict(zoom=1.05, cy=.48)
sheet('sheet-wren-v2.png', 'Wren, 11', 'High puff, a cardigan two sizes too big, turned-up trousers, odd socks. "Don\'t argue. Show him."', [(980, [('turn_front', 'front', z), ('turn_three', 'three-quarter', z), ('turn_side', 'side', z), ('black_front', 'silhouette, front', z), ('black_three', 'silhouette, three-quarter', z)]),
    (680, [('face_deadpan', 'deadpan', f), ('face_suspicious', 'suspicious', f), ('face_caught', 'caught', f), ('face_delighted', 'delighted', f), ('face_shut', 'eyes shut', f)]),
    (520, [(f'walk_{i}', f'walk, frame {i * 2}', {}) for i in range(8)])])
sheet('old-vs-new-wren.png', 'Old and new Wren', 'Left: lift test v3. Right: the new design. Same frame, pose, light and camera (pulled back a little so the puff fits).', [(1960, [('hold_old', 'old'), ('hold_new', 'new')]), (1004, [('old_black', 'old silhouette'), ('black_front', 'new silhouette'), ('old_face', 'old face', dict(zoom=1.0)), ('opt_a_face', 'new face', dict(zoom=1.0))])])
for a, b in (('hold_new', 'pose-hold-v2'), ('both', 'wren-and-mom-v2'), ('film_crouch', 'pose-lift-v2')): Image.open(f'{src}/{a}.png').convert('RGB').resize((1080, 1920), Image.LANCZOS).save(f'{out}/{b}.png')
A, B = [np.asarray(pic(n, 540, 960)).astype(int)[..., 0] < 128 for n in ('old_black', 'black_front')]; print('silhouette overlap (IoU) old / new:', round((A & B).sum() / (A | B).sum(), 3))
def prof(M): ys = np.nonzero(M.any(1))[0]; return [int(M[ys[0] + int((ys[-1] - ys[0]) * q)].sum()) for q in (.06, .12, .18, .25, .35, .5, .6, .7, .8, .9)]
print('widths at 6 12 18 25 35 50 60 70 80 90 % of the height: old', prof(A), 'new', prof(B))
