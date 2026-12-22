# INSPECTOR SQUINT, the family (2026-12-22): Wren (11) and Mom, sculpted clay puppets.
#   lib/char_wren.glb, lib/char_mom.glb      optional variants for the look sheet: FAMILY_VARIANTS=1 -> char_wren_a / _b / _c.glb
#   lib/prop_family.glb                      Mop, MopHead, Basket (with laundry), Bowl (popcorn), Stool
# Every form is one lump of clay: primitives are melted together in a distance field, meshed (surface nets), then dented by hand.
# So a sleeve grows out of a shoulder and there is no joint to see.  Clothes are sculpted in an A-pose (arms ARM_A degrees out) and
# skinned in the browser (web/src/squint-family.js) to the usual named pivots:
#   Root > Torso (at the hips) > TorsoMesh (chest: breathing) · Head · LeftArm > LeftElbow > LeftHand · LeftLeg > LeftKnee > LeftShoe
# Hands are replacement parts, like on a real puppet: Hand_relax / open / point / grip / hold, one visible at a time.
# Authoring space = STAGE space (x right, y up, z to the viewer) in real metres; the export is divided by the character's scale.
# RULE OF THE SHOW: nothing here is red or near red.
import math, os, zlib
import numpy as np
import bpy

ARM_A = 42.0
V = lambda *a: np.array(a, dtype=np.float32)
rad = math.radians

# ------------------------------------------------------------------ the clay: a distance field on a grid
class Clay:
    def __init__(s, lo, hi, res):
        s.lo, s.res = np.array(lo, np.float32), res
        n = [int(math.ceil((b - a) / res)) + 1 for a, b in zip(lo, hi)]
        ax = [lo[i] + np.arange(n[i], dtype=np.float32) * res for i in range(3)]
        s.X, s.Y, s.Z = np.meshgrid(*ax, indexing='ij'); s.D = np.full(n, 9.0, np.float32)
    def ell(s, c, r, rot=None):
        x, y, z = s.X - c[0], s.Y - c[1], s.Z - c[2]
        if rot is not None: x, y, z = turn(x, y, z, rot)
        a = np.sqrt((x / r[0]) ** 2 + (y / r[1]) ** 2 + (z / r[2]) ** 2) + 1e-6; b = np.sqrt((x / r[0] ** 2) ** 2 + (y / r[1] ** 2) ** 2 + (z / r[2] ** 2) ** 2) + 1e-6
        return a * (a - 1) / b
    def cap(s, a, b, ra, rb=None, flat=None):                        # tapered roll; flat = (axis 0..2, factor) squashes the cross-section
        rb = ra if rb is None else rb; a, b = np.array(a, np.float32), np.array(b, np.float32); d = b - a; L = float(d @ d) + 1e-12
        x, y, z = s.X - a[0], s.Y - a[1], s.Z - a[2]; h = np.clip((x * d[0] + y * d[1] + z * d[2]) / L, 0, 1); q = [x - d[0] * h, y - d[1] * h, z - d[2] * h]
        if flat: q[flat[0]] = q[flat[0]] / flat[1]
        return np.sqrt(q[0] ** 2 + q[1] ** 2 + q[2] ** 2) - (ra + (rb - ra) * h)
    def chain(s, pts, rs, k=0.012):
        o = None
        for i in range(len(pts) - 1): d = s.cap(pts[i], pts[i + 1], rs[i], rs[i + 1]); o = d if o is None else smin(o, d, k)
        return o
    def box(s, c, h, r, rot=None):
        x, y, z = s.X - c[0], s.Y - c[1], s.Z - c[2]
        if rot is not None: x, y, z = turn(x, y, z, rot)
        q = [np.abs(x) - h[0] + r, np.abs(y) - h[1] + r, np.abs(z) - h[2] + r]
        return np.sqrt(sum(np.maximum(v, 0) ** 2 for v in q)) + np.minimum(np.maximum(np.maximum(q[0], q[1]), q[2]), 0) - r
    def tor(s, c, n, R, r, sq=1.0):                                   # ring round the axis n; sq < 1 = flat band along the axis
        n = np.array(n, np.float32); n /= np.linalg.norm(n); x, y, z = s.X - c[0], s.Y - c[1], s.Z - c[2]; h = x * n[0] + y * n[1] + z * n[2]
        q = np.sqrt(np.maximum((x - h * n[0]) ** 2 + (y - h * n[1]) ** 2 + (z - h * n[2]) ** 2, 0)) - R
        return np.sqrt(q ** 2 + (h * sq) ** 2) - r
    def loft(s, prof, grow=0.0, y0=None, y1=None, edge=0.012):        # prof rows: y, rx, rz, cx, cz  (smooth in between)
        P = np.array([list(p) + [0] * (5 - len(p)) for p in prof], np.float32); P = P[np.argsort(P[:, 0])]
        t = np.linspace(P[0, 0], P[-1, 0], 160); f = [smooth1(t, P[:, 0], P[:, i]) for i in range(1, 5)]
        rx, rz, cx, cz = [np.interp(s.Y, t, v) for v in f]; rx, rz = rx + grow, rz + grow
        d = (np.sqrt(((s.X - cx) / rx) ** 2 + ((s.Z - cz) / rz) ** 2) - 1) * np.minimum(rx, rz) * 0.94
        lo, hi = P[0, 0] if y0 is None else y0, P[-1, 0] if y1 is None else y1
        return smax(smax(d, lo - s.Y, edge), s.Y - hi, edge)
    def add(s, d, k=0.02): s.D = smin(s.D, d, k); return s
    def cut(s, d, k=0.01): s.D = smax(s.D, -d, k); return s
    def warp(s, amp, freq, seed=0): s.D = s.D - amp * wob(s.X, s.Y, s.Z, freq, seed); return s
    def front(s, x, y):                                              # height of the surface toward the viewer at x, y
        i, j = [int(round((v - s.lo[a]) / s.res)) for a, v in ((0, x), (1, y))]; c = s.D[i, j]; w = np.nonzero(c < 0)[0]
        if not len(w): return 0.0
        m = w[-1]; return float(s.lo[2] + (m + (c[m] / (c[m] - c[m + 1]) if m + 1 < len(c) else 0)) * s.res)

def turn(x, y, z, rot):                                              # into the frame of a shape rotated by rot (degrees x, y, z)
    a, b, c = [rad(v) for v in rot]
    Rx = np.array([[1, 0, 0], [0, math.cos(a), -math.sin(a)], [0, math.sin(a), math.cos(a)]]); Ry = np.array([[math.cos(b), 0, math.sin(b)], [0, 1, 0], [-math.sin(b), 0, math.cos(b)]]); Rz = np.array([[math.cos(c), -math.sin(c), 0], [math.sin(c), math.cos(c), 0], [0, 0, 1]])
    M = (Rz @ Ry @ Rx).T.astype(np.float32); return [M[i, 0] * x + M[i, 1] * y + M[i, 2] * z for i in range(3)]
