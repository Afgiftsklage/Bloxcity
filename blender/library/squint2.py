# INSPECTOR SQUINT v2 (look test 2, 2026-12-22): older, drier, lankier; plus the family kitchen seen from his height.
#   lib/char_squint2.glb        same pivot names as v1 (Root > Torso > Head > Lens; arms, legs) but built at the ENGINE's leg length (0.30), so the
#                               acting layer's foot planting works.  1.30 units tall, used at scale 0.46 = 0.60 m.  New pivot: Skirt (coat tails).
#   lib/set_squint_kitchen.glb  door on the LEFT, table in the MIDDLE, stools on the RIGHT (map of pilot 1).  Metres.  No red anywhere.
#   lib/prop_squint2.glb        Toast, PrintL / PrintR (one jam shoe print each), Crumb, Stool, PopBowl, Bucket, Mop, Pendant
# Faces, tubes for arms and legs, glass and jam shaders: web/src/squint2.js.   RULE OF THE SHOW: only the material "jam" is red.
import math, random, bmesh
from mathutils import Vector, noise
from library.squint import lathe, rounded, blob, rslab, lump, eye

BRASS, COAT, LAPEL, BELT = '#AE9034', '#4D6283', '#667B9B', '#34435C'
HANDLE, GLOVE, BOOT, TROUSER = '#3E4347', '#E6DCC2', '#4B4C4C', '#67707A'
CREAM, TEAL, DTEAL = '#E3D8BC', '#3B7F80', '#1F4B50'

def press(bm, n, r, depth, seed=1, lip=.25, keep=None):
    """Thumb presses: shallow bowls with a slightly raised lip, pushed into the real geometry (they show at shot distance)."""
    rnd = random.Random(seed); bm.normal_update(); vs = [v for v in bm.verts if keep is None or keep(v.co)]
    for c, nn in [(v.co.copy(), v.normal.copy()) for v in rnd.sample(vs, min(n, len(vs)))]:
        R = r * rnd.uniform(.7, 1.25)
        for v in bm.verts:
            d = (v.co - c).length / R
            if d < 1.5 and v.normal.dot(nn) > .2: v.co -= nn * depth * ((math.cos(min(1, d) * math.pi) + 1) / 2 - lip * math.exp(-((d - 1.1) / .18) ** 2))

def dense(prof, step):
    out = [prof[0]]
    for a, b in zip(prof, prof[1:]):
        n = max(1, int(math.hypot(b[0] - a[0], b[1] - a[1]) / step))
        out += [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(1, n + 1)]
    return out

def turned(k, name, prof, mat, parent, loc=(0, 0, 0), segs=96, sy=1.0, shape=None, presses=0, pr=.03, pd=.004, amp=.002, freq=8, seed=0, cap=True):
    """Lathe round z with a dense grid; shape(x, y, z, angle) -> new point adds folds and creases."""
    bm = bmesh.new(); rings = []
    for r, h in prof:
        loop = []
        for i in range(segs):
            a = 2 * math.pi * i / segs - math.pi / 2; p = (r * math.cos(a), r * math.sin(a) * sy, h)
            loop.append(bm.verts.new(shape(*p, a + math.pi / 2) if shape else p))
        rings.append(loop)
    for A, B in zip(rings, rings[1:]):
        for i in range(segs): bm.faces.new((A[i], A[(i + 1) % segs], B[(i + 1) % segs], B[i]))
    if cap:
        for loop, r in ((rings[0], prof[0][0]), (rings[-1], prof[-1][0])):
            if r > 1e-6: bm.faces.new(loop)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    lump(bm, amp, freq, seed)
    if presses: press(bm, presses, pr, pd, seed + 11)
    return k.finish(name, bm, mat, loc, parent, 0, uv=False)

def clump(k, name, parts, mat, parent=None, loc=(0, 0, 0), voxel=.004, smooth=6, amp=0, freq=30, seed=0, rot=None):
    """Lumps of clay pressed into ONE piece: parts = [(centre, (rx, ry, rz)[, 'box'])], fused by a voxel remesh, so there are no joints."""
    bm = bmesh.new()
    for p in parts:
        c, s = p[0], p[1]; b2 = bmesh.new()
        if len(p) > 2: bmesh.ops.create_cube(b2, size=2.0); bmesh.ops.bevel(b2, geom=list(b2.edges), offset=.35, segments=3, profile=.5, affect='EDGES')
        else: bmesh.ops.create_icosphere(b2, subdivisions=3, radius=1)
        m = {v: bm.verts.new((v.co.x * s[0] + c[0], v.co.y * s[1] + c[1], v.co.z * s[2] + c[2])) for v in b2.verts}
        for f in b2.faces: bm.faces.new([m[v] for v in f.verts])
        b2.free()
    if amp: lump(bm, amp, freq, seed)
    ob = k.finish(name, bm, mat, loc, parent, 0, uv=False, rot=rot); ob.modifiers.clear()
    r = ob.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = voxel; r.use_smooth_shade = True
    if smooth: s = ob.modifiers.new('s', 'SMOOTH'); s.iterations = smooth; s.factor = .5
    return ob

