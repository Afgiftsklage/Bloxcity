# "In This Town, When the Bell Rings, Don't Move" (2 Dec 2026): the monster and the bell.
# char_it.glb  — "It": a tall cloaked thing (2.55 m) that glides between the frozen townspeople. Scary-cute: no mouth, two round glowing eyes,
#                long thin arms that hang to its knees. Its own rig (not a v1 biped):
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
    claw = k.flat('itclaw', '#C9D6FF', 0.45, emit=0.25)
    root = k.empty('ItRoot', (0, 0, 0))
    body = k.empty('ItBody', (0, 0, 0), root)
    # the cloak: one tall bell shape, widest at the hem
    k.cone('ItCloak', 0.56, 1.92, (0, 0, 0.06), cloak, body, r2=0.21, segs=48, bevel=0.0)
    k.ball('ItShoulders', 0.3, (0, 0, 1.95), cloak, body, scale=(1.25, 0.8, 0.5))
    for i in range(11):   # ragged hem: it never shows feet
        a = i / 11 * 2 * math.pi
        k.cone(f'ItHem{i}', 0.11, 0.2 + 0.07 * (i % 3), (0.47 * math.cos(a), 0.47 * math.sin(a), 0.2 + 0.07 * (i % 3)), cloak, body, rot=(math.pi, 0, 0), segs=10)
    # head: a smooth dark egg on a short neck, slightly too small for the body
    head = k.empty('ItHead', (0, 0, 2.02), body)
    k.cyl('ItNeck', 0.07, 0.16, (0, 0, 0.05), skin, head, segs=16, bevel=0)
    k.ball('ItSkull', 0.25, (0, 0, 0.3), skin, head, scale=(0.95, 0.9, 1.08), segs=(40, 24))
    k.cone('ItHoodTip', 0.12, 0.3, (0, 0.06, 0.5), cloak, head, rot=(-0.35, 0, 0), segs=20)
    for sx, side in ((1, 'L'), (-1, 'R')):
        e = k.empty(f'ItEye{side}', (sx * 0.105, -0.2, 0.33), head)
        k.ball(f'ItEyeGlow{side}', 0.07, (0, 0, 0), eyes, e, scale=(1, 0.4, 1.15))
        k.ball(f'ItPupil{side}', 0.022, (0, -0.025, 0), k.flat('itpupil', '#0A0B18', 0.4), e, scale=(1, 0.5, 1.5))
        # arms: shoulder -> elbow -> hand, long and thin
        arm = k.empty(f'ItArm{side}', (sx * 0.36, 0, 1.93), body)
        k.cyl(f'ItUpper{side}', 0.045, 0.74, (0, 0, -0.37), skin, arm, segs=14, bevel=0, r2=0.055)
        k.ball(f'ItElbow{side}', 0.058, (0, 0, -0.74), skin, arm)
        fore = k.empty(f'ItFore{side}', (0, 0, -0.74), arm)
        k.cyl(f'ItLower{side}', 0.04, 0.7, (0, 0, -0.35), skin, fore, segs=14, bevel=0, r2=0.045)
        hand = k.empty(f'ItHand{side}', (0, 0, -0.7), fore)
        k.ball(f'ItPalm{side}', 0.07, (0, 0, -0.03), skin, hand, scale=(1.1, 0.7, 1.0))
        for j in range(3):
            k.cone(f'ItFinger{side}{j}', 0.022, 0.3, ((j - 1) * 0.05, 0, -0.05), claw, hand, rot=(math.pi, (j - 1) * 0.22, 0), segs=8)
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
