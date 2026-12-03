# BODY-SWAP TOWN PROPS (town universe, first use: "You Swap Bodies With Whoever You Hug", Dec 2026).
# Two files:
#   char_goat.glb        Gary the goat: a cream goat with horns, a beard, sideways-bar pupils and a red collar with a bell.
#   prop_swap_pack.glb   goat pen, a big notice board on posts, a jail cage, a mayor's lectern, a wedding arch, veil, bouquet, a tiny top hat, a ticket.
# Goat rig (stage space after export: y up, front = +z).  Shoulder height 0.62 m, about 0.95 m to the horn tips:
#   GoatRoot                       on the floor under the belly
#     GoatLegBL / GoatLegBR        hind legs: stay planted when he rears.  rotation.x swings them
#     GoatHip                      pivot at the hind hips: rotation.x = -rad(70) rears him up on his hind legs (the hug)
#       GoatBody                   torso (fixed under the hip pivot)
#         GoatLegFL / GoatLegFR    front legs: rotation.x swings, rotation.z spreads them (arms wide, then closing = the hug)
#         GoatNeck                 rotation.x nods, rotation.y turns
#           GoatHead               rotation for small head moves
#             GoatJaw              rotation.x = rad(25) opens the mouth (bleat / talk)
#             GoatEarL / GoatEarR  rotation.z flaps
#         GoatTail                 rotation.y wags
# Pack roots (all on the floor at their own origin, front = +z): GoatPen (+ GoatPenSignLabel), NoticeBoard (+ NoticeBoardLabel),
#   JailCage (+ JailLabel), Lectern (+ LecternStep), WeddingArch, Veil (origin = top of a head), Bouquet (origin = hand), TopHat, Ticket.
import math