def sheet_on(k, name, rows, mat, parent, body, off=.004, thick=.012, nu=10, sy=.8, loc=(0, 0, 0), amp=.0012, seed=0):
    """A flat piece of clay laid on the coat: rows = [(z, x0, x1)], body(z) = coat radius there."""
    bm = bmesh.new(); g = []
    rows = [tuple(a + (b - a) * i / 4 for a, b in zip(p, q)) for p, q in zip(rows, rows[1:]) for i in range(4)] + [rows[-1]]
    for z, x0, x1 in rows:
        r = body(z) + off; g.append([bm.verts.new((x, -sy * math.sqrt(max(1e-6, r * r - x * x)), z)) for x in [x0 + (x1 - x0) * i / nu for i in range(nu + 1)]])
    for A, B in zip(g, g[1:]):
        for i in range(nu): bm.faces.new((A[i], A[i + 1], B[i + 1], B[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if sum(f.normal.y for f in bm.faces) > 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    bmesh.ops.solidify(bm, geom=list(bm.faces), thickness=thick)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); lump(bm, amp, 14, seed)
    ob = k.finish(name, bm, mat, loc, parent, 0, uv=False); ob.modifiers.clear()
    b = ob.modifiers.new('b', 'BEVEL'); b.width = thick * .42; b.segments = 3; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(50); return ob

def interp(tab, z):
    for (z0, r0), (z1, r1) in zip(tab, tab[1:]):
        if z <= z1: t = max(0, (z - z0) / (z1 - z0)); t = t * t * (3 - 2 * t); return r0 + (r1 - r0) * t
    return tab[-1][1]

SOLE = [((0, -.045, 0), (.040, .062, 1)), ((0, -.078, 0), (.034, .036, 1)), ((0, .056, 0), (.030, .032, 1))]      # ball, toe, heel (shoe points to -y)

def squint(k):
    c = k.new_collection('squint2')
    M = lambda n, col, r=.82: k.flat('clay_' + n, col, r)
    coat, lapel, belt, brass, handle, glove = M('coat', COAT), M('lapel', LAPEL), M('belt', BELT), M('brass', BRASS, .55), M('handle', HANDLE, .6), M('glove', GLOVE)
    boot, trouser = M('boot', BOOT, .6), M('trouser', TROUSER)
    root = k.empty('Root'); hip = .30; torso = k.empty('Torso', (0, 0, hip), root); S = .78
    body = [(.02, .082), (.06, .080), (.13, .092), (.20, .107), (.26, .106), (.30, .088), (.325, .060), (.345, .040)]
    R = lambda z: interp(body, z)
    def crease(x, y, z, a):        # soft diagonal pulls from the belt up to the shoulders
        f = 1 + .030 * math.sin(3 * a + z * 26) * max(0, 1 - abs(z - .12) / .11) + .020 * math.sin(7 * a - z * 40) * max(0, 1 - abs(z - .08) / .06)
        return (x * f, y * f, z)
    turned(k, 'TorsoMesh', dense([(1e-7, .0)] + [(R(.02 + i * .0065), .02 + i * .0065) for i in range(51)] + [(1e-7, .35)], .007), coat, torso, sy=S, shape=crease, presses=16, pr=.034, pd=.0045, amp=.0025, freq=11)
    # coat tails: their own pivot at the belt, deep folds that open toward the hem
    skirt = k.empty('Skirt', (0, 0, .062), torso); L = .175
    def fold(x, y, z, a):
        t = min(1, max(0, -z / L)); f = 1 + t * (.075 * math.cos(6 * a + .6) + .035 * math.cos(11 * a + 2.1)); d = math.exp(-((a - 2 * math.pi * round(a / 2 / math.pi)) / .10) ** 2) * t
        return (x * f, y * f * (1 - .05 * d), z - .008 * t * math.cos(6 * a + .6))
    prof = [(.079, .008), (.084, -.005)] + [(.084 + .050 * (i / 22) ** .85, -.005 - (L - .005) * i / 22) for i in range(1, 23)] + [(.130, -L - .006), (.122, -L - .002)] + [(.120 - .05 * i / 10, -L + .15 * i / 10) for i in range(1, 11)]
    turned(k, 'SkirtMesh', prof, coat, skirt, sy=.86, shape=fold, presses=10, pr=.034, pd=.004, amp=.0022, freq=11, seed=3, cap=False)
    rb = lambda z: .086
    turned(k, 'Belt', rounded([(.080, -.017), (.0905, -.015), (.0905, .015), (.080, .017)], .005), belt, torso, (0, 0, .062), sy=S + .03, amp=.0016, freq=16, cap=False)
    rslab(k, 'Buckle', .050, .042, .012, brass, torso, (.004, -.0765, .062), .008, amp=.0012); rslab(k, 'BuckleHole', .024, .018, .006, belt, torso, (.004, -.0835, .062), .004, amp=.0008)
    clump(k, 'BeltTail', [((.040, -.068, .050), (.013, .006, .026)), ((.049, -.066, .024), (.012, .006, .022))], belt, torso, voxel=.003)
    # chest: storm flap edge, broad lapels, two rows of buttons, pocket flaps, shoulder tabs
    sheet_on(k, 'Placket', [(.30, -.012, .004), (.20, -.013, .012), (.075, -.014, .016)], coat, torso, R, .002, .008, sy=S)
    for sx in (-1, 1):
        q = lambda a: [(z, *sorted((sx * x0, sx * x1))) for z, x0, x1 in a]
        sheet_on(k, f'Lapel{sx}', q([(.148, .002, .008), (.185, .004, .040), (.222, .010, .066), (.232, .012, .070), (.236, .013, .050), (.262, .020, .058), (.300, .030, .060), (.318, .036, .052)]), lapel, torso, R, .006, .011, sy=S, seed=sx + 3)
        sheet_on(k, f'PocketTop{sx}', q([(-.030, .040, .088), (-.050, .038, .092), (-.062, .044, .086)]), lapel, skirt, lambda z: .098 - z * .28, .006, .010, sy=.86, seed=sx)
        clump(k, f'Tab{sx}', [((sx * .062, -.008, .317), (.026, .020, .008)), ((sx * .088, -.008, .305), (.020, .019, .008))], lapel, torso, voxel=.003)
        blob(k, f'TabButton{sx}', .008, brass, torso, (sx * .070, -.018, .326), (1, 1, .6), amp=.0006)
        for i, z in enumerate((.128, .096)): blob(k, f'Button{sx}{i}', .0115, brass, torso, (sx * .036 + .002, -S * R(z) * .945 - .004, z), (1, .5, 1), amp=.0008, seed=i)
        blob(k, f'ButtonLow{sx}', .0115, brass, skirt, (sx * .030, -.094, -.055), (1, .5, 1), amp=.0008)
    lathe(k, 'Collar', [(.052, .285), (.060, .315), (.076, .350), (.092, .388), (.098, .408)], lapel, torso, sy=.90, a0=40, a1=320, thick=.013, amp=.0022, freq=12, seed=2, segs=72)
    # the handle runs down INTO the coat: that is the whole idea of him
    turned(k, 'NeckLow', dense([(1e-7, .235), (.024, .240), (.025, .30), (.026, .42), (1e-7, .43)], .01), handle, torso, segs=40, amp=.0012, freq=16)
    for side, sx in (('Left', 1), ('Right', -1)):
        leg = k.empty(side + 'Leg', (sx * .052, 0, 0), torso)          # under Torso like every engine rig: the foot planting expects it
        turned(k, side + 'LegMesh', dense([(1e-7, -.27), (.024, -.27), (.030, 0), (1e-7, 0)], .02), trouser, leg, segs=24, amp=.0008)
        clump(k, side + 'Shoe', [((0, -.045, .024), (.036, .056, .026)), ((0, -.078, .022), (.033, .036, .024)), ((0, .004, .030), (.030, .050, .032)), ((0, .040, .034), (.029, .034, .036)), ((0, .030, .066), (.027, .028, .030)), ((0, .052, .010), (.028, .026, .011), 'box')], boot, leg, (0, 0, -hip + .004), voxel=.0036, smooth=5, amp=.0016, seed=sx)
        shoe = k.col.objects[side + 'Shoe'] if side + 'Shoe' in k.col.objects else next(o for o in k.col.objects if o.name.startswith(side + 'Shoe'))
        clump(k, side + 'Sole', [(p, (s[0] + .003, s[1] + .003, .0075)) for p, s in SOLE] + [((0, .005, 0), (.022, .040, .0065)), ((sx * .030, -.05, .003), (.012, .022, .010)), ((0, -.108, .003), (.018, .010, .009))], k.flat('jam', '#A80F24', .2), None, (0, 0, .001), voxel=.0030, smooth=4, amp=.002, seed=sx + 9).parent = shoe
        arm = k.empty(side + 'Arm', (sx * .100, .002, .283), torso)
        turned(k, side + 'ArmMesh', dense([(1e-7, -.25), (.026, -.25), (.034, 0), (1e-7, 0)], .02), coat, arm, segs=24, amp=.0008)
        s = -sx      # thumb toward the body's front, fingers curled: one fused piece
        clump(k, side + 'Hand', [((0, -.002, -.022), (.030, .026, .032)), ((sx * .014, -.010, -.050), (.0115, .013, .026)), ((0, -.012, -.054), (.0115, .013, .027)), ((-sx * .014, -.010, -.050), (.0110, .013, .024)), ((-sx * .022, -.024, -.022), (.0115, .018, .013)), ((0, 0, .008), (.020, .019, .016))], glove, arm, (0, 0, -.272), voxel=.0036, smooth=4, amp=.0012, seed=sx + 5)
        turned(k, side + 'Cuff', rounded([(.024, -.016), (.040, -.014), (.041, .012), (.024, .014)], .006), lapel, None, segs=48, amp=.0014, freq=18, cap=False).parent = next(o for o in k.col.objects if o.name == side + 'Hand')
        next(o for o in k.col.objects if o.name == side + 'Cuff').location = (0, 0, .026)
    # head: handle, two brass rings, a hand-rolled rim that is not quite round, glass front and back, one eye
    head = k.empty('Head', (0, 0, .40), torso); Lz = .385
    turned(k, 'NeckHigh', dense([(1e-7, -.03), (.0258, -.028), (.0262, .02), (.0285, .10), (.031, .150), (1e-7, .165)], .01), handle, head, segs=40, amp=.0014, freq=16, presses=3, pr=.022, pd=.003)
    for nm, z, r in (('RingLow', .012, .034), ('Ferrule', .148, .044)):
        h = .010 if nm == 'RingLow' else .021
        turned(k, nm, rounded([(.022, z - h), (r * .93, z - h), (r, z), (r * .90, z + h), (.022, z + h)], .007), brass, head, segs=48, amp=.0014, freq=20, cap=False)
    lens = k.empty('Lens', (0, 0, Lz), head)
    rim = [(.1985 + .0255 * math.cos(a) * (1 if math.cos(a) > 0 else .72), .037 * math.sin(a)) for a in [math.radians(i * 10) for i in range(37)]]
    ob = lathe(k, 'HeadMesh', rim, brass, lens, axis='y', segs=160, amp=.0040, freq=7.5, ring=True, seed=4)
    import bpy; bm = bmesh.new(); bm.from_mesh(ob.data); press(bm, 16, .032, .0055, 5); bm.to_mesh(ob.data); bm.free()
    gl = k.glass('lens_glass', '#EAF6F4', .10)
    lathe(k, 'GlassBack', [(1e-7, -.050), (.05, -.0475), (.10, -.040), (.14, -.029), (.170, -.015), (.186, -.003)], gl, lens, axis='y', segs=96, amp=0)
    lathe(k, 'GlassFront', [(1e-7, .100), (.05, .0955), (.10, .080), (.14, .056), (.170, .030), (.186, .010)], gl, lens, axis='y', segs=96, amp=0)
    lathe(k, 'GlassMilk', [(1e-7, -.024), (.05, -.024), (.10, -.022), (.15, -.019), (.184, -.016)], gl, lens, axis='y', segs=96, amp=0)
    eye(k, lens, 'Eye', .080, (0, .010, .022), .46, '#4F8286', .040, .0200)
    return c

def props(k):
    c = k.new_collection('squint2_props'); M = lambda n, col, r=.85: k.flat('clay_' + n, col, r); rnd = random.Random(4)
    jam = k.flat('jam', '#A80F24', .2); cream, teal, dteal, wood = M('cream', CREAM), M('teal', TEAL), M('dteal', DTEAL), M('wood', '#A08C55')
    sc = .46
    # ---- one shoe print, left and right: ball + toe, a gap, the heel; thick wet edge, a few seeds and stray drips
    for side, sx in (('L', 1), ('R', -1)):
        e = k.empty('Print' + side); q = lambda p, s, h: ((p[0] * sc * 1.10 * 1, p[1] * sc * 1.10, 0), (s[0] * sc * 1.12, s[1] * sc * 1.12, h))
        parts = [q((sx * .003, -.040, 0), (.040, .046, 1), .0024), q((-sx * .002, -.080, 0), (.034, .040, 1), .0026), q((sx * .007, -.004, 0), (.024, .026, 1), .0020), q((0, .062, 0), (.031, .030, 1), .0028)]
        for a, h in ((.5, 0), (1.4, 0), (2.6, 1), (3.5, 0), (4.4, 0), (5.3, 1), (5.9, 0)):      # a few places where the jam was squeezed out past the edge
            cy, rx, ry = (.062, .031, .030) if h else (-.058, .038, .060); r = rnd.uniform(.0040, .0070)
            parts.append(((math.cos(a) * rx * sc * 1.04, (cy + math.sin(a) * ry) * sc * 1.04, 0), (r, r * rnd.uniform(.8, 1.4), .0030)))
        parts += [((sx * .024, -.020, 0), (.0042, .0034, .0024)), ((-sx * .006, .046, 0), (.0034, .004, .0022))]
        clump(k, 'PrintJam' + side, parts, jam, e, voxel=.0011, smooth=5, amp=.0010, freq=110, seed=sx)
        for i in range(9): a, r = rnd.uniform(0, 6.28), rnd.uniform(.2, .8); heel = i > 6; blob(k, f'PrintSeed{side}{i}', .00135, M('seed', '#C8AE58', .5), e, (math.cos(a) * r * .040 * sc, ((.058 if heel else -.055) + math.sin(a) * r * (.028 if heel else .055)) * sc, .0024), (.8, 1.4, .7), amp=0, sub=2)
    # ---- squashed jam toast with his print trodden into it
    t = k.empty('Toast'); crust, bread = M('crust', '#A8894A'), M('bread', '#E8D6A2')
    clump(k, 'ToastCrust', [((0, .004, .008), (.058, .052, .0085), 'box'), ((-.028, .050, .008), (.034, .022, .0085)), ((.028, .050, .008), (.034, .022, .0085))], crust, t, voxel=.0022, smooth=5, amp=.003, freq=40)
    clump(k, 'ToastBread', [((0, .004, .012), (.051, .045, .0070), 'box'), ((-.026, .046, .012), (.027, .017, .0070)), ((.026, .046, .012), (.027, .017, .0070))], bread, t, voxel=.0020, smooth=5, amp=.003, freq=60, seed=2)
    J = [((0, .006, .019), (.044, .040, .0048)), ((.026, .036, .019), (.022, .018, .0045)), ((-.030, -.014, .019), (.022, .024, .0050)), ((-.054, -.026, .013), (.018, .016, .0075)), ((-.070, -.034, .004), (.022, .015, .0042)), ((.040, -.046, .010), (.018, .012, .010)), ((.046, -.060, .003), (.020, .014, .0036)), ((-.016, -.058, .006), (.024, .014, .007)), ((-.092, -.046, .002), (.010, .007, .0026)), ((.076, -.066, .002), (.007, .006, .0022)), ((.062, .012, .008), (.012, .020, .008)), ((.074, .020, .002), (.015, .017, .0030))]
    clump(k, 'ToastJam', J, jam, t, voxel=.0018, smooth=4, amp=.0022, freq=60, seed=5)
    for i in range(16): a, r = rnd.uniform(0, 6.28), rnd.uniform(.1, .95); blob(k, f'ToastSeed{i}', .0016, M('seed', '#C8AE58', .5), t, (math.cos(a) * r * .040, .006 + math.sin(a) * r * .036, .0236), (.8, 1.4, .7), amp=0, sub=2)
    # ---- the clue
    clump(k, 'CrumbMesh', [((0, 0, .0062), (.0100, .0078, .0064)), ((.0065, .003, .0075), (.0058, .0062, .0056)), ((-.0070, -.002, .0050), (.0060, .0056, .0050)), ((.001, -.004, .0105), (.0048, .0044, .0040))], M('crumb', '#DDBC78', .95), k.empty('Crumb'), voxel=.0009, smooth=3, amp=.0016, freq=190, seed=9)
    # ---- stool, popcorn bowl, bucket, mop, pendant lamp
    for n, col in (('Stool', teal), ('Stool2', cream)):
        s = k.empty(n)
        lathe(k, n + 'Seat', rounded([(1e-7, .462), (.142, .462), (.156, .476), (.156, .492), (.140, .508), (1e-7, .502)], .010), col if n == 'Stool2' else cream, s, amp=.003, freq=9)
        for i in range(4):
            a = math.radians(45 + 90 * i); x, y = math.cos(a), math.sin(a)
            ob = turned(k, f'{n}Leg{i}', dense([(1e-7, 0), (.016, .003), (.018, .02), (.020, .47), (1e-7, .47)], .03), teal if n == 'Stool' else wood, s, segs=20, amp=.0012, freq=14, seed=i)
            for v in ob.data.vertices: f = 1 - v.co.z / .47; v.co.x += x * (.098 + .055 * f); v.co.y += y * (.098 + .055 * f)
        lathe(k, n + 'Ring', [(.171 + .0095 * math.cos(b), .165 + .0095 * math.sin(b)) for b in [math.radians(i * 30) for i in range(13)]], teal if n == 'Stool' else wood, s, amp=.0012, ring=True, segs=72)
    b = k.empty('PopBowl')
    lathe(k, 'BowlMesh', rounded([(1e-7, 0), (.052, 0), (.060, .008), (.098, .060), (.108, .092), (.102, .096), (.092, .064), (.052, .014), (1e-7, .012)], .006), M('bowl', '#EDE2C6'), b, amp=.002, freq=14)
    lathe(k, 'BowlBand', rounded([(.088, .042), (.0975, .048), (.103, .066), (.098, .068)], .003), teal, b, amp=.0008, ring=True)
    pops = []
    for i in range(46):
        a, r = rnd.uniform(0, 6.28), .092 * math.sqrt(rnd.random()); z = .086 + .040 * (1 - (r / .092) ** 2) + rnd.uniform(-.006, .008); q = Vector((math.cos(a) * r, math.sin(a) * r, z))
        for j in range(4): d = Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1))).normalized() * .0085; s = rnd.uniform(.0072, .0105); pops.append((tuple(q + d), (s, s, s)))
    clump(k, 'Popcorn', pops, M('popcorn', '#F1E6C0', .9), b, voxel=.0026, smooth=2)
    u = k.empty('Bucket')
    lathe(k, 'BucketMesh', rounded([(1e-7, 0), (.088, 0), (.094, .010), (.118, .205), (.126, .210), (.126, .222), (.112, .222), (.090, .020), (1e-7, .018)], .005), M('bucket', '#5E93A0'), u, amp=.0024, freq=10)
    lathe(k, 'BucketWater', [(1e-7, .165), (.108, .165)], k.flat('water', '#9FC4C4', .08), u, amp=0)
    m = k.empty('Mop'); turned(k, 'MopPole', dense([(1e-7, .05), (.0115, .05), (.0115, 1.12), (.013, 1.14), (1e-7, 1.15)], .05), M('pole', '#CDBB87'), m, segs=20, amp=.0014, freq=9)
    clump(k, 'MopHead', [((math.cos(i * 6.283 / 11) * .045, math.sin(i * 6.283 / 11) * .034, .045), (.016, .015, .055)) for i in range(11)] + [((0, 0, .085), (.040, .030, .026))], M('mop', '#D5D3C2', .95), m, voxel=.0045, smooth=3, amp=.003, freq=30)
    lamp = k.empty('Pendant')
    lathe(k, 'LampShade', dense(rounded([(.150, .0), (.146, .040), (.118, .086), (.066, .118), (.022, .130), (.018, .158), (1e-7, .160)], .010), .012), teal, lamp, amp=.0030, freq=10, ring=True)
    lathe(k, 'LampInner', rounded([(.1475, .001), (.143, .040), (.114, .083), (.062, .113), (1e-7, .118)], .008), k.flat('lampinner', '#FFDFA6', .9, emit=1.0), lamp, amp=0, ring=True)
    lathe(k, 'LampTrim', [(.1500 + .0045 * math.cos(a), .0055 * math.sin(a)) for a in [math.radians(i * 45) for i in range(9)]], cream, lamp, amp=.0006, ring=True)
    k.ball('LampBulb', .036, (0, 0, .034), k.flat('lampbulb', '#FFF0CF', .4, emit=3), lamp); k.cyl('LampCord', .0040, 1.4, (0, 0, .855), M('cord', '#2A3136'), lamp, segs=10)
    return c