def smin(a, b, k): h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k * 0.25
def smax(a, b, k): return -smin(-a, -b, k)
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def smooth1(t, x, y): v = np.interp(t, x, y); k = np.array([1, 4, 8, 10, 8, 4, 1.]); k /= k.sum(); return np.convolve(np.pad(v, 3, mode='edge'), k, 'valid')
def wob(x, y, z, freq, seed=0):
    r = np.random.default_rng(100 + seed); o = 0
    for _ in range(7): d = r.normal(size=3); d /= np.linalg.norm(d); f = freq * r.uniform(.6, 1.5); o = o + np.sin((x * d[0] + y * d[1] + z * d[2]) * f + r.uniform(0, 6.28))
    return o / 3.2

def nets(D, lo, res):                                                # surface nets: one vertex per crossed cell, one quad per crossed edge
    D = np.pad(D, 1, constant_values=9.0); lo = np.array(lo) - res; I = D < 0; n = np.array(D.shape) - 1; S = np.zeros((*n, 3), np.float32); C = np.zeros(tuple(n), np.int16)
    for ax in range(3):
        u, v = [a for a in range(3) if a != ax]
        for du in (0, 1):
            for dv in (0, 1):
                sl0 = [slice(0, -1)] * 3; sl1 = [slice(0, -1)] * 3; sl1[ax] = slice(1, None)
                for sl in (sl0, sl1): sl[u] = slice(du, D.shape[u] - 1 + du); sl[v] = slice(dv, D.shape[v] - 1 + dv)
                a, b = D[tuple(sl0)], D[tuple(sl1)]; m = (a < 0) != (b < 0); t = a[m] / (a[m] - b[m]); p = np.zeros((len(t), 3), np.float32); p[:, ax] = t; p[:, u] = du; p[:, v] = dv; S[m] += p; C[m] += 1
    act = C > 0; idx = np.full(tuple(n), -1, np.int64); idx[act] = np.arange(act.sum()); cells = np.argwhere(act); verts = (cells + S[act] / C[act][:, None]) * res + lo; F = []
    for ax in range(3):
        u, v = (ax + 1) % 3, (ax + 2) % 3; sl0 = [slice(1, -1)] * 3; sl0[ax] = slice(0, -1); sl1 = list(sl0); sl1[ax] = slice(1, None)
        a, b = I[tuple(sl0)], I[tuple(sl1)]; e = np.argwhere(a != b); inn = a[tuple(e.T)]; off = np.ones(3, int); off[ax] = 0; e = e + off; q = []
        for du, dv in ((0, 0), (-1, 0), (-1, -1), (0, -1)): c = e.copy(); c[:, u] += du; c[:, v] += dv; q.append(idx[tuple(c.T)])
        q = np.stack(q, 1); q[~inn] = q[~inn][:, ::-1]; F.append(q)
    return verts, np.concatenate(F)

def vnormals(P, F):
    n = np.cross(P[F[:, 2]] - P[F[:, 0]], P[F[:, 3]] - P[F[:, 1]]); N = np.zeros_like(P)
    for i in range(4): np.add.at(N, F[:, i], n)
    return N / (np.linalg.norm(N, axis=1)[:, None] + 1e-9)

def thumbs(P, F, n, r, depth, seed, avoid=None):                     # thumb presses: a shallow dish with a little clay pushed up at its rim
    R = np.random.default_rng(seed); N = vnormals(P, F)
    for _ in range(n):
        i = R.integers(len(P)); c = P[i]
        if avoid is not None and avoid(c): continue
        rr = r * R.uniform(.6, 1.25); d = np.linalg.norm(P - c, axis=1) / rr; m = (d < 1.5) & (N @ N[i] > .2); x = d[m]
        P[m] += N[m] * (depth * R.uniform(.6, 1.2) * (-np.clip(1 - x * x, 0, 1) ** 2 + .28 * np.exp(-((x - 1.05) / .2) ** 2)))[:, None]
    return P

class Kid:                                                            # one character: writes meshes and pivots, in metres / scale
    def __init__(s, k, tag, scale): s.k, s.S, s.c = k, scale, k.new_collection(tag)
    def piv(s, name, at, parent=None, base=(0, 0, 0)): return s.k.empty(name, s.b(np.array(at, float) - np.array(base)), parent)
    def b(s, p): return (p[0] / s.S, -p[2] / s.S, p[1] / s.S)
    def mesh(s, name, clay, mat, parent, base=(0, 0, 0), dents=(0, .014, .0015), avoid=None, mirror=False):
        P, F = nets(clay.D, clay.lo, clay.res) if isinstance(clay, Clay) else clay
        if dents[0]: P = thumbs(P.copy(), F, *dents, seed=zlib.crc32(name.encode()) % 9999, avoid=avoid)
        if mirror: P = P * [-1, 1, 1]; F = F[:, ::-1]
        P = P - np.array(base); me = bpy.data.meshes.new(name); me.from_pydata([s.b(p) for p in P], [], F.tolist()); me.materials.append(mat); me.shade_smooth()
        o = bpy.data.objects.new(name, me); s.k.col.objects.link(o); o.parent = parent
        if len(P) > 3000: m = o.modifiers.new('dec', 'DECIMATE'); m.ratio = .42 if 'Hand_' not in name else .5
        return o

M = lambda k, n, col, r=.86: k.flat('clay_' + n, col, r)
SKIN, HAIR, WOOL, SLATE = '#B9A275', '#38342F', '#7E8150', '#46525F'

# ------------------------------------------------------------------ heads.  p = proportions; head space: origin at the neck pivot
def head_skin(p, res=.0032):
    w, h, d = p['w'], p['h'], p['d']; C = V(0, p['neck'] + h, .006); c = Clay((-w * 1.32, -.075, -d * 1.2), (w * 1.32, C[1] + h * 1.12, d * 1.42), res); at = lambda x, y, z: (x * w, C[1] + y * h, C[2] + z * d)
    c.add(c.ell(at(0, .20, -.10), (w, h * .80, d)))
    c.add(c.ell(at(0, -.30, .10), (w * p['jaw'], h * .66, d * .78)), .07)
    c.add(c.ell(at(0, -.80, .38), (w * p['chin'], h * .20, d * .30)), .05)
    for s in (-1, 1):
        c.add(c.ell(at(s * .50, -.26, .56), (w * .34, h * .23, d * .25)), .045)                         # cheek
        c.add(c.ell(at(s * 1.01, -.06, -.06), (.013, h * .25, d * .22), (0, s * 16, s * -8)), .010)         # ear
        c.cut(c.ell(at(s * 1.09, -.03, .0), (.010, h * .145, d * .11), (0, s * 16, s * -8)), .008)
    e = p['eye']
    for s in (-1, 1):
        c.add(c.cap(at(s * .17, .30, .83), at(s * .66, .29, .66), .012, .011), .045)                       # brow bone
        c.cut(c.ell((s * e['x'], C[1] + e['y'], e['z'] + .004), (e['r'] * 1.20, e['r'] * 1.12 * e.get('tall', 1), e['r'] * .95)), .016)
    n = p['nose']; a, b = at(0, .20, .86), (0, C[1] + n['y'], n['z'])
    c.add(c.cap(a, b, n['r'] * .62, n['r'], flat=(0, n.get('thin', 1))), .022); c.add(c.ell((0, b[1] - .001, b[2] + .001), (n['r'] * 1.15, n['r'] * .92, n['r'])), .008)
    for s in (-1, 1): c.add(c.ell((s * n['r'] * .98, b[1] - .0035, b[2] - n['r'] * .75), (n['r'] * .56, n['r'] * .52, n['r'] * .72)), .008)
    c.add(c.ell(at(0, -.58, .72), (w * .33, h * .16, d * .20)), .035)                                       # muzzle: a soft mound under the mouth
    if p.get('bags'):
        for s in (-1, 1): c.add(c.cap((s * (e['x'] - .013), C[1] + e['y'] - e['r'] * 1.20, e['z'] + .017), (s * (e['x'] + .017), C[1] + e['y'] - e['r'] * 1.10, e['z'] + .010), .0045), .012)
    c.add(c.cap((0, C[1] - h * .55, -.012), (0, -.07, -.004), p['nk'], p['nk'] * 1.12), .03)
    return c.warp(.0011, 30, 3), C