def _goat(k):
    c = k.new_collection('goat'); P = k.P; pi = math.pi
    F = lambda n, h, r=0.8, **kw: k.flat(n, h, r, **kw)
    fur = F('goat_fur', '#F4EEE0', 0.9); fur2 = F('goat_fur_dark', '#CDBFA6', 0.9); horn = F('goat_horn', '#8D8474', 0.5); hoof = F('goat_hoof', '#3A332E', 0.6)
    nose = F('goat_nose', '#E79A9A', 0.6); eye = F('goat_eye', '#F2C230', 0.3); pup = F('goat_pupil', '#17120E', 0.4); mouth = F('goat_mouth', '#5A1F26', 0.8)
    collar = F('goat_collar', '#C8102E', 0.4); bell = F('goat_bell', '#F2C14E', 0.25, metal=0.7)
    root = k.empty('GoatRoot', (0, 0, 0))
    HIP = (0, 0.5, -0.27)
    for sx, nm in ((1, 'BL'), (-1, 'BR')):
        lg = k.empty('GoatLeg' + nm, P(sx * 0.12, HIP[1] - 0.04, HIP[2]), root)
        k.ball('GoatThigh' + nm, 0.085, P(0, -0.05, 0), fur, lg, scale=(0.8, 1.0, 1.3), segs=(16, 10))
        k.cyl('GoatShin' + nm, 0.038, 0.4, P(0, -0.24, 0), fur, lg, segs=10); k.cyl('GoatHoof' + nm, 0.046, 0.07, P(0, -0.425, 0.005), hoof, lg, segs=10, bevel=0.01)
    hip = k.empty('GoatHip', P(*HIP), root); body = k.empty('GoatBody', P(0, 0, 0.27), hip)       # body origin = belly centre, 0.5 m up
    k.ball('GoatTorso', 0.2, (0, 0, 0), fur, body, scale=(0.92, 1.75, 0.95))
    k.ball('GoatChest', 0.17, P(0, 0.02, 0.2), fur, body, scale=(0.95, 1.0, 1.05))
    k.ball('GoatPatch', 0.12, P(0.1, 0.07, -0.08), fur2, body, scale=(0.75, 1.2, 0.9), segs=(16, 10))
    for sx, nm in ((1, 'FL'), (-1, 'FR')):
        lg = k.empty('GoatLeg' + nm, P(sx * 0.115, -0.04, 0.24), body)
        k.cyl('GoatFore' + nm, 0.04, 0.4, P(0, -0.2, 0), fur, lg, segs=10); k.cyl('GoatHoofF' + nm, 0.046, 0.07, P(0, -0.425, 0.005), hoof, lg, segs=10, bevel=0.01)
    tl = k.empty('GoatTail', P(0, 0.13, -0.33), body); k.cone('GoatTailMesh', 0.05, 0.14, (0, 0, 0), fur, tl, rot=(0.7, 0, 0), segs=10)
    neck = k.empty('GoatNeck', P(0, 0.12, 0.3), body)
    k.cyl('GoatNeckMesh', 0.085, 0.3, P(0, 0.11, 0.06), fur, neck, segs=14, rot=(0.5, 0, 0), r2=0.075)
    k.cyl('GoatCollar', 0.098, 0.045, P(0, 0.075, 0.04), collar, neck, segs=18, rot=(0.5, 0, 0), bevel=0.008)
    k.ball('GoatBell', 0.04, P(0, 0.0, 0.135), bell, neck, segs=(14, 10))
    head = k.empty('GoatHead', P(0, 0.27, 0.13), neck)
    k.ball('GoatSkull', 0.13, (0, 0, 0), fur, head, scale=(0.9, 1.15, 0.95))
    k.ball('GoatMuzzle', 0.085, P(0, -0.025, 0.14), fur, head, scale=(0.95, 1.25, 0.8))
    k.ball('GoatNose', 0.032, P(0, -0.005, 0.235), nose, head, scale=(1.3, 0.7, 0.8), segs=(12, 8))
    jaw = k.empty('GoatJaw', P(0, -0.07, 0.07), head)
    k.sbox('GoatJawMesh', (0, -0.012, 0.08), (0.12, 0.035, 0.16), fur, jaw, bevel=0.015); k.sbox('GoatJawIn', (0, 0.008, 0.08), (0.1, 0.006, 0.14), mouth, jaw, bevel=0)
    k.cone('GoatBeard', 0.04, 0.17, P(0, -0.03, 0.1), fur2, jaw, rot=(pi * 0.93, 0, 0), segs=10)
    for sx, nm in ((1, 'L'), (-1, 'R')):
        k.ball('GoatEye' + nm, 0.042, P(sx * 0.095, 0.035, 0.07), eye, head, scale=(0.6, 1.0, 1.0), segs=(16, 10))
        k.sbox('GoatPupil' + nm, (sx * 0.119, 0.035, 0.07), (0.012, 0.016, 0.052), pup, head, bevel=0.004)          # the sideways bar pupil
        k.sbox('GoatBrow' + nm, (sx * 0.09, 0.09, 0.075), (0.05, 0.016, 0.075), fur2, head, bevel=0.006)
        er = k.empty('GoatEar' + nm, P(sx * 0.105, 0.06, -0.03), head); k.ball('GoatEarMesh' + nm, 0.06, P(sx * 0.07, -0.015, 0), fur2, er, scale=(1.5, 0.75, 0.38), segs=(14, 8))
        k.cone('GoatHorn' + nm, 0.034, 0.14, P(sx * 0.055, 0.105, -0.01), horn, head, rot=(0.55, sx * 0.25, 0), segs=10, r2=0.022)
        k.cone('GoatHornTip' + nm, 0.022, 0.12, P(sx * 0.07, 0.215, -0.085), horn, head, rot=(1.35, sx * 0.25, 0), segs=10, r2=0.004)
    return [(c, 'char_goat.glb')]


