# Props for "In This Town, Your Words Run Out" (dec04b).  prop_words_pack.glb: every prop has its own root, front toward stage +z, laid out along x.
#   WordTag     the word counter that floats over a head.  Root at the tip of its pointer; WordTagFrame (material tag_frame: recolour per clone),
#               WordTagScreen (material tag_screen), empty WordTagLabel on the screen for a canvas number (0.50 x 0.17 m).
#   Megaphone   root at the grip, the bell points to +z.  Material mega_red / mega_white.
#   EarHorn     brass ear trumpet: root at the grip, narrow end at -z (goes to the ear), bell toward +z (people whisper into it).
#   Scoreboard  the town hall board: root on the ground; empties ScoreHeader (3.1 x 0.40 m), ScoreRow1 and ScoreRow2 (3.0 x 0.58 m) for canvas labels.
#   TaxDesk     the mayor's word-tax desk: root on the ground; empty TaxSign (1.3 x 0.36 m) on the sign over it.
import math

def build(k):
    P = k.P; pi = math.pi
    F = lambda n, h, r=0.5, **kw: k.flat(n, h, r, **kw)
    coll = k.new_collection('words')
    # ---------------------------------------------------------------- WordTag
    t = k.empty('WordTag', P(0, 0, 0))
    frame = F('tag_frame', '#FFFFFF', 0.45); screen = F('tag_screen', '#141B2E', 0.35); dark = F('tag_dark', '#2B3145', 0.5)
    k.sbox('WordTagFrame', (0, 0.2, 0), (0.6, 0.27, 0.07), frame, t, bevel=0.06)
    k.sbox('WordTagScreen', (0, 0.2, 0.032), (0.52, 0.19, 0.02), screen, t, bevel=0.02)
    k.sbox('WordTagBack', (0, 0.2, -0.032), (0.52, 0.19, 0.02), dark, t, bevel=0.02)
    k.cone('WordTagPointer', 0.055, 0.085, P(0, 0.085, 0), frame, t, rot=(pi, 0, 0), segs=4)
    k.empty('WordTagLabel', P(0, 0.2, 0.0435), t)
    # ---------------------------------------------------------------- Megaphone
    m = k.empty('Megaphone', P(1.2, 0, 0)); red = F('mega_red', '#D8322B', 0.35); white = F('mega_white', '#F4F1E8', 0.4); grip = F('mega_grip', '#2B2B33', 0.6)
    k.cone('MegaBell', 0.045, 0.34, P(0, 0.11, -0.02), red, m, rot=(pi / 2, 0, 0), segs=28, r2=0.17)
    k.cyl('MegaRim', 0.178, 0.035, P(0, 0.11, 0.325), white, m, rot=(pi / 2, 0, 0), segs=28, bevel=0.008)
    k.cyl('MegaBack', 0.06, 0.1, P(0, 0.11, -0.06), white, m, rot=(pi / 2, 0, 0), segs=20, bevel=0.01)
    k.sbox('MegaGrip', (0, 0.02, 0.0), (0.04, 0.17, 0.05), grip, m, bevel=0.012)
    # ---------------------------------------------------------------- EarHorn
    e = k.empty('EarHorn', P(2.4, 0, 0)); brass = F('horn_brass', '#D9A531', 0.25, metal=0.85); brass2 = F('horn_dark', '#8A621A', 0.35, metal=0.8)
    k.cone('HornBell', 0.025, 0.46, P(0, 0.05, -0.04), brass, e, rot=(pi / 2, 0, 0), segs=28, r2=0.21)
    k.cyl('HornRim', 0.218, 0.03, P(0, 0.05, 0.425), brass, e, rot=(pi / 2, 0, 0), segs=28, bevel=0.01)
    k.cyl('HornInside', 0.185, 0.012, P(0, 0.05, 0.43), brass2, e, rot=(pi / 2, 0, 0), segs=28, bevel=0.002)
    k.cyl('HornTube', 0.025, 0.14, P(0, 0.05, -0.1), brass, e, rot=(pi / 2, 0, 0), segs=14, bevel=0.004)
    k.ball('HornTip', 0.038, P(0, 0.05, -0.18), brass2, e)
    k.sbox('HornGrip', (0, -0.03, 0.0), (0.04, 0.16, 0.05), brass2, e, bevel=0.012)
    # ---------------------------------------------------------------- Scoreboard
    s = k.empty('Scoreboard', P(5.5, 0, 0)); wood = F('score_wood', '#6B4226', 0.7); green = F('score_green', '#1F4D3A', 0.6); gold = F('score_gold', '#E8B93B', 0.3, metal=0.6)
    cream = F('score_cream', '#F7EBCF', 0.6); bulb = F('score_bulb', '#FFE9A8', 0.3, emit=2.2)
    for sx in (-1, 1):
        k.sbox(f'ScorePost{sx}', (sx * 1.45, 1.55, 0), (0.16, 3.1, 0.16), wood, s, bevel=0.03)
        k.sbox(f'ScoreFoot{sx}', (sx * 1.45, 0.08, 0), (0.42, 0.16, 0.7), wood, s, bevel=0.04)
    k.sbox('ScoreBoard', (0, 2.2, 0), (3.5, 2.1, 0.14), green, s, bevel=0.05)
    k.sbox('ScoreHeaderPlate', (0, 2.93, 0.075), (3.2, 0.46, 0.04), gold, s, bevel=0.03)
    for i, y in enumerate((2.28, 1.62)):
        k.sbox(f'ScoreRowPlate{i + 1}', (0, y, 0.075), (3.1, 0.6, 0.03), cream, s, bevel=0.03)
        k.empty(f'ScoreRow{i + 1}', P(0, y, 0.0915), s)
    k.empty('ScoreHeader', P(0, 2.93, 0.0965), s)
    for i in range(9): k.ball(f'ScoreBulb{i}', 0.055, P(-1.6 + i * 0.4, 3.3, 0.02), bulb, s)
    k.sbox('ScoreTop', (0, 3.3, -0.03), (3.6, 0.12, 0.1), wood, s, bevel=0.03)
    for i, x in enumerate((-0.28, 0, 0.28)):            # a little crown on top: whoever is first is mayor
        k.cone(f'ScoreCrown{i}', 0.11, 0.3 if i == 1 else 0.22, P(x, 3.52 if i == 1 else 3.48, 0), gold, s, segs=4)
    k.sbox('ScoreCrownBand', (0, 3.39, 0), (0.86, 0.09, 0.14), gold, s, bevel=0.02)
    # ---------------------------------------------------------------- TaxDesk
    d = k.empty('TaxDesk', P(9.5, 0, 0)); cloth = F('tax_cloth', '#B5121B', 0.7); trim = F('tax_trim', '#F2C14E', 0.4)
    k.sbox('TaxDeskTop', (0, 0.78, 0), (1.5, 0.08, 0.7), wood, d, bevel=0.02)
    k.sbox('TaxDeskCloth', (0, 0.4, 0.33), (1.46, 0.74, 0.04), cloth, d, bevel=0.01)
    k.sbox('TaxDeskTrim', (0, 0.06, 0.335), (1.46, 0.07, 0.045), trim, d, bevel=0.01)
    for sx in (-1, 1):
        for sz in (-1, 1): k.sbox(f'TaxLeg{sx}{sz}', (sx * 0.66, 0.37, sz * 0.28), (0.07, 0.74, 0.07), wood, d, bevel=0.01)
        k.sbox(f'TaxPole{sx}', (sx * 0.7, 1.45, -0.3), (0.06, 1.4, 0.06), wood, d, bevel=0.01)
    k.sbox('TaxSignBoard', (0, 2.0, -0.3), (1.5, 0.46, 0.06), cream, d, bevel=0.03)
    k.empty('TaxSign', P(0, 2.0, -0.268), d)
    k.cyl('TaxBell', 0.07, 0.06, P(0.5, 0.85, 0.1), trim, d, segs=16, bevel=0.02)
    return [(coll, 'prop_words_pack.glb')]
