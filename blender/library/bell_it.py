# "In This Town, When the Bell Rings, Don't Move" (2 Dec 2026): the monster and the bell.
# char_it.glb  — "It": a tall cloaked thing (2.55 m) that glides between the frozen townspeople: horns, an angry brow, slanted glowing eyes, a jaw full of
#                teeth, bone spikes down its back, a torn cape, long thin arms with clawed fingers. Its own rig (not a v1 biped):
#   also: ItJaw (rotation.x opens), ItBrowL/R, ItPupilL/R, ItTatter0..9 and ItCape0..4 (cloth strips: rotate the pivots), ItFinger<L|R>0..4 > ItFingerTip<L|R>0..4 (curl)
#   ItRoot > ItBody (sway: rotation.z / lean: rotation.x; glides, so no legs)
#     ItHead (pivot at the neck: rotation.y to look at somebody, rotation.x to bend down)
#       ItEyeL / ItEyeR  (scale.y -> 0.1 to blink; material 'iteyes' is the only bright thing on it)
#     ItArmL / ItArmR    (shoulder pivots; rotation.x swings the arm forward, 0 = hanging)
#       ItForeL / ItForeR  (elbow pivots)
#         ItHandL / ItHandR (three long fingers)
#   Materials: 'itcloak' (near-black blue), 'itskin' (arms, head), 'iteyes', 'itclaw'. Turn it to stone in code by tinting all four grey.
# prop_bell.glb — the town bell on a timber frame, to stand in the square:
#   BellFrame (posts, beam, stone base)   BellPivot (rotation.z swings bell + lever)  > BellBody, BellClapperPivot
#   BellRopePivot (hangs from the lever end; rotation.z keeps it vertical while the bell swings) > BellRope, BellRopeKnot (0.95 m above the ground: a kid can reach it)
import math

