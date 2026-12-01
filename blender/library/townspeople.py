# TOWNSPEOPLE for the town universe: 20 characters with real adult / kid proportions (not scaled-up kids).
# Every one is the v1 rig (Root > Torso > Head / LeftArm / RightArm / LeftLeg / RightLeg) with the standard cylinder head,
# so Character, poses, the face decal, expr() and lip sync all work: any townsperson can be a speaking role or a silent extra.
#   characters: { pickle: TOWN_CAST.pickle, baker: TOWN_CAST.baker, ... }      (web/src/town-cast.js, written by this script)
# Files: lib/char_town_<id>.glb.  Named extras you can hide or animate: Hat, Glasses, Apron, Bag, Backpack, Headphones.
import math, os, json

SK = dict(light='#F7C59A', peach='#F2B890', tan='#D99A6C', brown='#A86B45', dark='#7A4A2E', pale='#FBD9BD')
BUILD = {   # leg (w,d,h), torso (w,d,h), arm (w,d,h)
    'kid':   ((0.115, 0.115, 0.30), (0.27, 0.16, 0.30), (0.095, 0.095, 0.29)),
    'adult': ((0.12, 0.12, 0.46), (0.30, 0.17, 0.40), (0.095, 0.095, 0.40)),
    'tall':  ((0.12, 0.12, 0.52), (0.29, 0.16, 0.42), (0.09, 0.09, 0.43)),
    'stout': ((0.14, 0.14, 0.40), (0.39, 0.23, 0.42), (0.105, 0.105, 0.40)),
}
#        id            build   scale skin     top        pants      shoe       hair       hairstyle   hat (kind, colour)      extras
CAST = [
    ('pickle',      'stout', 1.30, 'peach', '#F4F1EA', '#5A4A3A', '#3A2A1A', '#C9C9D2', 'balding',  None,                   dict(apron='#3F8F4F', bowtie='#D7263D', glasses=1)),
    ('baker',       'stout', 1.28, 'tan',   '#F4F1EA', '#D9D4C8', '#8A5A3C', '#5A3418', 'short',    ('chef', '#FFFFFF'),    dict(apron='#F7B6CE')),
    ('postie',      'adult', 1.30, 'brown', '#3D6FB8', '#2C4A7A', '#1E1E24', '#1E1E24', 'short',    ('cap', '#2C4A7A'),     dict(bag='#B98552')),
    ('officer',     'tall',  1.30, 'light', '#27408B', '#1B2B5E', '#15161C', '#6B3F22', 'short',    ('police', '#1B2B5E'),  dict(badge=1, belt='#15161C')),
    ('mayor',       'stout', 1.32, 'pale',  '#3A3350', '#3A3350', '#15161C', '#B8B8C4', 'short',    ('tophat', '#23202E'),  dict(sash='#E0B24A', bowtie='#D7263D')),
    ('grandma',     'adult', 1.15, 'pale',  '#C9A9E9', '#8E6BBF', '#6B4F8A', '#DADAE4', 'bun',      None,                   dict(skirt=('#8E6BBF', 0.3), glasses=1, scarf='#F6E6B4')),
    ('grandpa',     'adult', 1.20, 'light', '#8FA98F', '#6B5B4A', '#3A2A1A', '#D0D0DA', 'balding',  ('flatcap', '#6B5B4A'), dict(beard=1, buttons=1)),
    ('builder',     'tall',  1.32, 'tan',   '#F28C28', '#4A5A6A', '#5A3A1E', '#2B1A12', 'short',    ('hardhat', '#F7D038'), dict(vest='#D8F23A')),
    ('florist',     'adult', 1.28, 'dark',  '#F7B6CE', '#5FA36B', '#F4F1EA', '#1E1410', 'long',     ('sunhat', '#F2D9A0'),  dict(apron='#4FA36B')),
    ('teen',        'adult', 1.12, 'light', '#6B5FD3', '#2F2F3A', '#F4F1EA', '#3A2452', 'short',    ('beanie', '#F2545B'),  dict(headphones='#23202E', pocket=1)),
    ('jogger',      'tall',  1.25, 'brown', '#FF6B6B', '#2F4858', '#F4F1EA', '#1E1410', 'ponytail', ('headband', '#F4F1EA'), dict(shorts=1)),
    ('boss',        'tall',  1.28, 'tan',   '#2F4858', '#2F4858', '#15161C', '#15161C', 'bob',      None,                   dict(skirt=('#2F4858', 0.2), necklace='#F4F1EA')),
    ('dad',         'tall',  1.34, 'dark',  '#4CA3A3', '#3A4660', '#F4F1EA', '#15161C', 'short',    None,                   dict(beard=1, pocket=1)),
    ('mum',         'adult', 1.30, 'light', '#F2B134', '#7A5CC9', '#F6D8E0', '#A0522D', 'ponytail', None,                   dict(scarf='#3F8F86')),
    ('fishmonger',  'stout', 1.30, 'light', '#F4D03F', '#3D6FB8', '#2F4858', '#C9662E', 'short',    ('sunhat', '#F4D03F'),  dict(beard=1, apron='#3D7EA6')),
    ('artist',      'adult', 1.26, 'pale',  '#FBF6EA', '#3A3350', '#15161C', '#8A5A3C', 'curly',    ('beret', '#D7263D'),   dict(scarf='#3D7EA6', stripes='#2F4858')),
    ('kid_cap',     'kid',   1.00, 'tan',   '#4FC3F7', '#E07A5F', '#F4F1EA', '#3A2A1A', 'tufts',    ('cap', '#D7263D'),     dict(pocket=1)),
    ('kid_pigtails','kid',   1.05, 'dark',  '#FFD23F', '#F2545B', '#FFFFFF', '#1E1410', 'pigtails', None,                   dict(skirt=('#F2545B', 0.12))),
    ('kid_backpack','kid',   1.08, 'pale',  '#7CCB5E', '#3D6FB8', '#F4F1EA', '#D9722E', 'curly',    None,                   dict(backpack='#F2B134')),
    ('kid_afro',    'kid',   0.98, 'brown', '#F78FB3', '#6B5FD3', '#FFFFFF', '#1E1410', 'afro',     None,                   dict(overalls='#6B5FD3')),
]

