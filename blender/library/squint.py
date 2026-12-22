# INSPECTOR SQUINT (new show, look test 2026-12-22): two clay characters and the table they stand on.
#   lib/char_squint.glb   walking magnifying glass.  Root > Torso (coat, arms) > Head (handle, amber rim, lens, eye); legs hang from Root,
#                         so a deep bow does not swing the feet.  0.54 m tall at scale 1.
#   lib/char_memo.glb     walking sticky note.  The note IS the torso; Head is the anchor of the small face in its top half.  0.40 m tall.
#   lib/prop_squint.glb   Table, Lamp, Spoon (JamHeap / JamDrip), Jar, Crumb, Plate, JamDrop0-2 (jam on the table)
# Limb names match the bendy rig in web/src/engine/rig.js ({ bend: true }).  Lids, brows and mouths are soft shapes rebuilt every
# frame in web/src/squint-cast.js; the matte clay surface (web/src/engine/clay.js) goes on every material whose name starts with "clay_".
# RULE OF THE SHOW: only the evidence is red.  The one red material here is "jam".
import math, bmesh
from mathutils import Vector, noise

AMBER, NAVY, HANDLE = '#F1B935', '#273556', '#A5802F'
PALE, SCLERA, GLOVE = '#EAF2E6', '#F6F8EE', '#EBDDBE'
NOTE, NOTE_LIMB, INK = '#FFF0B2', '#D9AF3C', '#26303F'

def lump(bm, amp, freq=22.0, seed=0.0):
    """Hand-rolled look: push every vertex a little along its normal with smooth noise (metres)."""
    bm.normal_update(); o = Vector((seed * 7.1, seed * 3.3, seed * 1.7))
    for v, d in [(v, noise.noise(v.co * freq + o) * amp) for v in bm.verts]: v.co += v.normal * d

def lathe(k, name, prof, mat, parent=None, loc=(0, 0, 0), segs=56, sy=1.0, axis='z', a0=0.0, a1=360.0, amp=0.0008, freq=22.0, seed=0.0, thick=0.0, ring=False):
    """Turned shape: prof = [(radius, height), ...].  axis 'y' turns it round the stage z axis (height = toward the viewer).
    a0..a1 < 360 makes an open collar, measured from the front; `thick` gives an open shape a wall."""
    bm = bmesh.new(); full = abs(a1 - a0) >= 359.9; n = segs if full else segs + 1; rings = []
    for r, h in prof:
        loop = []
        for i in range(n):
            a = math.radians(a0 + (a1 - a0) * i / segs) - math.pi / 2
            p = (r * math.cos(a), r * math.sin(a) * sy, h)
            loop.append(bm.verts.new(p if axis == 'z' else (p[0], -h, p[1])))
        rings.append(loop)
    for A, B in zip(rings, rings[1:]):
        for i in range(n if full else n - 1): bm.faces.new((A[i], A[(i + 1) % n], B[(i + 1) % n], B[i]))
    if full and thick == 0 and not ring:                            # ring=True: a closed profile (rim, trim, ear), no end caps
        for loop, r in ((rings[0], prof[0][0]), (rings[-1], prof[-1][0])):
            if r > 1e-6: bm.faces.new(loop)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    if thick: bmesh.ops.solidify(bm, geom=list(bm.faces), thickness=thick)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if amp: lump(bm, amp, freq, seed)
    return k.finish(name, bm, mat, loc, parent, 0, uv=False)

def rounded(prof_pts, r=0.004, n=4):
    """Round the inner corners of a lathe profile."""
    out = [prof_pts[0]]
    for p, c, q in zip(prof_pts, prof_pts[1:], prof_pts[2:]):
        P, C, Q = Vector(p), Vector(c), Vector(q); a, b = P - C, Q - C; ra, rb = min(r, a.length * .45), min(r, b.length * .45)
        s, e = C + a.normalized() * ra, C + b.normalized() * rb
        for i in range(n + 1): t = i / n; out.append(tuple((1 - t) ** 2 * s + 2 * t * (1 - t) * C + t * t * e))
    return out + [prof_pts[-1]]