def _pack(k):
    c = k.new_collection('swappack'); P = k.P; pi = math.pi
    F = lambda n, h, r=0.7, **kw: k.flat(n, h, r, **kw)
    wood = F('swap_wood', '#A9743F', 0.85); woodl = F('swap_wood_light', '#D9B07A', 0.8); white = F('swap_white', '#F7F3EA', 0.7); iron = F('swap_iron', '#3A3F4A', 0.4, metal=0.6)
    stone = F('swap_stone', '#B9B4AC', 0.9); gold = F('swap_gold', '#F2C14E', 0.3, metal=0.6); green = F('swap_green', '#4E9A52', 0.8); hay = F('swap_hay', '#E3C35A', 0.95)
    x = 0.0
    # ---- goat pen: 3.6 x 2.6 m paddock, a 1.2 m gap in the front rail (no gate: Gary never leaves, people just never go in)
    pen = k.empty('GoatPen', P(x, 0, 0)); parts = []; W2, D2 = 1.8, 1.3
    posts = [(sx * W2, sz * D2) for sx in (-1, 1) for sz in (-1, 1)] + [(0, -D2), (-W2, 0), (W2, 0), (-0.6, D2), (0.6, D2)]
    for (px, pz) in posts: parts.append(k.sbox('p', (px, 0.4, pz), (0.11, 0.8, 0.11), wood, None, bevel=0.015))
    for yy in (0.3, 0.62):
        parts.append(k.sbox('r', (0, yy, -D2), (2 * W2, 0.08, 0.05), woodl, None, bevel=0.01))
        for sx in (-1, 1):
            parts.append(k.sbox('r', (sx * W2, yy, 0), (0.05, 0.08, 2 * D2), woodl, None, bevel=0.01))
            parts.append(k.sbox('r', (sx * 1.2, yy, D2), (1.2, 0.08, 0.05), woodl, None, bevel=0.01))
    parts.append(k.sbox('h', (-1.2, 0.18, -0.75), (0.7, 0.36, 0.42), hay, None, bevel=0.03)); parts.append(k.sbox('h', (-1.1, 0.5, -0.78), (0.55, 0.28, 0.4), hay, None, bevel=0.03))
    parts.append(k.sbox('t', (1.25, 0.14, -0.85), (0.7, 0.28, 0.36), stone, None, bevel=0.03)); parts.append(k.sbox('t', (1.25, 0.27, -0.85), (0.6, 0.03, 0.27), F('swap_water', '#6FB7E0', 0.2), None, bevel=0))
    parts.append(k.sbox('g', (0, 0.012, 0), (2 * W2 - 0.1, 0.024, 2 * D2 - 0.1), F('swap_dirt', '#C9A774', 1.0), None, bevel=0))
    m = k.merge('GoatPenMesh', parts); m.parent = pen
    k.sbox('GoatPenSignPost', (-1.25, 0.6, D2 + 0.02), (0.07, 1.2, 0.07), wood, pen, bevel=0.01)
    k.sbox('GoatPenSign', (-1.25, 1.2, D2 + 0.06), (0.95, 0.56, 0.05), white, pen, bevel=0.012); k.empty('GoatPenSignLabel', P(-1.25, 1.2, D2 + 0.088), pen)
    x += 6
    # ---- notice board on two posts (the hug counter): 1.5 x 1.05 m board, top at 2.35 m
    nb = k.empty('NoticeBoard', P(x, 0, 0))
    for sx in (-1, 1): k.sbox(f'NoticePost{sx}', (sx * 0.62, 0.95, 0), (0.1, 1.9, 0.1), wood, nb, bevel=0.015)
    k.sbox('NoticeFrame', (0, 1.8, 0.02), (1.6, 1.15, 0.08), wood, nb, bevel=0.02); k.sbox('NoticeFace', (0, 1.8, 0.065), (1.46, 1.01, 0.02), white, nb, bevel=0.004)
    k.sbox('NoticeRoof', (0, 2.42, 0.02), (1.8, 0.07, 0.3), F('swap_roof', '#C8553D', 0.8), nb, bevel=0.015)
    k.empty('NoticeBoardLabel', P(0, 1.8, 0.078), nb); x += 3
    # ---- jail cage: 1.5 x 1.3 m, 2 m tall, solid back, bars on the front and the sides
    jl = k.empty('JailCage', P(x, 0, 0)); parts = []
    parts.append(k.sbox('b', (0, 0.06, 0), (1.6, 0.12, 1.4), stone, None, bevel=0.02)); parts.append(k.sbox('b', (0, 1.98, 0), (1.6, 0.14, 1.4), stone, None, bevel=0.02))
    parts.append(k.sbox('b', (0, 1.02, -0.62), (1.5, 1.8, 0.12), F('swap_brick', '#B5674A', 0.9), None, bevel=0.01))
    for i in range(8): parts.append(k.scyl('bar', 0.025, 1.8, (-0.7 + i * 0.2, 1.02, 0.62), iron, None, segs=10, bevel=0))
    for sx in (-1, 1):
        for i in range(5): parts.append(k.scyl('bar', 0.025, 1.8, (sx * 0.72, 1.02, -0.4 + i * 0.22), iron, None, segs=10, bevel=0))
    parts.append(k.sbox('b', (0, 1.0, 0.62), (1.5, 0.05, 0.05), iron, None, bevel=0.005))
    m = k.merge('JailCageMesh', parts); m.parent = jl
    k.sbox('JailSign', (0, 2.25, 0.6), (1.1, 0.36, 0.05), white, jl, bevel=0.01); k.empty('JailLabel', P(0, 2.25, 0.628), jl); x += 3
    # ---- mayor's lectern + a step behind it (so a dog can see over the top)
    lc = k.empty('Lectern', P(x, 0, 0))
    k.sbox('LecternBody', (0, 0.5, 0), (0.62, 1.0, 0.42), wood, lc, bevel=0.02); k.sbox('LecternTop', (0, 1.03, -0.02), (0.74, 0.06, 0.52), woodl, lc, bevel=0.015, rot=(0.18, 0, 0))
    k.cyl('LecternCrest', 0.14, 0.03, P(0, 0.62, 0.215), gold, lc, segs=24, rot=(pi / 2, 0, 0), bevel=0.006)
    k.sbox('LecternMic', (0.18, 1.2, 0.05), (0.02, 0.3, 0.02), iron, lc, bevel=0); k.ball('LecternMicHead', 0.035, P(0.18, 1.36, 0.06), iron, lc, segs=(12, 8))
    k.sbox('LecternStep', (0, 0.3, -0.55), (0.6, 0.6, 0.5), woodl, lc, bevel=0.02); x += 2
    # ---- wedding arch: two white posts and a bow of flowers, 2.4 m wide, 2.7 m tall
    wa = k.empty('WeddingArch', P(x, 0, 0)); parts = []
    for sx in (-1, 1): parts.append(k.sbox('p', (sx * 1.15, 0.95, 0), (0.1, 1.9, 0.1), white, None, bevel=0.015))
    cols = [F('swap_fl_pink', '#F58FB0', 0.7), F('swap_fl_white', '#FFFFFF', 0.7), F('swap_fl_peach', '#F8B98A', 0.7), green]
    for i in range(25):
        a = pi * i / 24; parts.append(k.ball('f', 0.13 + 0.03 * (i % 3), P(-1.15 * math.cos(a), 1.9 + 0.8 * math.sin(a), 0.05 * ((i % 2) * 2 - 1)), cols[i % 4], None, segs=(10, 8)))
    m = k.merge('WeddingArchMesh', parts); m.parent = wa; x += 3.5
    # ---- veil (origin = the top of a head, hangs down the back) and bouquet (origin = in the fist, flowers up)
    vl = k.empty('Veil', P(x, 1.0, 0)); vm = F('swap_veil', '#FFFFFF', 0.9)
    k.sbox('VeilBand', (0, 0.005, 0), (0.3, 0.03, 0.3), vm, vl, bevel=0.012)
    k.sbox('VeilBack', (0, -0.2, -0.17), (0.34, 0.46, 0.025), vm, vl, bevel=0.01, rot=(-0.16, 0, 0))
    for sx in (-1, 1): k.sbox(f'VeilSide{sx}', (sx * 0.165, -0.14, -0.06), (0.025, 0.34, 0.2), vm, vl, bevel=0.01)
    for i in range(5): k.ball(f'VeilFlower{i}', 0.03, P(-0.1 + i * 0.05, 0.03, 0.13), cols[i % 3], vl, segs=(8, 6))
    x += 0.8
    bq = k.empty('Bouquet', P(x, 1.0, 0)); k.cone('BouquetStem', 0.045, 0.2, P(0, -0.12, 0), green, bq, segs=10, r2=0.02, rot=(0, 0, 0))
    for i in range(9):
        a = i * 2.4; r = 0.035 + 0.012 * (i % 3) if i else 0
        k.ball(f'BouquetFlower{i}', 0.045, P(r * 1.6 * math.cos(a), 0.1 + 0.02 * (i % 2), r * 1.6 * math.sin(a)), cols[i % 3], bq, segs=(10, 8))
    x += 0.8
    # ---- tiny top hat (origin = brim centre), a ticket (origin = centre of the slip)
    th = k.empty('TopHat', P(x, 1.0, 0)); blk = F('swap_hat', '#22242C', 0.5)
    k.cyl('TopHatBrim', 0.11, 0.015, P(0, 0.008, 0), blk, th, segs=20, bevel=0.004); k.cyl('TopHatCrown', 0.07, 0.13, P(0, 0.075, 0), blk, th, segs=20, bevel=0.008)
    k.cyl('TopHatBand', 0.072, 0.03, P(0, 0.03, 0), F('swap_hatband', '#C8102E', 0.4), th, segs=20, bevel=0.002); x += 0.8
    tk = k.empty('Ticket', P(x, 1.0, 0)); k.sbox('TicketPaper', (0, 0, 0), (0.16, 0.22, 0.008), F('swap_ticket', '#FFE566', 0.8), tk, bevel=0.002)
    for i in range(3): k.sbox(f'TicketLine{i}', (0, 0.05 - i * 0.05, 0.005), (0.11, 0.014, 0.002), blk, tk, bevel=0)
    return [(c, 'prop_swap_pack.glb')]


def build(k):
    k.BEVEL_SEGS = 2
    return _goat(k) + _pack(k)