def groove(c, ang, n, amp, seed): return amp * (np.abs(np.sin(ang * n * .5 + 1.2 * wob(c.X, c.Y, c.Z, 14, seed))) ** .55 - .72)     # wide clay locks with narrow tool cuts between

def hair_a(p, C):          # A: grown-out bell bob, side parting, one heavy sweep over the brow, one bit that never lies down
    w, h, d = p['w'], p['h'], p['d']; c = Clay((-.185, C[1] - .175, -.17), (.185, C[1] + .205, .165), .0036); Y = c.Y - C[1]
    c.add(c.ell((0, C[1] + h * .24, -d * .12), (w * 1.13, h * .92, d * 1.13)))
    prof = [(C[1] - .118, .150, .128, .004, -.022), (C[1] - .07, .146, .130, .002, -.020), (C[1] + 0, .128, .125, 0, -.014), (C[1] + .06, .112, .116, 0, -.012)]
    c.add(c.loft(prof, edge=.024), .05)
    face = smax(smax(c.ell((.004, C[1] - .062, .115), (w * .97, .124, .125)), Y - .064, .016), .012 - c.Z, .02); c.cut(face, .016)          # the window for the face
    c.cut(c.ell((0, C[1] - .14, .0), (w * .80, .09, d * .70)), .02)                                       # hollow under the bell
    for a, b, r0, r1 in [((-.045, .122, .066), (.046, .086, .106), .032, .024), ((.034, .092, .104), (.110, .022, .058), .025, .017), ((-.050, .118, .070), (-.102, .050, .058), .026, .019)]: c.add(c.cap(np.array(a) + V(0, C[1], 0), np.array(b) + V(0, C[1], 0), r0, r1), .02)
    ang = np.arctan2(c.X + .040, c.Z + .02 + .4 * np.maximum(Y, 0)); c.D = c.D - groove(c, ang, 15, .0058, 5)
    return c.warp(.0016, 26, 8)
def tuft_a(p, C):
    c = Clay((-.12, C[1] + .06, -.12), (.10, C[1] + .24, .06), .003)
    c.add(c.chain([(-.030, C[1] + .125, -.055), (-.048, C[1] + .165, -.062), (-.076, C[1] + .180, -.052)], [.022, .014, .005]), .01); c.add(c.chain([(-.012, C[1] + .13, -.065), (-.010, C[1] + .172, -.082), (-.026, C[1] + .196, -.092)], [.020, .012, .004]), .012); return c.warp(.0012, 50, 2)
def hair_b(p, C):          # B: short windblown crop, thick wedges all pushed to one side
    w, h, d = p['w'], p['h'], p['d']; c = Clay((-.175, C[1] - .11, -.18), (.195, C[1] + .245, .175), .0036); y = C[1]
    c.add(c.ell((0, y + h * .26, -d * .14), (w * 1.07, h * .88, d * 1.08)))
    c.cut(smax(c.ell((0, y - .075, .10), (w * 1.02, .125, .135)), -.004 - c.Z, .02), .014); c.cut(c.box((0, y - .10, 0), (.2, .055, .2), .01), .02)
    r = np.random.default_rng(4)
    for i in range(24):
        u, v = r.uniform(-1, 1), r.uniform(-.75, 1); a = V(u * w * .82, y + h * (.62 + .30 * (1 - u * u)) - abs(v) * .035, v * d * .80); L = r.uniform(.055, .095); q = a + V(L * .85, L * r.uniform(.05, .55), L * r.uniform(-.1, .35)); c.add(c.cap(a, q, .030, .007), .013)
    return c.warp(.0014, 34, 4)
def hair_c(p, C):          # C: centre parting, tight to the skull, two thick plaits
    w, h, d = p['w'], p['h'], p['d']; c = Clay((-.20, C[1] - .20, -.17), (.20, C[1] + .19, .15), .0036); y = C[1]
    c.add(c.ell((0, y + h * .23, -d * .12), (w * 1.09, h * .88, d * 1.09))); hair = np.abs(c.X) * .9 + .02
    c.cut(smax(smax(c.ell((0, y - .055, .115), (w * .97, .135, .12)), c.Y - (y + .098 - np.abs(c.X) * .62), .012), .0 - c.Z, .02), .012); c.cut(c.box((0, y - .13, .02), (.2, .07, .2), .01), .02)
    c.D = c.D + .006 * np.exp(-(c.X / .006) ** 2) * (c.Y > y)
    for s in (-1, 1):
        for i in range(6): t = i / 5; c.add(c.ell((s * (.118 + .030 * math.sin(t * 2.2)), y - .035 - .155 * t * 1.0, -.030 + .03 * t), (.027 - .009 * t, .024, .026 - .008 * t), (0, 0, s * (24 if i % 2 else -24))), .006)
    ang = np.arctan2(c.X, c.Y - y + .03); c.D = c.D - groove(c, ang, 22, .0022, 3) * (np.abs(c.X) < .115)
    return c.warp(.0012, 30, 4)