def person(k, pid, build, skin, top, pants, shoe, hair, style, hat, ex):
    LEG, TORSO, ARM = BUILD[build]; R, H = k.HEAD_R, k.HEAD_H
    k.new_collection('town_' + pid)
    F = lambda n, h, r=0.7, **kw: k.flat(f'{pid}_{n}', h, r, **kw)
    skinm = F('skin', skin, 0.55); topm = F('top', top, 0.75); pantm = F('pants', pants, 0.8); shoem = F('shoe', shoe, 0.5); hairm = F('hair', hair, 0.65)
    hip = LEG[2]
    root = k.empty('Root', (0, 0, 0)); torso = k.empty('Torso', (0, 0, hip + TORSO[2] / 2), root)
    k.box('TorsoMesh', TORSO, (0, 0, 0), topm, torso, bevel=0.035)
    shorts = ex.get('shorts')
    for sd, sx in (('Left', 1), ('Right', -1)):
        leg = k.empty(sd + 'Leg', (sx * (LEG[0] / 2 + 0.008), 0, -TORSO[2] / 2), torso)
        if shorts:
            k.box(sd + 'LegMesh', (LEG[0], LEG[1], LEG[2] * 0.45), (0, 0, -LEG[2] * 0.225), pantm, leg, bevel=0.022)
            k.box(sd + 'Shin', (LEG[0] - 0.02, LEG[1] - 0.02, LEG[2] * 0.55 - 0.06), (0, 0, -LEG[2] * 0.45 - (LEG[2] * 0.55 - 0.06) / 2), skinm, leg, bevel=0.02)
        else:
            k.box(sd + 'LegMesh', (LEG[0], LEG[1], LEG[2] - 0.07), (0, 0, -(LEG[2] - 0.07) / 2), pantm, leg, bevel=0.022)
        k.box(sd + 'Shoe', (LEG[0] + 0.012, LEG[1] + 0.05, 0.075), (0, -0.02, -LEG[2] + 0.0375), shoem, leg, bevel=0.025)
        arm = k.empty(sd + 'Arm', (sx * (TORSO[0] / 2 + ARM[0] / 2 + 0.004), 0, TORSO[2] / 2 - 0.035), torso)
        k.box(sd + 'ArmMesh', (ARM[0], ARM[1], ARM[2] - 0.075), (0, 0, 0.035 - (ARM[2] - 0.075) / 2), topm, arm, bevel=0.022)
        k.box(sd + 'Hand', (ARM[0] - 0.006, ARM[1] - 0.006, 0.08), (0, 0, 0.035 - ARM[2] + 0.04), skinm, arm, bevel=0.025)
    head = k.empty('Head', (0, 0, TORSO[2] / 2 + 0.005), torso)
    k.cyl('HeadMesh', R, H, (0, 0, H / 2), skinm, head, bevel=0.035, segs=64)
    T = TORSO; fy = -T[1] / 2
    # ---- hair
    cap = lambda h=0.085: k.cyl('HairCap', R + 0.008, h, (0, 0, H - 0.03), hairm, head, bevel=0.03)
    back = lambda h=0.15: k.cyl('HairBack', R - 0.012, h, (0, 0.052, H - 0.03 - h / 2 - 0.005), hairm, head, bevel=0.03)
    if style == 'short': cap(); back()
    elif style == 'tufts':
        cap(); back()
        for i, (x, y, s) in enumerate([(-0.07, -0.09, 0.07), (0.02, -0.11, 0.08), (0.09, -0.07, 0.06)]): k.box(f'Tuft{i}', (s, s, s), (x, y, H + 0.01), hairm, head, bevel=0.02, rot=(0.3, 0.2, 0.5 * i))
    elif style == 'pigtails':
        cap(0.09); back(0.2); k.box('Fringe', (0.22, 0.03, 0.05), (0, -R + 0.012, H - 0.045), hairm, head, bevel=0.012)
        for sx in (-1, 1): k.ball(f'Pigtail{sx}', 0.062, (sx * (R + 0.055), 0.01, H - 0.07), hairm, head, scale=(1, 1, 1.25)); k.cyl(f'Band{sx}', 0.03, 0.03, (sx * (R + 0.008), 0.01, H - 0.06), F('band', '#6FE3D0'), head, rot=(0, math.pi / 2, 0))
    elif style == 'bun': cap(0.09); back(0.22); k.ball('Bun', 0.07, (0, 0.03, H + 0.06), hairm, head); k.box('Fringe', (0.2, 0.03, 0.04), (0.03, -R + 0.012, H - 0.04), hairm, head, bevel=0.012, rot=(0, 0.25, 0))
    elif style == 'bob':
        cap(0.09); back(0.25)
        for sx in (-1, 1): k.box(f'BobSide{sx}', (0.035, 0.16, 0.2), (sx * (R + 0.0), 0.03, H - 0.14), hairm, head, bevel=0.015)
        k.box('Fringe', (0.24, 0.03, 0.045), (0, -R + 0.01, H - 0.04), hairm, head, bevel=0.012)
    elif style == 'long': cap(0.09); back(0.25); k.box('HairLong', (0.26, 0.07, 0.3), (0, R - 0.02, H - 0.2), hairm, head, bevel=0.03)
    elif style == 'ponytail': cap(0.09); back(0.18); k.ball('Ponytail', 0.06, (0, R + 0.05, H - 0.06), hairm, head, scale=(0.8, 1.1, 1.5)); k.cyl('PonyBand', 0.03, 0.03, (0, R + 0.005, H - 0.04), F('band', '#F4F1EA'), head, rot=(math.pi / 2, 0, 0))
    elif style == 'afro': k.ball('Afro', 0.185, (0, 0.045, H + 0.045), hairm, head, scale=(1.05, 1, 0.9), jitter=0.02)
    elif style == 'curly':
        cap(); back()
        for i in range(7):
            a = i / 7 * 2 * math.pi; k.ball(f'Curl{i}', 0.055, (0.11 * math.cos(a), 0.11 * math.sin(a) + 0.01, H + 0.015), hairm, head)
        k.ball('CurlTop', 0.07, (0, 0, H + 0.03), hairm, head)
    elif style == 'balding':
        back(0.16)
        for sx in (-1, 1): k.ball(f'SideHair{sx}', 0.05, (sx * (R - 0.005), 0.03, H - 0.09), hairm, head, scale=(0.6, 1.3, 1.0))
    if ex.get('beard'): k.arc_shell('Beard', R + 0.012, 0.05, (0, 0, 0.0), hairm, head, open_deg=1, thick=0.02, cap=False)
    # ---- hats (group 'Hat' so an episode can hide or tip it)
    if hat:
        kind, hc = hat; hm = F('hat', hc, 0.7); hg = k.empty('Hat', (0, 0, H), head); top_ = 0.012
        if kind == 'cap': k.cyl('HatCrown', R + 0.012, 0.09, (0, 0, -0.01), hm, hg, bevel=0.035); k.box('HatBrim', (0.2, 0.13, 0.018), (0, -R - 0.03, -0.045), hm, hg, bevel=0.008)
        elif kind == 'beanie': k.cyl('HatBand', R + 0.014, 0.06, (0, 0, -0.035), hm, hg, bevel=0.02); k.ball('HatDome', R + 0.008, (0, 0, -0.01), hm, hg, scale=(1, 1, 0.62)); k.ball('HatPom', 0.035, (0, 0, 0.09), F('pom', '#FFFFFF'), hg)
        elif kind == 'tophat': k.cyl('HatBrim', R + 0.07, 0.02, (0, 0, top_), hm, hg, bevel=0.008); k.cyl('HatCrown', R - 0.01, 0.2, (0, 0, 0.11), hm, hg, bevel=0.01); k.cyl('HatBand', R - 0.006, 0.035, (0, 0, 0.04), F('hatband', '#D7263D'), hg, bevel=0.004)
        elif kind == 'sunhat': k.cyl('HatBrim', R + 0.1, 0.018, (0, 0, -0.005), hm, hg, bevel=0.007); k.cyl('HatCrown', R - 0.005, 0.09, (0, 0, 0.045), hm, hg, bevel=0.035); k.cyl('HatBand', R - 0.001, 0.025, (0, 0, 0.02), F('hatband', '#E0554F'), hg, bevel=0.004)
        elif kind == 'police': k.cyl('HatCrown', R + 0.03, 0.06, (0, 0, 0.035), hm, hg, bevel=0.02); k.cyl('HatBand', R + 0.012, 0.045, (0, 0, -0.005), F('hatband', '#15161C'), hg, bevel=0.008); k.box('HatBrim', (0.19, 0.09, 0.016), (0, -R - 0.02, -0.03), F('hatband', '#15161C'), hg, bevel=0.007); k.ball('HatBadge', 0.022, (0, -R - 0.03, 0.03), F('gold', '#E9B949', 0.3, metal=1.0), hg, scale=(1, 0.4, 1.2))
        elif kind == 'chef': k.cyl('HatBand', R + 0.004, 0.11, (0, 0, 0.03), hm, hg, bevel=0.01); k.ball('HatPuff', R + 0.045, (0, 0, 0.14), hm, hg, scale=(1, 1, 0.6), jitter=0.015)
        elif kind == 'hardhat': k.ball('HatDome', R + 0.02, (0, 0, -0.02), hm, hg, scale=(1, 1, 0.72)); k.cyl('HatBrim', R + 0.045, 0.016, (0, -0.012, -0.022), hm, hg, bevel=0.006); k.box('HatRidge', (0.03, 0.26, 0.02), (0, 0, 0.09), hm, hg, bevel=0.008)
        elif kind == 'beret': k.cyl('HatBand', R + 0.006, 0.03, (0, 0, -0.012), hm, hg, bevel=0.01); k.ball('HatDome', R + 0.05, (0.03, 0.01, 0.02), hm, hg, scale=(1, 1, 0.3)).rotation_euler = (0, 0.2, 0); k.cyl('HatStalk', 0.008, 0.03, (0.03, 0.01, 0.07), hm, hg, bevel=0)
        elif kind == 'flatcap': k.cyl('HatCrown', R + 0.018, 0.05, (0, -0.01, 0.0), hm, hg, bevel=0.02); k.box('HatBrim', (0.2, 0.1, 0.02), (0, -R - 0.02, -0.022), hm, hg, bevel=0.009)
        elif kind == 'headband': k.cyl('HatBand', R + 0.01, 0.035, (0, 0, -0.045), hm, hg, bevel=0.01)
    if ex.get('headphones'):
        pm = F('phones', ex['headphones'], 0.4); g = k.empty('Headphones', (0, 0, H - 0.1), head)
        for sx in (-1, 1): k.cyl(f'PhoneCup{sx}', 0.05, 0.035, (sx * (R + 0.012), 0, 0), pm, g, rot=(0, math.pi / 2, 0), bevel=0.01)
        k.arc_shell('PhoneBand', R + 0.03, 0.03, (0, -0.015, 0.0), pm, g, open_deg=180, thick=0.012, cap=False, front=(0, -1)).rotation_euler = (math.pi / 2, 0, math.pi / 2)
    if ex.get('glasses'):
        gm = F('glasses', '#2A2A33', 0.3); g = k.empty('Glasses', (0, -R - 0.006, 0.112), head)
        for sx in (-1, 1): k.arc_shell(f'GlassRim{sx}', 0.043, 0.008, (sx * 0.047, 0, 0), gm, g, open_deg=1, thick=0.007, cap=False).rotation_euler = (math.pi / 2, 0, 0)
        k.box('GlassBridge', (0.02, 0.008, 0.008), (0, 0.004, 0.005), gm, g, bevel=0)
    # ---- clothes
    if ex.get('apron'):
        am = F('apron', ex['apron'], 0.8); g = k.empty('Apron', (0, 0, 0), torso)
        k.box('ApronBib', (T[0] * 0.66, 0.014, T[2] * 0.62), (0, fy - 0.006, 0.0), am, g, bevel=0.006)
        k.box('ApronSkirt', (T[0] + 0.02, 0.016, 0.24), (0, fy - 0.01, -T[2] / 2 - 0.06), am, g, bevel=0.006)
        k.box('ApronTie', (T[0] + 0.012, T[1] + 0.012, 0.03), (0, 0, -T[2] / 2 + 0.05), am, g, bevel=0.008)
        k.box('ApronPocket', (T[0] * 0.4, 0.01, 0.07), (0, fy - 0.02, -T[2] / 2 - 0.04), F('apron2', '#FFFFFF', 0.8), g, bevel=0.004)
    if ex.get('overalls'):
        om = F('overalls', ex['overalls'], 0.8)
        k.box('Bib', (T[0] * 0.6, 0.014, T[2] * 0.5), (0, fy - 0.006, -0.05), om, torso, bevel=0.006)
        for sx in (-1, 1): k.box(f'Strap{sx}', (0.035, T[1] + 0.014, T[2] * 0.5), (sx * T[0] * 0.24, 0, T[2] * 0.25), om, torso, bevel=0.006); k.ball(f'StrapBtn{sx}', 0.014, (sx * T[0] * 0.24, fy - 0.014, 0.06), F('gold', '#E9B949', 0.3, metal=1.0), torso)
        k.box('OverallHip', (T[0] + 0.012, T[1] + 0.012, 0.08), (0, 0, -T[2] / 2 + 0.04), om, torso, bevel=0.01)
    if ex.get('skirt'):
        sc, L = ex['skirt']; k.box('Skirt', (T[0] + 0.06, T[1] + 0.07, L), (0, 0, -T[2] / 2 - L / 2 + 0.03), F('skirt', sc, 0.8), torso, bevel=0.03)
    if ex.get('bowtie'):
        bm_ = F('bowtie', ex['bowtie'], 0.6)
        for sx in (-1, 1): k.cone(f'Bow{sx}', 0.028, 0.045, (sx * 0.05, fy - 0.012, T[2] / 2 - 0.04), bm_, torso, rot=(0, -sx * math.pi / 2, 0), segs=4)
        k.ball('BowKnot', 0.014, (0, fy - 0.014, T[2] / 2 - 0.04), bm_, torso)
    if ex.get('sash'): k.box('Sash', (0.06, 0.012, T[2] * 1.25), (0, fy - 0.008, 0), F('sash', ex['sash'], 0.4, metal=0.6), torso, bevel=0.004, rot=(0, 0.6, 0))
    if ex.get('badge'): k.ball('Badge', 0.022, (T[0] * 0.26, fy - 0.006, T[2] * 0.22), F('gold', '#E9B949', 0.3, metal=1.0), torso, scale=(1, 0.4, 1.2))
    if ex.get('belt'): k.box('Belt', (T[0] + 0.012, T[1] + 0.012, 0.035), (0, 0, -T[2] / 2 + 0.03), F('belt', ex['belt'], 0.5), torso, bevel=0.008); k.box('Buckle', (0.04, 0.01, 0.03), (0, fy - 0.01, -T[2] / 2 + 0.03), F('gold', '#E9B949', 0.3, metal=1.0), torso, bevel=0.004)
    if ex.get('scarf'):
        sm = F('scarf', ex['scarf'], 0.9); k.cyl('Scarf', 0.105, 0.05, (0, 0, T[2] / 2 + 0.012), sm, torso, bevel=0.02); k.box('ScarfEnd', (0.05, 0.02, 0.14), (0.06, fy - 0.01, T[2] / 2 - 0.07), sm, torso, bevel=0.008, rot=(0, 0.12, 0))
    if ex.get('necklace'): k.arc_shell('Necklace', 0.1, 0.012, (0, 0, T[2] / 2 + 0.002), F('necklace', ex['necklace'], 0.3), torso, open_deg=1, thick=0.01, cap=False)
    if ex.get('vest'):
        vm = F('vest', ex['vest'], 0.6, emit=0.15)
        for sx in (-1, 1): k.box(f'Vest{sx}', (T[0] * 0.36, T[1] + 0.016, T[2] * 0.9), (sx * T[0] * 0.3, 0, 0.01), vm, torso, bevel=0.008)
        k.box('VestStripe', (T[0] + 0.02, T[1] + 0.02, 0.035), (0, 0, -0.06), F('reflect', '#E8E8EE', 0.3), torso, bevel=0.004)
    if ex.get('bag'):
        bm_ = F('bag', ex['bag'], 0.8); g = k.empty('Bag', (0, 0, 0), torso)
        k.box('BagStrap', (0.035, T[1] + 0.02, T[2] * 1.3), (0, 0, 0.0), bm_, g, bevel=0.005, rot=(0, -0.62, 0))
        k.box('BagBody', (0.1, 0.22, 0.2), (-T[0] / 2 - 0.065, 0, -T[2] / 2 - 0.02), bm_, g, bevel=0.025); k.box('BagLetter', (0.012, 0.12, 0.07), (-T[0] / 2 - 0.118, 0, 0.0 - T[2] / 2), F('letter', '#FFFFFF'), g, bevel=0.003)
    if ex.get('backpack'):
        bm_ = F('backpack', ex['backpack'], 0.8); g = k.empty('Backpack', (0, T[1] / 2, 0), torso)
        k.box('PackBody', (T[0] * 0.8, 0.11, T[2] * 0.85), (0, 0.055, 0.0), bm_, g, bevel=0.03); k.box('PackPocket', (T[0] * 0.5, 0.03, T[2] * 0.3), (0, 0.12, -0.05), F('pack2', '#3D6FB8'), g, bevel=0.012)
        for sx in (-1, 1): k.box(f'PackStrap{sx}', (0.03, T[1] + 0.014, T[2] * 0.7), (sx * T[0] * 0.3, -T[1] / 2, 0.04), bm_, g, bevel=0.005)
    if ex.get('pocket'): k.box('Pocket', (T[0] * 0.6, 0.012, 0.07), (0, fy - 0.002, -T[2] * 0.2), F('pocket', '#FFFFFF', 0.8) if False else topm, torso, bevel=0.005)
    if ex.get('buttons'):
        for j in range(3): k.ball(f'Button{j}', 0.012, (0, fy - 0.006, T[2] * 0.25 - j * T[2] * 0.22), F('button', '#F4F1EA'), torso)
    if ex.get('stripes'):
        for j in range(4): k.box(f'Stripe{j}', (T[0] + 0.006, T[1] + 0.006, 0.03), (0, 0, T[2] * 0.32 - j * T[2] * 0.22), F('stripe', ex['stripes']), torso, bevel=0.006)
    return k.col

def build(k):
    cast = {}
    for pid, build_, scale, skin, top, pants, shoe, hair, style, hat, ex in CAST:
        col = person(k, pid, build_, SK[skin], top, pants, shoe, hair, style, hat, ex)
        k.export(col, f'char_town_{pid}.glb')
        for o in list(col.all_objects):
            o.name = f'{pid}_{o.name}'
            if o.data: o.data.name = f'{pid}_{o.data.name}'
        LEG, T, _ = BUILD[build_]
        cast[pid] = dict(model=f'lib/char_town_{pid}', scale=scale, skin=SK[skin], height=round((LEG[2] + T[2] + k.HEAD_H) * scale, 2), leg=round(LEG[2] * scale, 3), build=build_)
    js = '// Written by blender/library/townspeople.py: the town cast, ready for `export const characters = { ... }`.\n// height = standing height in metres at this scale; leg = hip height (town-life.js uses it so feet do not slide).  Every entry is the full v1 rig: any of them can speak.\nexport const TOWN_CAST = ' + json.dumps(cast, indent=2) + ';\n'
    open(os.path.join(k.ROOT, 'web', 'src', 'town-cast.js'), 'w').write(js)
    return []