def blob(k, name, r, mat, parent=None, loc=(0, 0, 0), scale=(1, 1, 1), amp=0.001, freq=30.0, seed=0.0, rot=None, sub=4):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r)
    for v in bm.verts: v.co = Vector((v.co.x * scale[0], v.co.y * scale[1], v.co.z * scale[2]))
    if amp: lump(bm, amp, freq, seed)
    return k.finish(name, bm, mat, loc, parent, 0, uv=False, rot=rot)

def limb(k, name, r0, r1, length, mat, parent, seed=0.0, loc=(0, 0, 0)):
    """Upright tapered roll, centred on its own origin (the bendy rig cuts it at the middle)."""
    h = length / 2; p = [(1e-7, -h - r1 * .8), (r1 * .7, -h - r1 * .5), (r1, -h)] + [(r1 + (r0 - r1) * i / 8, -h + length * i / 8) for i in range(1, 9)] + [(r0 * .7, h + r0 * .5), (1e-7, h + r0 * .8)]
    return lathe(k, name, p, mat, parent, loc, segs=20, amp=0.0004, freq=40, seed=seed)

def rslab(k, name, w, h, d, mat, parent=None, loc=(0, 0, 0), bevel=0.004, rot=None, amp=0.0006, seed=0.0, cuts=6):
    """Rounded, slightly uneven block (blender axes: w = x, d = y, h = z)."""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts: v.co = Vector((v.co.x * w, v.co.y * d, v.co.z * h))
    bmesh.ops.bevel(bm, geom=list(bm.edges) + list(bm.verts), offset=min(bevel, min(w, h, d) * .48), segments=5, profile=0.5, affect='EDGES')
    if cuts: bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if e.calc_length() > max(w, h) / 3], cuts=cuts, use_grid_fill=True)
    if amp: lump(bm, amp, 18, seed)
    return k.finish(name, bm, mat, loc, parent, 0, uv=False, rot=rot)

def eye(k, parent, pre, r, loc, squash, iris, iris_r, pupil_r):
    """Eyeball flattened by its pivot; <pre>Spin turns the gaze.  Iris and pupil are caps on the ball, so they stay round and wet."""
    piv = k.empty(pre + 'Pivot', loc, parent); piv.scale = (1, squash, 1)
    k.ball(pre + 'Ball', r, (0, 0, 0), k.flat('eye_white', SCLERA, 0.32), piv, segs=(56, 36))
    spin = k.empty(pre + 'Spin', (0, 0, 0), piv)
    def cap(nm, ang, rr, mat, dish=0.0):
        A = math.radians(ang); prof = [(rr * math.sin(A * i / 14), rr * math.cos(A * i / 14) - dish * (1 - i / 14) ** 2) for i in range(15)]
        prof.append((rr * math.sin(A) * .985, rr * math.cos(A) - 0.03 * r)); prof[0] = (1e-7, prof[0][1])
        return lathe(k, nm, prof[::-1], mat, spin, axis='y', segs=56, amp=0)
    if iris: cap(pre + 'Iris', math.degrees(math.asin(iris_r / r)), r * 1.012, k.flat('eye_iris', iris, 0.35))
    cap(pre + 'Pupil', math.degrees(math.asin(pupil_r / r)), r * 1.03, k.flat('eye_pupil', '#0E1318', 0.25))
    return piv