def hair_mom(p, C):        # swept up and back, full at the sides, two locks that have come loose
    w, h, d = p['w'], p['h'], p['d']; c = Clay((-.175, C[1] - .150, -.185), (.175, C[1] + .215, .160), .0036); y = C[1]
    c.add(c.ell((0, y + h * .34, -d * .18), (w * 1.24, h * .94, d * 1.14))); c.add(c.ell((0, y - .020, -.070), (w * 1.02, .088, .075)), .05)
    line = c.Y - (y + .078 - 10 * np.maximum(np.abs(c.X + .022) - .030, 0) ** 1.8)
    c.cut(smax(smax(c.ell((0, y - .045, .12), (w * 1.06, .19, .135)), line, .014), -.004 - c.Z, .015), .012); c.cut(c.box((0, y - .150, .06), (.2, .055, .10), .01), .02)
    for a, b, r0, r1 in [((-.026, .096, .084), (.076, .084, .062), .030, .029), ((.066, .088, .066), (.112, .034, .004), .028, .022), ((-.026, .096, .084), (-.094, .066, .040), .028, .024), ((-.090, .070, .040), (-.112, .020, -.010), .024, .020)]: c.add(c.cap(np.array(a) + V(0, y, 0), np.array(b) + V(0, y, 0), r0, r1), .024)
    ang = np.arctan2(c.X + .024, c.Y - y + .06); c.D = c.D - groove(c, ang, 20, .0050, 6)
    for q in ([(-.093, .040, .050), (-.1005, -.004, .052), (-.094, -.040, .058), (-.098, -.066, .054)], [(.096, .030, .044), (.103, -.012, .044), (.099, -.038, .050)]): c.add(c.chain([np.array(v) + V(0, y, 0) for v in q], [.0125, .0105, .008, .0035][:len(q)], .012), .010)
    return c.warp(.0014, 28, 5)
def streak_mom(c, C):      # the grey lock: a strip of the same hair, one skin thicker
    y = C[1]; mid = -.046 - .07 * (.09 - c.Z) + .004 * np.sin(c.Z * 60); s = Clay.__new__(Clay); s.__dict__.update(c.__dict__); s.D = smax(smax(smax(c.D - .0030, np.abs(c.X - mid) - .0135 - .004 * np.sin(c.Z * 40), .006), y + .056 - c.Y, .006), -c.D - .006, .004); return s
def bun_mom(p, C):         # a big careless knot, off centre
    c = Clay((-.075, C[1] + .070, -.195), (.130, C[1] + .290, .025), .0032); o = V(.026, C[1] + .172, -.080); c.add(c.ell(o, (.052, .044, .050)))
    for i, (R, yy, r) in enumerate([(.046, -.020, .025), (.044, .004, .024), (.032, .026, .021), (.015, .040, .017)]):
        for j in range(8): a, b = j * .785 + i * .6, (j + 1) * .785 + i * .6; c.add(c.cap(o + V(math.cos(a) * R, yy + .006 * math.sin(a * 2 + i), math.sin(a) * R), o + V(math.cos(b) * R, yy + .006 * math.sin(b * 2 + i), math.sin(b) * R), r, r), .006)
    a = np.arctan2(c.Z - o[2], c.X - o[0]); c.D = c.D - .0030 * np.sin(a * 5 + (c.Y - o[1]) * 95); return c.warp(.0014, 45, 3)
def pencil_mom(p, C):
    o = V(.026, C[1] + .178, -.080); c = Clay(o - .135, o + .135, .0030); d = V(.72, .42, .30); d /= np.linalg.norm(d); c.add(c.cap(o - d * .092, o + d * .105, .0062)); return c

# ------------------------------------------------------------------ replacement hands.  Left hand, arm hanging: fingers -y, palm faces -x, thumb +z
HANDS = {'relax': dict(curl=[16, 24, 20], thumb=[24, 26, 18]), 'open': dict(curl=[-4, 4, 4], fan=7, thumb=[62, 6, 4]), 'hold': dict(curl=[20, 26, 16], fan=3, thumb=[66, 34, 20]),
         'point': dict(curl=[78, 88, 62], index=[2, 3, 3], thumb=[8, 58, 34]), 'grip': dict(curl=[62, 84, 66], thumb=[16, 74, 44])}
def hand(kind, L, res=.0021):                                        # L = length of the open hand
    q = HANDS[kind]; u = L / .100; c = Clay((-.072 * u, -.118 * u, -.050 * u), (.030 * u, .030 * u, .082 * u), res * u)
    c.add(c.cap((0, .022 * u, 0), (0, -.004 * u, 0), .0165 * u, .0155 * u)); c.add(c.box((-.001 * u, -.028 * u, .001 * u), (.0125 * u, .027 * u, .0245 * u), .0115 * u), .016 * u)
    for i, (z, ln, r) in enumerate([(.0175, .92, .0100), (.0060, 1.0, .0104), (-.0060, .95, .0100), (-.0172, .78, .0088)]):
        cu = q['index'] if (i == 0 and 'index' in q) else q['curl']; a, p = 0, V(-.001, -.047 + (.003 if i == 3 else 0), z) * u; pts = [p]; f = rad(q.get('fan', 0) * (1.4 - i) * .9)
        for s, sl in enumerate((.021, .016, .013)): a += rad(cu[s]); p = p + V(-math.sin(a), -math.cos(a) * math.cos(f), math.cos(a) * math.sin(f)) * sl * ln * u; pts.append(p)
        c.add(c.chain(pts, [r * u, r * .98 * u, r * .92 * u, r * .84 * u], .006 * u), (.0035 if ('index' in q and i < 2) else .0050) * u)
    out, inn, tip = q['thumb']; p = V(-.004, -.016, .018) * u; pts = [p]; a, b = rad(out), 0                        # thumb: swings out (+z), then folds over the palm (-x)
    for sl, bend in ((.022, inn * .35), (.019, inn), (.013, tip)): b += rad(bend); p = p + V(-math.sin(b), -math.cos(a) * math.cos(b), math.sin(a) * math.cos(b)) * sl * u; pts.append(p)
    c.add(c.chain(pts, [.0130 * u, .0112 * u, .0106 * u, .0092 * u], .006 * u), .010 * u); return c.warp(.0006, 70, 6)

def pivots(K, g):
    """The usual rig.  g: hip, hipx, knee, ankle (heights), sh = shoulder, up / low = arm lengths, neck = head pivot."""
    hip, sh = g['hip'], g['sh']; root = K.piv('Root', (0, 0, 0)); T = K.piv('Torso', (0, hip, 0), root); b = (0, hip, 0); out = {'root': root, 'torso': T, 'chest': K.piv('TorsoMesh', (0, 0, 0), T), 'head': K.piv('Head', g['neck'], T, b)}
    for side, s in (('Left', 1), ('Right', -1)):
        a = K.piv(side + 'Arm', (s * sh[0], sh[1], sh[2]), T, b); e = K.piv(side + 'Elbow', (0, -g['up'], 0), a); out['hand' + side] = K.piv(side + 'Hand', (0, -g['low'], 0), e); out['elbow' + side] = e
        l = K.piv(side + 'Leg', (s * g['hipx'], hip, 0), T, b); n = K.piv(side + 'Knee', (0, g['knee'] - hip, 0), l); K.piv(side + 'Shoe', (0, g['ankle'] - g['knee'], 0), n)
    root['family'] = [float(x) for x in (hip, g['hipx'], g['knee'], g['ankle'], sh[0], sh[1], sh[2], g['up'], g['low'], ARM_A, K.S, *g['neck'])]
    return out
def put_hands(K, P, mat, L):
    for side in ('Left', 'Right'):
        for kind in HANDS: K.mesh(f'{side}Hand_{kind}', hand(kind, L), mat, P['hand' + side], dents=(5, .008, .0007), mirror=side == 'Right')