def build(k):
    out = []
    # ------------------------------------------------------------------ It
    c = k.new_collection('it')
    cloak = k.flat('itcloak', '#12142B', 0.95)
    skin = k.flat('itskin', '#1B1E3D', 0.8)
    eyes = k.flat('iteyes', '#E9FBFF', 0.3, emit=6.0)
    mouth = k.flat('itmouth', '#FF5A3C', 0.4, emit=2.2)
    claw = k.flat('itclaw', '#C9D6FF', 0.45, emit=0.25)
    bone = k.flat('itbone', '#D8D0BC', 0.6)
    dark = k.flat('itpupil', '#07080F', 0.5)
    root = k.empty('ItRoot', (0, 0, 0))
    body = k.empty('ItBody', (0, 0, 0), root)
    # the cloak: one tall bell shape, widest at the hem, with a hump behind the shoulders
    k.cone('ItCloak', 0.56, 1.92, (0, 0, 0.06), cloak, body, r2=0.21, segs=48, bevel=0.0)
    k.ball('ItShoulders', 0.3, (0, 0, 1.95), cloak, body, scale=(1.3, 0.85, 0.5))
    k.ball('ItHump', 0.3, (0, 0.17, 1.8), cloak, body, scale=(1.05, 0.85, 0.75))
    for i in range(13):   # ragged hem: it never shows feet
        a = i / 13 * 2 * math.pi
        k.cone(f'ItHem{i}', 0.11, 0.2 + 0.07 * (i % 3), (0.47 * math.cos(a), 0.47 * math.sin(a), 0.2 + 0.07 * (i % 3)), cloak, body, rot=(math.pi, 0, 0), segs=10)
    # torn strips that hang from the cloak and swing: ItTatter0..9 (pivot at the top of each strip; rotation.x / rotation.z)
    for i in range(10):
        a = (i + 0.5) / 10 * 2 * math.pi; z = 0.95 + 0.25 * (i % 3); r = 0.56 - 0.35 * (z - 0.06) / 1.92 + 0.01
        t = k.empty(f'ItTatter{i}', (r * math.cos(a), r * math.sin(a), z), body); t.rotation_euler = (0, 0, a - math.pi / 2)
        k.cone(f'ItTatterStrip{i}', 0.075, 0.5 + 0.1 * (i % 2), (0, 0, 0), cloak, t, rot=(math.pi, 0, 0), segs=5)
    # a torn cape from the shoulders: ItCape0..4 (pivot at the shoulder line; rotation.x lifts it backwards)
    for i in range(5):
        cp = k.empty(f'ItCape{i}', ((i - 2) * 0.13, 0.27, 1.88), body)
        k.cone(f'ItCapeStrip{i}', 0.085, 1.0 + 0.16 * (i % 2) - 0.05 * abs(i - 2), (0, 0, 0), cloak, cp, rot=(math.pi, 0, 0), segs=4)
    # bone spikes down the spine and on the shoulders
    for i in range(6):
        z = 0.55 + i * 0.24; r = 0.56 - 0.35 * (z - 0.06) / 1.92
        k.cone(f'ItSpine{i}', 0.05, 0.2 + 0.02 * i, (0, r - 0.03 + (0.1 if i == 5 else 0), z), bone, body, rot=(-1.15, 0, 0), segs=6)
    for sx in (1, -1):
        for j in range(3):
            k.cone(f'ItShoulderSpike{sx}{j}', 0.04, 0.16 + 0.05 * (j == 1), (sx * (0.22 + j * 0.085), 0.03, 2.03 - j * 0.035), bone, body, rot=(-0.2, sx * (0.25 + j * 0.3), 0), segs=6)
    # head: a dark skull on a thin neck: horns, an angry brow, slanted glowing eyes with slit pupils, a jaw full of teeth
    head = k.empty('ItHead', (0, 0, 2.02), body)
    k.cyl('ItNeck', 0.07, 0.16, (0, 0, 0.05), skin, head, segs=16, bevel=0)
    for j in range(7):   # a ragged collar
        a = j / 7 * 2 * math.pi
        k.cone(f'ItCollar{j}', 0.07, 0.2, (0.13 * math.cos(a), 0.13 * math.sin(a), 0.0), cloak, head, rot=(0.7 * math.sin(a), -0.7 * math.cos(a), 0), segs=5)
    k.ball('ItSkull', 0.25, (0, 0, 0.3), skin, head, scale=(0.98, 0.9, 1.05), segs=(40, 24))
    k.ball('ItCheeks', 0.2, (0, -0.03, 0.2), skin, head, scale=(1.12, 0.9, 0.7), segs=(32, 16))
    for sx, side in ((1, 'L'), (-1, 'R')):
        # horns: two cones each, curving up and back
        k.cone(f'ItHorn{side}', 0.062, 0.25, (sx * 0.15, 0.03, 0.47), bone, head, rot=(0.25, sx * 0.75, 0), segs=10)
        k.cone(f'ItHornTip{side}', 0.04, 0.24, (sx * 0.295, 0.075, 0.625), bone, head, rot=(0.5, sx * 0.05, 0), segs=10)
        # eyes: ItEyeL/R (scale.y narrows them), slanted down to the middle; ItPupilL/R slide sideways to look
        e = k.empty(f'ItEye{side}', (sx * 0.108, -0.2, 0.34), head); e.rotation_euler = (0, sx * 0.42, 0)
        k.ball(f'ItSocket{side}', 0.1, (0, 0.012, 0), dark, e, scale=(1.3, 0.4, 0.86))
        k.ball(f'ItEyeGlow{side}', 0.082, (0, 0, 0), eyes, e, scale=(1.3, 0.42, 0.8))
        k.ball(f'ItPupil{side}', 0.03, (0, -0.03, 0), dark, e, scale=(0.36, 0.5, 1.7))
        br = k.empty(f'ItBrow{side}', (sx * 0.1, -0.215, 0.445), head); br.rotation_euler = (0.25, sx * 0.5, 0)
        k.box(f'ItBrowRidge{side}', (0.2, 0.07, 0.055), (0, 0, 0), skin, br, bevel=0.02)
    # mouth: a glowing gash; upper teeth on the head, lower teeth on ItJaw (rotation.x opens it)
    k.ball('ItMouth', 0.1, (0, -0.172, 0.15), mouth, head, scale=(1.6, 0.62, 0.62))
    for j in range(8):
        x = (j - 3.5) * 0.037
        k.cone(f'ItToothU{j}', 0.019, 0.055 + 0.02 * (j in (1, 6)), (x, -0.238 + 0.04 * (abs(j - 3.5) / 3.5) ** 2, 0.2), bone, head, rot=(math.pi, 0, 0), segs=6)
    jaw = k.empty('ItJaw', (0, -0.04, 0.15), head)
    k.ball('ItChin', 0.14, (0, -0.07, -0.07), skin, jaw, scale=(1.18, 0.95, 0.36), segs=(28, 14))
    for j in range(7):
        x = (j - 3) * 0.04
        k.cone(f'ItToothL{j}', 0.019, 0.05 + 0.02 * (j in (1, 5)), (x, -0.19 + 0.04 * (abs(j - 3) / 3) ** 2, -0.045), bone, jaw, segs=6)
    for sx, side in ((1, 'L'), (-1, 'R')):
        # arms: shoulder -> elbow -> hand, long and thin, a spike on each elbow
        arm = k.empty(f'ItArm{side}', (sx * 0.38, 0, 1.93), body)
        k.cyl(f'ItUpper{side}', 0.045, 0.74, (0, 0, -0.37), skin, arm, segs=14, bevel=0, r2=0.058)
        k.ball(f'ItElbow{side}', 0.062, (0, 0, -0.74), skin, arm)
        k.cone(f'ItElbowSpike{side}', 0.035, 0.16, (0, 0.03, -0.74), bone, arm, rot=(-1.6, 0, 0), segs=6)
        fore = k.empty(f'ItFore{side}', (0, 0, -0.74), arm)
        k.cyl(f'ItLower{side}', 0.04, 0.7, (0, 0, -0.35), skin, fore, segs=14, bevel=0, r2=0.047)
        hand = k.empty(f'ItHand{side}', (0, 0, -0.7), fore)
        k.ball(f'ItPalm{side}', 0.075, (0, 0, -0.04), skin, hand, scale=(1.15, 0.6, 1.0))
        # four fingers and a thumb: ItFinger<side><j> (rotation.x curls the knuckle) > ItFingerTip<side><j> (curls the claw)
        for j in range(5):
            thumb = j == 4
            f = k.empty(f'ItFinger{side}{j}', (sx * 0.085, -0.01, -0.03) if thumb else ((j - 1.5) * 0.042, 0, -0.09), hand)
            f.rotation_euler = (0, sx * -0.9, 0) if thumb else (0, (j - 1.5) * -0.16, 0)
            L = 0.11 if thumb else 0.15
            k.cyl(f'ItFingerBone{side}{j}', 0.017, L, (0, 0, -L / 2), skin, f, segs=8, bevel=0)
            k.ball(f'ItKnuckle{side}{j}', 0.021, (0, 0, -L), skin, f, segs=(10, 6))
            tip = k.empty(f'ItFingerTip{side}{j}', (0, 0, -L), f)
            k.cone(f'ItClaw{side}{j}', 0.019, 0.2 if thumb else 0.26, (0, 0, 0), claw, tip, rot=(math.pi, 0, 0), segs=8)
    out.append((c, 'char_it.glb'))

    # ------------------------------------------------------------------ the bell
    c2 = k.new_collection('bell')
    wood = k.flat('bell_wood', '#7A5230', 0.8)
    stone = k.flat('bell_stone', '#B9B4AA', 0.9)
    bronze = k.flat('bell_bronze', '#C8922E', 0.32, metal=0.85)
    dark = k.flat('bell_dark', '#5C4A32', 0.6, metal=0.4)
    rope = k.flat('bell_rope', '#E2CFA0', 0.9)
    red = k.flat('bell_red', '#D8362F', 0.6)
    fr = k.empty('BellFrame', (0, 0, 0))
    k.box('BellBase', (2.3, 0.9, 0.22), (0, 0, 0.11), stone, fr, bevel=0.03)
    for sx in (-1, 1):
        k.box(f'BellPost{sx}', (0.18, 0.18, 3.1), (sx * 0.95, 0, 1.77), wood, fr, bevel=0.02)
        k.box(f'BellBrace{sx}', (0.12, 0.12, 0.9), (sx * 0.68, 0, 2.95), wood, fr, bevel=0.015, rot=(0, sx * 0.78, 0))
    k.box('BellBeam', (2.4, 0.22, 0.2), (0, 0, 3.36), wood, fr, bevel=0.02)
    k.prism('BellRoof', 2.7, 0.75, 0.38, (0, 3.46, 0), red, fr)
    piv = k.empty('BellPivot', (0, 0, 3.22), fr)
    k.box('BellYoke', (0.7, 0.14, 0.14), (0, 0, 0), dark, piv, bevel=0.02)
    k.box('BellLever', (0.95, 0.07, 0.07), (0.62, 0, 0.0), dark, piv, bevel=0.01)
    k.cone('BellBody', 0.5, 0.2, (0, 0, -0.92), bronze, piv, r2=0.4, segs=48, bevel=0.01)       # flared lip
    k.cone('BellWaist', 0.4, 0.5, (0, 0, -0.72), bronze, piv, r2=0.24, segs=48, bevel=0.0)
    k.ball('BellCrown', 0.25, (0, 0, -0.24), bronze, piv, scale=(1, 1, 0.75), segs=(40, 20))
    cl = k.empty('BellClapperPivot', (0, 0, -0.3), piv)
    k.cyl('BellClapperRod', 0.02, 0.6, (0, 0, -0.3), dark, cl, segs=10, bevel=0)
    k.ball('BellClapperBall', 0.085, (0, 0, -0.63), dark, cl)
    rp = k.empty('BellRopePivot', (1.06, 0, 0.0), piv)
    k.cyl('BellRope', 0.022, 2.2, (0, 0, -1.1), rope, rp, segs=10, bevel=0)
    k.ball('BellRopeKnot', 0.075, (0, 0, -2.25), red, rp, scale=(1, 1, 1.25))
    out.append((c2, 'prop_bell.glb'))
    return out