def squint(k):
    c = k.new_collection('squint')
    M = lambda n, col, r=.82: k.flat('clay_' + n, col, r)
    coat, amber, handle, glove, pale, boot = M('coat', NAVY), M('amber', AMBER, .7), M('handle', HANDLE), M('glove', GLOVE), M('pale', PALE), M('boot', '#1B2233')
    lap, brass = M('lapel', '#3A4B72'), M('button', '#D9B45A')
    root = k.empty('Root'); hip = 0.112
    torso = k.empty('Torso', (0, 0, hip), root)
    # short, flared coat: hem, waist, chest, sloping shoulders
    lathe(k, 'TorsoMesh', rounded([(1e-7, -.022), (.066, -.026), (.069, -.014), (.056, .022), (.0455, .052), (.047, .084), (.041, .108), (.024, .121), (1e-7, .124)], .006), coat, torso, sy=.80, amp=.0016, freq=20)
    lathe(k, 'CoatHem', rounded([(.0675, -.027), (.0725, -.024), (.0715, -.013), (.0655, -.012)], .003), lap, torso, sy=.80, amp=.0006)
    lathe(k, 'Belt', rounded([(.045, .041), (.0495, .042), (.0490, .054), (.045, .055)], .002), lap, torso, sy=.80, amp=.0005)
    rslab(k, 'Buckle', .018, .017, .006, brass, torso, (0, -.0395, .0475), .003)
    rslab(k, 'CoatEdge', .0035, .060, .004, lap, torso, (.004, -.0475, .010), .0015, rot=(math.radians(-17), 0, 0))
    for i, (z, y) in enumerate([(.072, -.0385), (.022, -.0455), (-.002, -.0525)]): blob(k, f'Button{i}', .0052, brass, torso, (-.010, y, z), (1, .55, 1), amp=.0003)
    # turned-up collar, open at the front: the detective note in the silhouette
    lathe(k, 'Collar', [(.027, .098), (.034, .112), (.043, .129), (.051, .147)], lap, torso, sy=.86, a0=36, a1=324, thick=.0055, amp=.0006, seed=2)
    for sx in (-1, 1): rslab(k, f'Lapel{sx}', .019, .047, .006, lap, torso, (sx * .0165, -.0350, .092), .003, rot=(math.radians(-8), 0, sx * math.radians(26)), seed=sx + 3)
    lathe(k, 'NeckLow', [(1e-7, .100), (.0125, .101), (.0130, .150), (1e-7, .154)], handle, torso, segs=28, amp=.0005)
    for side, sx in (('Left', 1), ('Right', -1)):
        leg = k.empty(side + 'Leg', (sx * .026, 0, hip), root)
        limb(k, side + 'LegMesh', .0125, .0105, .082, boot, leg, sx, (0, 0, -.045))
        blob(k, side + 'Shoe', .021, boot, leg, (0, -.011, -hip + .0125), (.86, 1.45, .62), seed=sx, amp=.0008)
        arm = k.empty(side + 'Arm', (sx * .0455, 0, .098), torso)
        limb(k, side + 'ArmMesh', .0155, .0125, .098, coat, arm, sx + 4, (sx * .003, 0, -.050))
        blob(k, side + 'Hand', .0175, glove, arm, (sx * .003, -.002, -.118), (.92, .9, 1.1), seed=sx + 5, amp=.0010)
        blob(k, side + 'Thumb', .0075, glove, None, (0, 0, 0)).parent = next(o for o in k.col.objects if o.name == side + 'Hand')
        next(o for o in k.col.objects if o.name == side + 'Thumb').location = (-sx * .008, -.014, .004)
    # the head: ferrule, thick rolled rim, pale lens body with a shallow front, one eye
    head = k.empty('Head', (0, 0, .142), torso); L = .168
    lathe(k, 'NeckHigh', [(1e-7, -.012), (.0128, -.010), (.0140, .030), (.0150, .052), (1e-7, .056)], handle, head, segs=28, amp=.0005)
    lathe(k, 'Ferrule', rounded([(1e-7, .018), (.0205, .018), (.0225, .030), (.0205, .050), (1e-7, .050)], .004), brass, head, segs=32, amp=.0004)
    lens = k.empty('Lens', (0, 0, L), head)
    rim = [(.1125 + .0195 * math.cos(a) * (1 if math.cos(a) > 0 else .72), .0235 * math.sin(a)) for a in [math.radians(i * 15) for i in range(25)]]
    lathe(k, 'HeadMesh', rim, amber, lens, axis='y', segs=96, amp=.0017, freq=17, ring=True)
    lathe(k, 'LensBody', [(1e-7, .0015), (.05, .0008), (.09, -.0005), (.106, -.002), (.106, -.012), (.07, -.017), (1e-7, -.020)], pale, lens, axis='y', segs=72, amp=.0010, freq=14)
    lathe(k, 'LensGlass', [(1e-7, .0455), (.03, .0438), (.06, .0375), (.085, .0275), (.100, .016), (.1045, .009)], k.glass('lens_glass', '#EAF6F4', .10), lens, axis='y', segs=72, amp=0)
    eye(k, lens, 'Eye', .050, (0, -.001, .016), .46, '#1F7F86', .0275, .0145)
    k.empty('MouthLens', (0, -.001, -.066), lens); k.empty('MouthRim', (0, -.0225, -.1130), lens); k.empty('Brow', (0, -.004, .078), lens)
    return c