def eyes(K, P, p, C, iris):
    e = p['eye']; k = K.k
    for n, s in (('L', 1), ('R', -1)): o = K.piv(f'Eye{n}', (s * e['x'], C[1] + e['y'], e['z']), P['head']); o['r'] = e['r'] / K.S; o['squash'] = e.get('squash', .62); o['tall'] = e.get('tall', 1.0); o['iris'] = iris; o['yaw'] = s * e.get('yaw', 6)
def arm_dir(s): return V(s * math.sin(rad(ARM_A)), -math.cos(rad(ARM_A)), 0)
def ribs(c, phi, n, amp): return amp * np.cos(phi * n)

# ------------------------------------------------------------------ WREN
WREN = {  # w, h, d = half sizes of the head (m)
    'a': dict(w=.104, h=.140, d=.116, neck=.052, jaw=.86, chin=.40, nk=.032, eye=dict(x=.0445, y=-.006, z=.083, r=.0275, tall=1.04), nose=dict(y=-.042, z=.1245, r=.0135), body=1.0, hair=hair_a),
    'b': dict(w=.092, h=.150, d=.112, neck=.060, jaw=.74, chin=.30, nk=.030, eye=dict(x=.0385, y=.000, z=.080, r=.0235, tall=1.0), nose=dict(y=-.046, z=.122, r=.0120, thin=.85), body=1.07, hair=hair_b),
    'c': dict(w=.112, h=.134, d=.116, neck=.048, jaw=.90, chin=.40, nk=.033, eye=dict(x=.0500, y=-.010, z=.081, r=.0260, tall=1.18), nose=dict(y=-.036, z=.118, r=.0100), body=.96, hair=hair_c)}
def wren(k, v='a'):
    p = WREN[v]; K = Kid(k, 'wren' + v, 1.40); L = p['body']
    skin, hair, wool, tee, leg, trim = M(k, 'skin', SKIN), M(k, 'hair', HAIR, .8), M(k, 'wool', {'a': WOOL, 'b': '#7C6BA8', 'c': '#5C86B0'}[v], .92), M(k, 'tee', '#D2C9AE', .9), M(k, 'leggings', SLATE, .9), M(k, 'button', '#544B6E', .7)
    hip = .565 * L; g = dict(hip=hip, hipx=.050, knee=.305 * L, ankle=.062, sh=(.108, hip + .268, -.004), up=.158 * L, low=.158 * L, neck=(0, hip + .300, -.006)); P = pivots(K, g); y = hip - .565
    hs, C = head_skin(p); K.mesh('HeadMesh', hs, skin, P['head'], dents=(26, .016, .0014), avoid=lambda q: q[2] > .085 and abs(q[0]) < .07); K.mesh('HairMesh', p['hair'](p, C), hair, P['head'], dents=(44, .013, .0026))
    if v == 'a': K.mesh('Tuft', tuft_a(p, C), hair, P['head'], dents=(3, .01, .001))
    eyes(K, P, p, C, '#4F6B52'); put_hands(K, P, skin, .098)
    # T-shirt: only the neck of it shows
    c = Clay((-.15, y + .62, -.13), (.15, y + .90, .14), .004); prof = [(y + .60, .112, .082), (y + .74, .104, .078), (y + .82, .090, .070), (y + .862, .056, .054), (y + .885, .046, .046)]
    c.add(c.loft(prof)); c.add(c.tor((0, y + .874, .002), (0, 1, -.18), .043, .0075), .006); K.mesh('TeeSkin', c, tee, P['root'], dents=(8, .014, .001))
    # the cardigan: two sizes too big, sleeves turned back twice, pockets that have carried things
    c = Clay((-.40, y + .425, -.175), (.40, y + .895, .175), .0036); X, Y, Z = c.X, c.Y - y, c.Z
    prof = [(y + .452, .146, .116, .002, .002), (y + .50, .152, .122, .002, .004), (y + .58, .146, .118, 0, .004), (y + .68, .130, .104), (y + .77, .121, .090), (y + .825, .104, .078), (y + .860, .072, .064), (y + .880, .058, .056)]
    c.add(c.loft(prof, edge=.018)); sh = np.array(g['sh'])
    for s in (-1, 1):
        d = arm_dir(s); e, w = sh * [s, 1, 1] + d * g['up'], sh * [s, 1, 1] + d * (g['up'] + g['low'])
        c.add(c.chain([sh * [s, 1, 1] + V(-s * .012, -.006, 0), sh * [s, 1, 1] + d * g['up'] * .55, e + V(0, -.004, -.002), w - d * .046, w - d * .030], [.047, .046, .047, .050, .046], .03), .050)
        for t, r, tl in ((.30, .0480, .35), (.50, .0500, -.3), (.70, .0515, .25)): c.add(c.tor(e + d * g['low'] * t, d + V(0, 0, tl) , r - .008, .0095), .016)          # cloth bunched above the cuff
    c.D = c.D - .0042 * np.sin(Y * 46 + 3.0 * np.sin(X * 14 + 1) + X * 20) * ss(.62, .55, np.abs(Y - .62) + .5) * ss(.09, .15, np.abs(X) + .5 * np.abs(Z))                                       # soft drag folds at the sides
    band = ss(.030, .024, np.abs(Y - .470)); phi = np.arctan2(X, Z); c.D = c.D - .0050 * band - band * ribs(c, phi, 46, .0022)
    vx = np.interp(Y, [.45, .690, .86, .90], [0, .0, .066, .072]); f = ss(.02, .05, Z); ed = np.abs(np.abs(X - .004) - (vx + .012 * (Y > 0)))          # button band along the V
    c.cut(np.maximum(np.maximum((np.abs(X) - vx) * .9, .694 - Y), .022 - Z), .012)
    c.D = c.D - f * .0068 * ss(.0200, .0105, ed) + f * .0050 * np.exp(-((X - .0135) / .0022) ** 2) * (Y < .69) * 1.0
    for s in (-1, 1):                                                                                          # patch pockets, one lower than the other
        px, py = s * .082, .553 + s * .005; m = ss(.006, -.004, np.maximum(np.abs(X - px) - .034, np.abs(Y - py) - .036)); rim = ss(.0105, .004, np.abs(Y - py - .031)) * ss(.040, .033, np.abs(X - px)); c.D = c.D - f * (.0060 * m + .0055 * rim)
    c.cut(c.loft([(y + .40, .134, .104), (y + .50, .130, .100), (y + .54, .07, .06)], edge=.02), .010)
    for s in (-1, 1):
        d = arm_dir(s); w = sh * [s, 1, 1] + d * (g['up'] + g['low']); c.cut(c.cap(w - d * .038, w + d * .05, .031, .036), .008)
        c.add(c.tor(w - d * .036, d, .0415, .0150, .62), .003); c.add(c.tor(w - d * .058, d + V(0, .05, .06), .0450, .0110, .7), .003)
    c.warp(.0028, 24, 11); zs = [(yy, c.front(.004, y + yy)) for yy in (.660, .590, .518)]; K.mesh('CardiganSkin', c, wool, P['root'], dents=(150, .0165, .0034))
    b = Clay((-.03, y + .48, .06), (.03, y + .70, .15), .002)
    for yy, z in zs: b.add(b.ell((.004, y + yy, z + .002), (.0125, .0125, .0055)), .001); b.cut(b.ell((.0, y + yy + .001, z + .009), (.0022, .0022, .006)), .002); b.cut(b.ell((.008, y + yy - .001, z + .009), (.0022, .0022, .006)), .002)
    K.mesh('ButtonsSkin', b, trim, P['root'], dents=(0, 0, 0))
    # legs: leggings, then thick socks that have slid down; an odd pair
    hx, kn, an = g['hipx'], g['knee'], g['ankle']; c = Clay((-.13, .10, -.10), (.13, hip + .06, .10), .0042); c.add(c.ell((0, hip + .005, -.004), (.098, .060, .076)))
    for s in (-1, 1): c.add(c.chain([(s * hx, hip - .01, 0), (s * hx * 1.02, kn, .004), (s * hx * 1.02, .08, -.006)], [.049, .0375, .0265], .02), .02); c.add(c.ell((s * hx * 1.02, kn, .024), (.026, .030, .018)), .02)
    K.mesh('LeggingsSkin', c.warp(.0014, 30, 5), leg, P['root'], dents=(44, .014, .0022))
    for s, nm, col in ((1, 'Left', '#CDC2A2'), (-1, 'Right', '#5F577C')):
        c = Clay((s * hx - .062, -.004, -.075), (s * hx + .062, .215, .125), .0034); x = s * hx * 1.02; tilt = V(s * .05, 1, .04)
        c.add(c.chain([(x, .150 + s * .012, -.004), (x, .10, -.006), (x, .055, -.014)], [.0350, .0330, .0315], .02)); c.add(c.cap((x, .030, -.024), (x + s * .008, .024, .074), .0300, .0245), .03); c.add(c.ell((x + s * .008, .022, .078), (.0315, .0195, .030)), .02)
        for yy, r in ((.150, .0330), (.126, .0350), (.103, .0335), (.084, .0305)): c.add(c.tor((x, yy + s * .010 * (yy - .08) / .07, -.005), tilt + V(0, 0, (yy * 77 % .2) - .1), r, .0095), .007)
        c.D = smax(c.D, .0015 - c.Y, .008); r2 = np.arctan2(c.X - x, c.Z + .004); c.D = c.D - ribs(c, r2, 26, .0011) * ss(.115, .13, c.Y); K.mesh(nm + 'SockSkin', c.warp(.0014, 40, 7 + s), M(k, 'sock' + nm, col, .94), P['root'], dents=(16, .012, .0016))
    return K.c

