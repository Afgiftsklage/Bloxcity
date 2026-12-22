#!/usr/bin/env python3
"""python3 tools/squint-cover-compose.py <stills> <out>: frame1.png at 1080x1920 and squint-mouth.png (rest, speaking, full eye swell) from tools/squint-cover-jobs.mjs"""
import sys
from PIL import Image, ImageDraw, ImageFont
S, O = sys.argv[1:3]; Image.open(f'{S}/frame1.png').convert('RGB').resize((1080, 1920), Image.LANCZOS).save(f'{O}/frame1.png')
F = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'; o = Image.new('RGB', (2460, 1040), '#EFE8D9'); d = ImageDraw.Draw(o)
for i, (n, t) in enumerate([('mouth_rest', 'at rest'), ('mouth_talk', 'speaking'), ('mouth_swell', 'full eye swell')]):
    im = Image.open(f'{S}/{n}.png').convert('RGB'); W, H = im.size; im = im.crop((int(W * .10), int(H * .125), int(W * .93), int(H * .125 + W * .83 * 1.17))).resize((780, 913), Image.LANCZOS); x = 30 + i * 810; o.paste(im, (x, 30)); d.text((x + 4, 960), t, font=ImageFont.truetype(F, 34), fill='#23323A')
o.save(f'{O}/squint-mouth.png')
