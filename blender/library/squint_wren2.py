# INSPECTOR SQUINT, the second Wren (2026-12-22).  Cold viewers said the first one looks like a known stop-motion heroine (dark chin-length bob with a fringe,
# pale pointed face with big round eyes, thin legs under a bell of a top).  This file changes all of that; the old char_wren.glb stays for the old film.
#   lib/char_wren2_a.glb  high round puff      _b  two uneven bunches, centre parting      _c  short ash crop, ears out         (WREN2_ONLY=b builds one)
#   lib/char_mom2.glb     the old Mom body with the new family face and hair colour
# Same clay tools, same rig pivots and same userData as blender/library/squint_family.py, so sculpt(), grab(), walks and carries all work.
# RULE OF THE SHOW: nothing here is red or near red.
import math, os
import numpy as np
import bpy
from library import squint_family as F
from library.squint_family import V, rad, Clay, nets, vnormals, smin, smax, ss, wob, head_skin, pivots, eyes, arm_dir, HANDS, M, ARM_A

def taubin(P, Q, n=7):                                                # takes the grid's fine terraces out of a surface without shrinking it
    E = np.unique(np.sort(np.concatenate([Q[:, [0, 1]], Q[:, [1, 2]], Q[:, [2, 3]], Q[:, [3, 0]]]), 1), axis=0); c = np.bincount(E.ravel(), minlength=len(P))[:, None].astype(np.float64); P = P.astype(np.float64)
    for _ in range(n):
        for k in (.52, -.54):
            S = np.stack([np.bincount(E[:, 0], P[E[:, 1], a], len(P)) + np.bincount(E[:, 1], P[E[:, 0], a], len(P)) for a in range(3)], 1); P = P + k * (S / np.maximum(c, 1) - P)
    return P.astype(np.float32)
class Kid2(F.Kid):
    def mesh(s, name, clay, mat, parent, **o):
        if isinstance(clay, Clay): P, Q = nets(clay.D, clay.lo, clay.res); clay = (taubin(P, Q, 5 if 'Hand_' in name or 'Button' in name else 8), Q)
        return super().mesh(name, clay, mat, parent, **o)

# ------------------------------------------------------------------ hands: the same five poses, slimmer tapered fingers, no lumps
def hand2(kind, L, res=.0018):
    q = HANDS[kind]; u = L / .100; c = Clay((-.074 * u, -.120 * u, -.050 * u), (.030 * u, .034 * u, .084 * u), res * u)
    c.add(c.cap((0, .030 * u, 0), (0, -.004 * u, 0), .0150 * u, .0150 * u)); c.add(c.box((-.001 * u, -.027 * u, .0005 * u), (.0118 * u, .026 * u, .0235 * u), .0112 * u), .020 * u)
    for i, (z, ln, r) in enumerate([(.0172, .94, .0092), (.0058, 1.03, .0096), (-.0058, .97, .0092), (-.0166, .79, .0082)]):
        cu = q['index'] if (i == 0 and 'index' in q) else q['curl']; a, p = 0, V(-.001, -.046 + (.003 if i == 3 else 0), z) * u; pts = [p]; f = rad(q.get('fan', 0) * (1.4 - i) * .9)
        for s, sl in enumerate((.022, .017, .013)): a += rad(cu[s]); p = p + V(-math.sin(a), -math.cos(a) * math.cos(f), math.cos(a) * math.sin(f)) * sl * ln * u; pts.append(p)
        c.add(c.chain(pts, [r * u, r * .97 * u, r * .88 * u, r * .74 * u], .005 * u), (.0022 if ('index' in q and i < 2) else .0030) * u)
    out, inn, tip = q['thumb']; p = V(-.004, -.016, .016) * u; pts = [p]; a, b = rad(out), 0
    for sl, bend in ((.022, inn * .35), (.020, inn), (.014, tip)): b += rad(bend); p = p + V(-math.sin(b), -math.cos(a) * math.cos(b), math.sin(a) * math.cos(b)) * sl * u; pts.append(p)
    c.add(c.chain(pts, [.0118 * u, .0106 * u, .0100 * u, .0080 * u], .006 * u), .010 * u); return c