def memo(k):
    c = k.new_collection('memo')
    M = lambda n, col, r=.85: k.flat('clay_' + n, col, r)
    note, strip, limbm, shoe = M('note', NOTE), M('notestrip', '#F2DD97'), M('notelimb', NOTE_LIMB), M('ink', INK)
    root = k.empty('Root'); hip = .142; W = H = .250; T = .0085
    torso = k.empty('Torso', (0, 0, hip), root); z0 = -.012
    def bend(u, v):                  # u, v in 0..1 from the viewer's bottom left; returns the point in the middle of the paper
        x, z = (u - .5) * W, v * H; y = -.006 * (1 - (2 * u - 1) ** 2) - .012 * (1 - v) ** 2
        d = (u - .73) + (.13 - v)    # curl: the viewer's bottom-right corner lifts and rolls toward the viewer
        if d > 0:
            s = d * W * .707; R = .031; a = min(s / R, 2.6); off = R * math.sin(a) - s; up = R * (1 - math.cos(a))
            x += off * .707; z -= off * .707; y -= up
        return Vector((x, y, z + z0))
    n = 44; bm = bmesh.new(); g = {}
    for i in range(n + 1):
        for j in range(n + 1):
            u, v = i / n, j / n; q = .035                                  # rounded paper corners
            for cu, cv in ((q, q), (1 - q, q), (q, 1 - q), (1 - q, 1 - q)):
                if abs(u - .5) > .5 - q and abs(v - .5) > .5 - q and (u - .5) * (cu - .5) > 0 and (v - .5) * (cv - .5) > 0:
                    dx, dz = u - cu, v - cv; l = math.hypot(dx, dz)
                    m = max(abs(dx), abs(dz));  u, v = (cu + dx / l * m, cv + dz / l * m) if l > 0 else (u, v)
            p, e = bend(u, v), 1e-3; nrm = (bend(u + e, v) - p).cross(bend(u, v + e) - p).normalized()
            edge = min(u, v, 1 - u, 1 - v); t = T / 2 * min(1, .35 + math.sqrt(max(0, edge) / .035) * .65)
            g[i, j, 0] = bm.verts.new(p + nrm * t); g[i, j, 1] = bm.verts.new(p - nrm * t)
    for i in range(n):
        for j in range(n):
            f = bm.faces.new((g[i, j, 0], g[i + 1, j, 0], g[i + 1, j + 1, 0], g[i, j + 1, 0])); f.material_index = 0
            f = bm.faces.new((g[i, j, 1], g[i, j + 1, 1], g[i + 1, j + 1, 1], g[i + 1, j, 1])); f.material_index = 1 if j > n * .80 else 0
    for i in range(n):
        for A, B in (((i, 0), (i + 1, 0)), ((i + 1, n), (i, n)), ((n, i), (n, i + 1)), ((0, i + 1), (0, i))):
            bm.faces.new((g[(*A, 1)], g[(*B, 1)], g[(*B, 0)], g[(*A, 0)]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); lump(bm, .0011, 13)
    k.finish('TorsoMesh', bm, [note, strip], (0, 0, 0), torso, 0, uv=False)
    for side, sx in (('Left', 1), ('Right', -1)):
        leg = k.empty(side + 'Leg', (sx * .042, .000, hip), root)
        limb(k, side + 'LegMesh', .0085, .0080, .120, limbm, leg, sx, (0, 0, -.058))
        blob(k, side + 'Shoe', .021, shoe, leg, (0, -.012, -hip + .0125), (.84, 1.5, .60), seed=sx, amp=.0008)
        arm = k.empty(side + 'Arm', (sx * .121, .004, .112), torso)
        limb(k, side + 'ArmMesh', .0085, .0078, .122, limbm, arm, sx + 4, (sx * .002, 0, -.061))
        blob(k, side + 'Hand', .0170, note, arm, (sx * .002, -.002, -.138), (.95, .85, 1.1), seed=sx + 5, amp=.0010)
    # small face in the top half; everything under it stays clear for a doodle
    head = k.empty('Head', (0, -.0116, .172), torso)
    for s, sx in (('L', 1), ('R', -1)): eye(k, head, 'Eye' + s, .0215, (sx * .031, .002, .010), .50, None, 0, .0098)
    k.empty('MouthMemo', (0, .000, -.036), head); k.empty('DoodleArea', (0, -.012, .070), torso)
    jam = k.flat('jam', '#D0021B', .22)
    sm = k.empty('JamSmear', (-.036, .0005, -.034), head)        # his right cheek (viewer's left), from the corner of the mouth
    for i, (x, z, r, sx_, sz) in enumerate([(0, 0, .0150, 1.15, .85), (-.017, .009, .0110, 1.3, .8), (-.031, .019, .0065, 1.2, .8), (.010, -.013, .0085, 1.1, 1.0), (-.008, -.019, .0048, 1, 1.2)]):
        blob(k, f'JamSmear{i}', r, jam, sm, (x, 0, z), (sx_, .34, sz), amp=.0016, freq=70, seed=i, rot=(0, math.radians(28), 0))
    return c

def props(k):
    c = k.new_collection('squint_props')
    M = lambda n, col, r=.85: k.flat('clay_' + n, col, r)
    jam = k.flat('jam', '#D0021B', .22); cream, teal, brass = M('cream', '#EFE3C8'), M('teal', '#2F7F80'), M('button', '#D9B45A')
    table = k.empty('Table'); wood = k.paint('table_top', '#356C7C', tex='planks', nor=.35)
    k.box('TableTop2', (2.6, 1.9, .055), (0, -.45, -.0275), wood, table, bevel=.022, tile=.55)
    k.box('TableApron', (2.4, 1.70, .10), (0, -.45, -.10), M('teal_dark', '#245B5F'), table, bevel=.01)
    # hanging lamp: teal clay dome, cream inside, glowing bulb.  Origin = the lower rim, the cord goes up
    lamp = k.empty('Lamp')
    lathe(k, 'LampShade', rounded([(.150, .0), (.146, .040), (.118, .086), (.066, .118), (.022, .130), (.018, .158), (1e-7, .160)], .010), teal, lamp, amp=.0014, ring=True)
    lathe(k, 'LampInner', rounded([(.1475, .001), (.143, .040), (.114, .083), (.062, .113), (1e-7, .118)], .008), k.flat('lampinner', '#FFDFA6', .9, emit=1.0), lamp, amp=0, ring=True)
    lathe(k, 'LampTrim', [(.1500 + .0040 * math.cos(a), .0050 * math.sin(a)) for a in [math.radians(i * 45) for i in range(9)]], cream, lamp, amp=.0004, ring=True)
    k.ball('LampBulb', .040, (0, 0, .030), k.flat('lampbulb', '#FFF0CF', .4, emit=3), lamp)
    k.cyl('LampCord', .0035, 1.2, (0, 0, .755), M('ink', INK), lamp, segs=10)
    # tea spoon with a proud heap of jam and one long drip.  Origin = grip; the bowl is up (+z), its hollow faces the front
    sp = k.empty('Spoon'); steel = M('spoon', '#E9E4D6', .55)
    limb(k, 'SpoonHandle', .0052, .0068, .110, steel, sp, 1, (0, 0, .020))
    blob(k, 'SpoonBowl', .030, steel, sp, (0, .002, .106), (.86, .36, 1.18), amp=.0005)
    blob(k, 'JamHeap', .0285, jam, sp, (0, -.0085, .108), (.92, .62, 1.12), amp=.0050, freq=48, seed=3)
    dr = k.empty('JamDrip', (.004, -.015, .088), sp)            # scale z to let it grow
    lathe(k, 'JamDripMesh', [(1e-7, .010), (.0085, .004), (.0058, -.014), (.0042, -.030), (.0062, -.042), (.0080, -.050), (.0058, -.057), (1e-7, -.060)], jam, dr, segs=24, amp=.0004)
    # jam pot he took it from
    jar = k.empty('Jar')
    lathe(k, 'JarBody', rounded([(1e-7, 0), (.044, 0), (.050, .012), (.050, .064), (.040, .076), (.043, .088), (.037, .089), (.036, .070), (1e-7, .068)], .006), cream, jar, amp=.0010)
    lathe(k, 'JarBand', rounded([(.0495, .024), (.0525, .025), (.0525, .050), (.0495, .051)], .002), teal, jar, amp=.0006)
    # the clue
    cr = k.empty('Crumb')
    blob(k, 'CrumbMesh', .0125, M('crumb', '#DFA650', .95), cr, (0, 0, .0085), (1.3, 1.0, .74), amp=.0042, freq=95, seed=9, sub=5)
    # drops of jam on the table
    for i, (r, sx, sy) in enumerate([(.0150, 1.25, .95), (.0085, 1.1, .9), (.0055, 1, 1)]):
        d = k.empty(f'JamDrop{i}'); blob(k, f'JamDropMesh{i}', r, jam, d, (0, 0, .0010), (sx, sy, .26), amp=.0016, freq=60, seed=i + 8)
    # soft foreground: a cream mug and the edge of a plate
    mug = k.empty('Mug')
    lathe(k, 'MugBody', rounded([(1e-7, 0), (.036, 0), (.042, .010), (.043, .085), (.038, .086), (.036, .014), (1e-7, .012)], .005), cream, mug, amp=.0010)
    lathe(k, 'MugBand', rounded([(.0425, .055), (.0455, .056), (.0455, .068), (.0425, .069)], .002), teal, mug, amp=.0005)
    lathe(k, 'MugEar', [(.022 + .0065 * math.cos(a), .0065 * math.sin(a)) for a in [math.radians(i * 30) for i in range(13)]], cream, mug, (.048, 0, .044), axis='y', segs=32, amp=.0005, ring=True)
    return c

def build(k):
    # one export each, then rename, so every character keeps the clean joint names (Root, Torso, Head ...)
    for fn, tag, out in ((squint, 'sq', 'char_squint.glb'), (memo, 'mm', 'char_memo.glb')):
        c = fn(k); k.export(c, out)
        for o in list(c.all_objects):
            o.name = f'{tag}_{o.name}'
            if o.data: o.data.name = f'{tag}_{o.data.name}'
    return [(props(k), 'prop_squint.glb')]
