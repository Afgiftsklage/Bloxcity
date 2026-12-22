#!/usr/bin/env python3
"""Sheets of the Inspector Squint family from the stills of tools/family-stills.mjs:
   python3 tools/family-compose.py <stills dir> <out dir>"""
import sys, os, shutil, glob, numpy as np
from PIL import Image, ImageDraw, ImageFont
src, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True); BG, INK, SUB, TEAL = '#EFE8D8', '#26343A', '#5E6B68', '#2F7F80'
def font(n, bold=True):
    for p in glob.glob('/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf' % ('-Bold' if bold else '')) + glob.glob('/usr/share/fonts/**/*Sans*%s.ttf' % ('Bold' if bold else 'Regular'), recursive=True): return ImageFont.truetype(p, n)
    return ImageFont.load_default(n)
def pic(name, w, h, zoom=1.0, cy=.5):          # centre crop to the panel's shape; silhouettes become pure black on white
    im = Image.open(f'{src}/{name}.png').convert('RGB'); W, H = im.size; k = min(W / w, H / h) / zoom; cw, ch = w * k, h * k; x, y = (W - cw) / 2, min(max(H * cy - ch / 2, 0), H - ch); im = im.resize((w, h), Image.LANCZOS, (x, y, x + cw, y + ch))
    if 'black' in name: im = Image.fromarray((np.asarray(im.convert('L')) > 127).astype(np.uint8) * 255).convert('RGB')
    return im
def sheet(file, title, sub, rows, w=2400, m=48, g=18):
    H = 170; lay = []
    for h, cells in rows: lay.append((H, h, cells)); H += h + 70
    im = Image.new('RGB', (w, H + 10), BG); d = ImageDraw.Draw(im); d.text((m, 34), title, INK, font(58)); d.text((m, 108), sub, SUB, font(28, False))
    for y, h, cells in lay:
        pw = (w - 2 * m - g * (len(cells) - 1)) // len(cells)
        for i, c in enumerate(cells):
            x = m + i * (pw + g); o = c[2] if len(c) > 2 else {}; im.paste(pic(c[0], pw, h, o.get('zoom', 1), o.get('cy', .5)), (x, y)); d.text((x + 4, y + h + 12), c[1], TEAL if o.get('mark') else INK, font(28, bool(o.get('mark'))))
            if o.get('mark'): d.rectangle([x - 6, y - 6, x + pw + 5, y + h + 5], outline=TEAL, width=8)
    im.save(f'{out}/{file}')
V = [('a', 'A  grown-out bell bob: CHOSEN'), ('b', 'B  windblown crop'), ('c', 'C  centre parting, plaits')]
def var():
    w, m, g = 2400, 48, 30; cw = (w - 2 * m - 2 * g) // 3; half = (cw - 12) // 2; im = Image.new('RGB', (w, 1880), BG); d = ImageDraw.Draw(im); d.text((m, 34), 'Wren: three options', INK, font(58)); d.text((m, 108), 'Same clothes and proportions, three head shapes, three heads of hair, three cardigan colours.', SUB, font(28, False))
    for i, (v, t) in enumerate(V):
        x = m + i * (cw + g); im.paste(pic(f'var_{v}_front', half, 840, 1.12, .53), (x, 230)); im.paste(pic(f'var_{v}_three', half, 840, 1.12, .53), (x + half + 12, 230)); im.paste(pic(f'var_{v}_face', half, 740, 1, .45), (x, 1082)); im.paste(pic(f'var_{v}_black', half, 740, 1.18, .53), (x + half + 12, 1082)); d.text((x + 4, 172), t, TEAL if v == 'a' else INK, font(34))
        if v == 'a': d.rectangle([x - 10, 220, x + cw + 8, 1832], outline=TEAL, width=9)
    im.save(f'{out}/wren-variants.png')
var()
turn = lambda n: [(f'{n}_front', 'front'), (f'{n}_three', 'three-quarter'), (f'{n}_side', 'side'), (f'{n}_black0', 'silhouette, front'), (f'{n}_black36', 'silhouette, three-quarter')]
sheet('sheet-wren.png', 'Wren, 11', 'Too-big moss cardigan with rolled sleeves, slate leggings, odd socks. Nobody asked her. She is right.', [(860, turn('wren')), (640, [('wren_face_deadpan', 'neutral, deadpan', {'cy': .47}), ('wren_face_suspicious', 'suspicious', {'cy': .47}), ('wren_face_caught', 'guilty, caught', {'cy': .47}), ('wren_face_delighted', 'delighted', {'cy': .47})]), (900, [('hand_point', 'hand: point', {'cy': .4}), ('hand_grip', 'hand: grip', {'cy': .36}), ('pose-lift', 'hand: hold', {'zoom': 1.25, 'cy': .4})])])
sheet('sheet-mom.png', 'Mom', 'Work shirt, dish towel, a pencil she has been looking for since Tuesday. Competent, warm, and a bad liar.', [(980, turn('mom')), (560, [('mom_face_deadpan', 'neutral, deadpan', {'cy': .45}), ('mom_face_suspicious', 'suspicious', {'cy': .45}), ('mom_face_fib', 'the fib', {'cy': .45}), ('mom_face_caught', 'guilty, caught', {'cy': .45}), ('mom_face_delighted', 'delighted', {'cy': .45})]), (900, [('hand_mom_point', 'hand: point', {'cy': .4}), ('hand_open', 'hand: open', {'cy': .4}), ('pose-doorway', 'hand: hold', {'zoom': 1.25, 'cy': .26})])])
sheet('old-vs-new.png', 'Old and new', 'Left: Dottie, the old toy style, as she is in the repo. Right: Wren. Same kitchen, light and renderer.', [(1300, [('oldnew', '')])])
R = sorted(glob.glob(f'{src}/rig_*.png'))
if R: names = [os.path.basename(p)[:-4] for p in R]; sheet('rig-strip.png', 'Rig test', 'Ordinary track, expr() and acting on Wren: walk 0 to 3 s, suspicious from 3.6 s, happy and pointing from 4.5 s.', [(470, [(n, f'{int(n[4:]) / 30:.1f} s') for n in names[:len(names) // 2]]), (470, [(n, f'{int(n[4:]) / 30:.1f} s') for n in names[len(names) // 2:]])])
for f in ('lineup', 'pose-lift', 'pose-doorway', 'pose-stool'): shutil.copyfile(f'{src}/{f}.png', f'{out}/{f}.png')