def put_hands2(K, P, mat, L):
    for side in ('Left', 'Right'):
        for kind in HANDS: K.mesh(f'{side}Hand_{kind}', hand2(kind, L), mat, P['hand' + side], dents=(0, 0, 0), mirror=side == 'Right')

# ------------------------------------------------------------------ hair.  No fringe on any of them: the forehead is open
def cap_hair(p, C, lo, hi, line, grow=1.07, res=.0036):               # hair pressed tight to the skull; line(x) = height of the hairline over the face
    w, h, d = p['w'], p['h'], p['d']; c = Clay(lo, hi, res); y = C[1]
    c.add(c.ell((0, y + h * .23, -d * .13), (w * grow, h * .865, d * (grow + .02)))); c.add(c.ell((0, y - .012, -.062), (w * .98, .085, .072)), .04)
    c.cut(smax(c.Y - (y + line(c)), .004 - c.Z - .10 * np.maximum(0, c.Y - y), .016), .012); c.cut(c.box((0, y - .150, .0), (.3, .070, .3), .01), .02); return c
def hair_puff(p, C):
    y = C[1]; c = cap_hair(p, C, (-.20, y - .12, -.20), (.20, y + .30, .17), lambda c: .083 - 6 * np.maximum(np.abs(c.X) - .030, 0) ** 1.75)
    ang = np.arctan2(c.X, c.Y - y - .02); c.D = c.D - .0030 * (np.abs(np.sin(ang * 13)) ** .6 - .7) * ss(.16, .10, c.Y - y); return c.warp(.0010, 30, 4)
def puff_mesh(p, C):                                                  # a round cloud made of thumbed pellets, a little off centre and leaning back
    o = V(.014, C[1] + .213, -.046); R = V(.120, .090, .110); c = Clay(o - R - .035, o + R + .035, .0040); c.add(c.ell(o, R * .90)); r = np.random.default_rng(3)
    for i in range(170):
        t = i + .5; a = t * 2.39996; z = 1 - 2 * t / 170; q = math.sqrt(1 - z * z); n = V(q * math.cos(a), z, q * math.sin(a)); s = r.uniform(.0165, .0245); c.add(c.ell(o + n * R * r.uniform(.88, .97), (s, s, s)), .009)
    return c.warp(.0022, 40, 6)
def band_puff(p, C):
    c = Clay((-.10, C[1] + .06, -.14), (.12, C[1] + .19, .09), .003); o = V(.008, C[1] + .126, -.040)
    c.add(c.tor(o, (.06, 1, -.16), .062, .0165, .66)); c.D = c.D - .0016 * np.sin(np.arctan2(c.X, c.Z + .034) * 22 + c.Y * 60); return c
PART = -.012
def hair_bunch(p, C):                                                 # parted a little off centre, combed flat, tied in two bunches that do not match
    y = C[1]; c = cap_hair(p, C, (-.17, y - .13, -.18), (.17, y + .19, .16), lambda c: .096 - .62 * np.abs(c.X - PART) - 2.2 * np.maximum(np.abs(c.X) - .055, 0), 1.085)
    c.D = c.D + .0065 * np.exp(-((c.X - PART) / .0055) ** 2) * (c.Y > y - .02)
    for s in (-1, 1):                                                   # comb strokes run from the parting to the tie
        q = np.sqrt((c.Y - y - (.052 if s > 0 else -.022)) ** 2 + (c.Z + .035) ** 2); a = np.arctan2(c.Z + .035, c.Y - y - (.052 if s > 0 else -.022)); c.D = c.D - .0030 * (np.abs(np.sin(a * 6.5 + .8 * wob(c.X, c.Y, c.Z, 14, 5))) ** .6 - .7) * (np.sign(c.X - PART) == s) * ss(.02, .05, q)
    return c.warp(.0012, 28, 4)