def kitchen(k):
    """Everything in metres, stage axes through k.sbox (x right, y up, z to the viewer).  Back wall at z = -2.1, camera looks along -z from Squint's height."""
    c = k.new_collection('squint_kitchen'); f = lambda n, col, r=.85: k.flat('clay_' + n, col, r); B = -2.10
    wall, cab, trim, top, wood = f('kwall', '#397476'), f('kcab', '#D9CCA8'), f('ktrim', '#E6DBBE'), f('ktop', '#2F5C62', .5), f('kwood', '#9A8650')
    k.sbox('Floor', (0, -.02, 0), (9, .04, 9), k.flat('kfloor', '#E2DDCF', .25), bevel=0)
    dx, dw, dh = -.98, .84, 1.95
    for n, x0, x1, y0, y1 in (('L', -4, dx - dw / 2, 0, 2.8), ('T', dx - dw / 2, dx + dw / 2, dh, 2.8)): k.sbox('Wall_Back' + n, ((x0 + x1) / 2, (y0 + y1) / 2, B - .06), (x1 - x0, y1 - y0, .12), wall, bevel=0)
    wx0, wx1, wy0, wy1 = .22, 1.22, .98, 1.78
    for n, x0, x1, y0, y1 in (('M', dx + dw / 2, wx0, 0, 2.8), ('R', wx1, 4, 0, 2.8), ('U', wx0, wx1, wy1, 2.8), ('D', wx0, wx1, 0, wy0)): k.sbox('Wall_Back' + n, ((x0 + x1) / 2, (y0 + y1) / 2, B - .06), (x1 - x0, y1 - y0, .12), wall, bevel=0)
    for sx in (-1, 1): k.sbox(f'Wall_Side{sx}', (sx * 2.6, 1.4, 0), (.12, 2.8, 6), wall, bevel=0)
    # doorway on the left: cream frame, a dim blue hall behind it with a small lamp on a console
    for n, x, y, w, h in (('L', dx - dw / 2 - .045, dh / 2, .10, dh), ('R', dx + dw / 2 + .045, dh / 2, .10, dh), ('T', dx, dh + .05, dw + .20, .10)): k.sbox('DoorFrame' + n, (x, y, B + .02), (w, h, .10), trim, bevel=.014)
    hall = f('khall', '#2E5964'); k.sbox('HallBack', (dx, 1.3, B - 1.5), (3.4, 2.8, .05), hall, bevel=0); k.sbox('HallSide', (dx - .95, 1.3, B - .8), (.05, 2.8, 1.6), hall, bevel=0)
    k.sbox('HallBase', (dx, .07, B - 1.46), (3.4, .14, .04), trim, bevel=.01)
    k.sbox('HallTable', (dx + .10, .46, B - 1.2), (.52, .035, .30), wood, bevel=.01)
    for sx in (-1, 1): k.sbox(f'HallLeg{sx}', (dx + .10 + sx * .22, .225, B - 1.15), (.035, .45, .035), wood, bevel=.008)
    lathe(k, 'HallLampFoot', rounded([(1e-7, 0), (.045, 0), (.050, .012), (.022, .040), (.030, .085), (.012, .12), (.012, .16), (1e-7, .16)], .008), f('kbrass', '#B59F48'), None, k.P(dx + .06, .478, B - 1.2), amp=.001)
    lathe(k, 'HallLampShade', rounded([(.098, .13), (.060, .27), (1e-7, .272)], .004), k.flat('halllamp', '#FFD694', .9, emit=1.0), None, k.P(dx + .06, .478, B - 1.2), amp=.001)
    # counter run: teal top, cream doors with a pressed-in panel, brass knobs, kick board; it starts right of the door
    x0, x1, H, D = -.34, 2.5, .80, .56; zf = B + D
    k.sbox('CounterBody', ((x0 + x1) / 2, .44, B + D / 2 - .01), (x1 - x0, .72, D - .02), cab, bevel=.012); k.sbox('CounterKick', ((x0 + x1) / 2, .045, B + D / 2 - .05), (x1 - x0 - .02, .09, D - .06), f('kkick', '#24474C'), bevel=0)
    k.sbox('CounterTop', ((x0 + x1) / 2, H + .015, B + D / 2 + .01), (x1 - x0 + .05, .045, D + .05), top, bevel=.016)
    for i in range(6):
        x = x0 + .04 + .235 + i * .47; k.sbox(f'CabDoor{i}', (x, .42, zf + .004), (.44, .60, .026), cab, bevel=.012); k.sbox(f'CabPanel{i}', (x, .42, zf + .016), (.32, .47, .012), f('kpanel', '#C9BD98'), bevel=.006)
        k.ball(f'CabKnob{i}', .017, k.P(x + (.175 if i % 2 else -.175), .60, zf + .035), f('kbrass', '#B59F48'))
    tile = f('ktile', '#CFCDB6', .4)
    for i in range(17):
        for j in range(1):
            k.sbox(f'Tile{i}_{j}', (x0 + .09 + i * .165, .845 + .075 + j * .16, B + .006), (.155, .118, .016), tile, bevel=.006)
    # window over the counter: dusk outside
    k.sbox('KitchenWin_Sky', ((wx0 + wx1) / 2, (wy0 + wy1) / 2, B - .10), (wx1 - wx0, wy1 - wy0, .01), k.flat('nightsky', '#000000', 1, emit=1.0), bevel=0)
    xm, ym = (wx0 + wx1) / 2, (wy0 + wy1) / 2
    for n, x, y, w, h in (('L', wx0, ym, .07, wy1 - wy0 + .07), ('R', wx1, ym, .07, wy1 - wy0 + .07), ('T', xm, wy1, wx1 - wx0 + .07, .07), ('B', xm, wy0, wx1 - wx0 + .14, .06), ('V', xm, ym, .035, wy1 - wy0), ('H', xm, ym, wx1 - wx0, .035)): k.sbox('WinFrame' + n, (x, y, B + (.02 if n in 'LRTB' else -.02)), (w, h, .09 if n in 'LRTB' else .03), trim, bevel=.010)
    k.sbox('Skirting', (dx - dw / 2 - 1.3, .07, B + .02), (2.4, .14, .04), trim, bevel=.01)
    # clutter with a readable outline: bread bin, jar of spoons, kettle, plant (teal, cream, brass only)
    lathe(k, 'Crock', rounded([(1e-7, 0), (.050, 0), (.056, .012), (.056, .115), (.048, .118), (.046, .02), (1e-7, .018)], .006), f('kteal', '#4F9290'), None, k.P(-.14, .838, B + .22), amp=.002)
    for i, (x, r) in enumerate(((-.03, -8), (.01, 3), (.03, 12))): lathe(k, f'CrockSpoon{i}', [(1e-7, 0), (.006, .01), (.006, .17), (.018, .19), (.021, .215), (.012, .24), (1e-7, .243)], wood, None, k.P(-.14 + x, .85, B + .22 + .01 * i), amp=.0006, segs=20).rotation_euler = (0, math.radians(r), 0)
    lathe(k, 'Kettle', rounded([(1e-7, 0), (.090, 0), (.098, .015), (.082, .105), (.050, .140), (.018, .146), (.016, .165), (1e-7, .167)], .008), f('kcream', '#E3D8BC', .5), None, k.P(.98, .838, B + .28), amp=.002)
    # the table, in the middle: heavy top, turned legs, cream runner
    tx, tz, th = .10, -1.18, .66; twood = f('ktable', '#8F7F4E', .7)
    k.sbox('TableTop', (tx, th - .025, tz), (1.05, .050, .62), twood, bevel=.018); k.sbox('TableApron', (tx, th - .09, tz), (.92, .085, .50), f('ktrimt', '#2F6468'), bevel=.012)
    for i, (sx, sz) in enumerate(((-1, -1), (1, -1), (-1, 1), (1, 1))): lathe(k, f'TableLeg{i}', dense(rounded([(1e-7, 0), (.020, 0), (.026, .03), (.021, .07), (.034, .20), (.036, .42), (.026, .47), (.038, .50), (.038, .60), (1e-7, .60)], .01), .02), f('ktrimt', '#2F6468'), None, k.P(tx + sx * .43, 0, tz + sz * .21), amp=.002, freq=10, segs=32)
    lathe(k, 'TableMug', rounded([(1e-7, 0), (.036, 0), (.042, .010), (.043, .085), (.038, .086), (.036, .014), (1e-7, .012)], .005), f('kcream', '#E3D8BC'), None, k.P(tx - .24, th, tz + .08), amp=.001)
    return c

def build(k):
    c = squint(k); k.export(c, 'char_squint2.glb')
    for o in list(c.all_objects):
        o.name = f'sq_{o.name}'
        if o.data: o.data.name = f'sq_{o.data.name}'
    p = props(k); k.export(p, 'prop_squint2.glb')
    return [(kitchen(k), 'set_squint_kitchen.glb')]
