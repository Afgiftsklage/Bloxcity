# THE PRESENT WITH NO NAME (town universe, first use 12-04): a wrapped gift box that is a monster until somebody writes a name on its tag.
# Two files, same node names:
#   char_giftbox.glb   the monster: hollow box with a black maw, teeth on both rims, slit eyes under the lid, a ribbon tongue
#   prop_giftbox.glb   the same box as an ordinary present (cream inside, no teeth / eyes / tongue): for stacks and for "it is just a present now"
# Rig (stage space after export: y up, front = +z):
#   GiftRoot                         on the floor at the box centre.  0.6 x 0.6 m, 0.51 m tall with the lid on
#     GiftBody                       squash / stretch with scale; holds the shell
#       GiftTeethLower               teeth on the body rim.  They would poke through a closed lid: scale.y 0.01 when shut, 1 when open
#       GiftTongueRoot               ribbon tongue, 12 segments GiftTongue0..11 chained along local +y, 0.11 m each (1.32 m).
#                                    Aim the root at the victim, set root scale.y for length, bend the segments with rotation.x / .z
#       GiftTagPivot                 the name tag on its string (front, right of the ribbon).  rotation.y = pi flips it over
#         GiftTagFront / GiftTagBack empties on the two faces of the card: put a label plane there (the name, or nothing)
#     GiftLidPivot                   hinge on the back edge: rotation.x = -rad(angle) opens (60 = roar)
#       GiftTeethUpper               teeth under the lid rim: scale.y 0.01 when shut
#       GiftEyeL / GiftEyeR          slit eyes on the underside of the lid, seen only when it opens.  scale.y -> 0.1 blinks
# Materials: gift_paper (white base with dots: tint it with material.color), gift_ribbon, gift_maw, gift_teeth, gift_eye (emissive), gift_pupil,
#   gift_tongue, gift_tag, gift_inside (plain present only).
# Design note (council 2026-12-02): it must read as a threat, not as a cute face.  So no face on the outside: the eyes are narrow, slanted and
#   live in the dark under the lid, the teeth are long, uneven and on both jaws, and nothing shows until the lid lifts.
import math, random

W, H, T = 0.6, 0.48, 0.03          # body width (= depth), body height, wall thickness
LW, LS = 0.66, 0.13                # lid width, lid skirt height


