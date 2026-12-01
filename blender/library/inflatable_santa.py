# Inflatable yard Santa (12-17 A): its own wobbly model, not a biped skin.  ~2.4 m, glossy vinyl, on a fan base.
# prop_inflatable_santa.glb:
#   InflatableSanta (root on the ground) > SantaFan (base box) and SantaSway (pivot at the base:
#   rotation.x / rotation.z for wobble, scale.y for deflate/inflate) > SantaBelly, SantaHeadPivot (nod, rotation.x),
#   SantaArmL / SantaArmR (pivots at the shoulder, rotation.z wave), SantaHat (child of the head; HatTipPivot flops).
#   Tethers: SantaRope* from the belly to stakes (hide when it breaks free).  Materials vinyl_* (low roughness).
import math

def build(k):
    c = k.new_collection('inflatable_santa')
    red = k.flat('vinyl_red', '#D7263D', 0.22)
    white = k.flat('vinyl_white', '#F8F6F2', 0.25)
    skin = k.flat('vinyl_skin', '#F5C6A5', 0.22)
    black = k.flat('vinyl_black', '#1E1E24', 0.2)
    gold = k.flat('vinyl_gold', '#F2C14E', 0.2)
    root = k.empty('InflatableSanta', (0, 0, 0))
    k.box('SantaFan', (0.5, 0.5, 0.2), (0, 0, 0.1), k.flat('fanbox', '#3A3F4B', 0.5), root, bevel=0.03)
    k.cyl('SantaFanGrille', 0.16, 0.01, (0, -0.255, 0.1), k.img_mat('fangrille', (16, 16), lambda u, v: (0.1, 0.1, 0.12) if int(u * 8) % 2 else (0.3, 0.3, 0.32), rough=0.5), root, rot=(math.pi / 2, 0, 0), segs=24, bevel=0)
    sway = k.empty('SantaSway', (0, 0, 0.18), root)
    k.ball('SantaBoots', 0.32, (0, -0.02, 0.12), black, sway, scale=(1.2, 0.9, 0.45))
    k.ball('SantaBelly', 0.62, (0, 0, 0.82), red, sway, scale=(1.0, 0.92, 1.05), segs=(40, 24))
    k.cyl('SantaBelt', 0.6, 0.14, (0, 0, 0.72), black, sway, segs=48, bevel=0.05)
    k.box('SantaBuckle', (0.24, 0.06, 0.2), (0, -0.6, 0.72), gold, sway, bevel=0.04)
    k.ball('SantaFurHem', 0.6, (0, 0, 0.32), white, sway, scale=(1.02, 0.95, 0.25))
    for j in range(3): k.ball(f'SantaButton{j}', 0.05, (0, -0.6 + j * 0.02, 1.05 + j * 0.18), white, sway)
    head = k.empty('SantaHeadPivot', (0, -0.02, 1.48), sway)
    k.ball('SantaFace', 0.36, (0, 0, 0.3), skin, head, segs=(36, 20))
    k.ball('SantaBeard', 0.36, (0, -0.1, 0.12), white, head, scale=(1.05, 0.8, 0.95))
    k.ball('SantaMoustache', 0.12, (0, -0.33, 0.27), white, head, scale=(1.7, 0.6, 0.6))
    k.ball('SantaNose', 0.06, (0, -0.36, 0.34), k.flat('vinyl_nose', '#F08A7E', 0.2), head)
    for sx in (-1, 1):
        k.ball(f'SantaEye{sx}', 0.035, (sx * 0.12, -0.31, 0.42), black, head, scale=(1, 0.5, 1.3))
        k.ball(f'SantaCheek{sx}', 0.06, (sx * 0.2, -0.27, 0.3), k.flat('vinyl_cheek', '#F4978E', 0.25), head, scale=(1, 0.5, 0.8))
    hat = k.empty('SantaHat', (0, 0, 0.55), head)
    k.cyl('SantaHatBrim', 0.37, 0.14, (0, 0, 0.02), white, hat, segs=40, bevel=0.06)
    k.cone('SantaHatCone', 0.34, 0.4, (0, 0, 0.05), red, hat, segs=32)
    tip = k.empty('HatTipPivot', (0, 0.0, 0.42), hat)
    k.cone('SantaHatTip', 0.12, 0.3, (0, 0, -0.02), red, tip, rot=(1.1, 0, 0), segs=24)
    k.ball('SantaPompom', 0.1, (0, 0.27, -0.14), white, tip)
    for sx, side in ((1, 'L'), (-1, 'R')):
        arm = k.empty(f'SantaArm{side}', (sx * 0.55, 0, 1.15), sway)
        k.ball(f'SantaArmMesh{side}', 0.17, (sx * 0.22, 0, -0.12), red, arm, scale=(1.6, 0.85, 0.85))
        k.ball(f'SantaCuff{side}', 0.12, (sx * 0.47, 0, -0.22), white, arm, scale=(0.6, 1, 1))
        k.ball(f'SantaMitten{side}', 0.13, (sx * 0.58, 0, -0.24), black, arm)
    for j, (sx, sz) in enumerate([(1, 1), (-1, 1), (1, -1), (-1, -1)]):
        sx_, sy_ = sx * 0.95, sz * 0.8
        k.cyl(f'SantaStake{j}', 0.02, 0.2, (sx_, sy_, 0.07), k.flat('stake', '#7A7A80', 0.4, 0.6), root, segs=8)
        dx, dy, dz = sx_ - sx * 0.45, sy_ - sz * 0.35, 0.1 - 0.9
        ln = math.sqrt(dx * dx + dy * dy + dz * dz)
        rope = k.cyl(f'SantaRope{j}', 0.006, ln, ((sx * 0.45 + sx_) / 2, (sz * 0.35 + sy_) / 2, (0.9 + 0.1) / 2), k.flat('rope', '#E9E4D8', 0.8), root, segs=6, bevel=0)
        # aim the rope from the belly to the stake
        from mathutils import Vector
        d = Vector((dx, dy, dz)).normalized()
        rope.rotation_mode = 'QUATERNION'; rope.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d)
    return [(c, 'prop_inflatable_santa.glb')]