# ------------------------------------------------------------------ MOM
MOM = dict(w=.095, h=.134, d=.108, neck=.068, jaw=.86, chin=.32, nk=.030, bags=True, eye=dict(x=.0410, y=-.002, z=.0770, r=.0250, tall=1.0, squash=.64), nose=dict(y=-.042, z=.1215, r=.0118, thin=.90))
def mom(k):
    p = MOM; K = Kid(k, 'mom', 1.62); skin, hair, shirt, trs, clog, but, grey, towel = M(k, 'skin', SKIN), M(k, 'hair', HAIR, .8), M(k, 'shirt', '#5D537E', .9), M(k, 'trousers', '#39464F', .9), M(k, 'clog', '#B5A47E', .85), M(k, 'button', '#D8CBA6', .7), M(k, 'grey', '#918E82', .8), M(k, 'towel', '#D8D0B8', .94)
    hip = .790; g = dict(hip=hip, hipx=.084, knee=.425, ankle=.075, sh=(.126, 1.270, -.008), up=.222, low=.212, neck=(0, 1.320, -.010)); P = pivots(K, g); sh = np.array(g['sh'])
    hs, C = head_skin(p); K.mesh('HeadMesh', hs, skin, P['head'], dents=(24, .016, .0013), avoid=lambda q: q[2] > .05); hm = hair_mom(p, C); K.mesh('HairMesh', hm, hair, P['head'], dents=(30, .012, .0020)); K.mesh('StreakMesh', streak_mom(hm, C), grey, P['head'], dents=(0, 0, 0)); K.mesh('BunKnot', bun_mom(p, C), hair, P['head'], dents=(12, .012, .0016)); K.mesh('Pencil', pencil_mom(p, C), M(k, 'pencil', '#3F8784', .7), P['head'], dents=(4, .008, .0008))
    c = Clay((-.13, C[1] - .075, -.04), (.13, C[1] - .015, .04), .0022)
    for q in (-1, 1): c.add(c.ell((q * .1035, C[1] - .046, .010), (.0062, .0085, .0085)))
    K.mesh('Studs', c, but, P['head'], dents=(0, 0, 0))
    eyes(K, P, p, C, '#6A5B3C'); put_hands(K, P, skin, .108)
    # bare forearms
    c = Clay((-.52, .80, -.07), (.52, 1.15, .07), .004)
    for s in (-1, 1): d = arm_dir(s); e = sh * [s, 1, 1] + d * g['up']; c.add(c.chain([e - d * .01, e + d * .075, e + d * (g['low'] + .006)], [.036, .0345, .0225], .02))
    K.mesh('ForearmSkin', c.warp(.0008, 30, 2), skin, P['root'], dents=(16, .013, .0010))
    # work shirt, not tucked in, sleeves rolled above the elbow line
    c = Clay((-.46, .675, -.19), (.46, 1.365, .20), .0040); X, Y, Z = c.X, c.Y, c.Z
    prof = [(.700, .176, .142, 0, .002), (.76, .172, .139, 0, .003), (.84, .156, .125, 0, .004), (.92, .134, .106, 0, .004), (.99, .121, .094, 0, .004), (1.06, .127, .101, 0, .010), (1.14, .137, .111, 0, .014), (1.21, .129, .094, 0, .004), (1.265, .104, .074), (1.300, .066, .058), (1.326, .052, .052)]
    c.add(c.loft(prof, edge=.018))
    for s in (-1, 1):
        d = arm_dir(s); o = sh * [s, 1, 1]; e = o + d * g['up']; c.add(c.chain([o + V(-s * .018, -.008, 0), o + d * .10, e, e + d * .040], [.049, .047, .046, .044], .03), .050)
        for t, tl in ((.13, .3), (.17, -.35)): c.add(c.tor(o + d * t, d + V(0, 0, tl), .039, .0085), .018)
        c.cut(c.cap(e + d * .030, e + d * .12, .036, .039), .006); c.add(c.tor(e + d * .038, d, .0425, .0145, .55), .003); c.add(c.tor(e + d * .014, d + V(0, .05, -.05), .0450, .0105, .7), .004)
    c.D = c.D - .0055 * np.sin(Y * 38 - 26 * np.abs(X) + 2.5 * np.sin(X * 11 + Z * 9)) * ss(.10, .04, np.abs(Y - .95)) - .004 * np.sin(X * 60 + Y * 12) * ss(.86, .76, Y) * ss(.04, .10, np.abs(X))
    base = c.D.copy(); f = ss(.02, .05, Z); vx = np.interp(Y, [.6, 1.205, 1.33, 1.36], [0, 0, .042, .046]); c.cut(np.maximum(np.maximum((np.abs(X) - vx) * .9, 1.21 - Y), .010 - Z), .012)
    c.D = c.D - f * .0056 * ss(.0205, .0110, np.abs(X - .003)) * (Y < 1.21) + f * .0045 * np.exp(-((X - .0195) / .0022) ** 2) * (Y < 1.21)
    m = ss(.004, -.002, np.maximum(np.abs(X + .072) - .033, np.abs(Y - 1.115) - .036)); c.D = c.D - f * (.0050 * m + .004 * ss(.008, .005, np.abs(Y - 1.146)) * (np.abs(X + .072) < .034))     # breast pocket
    c.cut(c.loft([(.65, .163, .129), (.76, .158, .125), (.80, .08, .07)], edge=.02), .010); c.warp(.0028, 22, 14); zs = [(y, c.front(.003, y)) for y in (1.165, 1.075, .985, .895, .805)]; K.mesh('ShirtSkin', c, shirt, P['root'], dents=(120, .023, .0026))
    c.D = smax(smax(smax(base - .0075, np.abs(np.abs(X) - vx - .017) - .0215, .006), 1.222 + .85 * np.abs(np.abs(X) - vx - .010) - Y, .006), np.maximum(.004 - Z, -base - .004), .005)      # collar: two leaves lying on the shirt
    ring = np.maximum(c.tor((0, 1.318, -.008), (0, 1, .22), .0535, .0100, .72), Z - .034); c.add(ring, .012); K.mesh('CollarSkin', c, M(k, 'collar', '#6C6190', .9), P['root'], dents=(9, .012, .0010))
    c.D = smax(smax(smax(base - .0085 - .0028 * np.sin((X - .086) * 200 + 1.5 * np.sin(Y * 22)), np.abs(X - .086 - .010 * np.sin(Y * 14)) - .034, .007), np.where(Z > 0, 1.075 + .05 * (X - .086), 1.13) - Y, .008), -base - .003, .004)      # tea towel, hanging on the shirt
    K.mesh('TowelSkin', c, towel, P['root'], dents=(12, .013, .0012))
    b = Clay((-.03, .78, .04), (.03, 1.20, .17), .0024)
    for y, z in zs: b.add(b.ell((.003, y, z + .002), (.0085, .0085, .0045)), .001)
    K.mesh('ButtonsSkin', b, but, P['root'], dents=(0, 0, 0))
    # vest at the throat
    c = Clay((-.11, 1.12, -.09), (.11, 1.345, .12), .004); c.add(c.loft([(1.12, .10, .078, 0, .012), (1.22, .10, .076, 0, .004), (1.285, .064, .058), (1.312, .050, .050)], edge=.01)); K.mesh('TeeSkin', c, M(k, 'tee', '#D2C9AE', .9), P['root'], dents=(4, .014, .001))
    # wide trousers, turned up once, and clogs
    hx, kn = g['hipx'], g['knee']; c = Clay((-.215, .085, -.15), (.215, hip + .07, .16), .0048); c.add(c.ell((0, hip + .005, 0), (.146, .080, .112)))
    for s in (-1, 1): c.add(c.chain([(s * hx, hip - .03, 0), (s * (hx + .004), kn, .006), (s * (hx + .014), .15, 0)], [.080, .073, .090], .04), .012)
    c.D = c.D - .0050 * np.sin(c.X * 58 + 5 * np.sin(c.Y * 9)) * ss(.75, .30, c.Y) - .004 * np.sin(c.Y * 55 + c.Z * 20 + c.X * 12) * ss(.10, .03, np.abs(c.Y - kn))
    for s in (-1, 1): c.add(np.maximum(np.abs(np.sqrt((c.X - s * (hx + .014)) ** 2 + (c.Z) ** 2) - .091) - .0085, np.abs(c.Y - .148) - .026), .008); c.cut(c.cap((s * (hx + .010), .02, 0), (s * (hx + .008), .16, 0), .080, .066), .010)
    K.mesh('TrousersSkin', c.warp(.0022, 18, 5), trs, P['root'], dents=(80, .025, .0028))
    for s, nm in ((1, 'Left'), (-1, 'Right')):
        x = s * (hx + .008); c = Clay((x - .062, -.004, -.09), (x + .062, .115, .155), .0036); c.add(c.cap((x, .042, -.036), (x + s * .008, .036, .088), .040, .039)); c.add(c.ell((x + s * .008, .046, .080), (.046, .038, .055)), .03); c.cut(c.ell((x, .098, -.045), (.030, .046, .052)), .012)
        c.D = smax(c.D, .0015 - c.Y, .008); c.D = c.D + .0035 * np.exp(-((c.Y - .020) / .0025) ** 2); K.mesh(nm + 'ClogSkin', c.warp(.0014, 34, 7 + s), clog, P['root'], dents=(16, .014, .0016))
        c = Clay((x - .045, .03, -.08), (x + .045, .24, .06), .004); c.add(c.chain([(x, .22, -.006), (x, .10, -.012), (x, .065, -.030)], [.031, .028, .030], .02)); K.mesh(nm + 'AnkleSkin', c, M(k, 'momsock', '#8E9A9A', .94), P['root'], dents=(4, .012, .001))
    return K.c

