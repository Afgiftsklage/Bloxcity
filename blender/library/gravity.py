# GRAVITY PACK ("In this town, gravity turns off at noon", dec05b): the mayor's net, his iron boots and the small floating props.
# prop_gravity_pack.glb (stage space, origins on the ground):
#   NetRoot                      centre of the net on the ground (place it at the square: x 0, z -16.4); 8 x 6 m, rim 7.5 m up
#     NetPole0..3                candy-striped poles at the corners (+/-4.0, +/-3.0)
#     NetTipPivot                at the BACK rim (0, 7.5, -3.0): rotation.x > 0 drops the front edge, so everything slides out toward +z
#       NetMesh                  the sagging rope net (deepest point 1.5 m below the rim); put caught things under NetTipPivot
#       NetKnotFL / NetKnotFR    the knots at the front corners (hide one when it is untied)
#     NetSign > NetSignLabel     board on the front-left pole; add the text with stage.label() on NetSignLabel (1.3 x 0.7 m)
#   IronBootL / IronBootR        origin at the sole; parent to a character's LeftLeg / RightLeg at the shoe (adult rig: y -0.40, z 0.02)
#     IronBuckleL / IronBuckleR  the strap buckle (rotation.x opens it)
#   SoupBowl, SoupBlob           bowl on a table, the soup as a wobbly blob (scale it to wobble)
#   Feather                      pigeon feather, 0.22 m, lying along x
#   FloatHat                     grandpa's bowler hat
#   TetherRing                   iron ring with a hook for a lamp post or a belt
import math, bmesh
from mathutils import Vector

def tube(k, name, pts, r, mat, parent, loc=(0, 0, 0)):
    """Square-section rope along stage points pts (relative to the parent)."""
    bm = bmesh.new(); rings = []
    for i, p in enumerate(pts):
        a = Vector(pts[max(i - 1, 0)]); b = Vector(pts[min(i + 1, len(pts) - 1)]); d = (b - a).normalized()
        up = Vector((0, 1, 0)) if abs(d.y) < 0.9 else Vector((1, 0, 0)); s = d.cross(up).normalized(); u = s.cross(d).normalized()
        ring = [bm.verts.new(k.P(*(Vector(p) + s * (r * cx) + u * (r * cy)))) for cx, cy in ((1, 1), (-1, 1), (-1, -1), (1, -1))]
        rings.append(ring)
    for a, b in zip(rings, rings[1:]):
        for j in range(4): bm.faces.new((a[j], a[(j + 1) % 4], b[(j + 1) % 4], b[j]))
    return k.finish(name, bm, mat, k.P(*loc), parent, 0, uv=False)