def bunch(s, C):                                                      # s = +1 her left: high, sticks out like a brush.  -1: low, hangs
    y = C[1]; o = V(s * .112, y + (.052 if s > 0 else -.022), -.035)
    pts = [o + V(-s * .012, 0, 0), o + V(s * .034, .022, -.006), o + V(s * .068, .018, -.010), o + V(s * .094, -.012, -.010), o + V(s * .100, -.046, -.004)] if s > 0 else [o + V(-s * .012, 0, 0), o + V(s * .024, -.004, .0), o + V(s * .044, -.040, .004), o + V(s * .046, -.086, .012), o + V(s * .030, -.122, .020)]
    P = np.array(pts); c = Clay(P.min(0) - .058, P.max(0) + .058, .0034); c.add(c.chain(pts, [.020, .035, .043, .036, .012] if s > 0 else [.020, .032, .040, .032, .010], .03))
    for k, dv in enumerate([(0, .012, .020), (0, -.010, -.018), (s * .014, .0, .006)]): c.add(c.chain([P[2] + V(*dv) * .5, P[3] + V(*dv) * 1.2, P[4] + V(*dv) * 1.9], [.028, .021, .006], .02), .012)      # the ends split into a few thick points
    a = np.arctan2(c.Z - o[2], (c.Y - o[1]) if s > 0 else (c.X - o[0])); c.D = c.D - .0042 * (np.abs(np.sin(a * 4 + 1.1 * wob(c.X, c.Y, c.Z, 16, 7))) ** .55 - .72); return c.warp(.0014, 30, 5 + s), o
def tie(s, o):
    c = Clay(o - .045, o + .045, .0026); c.add(c.tor(o + V(s * .006, .003 if s > 0 else -.002, 0), (s, .45 if s > 0 else -.25, 0), .0205, .0100, .8)); c.D = c.D - .0012 * np.sin(np.arctan2(c.Z - o[2], c.Y - o[1]) * 12); return c
def hair_crop(p, C):                                                  # short and choppy, pushed up in front by a hand, ears free
    w, h, d = p['w'], p['h'], p['d']; y = C[1]; c = cap_hair(p, C, (-.16, y - .11, -.18), (.16, y + .24, .17), lambda c: .080 - 14 * np.maximum(np.abs(c.X) - .058, 0) ** 1.6, 1.05); r = np.random.default_rng(8)
    for i in range(30):                                                 # thick flat locks, all combed to her left with the fingers; the front ones stand up and fall over
        u, v = r.uniform(-1, .9), r.uniform(-.85, .98); a = V(u * w * .70, y + h * (.66 + .30 * math.sqrt(max(0, 1 - .8 * u * u - .3 * v * v))) - .022, v * d * .72 - .008); L = r.uniform(.045, .062) * (1.15 if v > .3 else .9); m = a + V(L * .45, L * (.46 if v > .2 else .26), L * .10); q = a + V(L * 1.10, L * (.30 if v > .2 else .02), L * (.10 + .20 * v)); c.add(c.chain([a, m, q], [.027, .0235, .0085], .02), .010)
    return c.warp(.0014, 34, 4)

BASE = dict(d=.116, neck=.042)
W2 = {
    'a': dict(BASE, w=.107, h=.130, jaw=.94, chin=.52, nk=.037, eye=dict(x=.0450, y=-.004, z=.0915, r=.0208, tall=.94, yaw=9), nose=dict(y=-.036, z=.1235, r=.0165), skin='#86634A', hair='#4F4434', wool='#646E4E', iris='#4A4230', hem=.462, wide=1.0, brow='#3A3226'),
    'b': dict(BASE, w=.103, h=.136, jaw=.90, chin=.48, nk=.036, eye=dict(x=.0410, y=.000, z=.0920, r=.0198, tall=.92, yaw=8), nose=dict(y=-.043, z=.1365, r=.0128, thin=.95), skin='#C2A077', hair='#7A6342', wool='#6E6780', iris='#4E5A3E', hem=.462, wide=1.0, brow='#544530'),
    'c': dict(BASE, w=.110, h=.126, jaw=.94, chin=.46, nk=.036, eye=dict(x=.0500, y=-.004, z=.0905, r=.0195, tall=.95, yaw=10), nose=dict(y=-.030, z=.1205, r=.0115), skin='#CBB08A', hair='#B3A78C', wool='#5E7078', iris='#54646A', hem=.500, wide=1.04, brow='#8A7D62')}

