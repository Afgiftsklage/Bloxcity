# One scary-cute shadow monster (first use 12-15 A).  Shown in glimpses: under the bed, in the closet, behind a door.
# char_shadow.glb (its own rig, ~1.0 m, a bit taller than Bean):
#   ShadowRoot > ShadowBody (squash/stretch via scale; sway rotation.z)
#     ShadowEyeL / ShadowEyeR  (scale.y -> 0.1 to blink; material 'shadoweyes' emissive, the only bright thing)
#     ShadowArmL / ShadowArmR  (pivots at the shoulder, rotation.z waves the stubby arms)
#     ShadowMouth              (glowing toothy grin, material 'shadowmouth'; hide for a calm look)
#     ShadowHornL / ShadowHornR
#   Body material 'shadowfur' is near-black purple: it reads as a silhouette in the dark and only the eyes pop.
import math

def build(k):
    c = k.new_collection('shadow')
    fur = k.paint('shadowfur', '#1E1630', tex='blanket', rough=1.0, nor=1.6)
    eyes = k.flat('shadoweyes', '#FFE45C', 0.3, emit=5.0)
    mouth = k.flat('shadowmouth', '#BFA8FF', 0.3, emit=2.0)
    root = k.empty('ShadowRoot', (0, 0, 0))
    body = k.empty('ShadowBody', (0, 0, 0.0), root)
    k.ball('ShadowBlob', 0.42, (0, 0, 0.46), fur, body, scale=(1.0, 0.85, 1.1), jitter=0.06, segs=(40, 24))
    for i in range(7):   # wispy fringe at the bottom so it never has hard feet
        a = i / 7 * 2 * math.pi
        k.cone(f'ShadowWisp{i}', 0.09, 0.16, (0.33 * math.cos(a), 0.28 * math.sin(a), 0.12), fur, body, rot=(math.pi, 0, 0), segs=10)
    for sx, side in ((1, 'L'), (-1, 'R')):
        e = k.empty(f'ShadowEye{side}', (sx * 0.13, -0.33, 0.62), body)
        k.ball(f'ShadowEyeGlow{side}', 0.075, (0, 0, 0), eyes, e, scale=(1, 0.45, 1.2))
        k.ball(f'ShadowPupil{side}', 0.03, (sx * -0.012, -0.03, -0.01), k.flat('shadowpupil', '#120C1E', 0.4), e, scale=(0.7, 0.4, 1.3))
        h = k.empty(f'ShadowHorn{side}', (sx * 0.2, -0.05, 0.92), body)
        k.cone(f'ShadowHornMesh{side}', 0.06, 0.18, (0, 0, 0), k.flat('shadowhorn', '#3B2C5C', 0.6), h, rot=(0, sx * 0.5, 0), segs=16)
        arm = k.empty(f'ShadowArm{side}', (sx * 0.38, -0.05, 0.5), body)
        k.ball(f'ShadowArmMesh{side}', 0.09, (sx * 0.08, 0, -0.06), fur, arm, scale=(1.3, 0.9, 0.8), jitter=0.02)
        for j in range(3):
            k.cone(f'ShadowClaw{side}{j}', 0.014, 0.05, (sx * 0.18, -0.03 + j * 0.03, -0.08), k.flat('shadowclaw', '#D9CCFF', 0.4, emit=0.6), arm, rot=(0, sx * 1.8, 0), segs=8)
    m = k.empty('ShadowMouth', (0, -0.355, 0.43), body)
    for j in range(6):
        x = -0.1 + j * 0.04
        k.cone(f'ShadowTooth{j}', 0.016, 0.04, (x, 0, 0.0 if j % 2 else 0.005), mouth, m, rot=(math.pi, 0, 0), segs=6)
    k.box('ShadowGrin', (0.26, 0.01, 0.012), (0, 0.004, 0.018), mouth, m, bevel=0.004)
    return [(c, 'char_shadow.glb')]