def _box(k, monster, coll_name, fname):
    c = k.new_collection(coll_name)
    R = random.Random(7)
    paper = k.img_mat('gift_paper', (256, 256), lambda u, v: (0.74, 0.74, 0.74) if ((u * 6) % 1 - 0.5) ** 2 + ((v * 6) % 1 - 0.5) ** 2 < 0.035 else (1, 1, 1), rough=0.5)
    ribbon = k.flat('gift_ribbon', '#C8102E', 0.3)
    inside = k.flat('gift_maw', '#10050A', 1.0) if monster else k.flat('gift_inside', '#F6EBDD', 0.8)
    tagm = k.flat('gift_tag', '#F7EBCF', 0.7); string = k.flat('gift_string', '#B8323A', 0.6)
    root = k.empty('GiftRoot', (0, 0, 0)); body = k.empty('GiftBody', (0, 0, 0), root)

    # ---- body shell: four walls and a floor, lined on the inside, with a ribbon strip up every side
    sh = []
    h2 = H / 2
    for sy in (-1, 1):
        sh.append(k.box('s', (W, T, H), (0, sy * (W - T) / 2, h2), paper, None, bevel=0.008))
        sh.append(k.box('s', (W - 2 * T, 0.004, H - T), (0, sy * (W / 2 - T - 0.002), h2 + T / 2), inside, None, bevel=0))
        sh.append(k.box('s', (0.09, 0.006, H), (0, sy * (W / 2 + 0.002), h2), ribbon, None, bevel=0.002))
    for sx in (-1, 1):
        sh.append(k.box('s', (T, W - 2 * T, H), (sx * (W - T) / 2, 0, h2), paper, None, bevel=0.008))
        sh.append(k.box('s', (0.004, W - 2 * T, H - T), (sx * (W / 2 - T - 0.002), 0, h2 + T / 2), inside, None, bevel=0))
        sh.append(k.box('s', (0.006, 0.09, H), (sx * (W / 2 + 0.002), 0, h2), ribbon, None, bevel=0.002))
    sh.append(k.box('s', (W, W, T), (0, 0, T / 2), paper, None, bevel=0.008))
    sh.append(k.box('s', (W - 2 * T, W - 2 * T, 0.004), (0, 0, T + 0.002), inside, None, bevel=0))
    shell = k.merge('GiftShell', sh); shell.parent = body

    # ---- lid: a shallow upside-down tray hinged on its back bottom edge
    py, pz = LW / 2, H - LS + 0.03                     # hinge position (behind the back wall, at the bottom of the skirt)
    lid = k.empty('GiftLidPivot', (0, py, pz), root)
    top = pz + LS                                      # world height of the top of the lid
    ld = [k.box('l', (LW, LW, 0.03), (0, 0, top - 0.015), paper, None, bevel=0.01),
          k.box('l', (LW - 0.06, LW - 0.06, 0.004), (0, 0, top - 0.032), inside, None, bevel=0),
          k.box('l', (0.09, LW + 0.004, 0.006), (0, 0, top + 0.002), ribbon, None, bevel=0.002),
          k.box('l', (LW + 0.004, 0.09, 0.006), (0, 0, top + 0.002), ribbon, None, bevel=0.002)]
    for sy in (-1, 1):
        ld.append(k.box('l', (LW, 0.03, LS), (0, sy * (LW / 2 - 0.015), pz + LS / 2), paper, None, bevel=0.008))
        ld.append(k.box('l', (0.09, 0.006, LS), (0, sy * (LW / 2 + 0.002), pz + LS / 2), ribbon, None, bevel=0.002))
    for sx in (-1, 1):
        ld.append(k.box('l', (0.03, LW - 0.06, LS), (sx * (LW / 2 - 0.015), 0, pz + LS / 2), paper, None, bevel=0.008))
        ld.append(k.box('l', (0.006, 0.09, LS), (sx * (LW / 2 + 0.002), 0, pz + LS / 2), ribbon, None, bevel=0.002))
    # the bow: two fat loops, a knot and two tails
    for sx in (-1, 1):
        ld.append(k.ball('l', 0.085, (sx * 0.095, 0, top + 0.055), ribbon, None, scale=(1.25, 0.6, 0.75), segs=(20, 12)))
        ld.append(k.box('l', (0.05, 0.012, 0.17), (sx * 0.07, -0.06, top + 0.012), ribbon, None, bevel=0.003, rot=(1.25, 0, sx * 0.5)))
    ld.append(k.ball('l', 0.045, (0, 0, top + 0.045), ribbon, None, segs=(16, 10)))
    lidm = k.merge('GiftLid', ld); lidm.parent = lid; lidm.location = (0, -py, -pz)

    # ---- the tag on its string
    tp = k.empty('GiftTagPivot', (0.17, -W / 2 - 0.02, H - 0.125), body)
    k.box('GiftTagCard', (0.19, 0.008, 0.12), (0, 0, -0.075), tagm, tp, bevel=0.003)
    k.cyl('GiftTagString', 0.004, 0.05, (0, 0, 0.005), string, tp, segs=8, bevel=0)
    k.cyl('GiftTagHole', 0.011, 0.01, (0, 0, -0.028), k.flat('gift_hole', '#8A6B4A', 0.8), tp, segs=12, bevel=0, rot=(math.pi / 2, 0, 0))
    k.empty('GiftTagFront', (0, -0.0052, -0.082), tp)
    tb = k.empty('GiftTagBack', (0, 0.0052, -0.082), tp); tb.rotation_euler = (0, 0, math.pi)
    if not monster: return [(c, fname)]

    # ---- teeth: long, uneven, slightly crooked, on both jaws
    teeth = k.flat('gift_teeth', '#F3EAD3', 0.35)
    def row(parent, name, z0, sign, rim, inset):
        objs = []
        for side in ('front', 'left', 'right'):
            n = 6
            for i in range(n):
                u = (i + 0.5) / n - 0.5 + R.uniform(-0.02, 0.02)
                hgt = R.choice([0.07, 0.1, 0.13, 0.085, 0.115]) * (1.15 if abs(u) < 0.2 else 1.0)
                x, y = (u * (rim - 0.08), -(rim / 2 - inset)) if side == 'front' else ((-1 if side == 'left' else 1) * (rim / 2 - inset), u * (rim - 0.12) - 0.03)
                o = k.cone('t', 0.026, hgt, (x, y, z0), teeth, None, segs=6, bevel=0, rot=((math.pi if sign < 0 else 0) + R.uniform(-0.16, 0.16), R.uniform(-0.16, 0.16), R.uniform(0, 3)))
                objs.append(o)
        return objs
    lo = k.empty('GiftTeethLower', (0, 0, H - 0.005), body)
    m = k.merge('GiftTeethLowerMesh', row(None, 'lo', H - 0.005, 1, W, T / 2)); m.parent = lo; m.location = (0, 0, -(H - 0.005))
    up = k.empty('GiftTeethUpper', (0, -py, 0.012), lid)                     # lid-local: under the skirt
    m = k.merge('GiftTeethUpperMesh', row(None, 'up', pz + 0.012, -1, LW, 0.045)); m.parent = up; m.location = (0, 0, -(pz + 0.012))

    # ---- eyes under the lid: narrow, slanted inward, a vertical slit pupil.  Only these glow.
    eye = k.flat('gift_eye', '#FFC82E', 0.3, emit=4.0); pupil = k.flat('gift_pupil', '#0A0406', 0.5)
    for sx, side in ((1, 'L'), (-1, 'R')):
        e = k.empty('GiftEye' + side, (sx * 0.125, -py - 0.07, LS - 0.036), lid); e.rotation_euler = (0, 0, sx * -0.38)
        k.ball('GiftEyeGlow' + side, 0.07, (0, 0, 0), eye, e, scale=(1.35, 0.52, 0.4), segs=(24, 14))
        k.ball('GiftEyePupil' + side, 0.03, (0, 0, -0.022), pupil, e, scale=(0.32, 1.05, 0.45), segs=(12, 8))

    # ---- the ribbon tongue: a chain of flat segments with a swallow-tail tip
    tong = k.flat('gift_tongue', '#D0122F', 0.28)
    seg = k.empty('GiftTongueRoot', (0, 0.02, 0.07), body)
    parent = seg
    for i in range(12):
        e = k.empty(f'GiftTongue{i}', (0, 0, 0 if i == 0 else 0.11), parent)
        wdt = 0.1 - 0.0025 * i
        k.box(f'GiftTongueSeg{i}', (wdt, 0.012, 0.118), (0, 0, 0.055), tong, e, bevel=0.003)
        k.box(f'GiftTongueLine{i}', (wdt * 0.22, 0.014, 0.118), (0, 0, 0.055), k.flat('gift_tongue_line', '#F6C344', 0.3), e, bevel=0)
        parent = e
    for sx in (-1, 1):
        k.box('GiftTongueTip' + ('L' if sx > 0 else 'R'), (0.04, 0.012, 0.1), (sx * 0.024, 0, 0.15), tong, parent, bevel=0.003, rot=(0, sx * 0.32, 0))
    return [(c, fname)]


def build(k):
    k.BEVEL_SEGS = 2
    return _box(k, True, 'giftbox', 'char_giftbox.glb')