def wren2(k, v):
    p = W2[v]; K = Kid2(k, 'wren2' + v, 1.40); skin, hair, wool, tee, leg, trim, tieM = M(k, 'skin', p['skin']), M(k, 'hair', p['hair'], .8), M(k, 'wool', p['wool'], .92), M(k, 'tee', '#D6CDB2', .9), M(k, 'trousers', {'a': '#4B4A4C', 'b': '#4C5A6B', 'c': '#6A5F48'}[v], .9), M(k, 'button', '#D9CDAA', .7), M(k, 'tie', '#3F8584' if v != 'c' else '#D9CDAA', .85)
    hip = .530; g = dict(hip=hip, hipx=.060, knee=.285, ankle=.062, sh=(.112, hip + .264, -.004), up=.158, low=.158, neck=(0, hip + .296, -.004)); P = pivots(K, g); y = hip - .565; sh = np.array(g['sh'])
    hs, C = head_skin(p)
    for s in (-1, 1):                                                   # ears you can see: the face is open now
        k2 = 1.30 if v == 'c' else 1.0; e = V(s * (p['w'] * 1.02), C[1] - .008, -.008); hs.add(hs.ell(e, (.0125, .030 * k2, .021 * k2), (0, s * 24, s * -10)), .008); hs.cut(hs.ell(e + V(s * .011, .001, .007), (.0085, .018 * k2, .011 * k2), (0, s * 24, s * -10)), .007)
    K.mesh('HeadMesh', hs, skin, P['head'], dents=(26, .016, .0010), avoid=lambda q: q[2] > .055 and (abs(q[0]) < .034 or np.hypot(abs(q[0]) - p['eye']['x'], q[1] - C[1] - p['eye']['y'] - .012) < .040))
    if v == 'a': K.mesh('HairMesh', hair_puff(p, C), hair, P['head'], dents=(14, .013, .0016)); K.mesh('PuffMesh', puff_mesh(p, C), hair, P['head'], dents=(40, .014, .0030)); K.mesh('TieMesh', band_puff(p, C), tieM, P['head'], dents=(6, .010, .0010))
    if v == 'b':
        K.mesh('HairMesh', hair_bunch(p, C), hair, P['head'], dents=(16, .013, .0016))
        for s, n in ((1, 'L'), (-1, 'R')): c, o = bunch(s, C); K.mesh('Bunch' + n, c, hair, P['head'], dents=(9, .013, .0020)); K.mesh('Tie' + n, tie(s, o), tieM, P['head'], dents=(0, 0, 0))
    if v == 'c': K.mesh('HairMesh', hair_crop(p, C), hair, P['head'], dents=(26, .012, .0018))
    eyes(K, P, p, C, p['iris']); put_hands2(K, P, skin, .100); P['root']['wren2'] = v
    # T-shirt, crew neck
    c = Clay((-.15, y + .62, -.13), (.15, y + .90, .14), .004); c.add(c.loft([(y + .60, .112, .082), (y + .74, .104, .078), (y + .82, .090, .070), (y + .858, .060, .056), (y + .878, .050, .050)])); c.add(c.tor((0, y + .868, .002), (0, 1, -.18), .047, .0085), .006); K.mesh('TeeSkin', c, tee, P['root'], dents=(8, .014, .001))
    # the cardigan: two sizes too big, but it hangs in a bubble now: full in the body, gathered at a soft rib above the hip and again at the wrists
    H = y + p['hem']; q = p['wide']; c = Clay((-.41, H - .030, -.185), (.41, y + .895, .190), .0036); X, Y, Z = c.X, c.Y - y, c.Z; h0 = p['hem']
    c.add(c.loft([(H, .138 * q, .110, .002, .002), (H + .030, .142 * q, .114, .002, .004), (H + .062, .160 * q, .130, .002, .006), (H + .120, .158 * q, .126, 0, .006), (y + .69, .140 * q, .108), (y + .77, .126, .092), (y + .825, .108, .080), (y + .858, .076, .066), (y + .878, .062, .058)], edge=.018))
    for s in (-1, 1):
        d = arm_dir(s); o = sh * [s, 1, 1]; e, w = o + d * g['up'], o + d * (g['up'] + g['low'])
        c.add(c.chain([o + V(-s * .012, -.006, 0), o + d * g['up'] * .55, e, e + d * g['low'] * .38, e + d * g['low'] * .62, e + d * g['low'] * .74], [.049, .0485, .050, .054, .047, .031], .03), .050)
        c.add(c.tor(e + d * g['low'] * .50, d + V(0, .1, .30), .043, .0100), .020); c.add(c.tor(e + d * g['low'] * .22, d + V(0, 0, -.30), .0430, .0085), .020)
        c.add(c.cap(e + d * g['low'] * .72, w - d * .012, .0300, .0275), .006); t = (c.X - e[0]) * d[0] + (c.Y - e[1]) * d[1]; n = V(-d[1], d[0], 0); a = np.arctan2(c.Z - e[2], (c.X - e[0]) * n[0] + (c.Y - e[1]) * n[1]); rr = np.sqrt((c.Z - e[2]) ** 2 + ((c.X - e[0]) * n[0] + (c.Y - e[1]) * n[1]) ** 2)
        c.D = c.D - .0013 * np.cos(a * 15) * ss(.70, .78, t / g['low']) * (rr < .06) * ss(1.06, 1.0, t / g['low']) * (t > 0)
    c.D = c.D - .0036 * np.sin(Y * 40 + 3.0 * np.sin(X * 14 + 1) + X * 18) * ss(.09, .15, np.abs(X) + .5 * np.abs(Z)) * (np.abs(Y - h0 - .10) < .10) * ss(.10, .05, np.abs(Y - h0 - .10))
    phi = np.arctan2(X, Z); band = ss(.036, .028, Y - h0); c.D = c.D - band * .0014 * np.cos(phi * 40); c.D = c.D + .0035 * np.exp(-((Y - h0 - .036) / .006) ** 2)
    vx = np.interp(Y, [.45, .670, .86, .90], [0, .0, .062, .068]); f = ss(.02, .05, Z); ed = np.abs(np.abs(X - .004) - (vx + .012 * (Y > 0)))
    c.cut(np.maximum(np.maximum((np.abs(X) - vx) * .9, .674 - Y), .022 - Z), .012); c.D = c.D - f * .0068 * ss(.0210, .0110, ed) + f * .0050 * np.exp(-((X - .0135) / .0024) ** 2) * (Y < .67)
    for s in (-1, 1):                                                   # patch pockets big enough for a paperback; the right one has something in it
        px, py = s * .088 * q, h0 + .092 + s * .004; full = .006 if s < 0 else 0; m = ss(.006, -.004, np.maximum(np.abs(X - px) - .038, np.abs(Y - py) - .034)); rim = ss(.0105, .004, np.abs(Y - py - .029)) * ss(.044, .037, np.abs(X - px)); c.D = c.D - f * ((.0065 + full) * m + .0050 * rim)
    c.cut(c.loft([(H - .04, .117 * q, .089), (H + .045, .116 * q, .088), (H + .085, .07, .06)], edge=.02), .010)
    for s in (-1, 1): d = arm_dir(s); w = sh * [s, 1, 1] + d * (g['up'] + g['low']); c.cut(c.cap(w - d * .030, w + d * .05, .0200, .0215), .006)
    c.warp(.0024, 24, 11); zs = [(yy, c.front(.004, y + yy)) for yy in np.linspace(.642, h0 + .062, 3)]; K.mesh('CardiganSkin', c, wool, P['root'], dents=(110, .0175, .0030))
    b = Clay((-.03, y + .45, .06), (.034, y + .70, .17), .0020)
    for yy, z in zs: b.add(b.ell((.004, y + yy, z + .003), (.0150, .0150, .0062)), .001); b.cut(b.ell((-.001, y + yy + .001, z + .011), (.0024, .0024, .006)), .002); b.cut(b.ell((.009, y + yy - .001, z + .011), (.0024, .0024, .006)), .002)
    K.mesh('ButtonsSkin', b, trim, P['root'], dents=(0, 0, 0))
    # roomy trousers, cut off above the ankle and turned up once: no more thin legs under a big top
    hx, kn = g['hipx'], g['knee']; c = Clay((-.165, .115, -.12), (.165, hip + .07, .13), .0044); c.add(c.ell((0, hip + .010, -.002), (.116, .070, .092)))
    for s in (-1, 1): c.add(c.chain([(s * hx, hip - .02, 0), (s * (hx + .003), kn, .005), (s * (hx + .008), .165, 0)], [.0590, .0500, .0500], .04), .012)
    c.D = c.D - .0022 * np.sin(c.X * 62 + 5 * np.sin(c.Y * 11)) * ss(.55, .25, c.Y) - .0026 * np.sin(c.Y * 62 + c.Z * 20 + c.X * 12) * ss(.10, .03, np.abs(c.Y - kn))
    for s in (-1, 1): c.add(np.maximum(np.abs(np.sqrt((c.X - s * (hx + .008)) ** 2 + c.Z ** 2) - .0500) - .0078, np.abs(c.Y - .163) - .024), .008); c.cut(c.cap((s * (hx + .008), .06, 0), (s * (hx + .006), .175, 0), .0435, .0375), .010)
    K.mesh('TrousersSkin', c.warp(.0020, 20, 5), leg, P['root'], dents=(40, .020, .0018))
    # thick odd socks
    for s, nm, col in ((1, 'Left', '#D0C6A8'), (-1, 'Right', '#6B6391')):
        c = Clay((s * hx - .066, -.004, -.075), (s * hx + .070, .225, .135), .0034); x = s * (hx + .004); tilt = V(s * .05, 1, .04)
        c.add(c.chain([(x, .200, -.002), (x, .10, -.005), (x, .055, -.014)], [.0340, .0345, .0345], .02)); c.add(c.cap((x, .032, -.024), (x + s * .009, .026, .080), .0330, .0275), .03); c.add(c.ell((x + s * .010, .024, .084), (.0350, .0215, .032)), .02)
        for yy, r in ((.128, .0350), (.104, .0345)): c.add(c.tor((x, yy + s * .008, -.005), tilt + V(0, 0, (yy * 77 % .2) - .1), r, .0100), .010)
        c.D = smax(c.D, .0015 - c.Y, .008); K.mesh(nm + 'SockSkin', c.warp(.0014, 34, 7 + s), M(k, 'sock' + nm, col, .94), P['root'], dents=(16, .013, .0016))
    return K.c