def build(k):
    c = k.new_collection('gravity'); pi = math.pi
    rope = k.flat('grav_rope', '#D9B46A', 0.85); rope2 = k.flat('grav_rope_dark', '#A9813F', 0.85)
    red = k.flat('grav_pole_red', '#D0372F', 0.5); white = k.flat('grav_pole_white', '#F6F1E6', 0.5); brass = k.flat('grav_brass', '#E0B24A', 0.35, metal=0.8)
    wood = k.flat('grav_wood', '#B98552', 0.8); paper = k.flat('grav_sign', '#F7EBCF', 0.7)
    iron = k.flat('grav_iron', '#56616E', 0.42, metal=0.85); iron2 = k.flat('grav_iron_dark', '#2E3640', 0.5, metal=0.8)

    # ------------------------------------------------------------ the net
    A, B, H, D = 4.0, 3.0, 7.5, 1.5
    root = k.empty('NetRoot', k.P(0, 0, 0))
    i = 0
    for sx in (-1, 1):
        for sz in (-1, 1):
            pole = k.empty(f'NetPole{i}', k.P(sx * A, 0, sz * B), root); i += 1
            k.scyl('NetPoleBase', 0.2, 0.3, (0, 0.15, 0), iron2, pole, segs=16)
            n = 10
            for j in range(n): k.scyl('NetPoleBand', 0.085, (H + 0.2) / n, (0, 0.3 + (H + 0.2) / n * (j + 0.5), 0), red if j % 2 == 0 else white, pole, segs=14, bevel=0)
            k.ball('NetPoleTop', 0.16, k.P(0, H + 0.62, 0), brass, pole, segs=(16, 10))
    piv = k.empty('NetTipPivot', k.P(0, H, -B), root)
    sag = lambda x, z: -D * (1 - (x / A) ** 2) * (1 - (z / B) ** 2)
    P = lambda x, z: (x, sag(x, z), z + B)                       # stage point relative to the pivot
    step, n_x, n_z = 0.5, int(2 * A / 0.5), int(2 * B / 0.5)
    parts = []
    for iz in range(n_z + 1):
        z = -B + iz * step; edge = iz in (0, n_z)
        parts.append(tube(k, 'n', [P(-A + s * 0.25, z) for s in range(int(2 * A / 0.25) + 1)], 0.035 if edge else 0.016, rope2 if edge else rope, piv))
    for ix in range(n_x + 1):
        x = -A + ix * step; edge = ix in (0, n_x)
        parts.append(tube(k, 'n', [P(x, -B + s * 0.25) for s in range(int(2 * B / 0.25) + 1)], 0.035 if edge else 0.016, rope2 if edge else rope, piv))
    # merge the ropes into one mesh
    import bpy
    for o in parts: o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    with bpy.context.temp_override(active_object=parts[0], selected_editable_objects=parts): bpy.ops.object.join()
    parts[0].name = 'NetMesh'
    for o in bpy.context.view_layer.objects: o.select_set(False)
    for nm, sx in (('NetKnotFL', -1), ('NetKnotFR', 1)):
        kn = k.empty(nm, k.P(sx * A, 0, 2 * B), piv)
        k.ball(nm + 'Ball', 0.15, k.P(0, 0, 0), rope2, kn, scale=(1, 1, 0.8), jitter=0.02, segs=(14, 10))
        k.sbox(nm + 'End', (sx * -0.05, -0.2, 0.05), (0.05, 0.34, 0.05), rope2, kn, bevel=0.01, rot=(0.2, 0, sx * 0.3))
    for sx in (-1, 1): k.ball('NetKnotBack', 0.15, k.P(sx * A, 0, 0), rope2, piv, scale=(1, 1, 0.8), jitter=0.02, segs=(14, 10))
    sign = k.empty('NetSign', k.P(-A + 0.95, 1.55, B + 0.02), root)
    k.sbox('NetSignBoard', (0, 0, 0), (1.5, 0.86, 0.06), wood, sign, bevel=0.02); k.sbox('NetSignPaper', (0, 0, 0.035), (1.38, 0.76, 0.012), paper, sign, bevel=0.004)
    k.sbox('NetSignArm', (-0.85, 0.3, 0), (0.4, 0.06, 0.06), iron2, sign, bevel=0.01)
    k.empty('NetSignLabel', k.P(0, 0, 0.045), sign)

    # ------------------------------------------------------------ iron boots (sole at the origin, toe toward +z)
    for side, sx in (('L', 1), ('R', -1)):
        b = k.empty('IronBoot' + side, k.P(4.0 + sx * 0.18, 0, 6.0))
        k.sbox('BootSole', (0, 0.03, 0.03), (0.23, 0.06, 0.34), iron2, b, bevel=0.015)
        k.sbox('BootFoot', (0, 0.115, 0.04), (0.2, 0.12, 0.3), iron, b, bevel=0.035)
        k.sbox('BootToe', (0, 0.1, 0.165), (0.21, 0.1, 0.09), iron2, b, bevel=0.04)
        k.sbox('BootShaft', (0, 0.25, -0.02), (0.19, 0.22, 0.2), iron, b, bevel=0.03)
        k.sbox('BootCuff', (0, 0.365, -0.02), (0.215, 0.045, 0.225), iron2, b, bevel=0.012)
        for rx in (-1, 1):
            for j in range(3): k.ball('BootRivet', 0.014, k.P(rx * 0.098, 0.18 + j * 0.07, -0.02 + (j - 1) * 0.05), brass, b, segs=(8, 6))
            for j in range(3): k.ball('BootRivet', 0.014, k.P(rx * 0.103, 0.075, -0.06 + j * 0.1), brass, b, segs=(8, 6))
        k.sbox('BootStrap', (0, 0.2, 0.082), (0.2, 0.045, 0.012), k.flat('grav_strap', '#6B4423', 0.7), b, bevel=0.004)
        bk = k.empty('IronBuckle' + side, k.P(0, 0.2, 0.09), b)
        k.sbox('BuckleFrame', (0, 0, 0.004), (0.075, 0.07, 0.012), brass, bk, bevel=0.004); k.sbox('BucklePin', (0, 0, 0.012), (0.012, 0.06, 0.008), iron2, bk, bevel=0.002)

    # ------------------------------------------------------------ small things
    bowl = k.empty('SoupBowl', k.P(2.0, 0, 6.0))
    k.cyl('SoupBowlMesh', 0.075, 0.08, k.P(0, 0.04, 0), k.flat('grav_bowl', '#F4F1E8', 0.3), bowl, bevel=0.01, segs=28, r2=0.14)
    k.scyl('SoupBowlRim', 0.142, 0.012, (0, 0.082, 0), k.flat('grav_bowl_rim', '#3F7CAC', 0.4), bowl, segs=28, bevel=0.003)
    blob = k.empty('SoupBlob', k.P(2.4, 0.2, 6.0))
    soup = k.flat('grav_soup', '#F0882E', 0.18)
    k.ball('SoupBlobMesh', 0.12, k.P(0, 0, 0), soup, blob, scale=(1.15, 1.0, 0.9), jitter=0.035, segs=(28, 18))
    for j, (x, y, z, r) in enumerate(((0.17, 0.05, 0.02, 0.045), (-0.15, -0.06, 0.05, 0.035), (0.05, 0.16, -0.03, 0.03), (-0.04, -0.17, 0.0, 0.025))):
        k.ball(f'SoupDrop{j}', r, k.P(x, y, z), soup, blob, segs=(14, 10))
    for j, (x, y, z) in enumerate(((0.05, 0.03, 0.1), (-0.06, -0.02, 0.09), (0.0, 0.07, 0.08))): k.sbox(f'SoupCarrot{j}', (x, y, z), (0.035, 0.035, 0.02), k.flat('grav_carrot', '#D9531E', 0.5), blob, bevel=0.008)
    f = k.empty('Feather', k.P(3.0, 0.1, 6.0))
    fw = k.flat('grav_feather', '#E9EEF3', 0.7); fg = k.flat('grav_feather_tip', '#9AA7B5', 0.7)
    k.ball('FeatherVane', 0.1, k.P(0.02, 0, 0), fw, f, scale=(1.0, 0.03, 0.26), segs=(16, 8))
    k.ball('FeatherTip', 0.05, k.P(0.085, 0.001, 0), fg, f, scale=(0.9, 0.04, 0.42), segs=(12, 8))
    k.sbox('FeatherShaft', (-0.01, 0.004, 0), (0.24, 0.006, 0.006), k.flat('grav_quill', '#C9D2DB', 0.5), f, bevel=0.002)
    hat = k.empty('FloatHat', k.P(3.6, 0, 6.0)); felt = k.flat('grav_hat', '#2F3B4C', 0.8)
    k.ball('FloatHatCrown', 0.15, k.P(0, 0.07, 0), felt, hat, scale=(1, 1, 0.95), segs=(20, 12))
    k.scyl('FloatHatBrim', 0.23, 0.02, (0, 0.02, 0), felt, hat, segs=28, bevel=0.006); k.scyl('FloatHatBand', 0.153, 0.035, (0, 0.05, 0), red, hat, segs=24, bevel=0)
    ring = k.empty('TetherRing', k.P(1.4, 0, 6.0))
    k.scyl('TetherRingBand', 0.1, 0.07, (0, 0, 0), iron2, ring, segs=16, bevel=0.01)
    k.sbox('TetherRingHook', (0.13, 0, 0), (0.09, 0.03, 0.03), iron, ring, bevel=0.008)
    return [(c, 'prop_gravity_pack.glb')]