# ------------------------------------------------------------------ props (metres, scale 1)
def props(k):
    K = Kid(k, 'family_props', 1.0); r = np.random.default_rng(3); wood, cream, teal = M(k, 'wood', '#A98A55'), M(k, 'cream', '#EFE3C8'), M(k, 'teal', '#2F7F80')
    mop = K.piv('Mop', (0, 0, 0)); c = Clay((-.03, .06, -.03), (.03, 1.22, .03), .0035); c.add(c.cap((0, .10, 0), (0, 1.20, 0), .0125)); K.mesh('MopStick', c.warp(.0009, 24, 2), wood, mop, dents=(20, .012, .001))
    c = Clay((-.13, -.004, -.11), (.13, .19, .11), .0045); c.add(c.cap((0, .11, 0), (0, .165, 0), .030, .020))
    for i in range(20): a = i * 2.4; q = .035 + .07 * ((i % 5) / 4); c.add(c.chain([(math.cos(a) * .015, .12, math.sin(a) * .015), (math.cos(a) * q * .8, .065, math.sin(a) * q * .7), (math.cos(a) * q * 1.05, .018, math.sin(a) * q * .9)], [.013, .015, .013], .01), .007)
    K.mesh('MopHead', c.warp(.0015, 40, 2), M(k, 'mophead', '#DAD2BC', .95), mop, dents=(20, .010, .0014))
    bs = K.piv('Basket', (0, 0, 0)); c = Clay((-.30, -.01, -.215), (.30, .275, .215), .0052)                              # origin = middle of the bottom; rim at .25, hand holds at x +-.265
    pr = [(0, .205, .140), (.12, .228, .158), (.25, .250, .176)]; c.add(c.loft(pr, edge=.02)); c.cut(c.loft([(.022, .190, .126), (.12, .212, .144), (.30, .238, .165)], edge=.02), .006); ph = np.arctan2(c.X / 1.4, c.Z)
    c.D = c.D - .0055 * np.sin(ph * 26 + math.pi * np.floor(c.Y / .031)) * np.abs(np.sin(c.Y / .031 * math.pi)) * (c.Y > .012) * (c.Y < .235)                       # woven
    q = np.sqrt((c.X / 1.42) ** 2 + c.Z ** 2); c.add(np.sqrt((np.sqrt((c.X / .252) ** 2 + (c.Z / .178) ** 2) - 1) ** 2 * .21 ** 2 + (c.Y - .247) ** 2) - .0125, .004); K.mesh('BasketMesh', c, M(k, 'wicker', '#B7A468', .9), bs, dents=(30, .014, .0014))
    cols = ['#D9D0B6', '#6F9896', '#C9B67E', '#6D6494', '#B9C2AE', '#D2C6A6', '#4E7F86', '#A39A74']                     # a real heap: every piece of washing is a crumpled share of one mound, high enough to hide the floor
    r = np.random.default_rng(12); lump = [(-.13, .330, .075, 1.1), (.045, .315, .115, 1.0), (.165, .335, .045, 1.0), (-.035, .425, .035, 1.05), (.095, .420, -.015, .95), (-.160, .365, -.060, 1.0), (.170, .350, -.085, 1.0), (-.030, .400, -.095, 1.1)]
    for j, col in enumerate(cols):
        x, y, z, q = lump[j]; c = Clay((-.30, .17, -.22), (.30, .55, .22), .0050); a = j * 1.37; w = .022 * wob(c.X, c.Y, c.Z, 17, 40 + j)
        c.add(c.ell((x, y, z), (.125 * q, .052 * q, .092 * q), (r.uniform(-25, 25), r.uniform(-60, 60), r.uniform(-22, 22)))); c.add(c.ell((x * .55, .265, z * .55), (.13, .055, .10)), .05)
        u = (c.X - x) * math.cos(a) + (c.Z - z) * math.sin(a) + .5 * (c.Y - y); fold = np.abs(np.sin(u * 46 + 4.2 * wob(c.X, c.Y, c.Z, 15, j))) ** .8; c.D = c.D - .011 * (fold - .5) - w * 1.25
        c.D = smax(c.D, (np.sqrt((c.X / .236) ** 2 + (c.Z / .164) ** 2) - 1) * .2 - .10 * ss(.262, .31, c.Y), .012); K.mesh(f'Laundry{j}', c.warp(.0016, 40, j), M(k, f'laundry{j}', col, .95), bs, dents=(14, .016, .0022))
    c = Clay((-.17, .10, .06), (.03, .36, .24), .0038); o = None                                                      # a pillowcase corner hanging over the rim
    for a, b_ in zip([(-.075, .315, .100), (-.075, .285, .165), (-.072, .262, .192), (-.066, .160, .186)], [(-.075, .285, .165), (-.072, .262, .192), (-.066, .160, .186)]): d = c.cap(a, b_, .0085, flat=(0, 6.5)); o = d if o is None else smin(o, d, .02)
    c.D = o - .0040 * np.sin(c.X * 120 + 2 * np.sin(c.Y * 26)); K.mesh('LaundryHang', c.warp(.0014, 40, 9), M(k, 'laundry4', cols[4], .95), bs, dents=(8, .012, .0014))
    bw = K.piv('Bowl', (0, 0, 0)); c = Clay((-.125, -.004, -.125), (.125, .115, .125), .0036); c.add(c.loft([(0, .050, .050), (.03, .085, .085), (.07, .108, .108), (.10, .114, .114)], edge=.012)); c.cut(c.loft([(.014, .040, .040), (.035, .074, .074), (.07, .098, .098), (.13, .106, .106)], edge=.02), .006); K.mesh('BowlMesh', c.warp(.0014, 24, 2), cream, bw, dents=(24, .015, .0014))
    c = Clay((-.11, .05, -.11), (.11, .185, .11), .0036); c.add(c.ell((0, .070, 0), (.095, .042, .095)))
    for i in range(74):
        a, R = i * 2.399, math.sqrt((i + .5) / 74); o = V(math.cos(a) * R * .094, .084 + .052 * (1 - R * R) + r.uniform(-.006, .008), math.sin(a) * R * .094)
        for _ in range(4): c.add(c.ell(o + r.normal(size=3) * .0065, [r.uniform(.0062, .0098)] * 3), .0035)
    K.mesh('Popcorn', c, M(k, 'popcorn', '#F1E6C2', .95), bw, dents=(0, 0, 0))
    st = K.piv('Stool', (0, 0, 0)); H = .50; c = Clay((-.19, -.004, -.19), (.19, H + .03, .19), .005); c.add(smax(np.sqrt(c.X ** 2 + c.Z ** 2) - .158, np.abs(c.Y - H + .018) - .019, .018)); c.cut(c.ell((0, H + .06, 0), (.15, .064, .15)), .01)
    for sx in (-1, 1):
        for sz in (-1, 1): c.add(c.cap((sx * .085, H - .03, sz * .085), (sx * .135, .012, sz * .135), .0185, .0150), .012)
    for a, b_ in (((-.118, .17, -.118), (.118, .17, -.118)), ((-.118, .17, .118), (.118, .17, .118)), ((-.112, .23, -.112), (-.112, .23, .112)), ((.112, .23, -.112), (.112, .23, .112))): c.add(c.cap(a, b_, .0105), .010)
    c.D = smax(c.D, .001 - c.Y, .004); K.mesh('StoolMesh', c.warp(.0014, 20, 2), teal, st, dents=(50, .016, .0016))
    return K.c

def build(k):
    jobs = [(lambda: wren(k), 'char_wren.glb'), (lambda: mom(k), 'char_mom.glb'), (lambda: props(k), 'prop_family.glb')]
    if os.environ.get('FAMILY_VARIANTS'): jobs = [(lambda v=v: wren(k, v), f'char_wren_{v}.glb') for v in 'abc']
    only = os.environ.get('FAMILY_ONLY')
    for i, (fn, out) in enumerate(jobs):
        if only and only not in out: continue
        c = fn(); k.export(c, out, os.environ.get('FAMILY_OUT')); print(out, sum(len(o.data.vertices) for o in c.all_objects if o.data))
        for o in list(c.all_objects): o.name = f'f{i}_{o.name}'
        for m in list(bpy.data.materials): m.name = f'done{i}_{m.name}'
        _clear(k)
    return []
def _clear(k): k._mats.clear()