# Mom, matched to Wren a: the same skin, hair colour, smaller eyes, broad nose, straight heavy brow and softer jaw; body, clothes and bun are the old ones
MOM2 = dict(HAIR='#4F4434', SKIN='#86634A', MOM=dict(w=.097, h=.134, d=.110, neck=.064, jaw=.91, chin=.44, nk=.033, bags=True, eye=dict(x=.0420, y=-.002, z=.0835, r=.0205, tall=.94, squash=.62, yaw=9), nose=dict(y=-.040, z=.1220, r=.0152)))
def mom2(k):
    old = {n: getattr(F, n) for n in ('MOM', 'HAIR', 'SKIN', 'Kid', 'put_hands', 'eyes')}
    for n, v in MOM2.items(): setattr(F, n, v)
    F.Kid, F.put_hands = Kid2, put_hands2
    try: return F.mom(k)
    finally:
        for n, v in old.items(): setattr(F, n, v)

def build(k):
    only = os.environ.get('WREN2_ONLY'); jobs = [(lambda v=v: wren2(k, v), f'char_wren2_{v}.glb', v) for v in W2] + ([(lambda: mom2(k), 'char_mom2.glb', 'mom')] if MOM2 else [])
    for i, (fn, out, tag) in enumerate(jobs):
        if only and tag not in only.split(','): continue
        c = fn(); k.export(c, out, os.environ.get('FAMILY_OUT')); print(out, sum(len(o.data.vertices) for o in c.all_objects if o.data))
        for o in list(c.all_objects): o.name = f'f{i}_{o.name}'
        for m in list(bpy.data.materials): m.name = f'done{i}_{m.name}'
        k._mats.clear()
    return []
