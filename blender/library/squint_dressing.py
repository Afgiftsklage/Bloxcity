# INSPECTOR SQUINT: the lived-in layer of the family kitchen (lift test v3, 2026-12-22).  One file, lib/prop_squint_dressing.glb: loose pieces in STAGE metres,
# already standing where they belong in lib/set_squint_kitchen.glb (back wall z = -2.1, counter top 0.838, table top 0.66 at x .10 z -1.18), except the
# pieces under an empty of their own (JamJar, Loaf, LemonBowl, CounterLamp, Towel, Boots): the episode puts those down.
# Teal, cream and wood only.  RULE OF THE SHOW: only the material "jam" is red.
import math, random, bmesh
from mathutils import Vector
from library.squint import lathe, rounded, blob, rslab, lump
from library.squint2 import turned, clump, dense

TEAL, DTEAL, CREAM, WOOD, STRAW = '#3F8582', '#27555A', '#E4D9BD', '#9C8752', '#C9B06A'

def cloth(k, name, w, h, mat, parent, loc, folds=3.5, depth=.016, drop=.10, seed=0, nx=40, ny=44, x0=0.0, x1=1.0, y0=0.0, y1=1.0, lift=0.0):
    """A towel over a rail: front flap of height h, short back flap; x0..x1 / y0..y1 cut a stripe out of the same surface (lift = one skin thicker)."""
    rnd = random.Random(seed); ph = rnd.uniform(0, 6); bm = bmesh.new(); g = []; L = h + drop
    for j in range(ny + 1):
        v = y0 + (y1 - y0) * j / ny; s = v * L; row = []
        for i in range(nx + 1):
            u = x0 + (x1 - x0) * i / nx; a = min(1, s / L * 1.3) ; f = math.sin(u * folds * 6.283 + ph + .6 * math.sin(v * 3)) * depth * (.25 + .75 * a)
            if s < drop: y, z = -(drop - s), -.012
            else: y, z = -(s - drop), .012 + .35 * (f + depth)
            ang = max(0, 1 - abs(s - drop) / .02); y += .010 * ang * 0; X = (u - .5) * w * (1 - .10 * a) + .008 * math.sin(v * 7 + ph)
            row.append(bm.verts.new((X, -(z + f * .65 + (lift if s >= drop else -lift)), y - .010 * math.sin(u * 5 + ph) * a)))
        g.append(row)
    for A, B in zip(g, g[1:]):
        for i in range(nx): bm.faces.new((A[i], A[i + 1], B[i + 1], B[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bmesh.ops.solidify(bm, geom=list(bm.faces), thickness=.006 if not lift else .002); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return k.finish(name, bm, mat, loc, parent, 0, uv=False)

def mug(k, n, mat, at, ry=0, r=.040, h=.082, parent=None):
    e = k.empty(n, k.P(*at), parent); lathe(k, n + 'Body', rounded([(1e-7, 0), (r * .86, 0), (r, .010), (r * 1.02, h), (r * .90, h + .001), (r * .86, .014), (1e-7, .012)], .005), mat, e, amp=.0022, freq=16, segs=40)
    pts = [(r * .96 + .026 * math.sin(a), 0, h * .5 + .026 * math.cos(a)) for a in [math.radians(x) for x in range(0, 181, 15)]]
    clump(k, n + 'Ear', [(p, (.0072, .0072, .0072)) for p in pts], mat, e, voxel=.0024, smooth=3); e.rotation_euler = (0, 0, math.radians(ry)); return e

def build(k):
    c = k.new_collection('squint_dressing'); M = lambda n, col, r=.88: k.flat('clay_' + n, col, r); rnd = random.Random(9); P = k.P; B = -2.10
    teal, dteal, cream, wood, straw, green = M('dteal1', TEAL), M('dteal2', DTEAL), M('dcream', CREAM), M('dwood', WOOD), M('dstraw', STRAW), M('dgreen', '#5E7B4B')
    # ---- a shelf that sags, with things people use
    sx, sy = -.14, 1.40
    rslab(k, 'WallShelf', .62, .034, .17, wood, None, P(sx, sy, B + .09), .010, amp=.004, rot=(0, math.radians(.9), 0))
    for s in (-1, 1): clump(k, f'ShelfBracket{s}', [((0, 0, -.02 - i * .012), (.011, .060 - i * .012, .010)) for i in range(5)], dteal, None, P(sx + s * .23, sy - .010, B + .070), voxel=.004)
    mug(k, 'MugA', teal, (sx - .23, sy + .018, B + .10), 210); mug(k, 'MugB', cream, (sx - .135, sy + .018, B + .11), -20)
    lathe(k, 'JarPasta', rounded([(1e-7, 0), (.044, 0), (.050, .012), (.050, .125), (.036, .140), (.036, .150), (1e-7, .150)], .008), straw, None, P(sx + .01, sy + .018, B + .095), amp=.003, freq=22)
    lathe(k, 'JarPastaLid', rounded([(1e-7, .148), (.041, .148), (.043, .160), (.040, .176), (1e-7, .178)], .005), dteal, None, P(sx + .01, sy + .018, B + .095), amp=.0015)
    for i, (w, h, col, r) in enumerate(((.030, .19, dteal, 0), (.024, .165, cream, 2), (.034, .205, teal, 7))): rslab(k, f'Book{i}', w, h, .13, col, None, P(sx + .125 + i * .037, sy + .018 + h / 2, B + .095), .006, amp=.002, rot=(0, math.radians(r), 0), seed=i)
    # a plant that has been forgotten on purpose
    lathe(k, 'PlantPot', rounded([(1e-7, 0), (.040, 0), (.056, .080), (.060, .082), (.060, .096), (.050, .096), (1e-7, .085)], .005), cream, None, P(sx + .275, sy + .018, B + .10), amp=.0026, freq=14)
    for i in range(11):
        a = i * 2.4; L = rnd.uniform(.10, .24); pts = [(math.cos(a) * L * .55 * t, -abs(math.sin(a)) * L * .30 * t, .09 + .10 * math.sin(t * 2.2) - (.32 * L / .2) * t * t) for t in [j / 7 for j in range(8)]]
        clump(k, f'Vine{i}', [(p, (.0045, .0045, .0045)) for p in pts] + [((p[0] + .006 * (-1) ** j, p[1] - .006, p[2]), (.017, .007, .021)) for j, p in enumerate(pts) if j > 1], green, None, P(sx + .275, sy + .018, B + .10), voxel=.0036, smooth=3, amp=.002, seed=i)
    # ---- rail with hooks: ladle, sieve, oven cloth
    rslab(k, 'HookRail', .50, .022, .022, wood, None, P(sx - .02, 1.235, B + .024), .007, amp=.002)
    for i, x in enumerate((-.20, -.09, .03, .16)): clump(k, f'Hook{i}', [((0, -.012 - .006 * math.sin(a), -.010 + .012 * math.cos(a) - .008), (.0045, .0045, .0045)) for a in [j * .5 for j in range(7)]], M('dbrass', '#B59F48', .6), None, P(sx - .02 + x, 1.228, B + .035), voxel=.0024)
    clump(k, 'Ladle', [((0, 0, -i * .010), (.0068, .0055, .009)) for i in range(17)] + [((0, -.010, -.185), (.034, .026, .024))], dteal, None, P(sx - .22, 1.212, B + .055), voxel=.0036, amp=.001)
    clump(k, 'WoodSpoon', [((0, 0, -i * .010), (.0070, .0060, .009)) for i in range(16)] + [((0, 0, -.178), (.022, .009, .034))], wood, None, P(sx - .11, 1.212, B + .055), voxel=.0036, amp=.001)
    clump(k, 'OvenMitt', [((0, 0, -.06), (.040, .013, .062)), ((0, 0, -.115), (.038, .014, .036)), ((.040, -.002, -.075), (.016, .012, .030))], teal, None, P(sx + .01, 1.225, B + .052), voxel=.0045, amp=.003); rslab(k, 'MittCuff', .076, .026, .030, cream, None, P(sx + .01, 1.205, B + .052), .009, amp=.002)
    cloth(k, 'RailCloth', .085, .15, cream, None, P(sx + .14, 1.222, B + .055), folds=1.5, depth=.008, drop=.05, seed=5)
    # ---- two drawings by a much younger hand, held up with lumps of clay
    for i, (x, y, w, h, r) in enumerate(((1.47, 1.42, .20, .26, -4), (1.70, 1.30, .22, .17, 5))):
        e = k.empty(f'Drawing{i}', P(x, y, B + .012)); e.rotation_euler = (0, math.radians(r), 0); rslab(k, f'Paper{i}', w, h, .005, M('dpaper', '#EDE5CD', .95), e, bevel=.002, amp=.0035, seed=i + 2); ink = dteal if i else teal
        for q in ((0, h / 2 - .012),): blob(k, f'Tack{i}', .010, M('dbrass', '#B59F48', .6), e, (q[0], -.006, q[1]), (1, .6, 1))
        if i == 0: clump(k, 'ScrawlA', [((.0 + .045 * math.cos(a), -.004, .02 + .045 * math.sin(a)), (.0055, .003, .0055)) for a in [j * .30 for j in range(21)]] + [((0, -.004, -.03 - j * .008), (.0055, .003, .006)) for j in range(9)] + [((-.03 + j * .008, -.004, -.06 + abs(j - 4) * .003), (.0055, .003, .0055)) for j in range(9)], ink, e, voxel=.0024)
        else: clump(k, 'ScrawlB', [((-.07 + j * .010, -.004, -.03 + .026 * abs(math.sin(j * .55))), (.0055, .003, .0055)) for j in range(15)] + [((.05 + .018 * math.cos(a), -.004, .035 + .018 * math.sin(a)), (.0055, .003, .0055)) for a in [j * .5 for j in range(13)]], ink, e, voxel=.0024)
    # ---- one tile is a replacement and does not match; two more rows of tiles
    tile, odd = M('dtile', '#D3CDB4', .5), M('dtile2', '#7FA39A', .5)
    for j in (1, 2):
        for i in range(17): x = -.25 + i * .165 + (.004 * rnd.uniform(-1, 1)); (not (.13 < x < 1.31 and j == 2)) and rslab(k, f'TileX{i}_{j}', .153, .070 if j == 2 else .116, .016, odd if (i, j) in ((2, 1), (9, 1), (6, 1)) else tile, None, P(x, .845 + .075 + .124 + (.097 if j == 2 else 0), B + .008 + rnd.uniform(0, .004)), .006, rot=(0, math.radians(rnd.uniform(-1.1, 1.1)), 0), amp=.002, seed=i, cuts=2)
    # ---- things with a pivot of their own
    e = k.empty('CounterLamp'); lathe(k, 'CLampFoot', rounded([(1e-7, 0), (.060, 0), (.066, .014), (.036, .040), (.046, .090), (.040, .13), (.014, .165), (.012, .21), (1e-7, .21)], .010), dteal, e, amp=.003, freq=12)
    lathe(k, 'CLampShade', dense(rounded([(.118, .185), (.112, .20), (.074, .315), (1e-7, .320)], .006), .012), k.flat('counterlamp', '#FFDFA8', .9, emit=1.0), e, amp=.003, freq=9)
    # jam jar: thick greenish glass, red jam two thirds up, cloth lid beside it, a knife with jam on it
    e = k.empty('JamJar'); lathe(k, 'JarJam', rounded([(1e-7, .006), (.036, .006), (.040, .014), (.040, .066), (.030, .070), (1e-7, .068)], .006), k.flat('jam', '#A80F24', .2), e, amp=.0014, freq=40)
    lathe(k, 'JarGlass', rounded([(1e-7, 0), (.040, 0), (.0445, .010), (.0445, .082), (.036, .094), (.036, .108), (.0325, .108), (.0325, .094), (.041, .080), (.041, .010), (1e-7, .005)], .006), k.flat('jarglass', '#DDEBE2', .1), e, amp=.0006)
    lathe(k, 'JarBand', rounded([(.0365, .094), (.0405, .096), (.0405, .106), (.0365, .108)], .002), cream, e, amp=.0008, ring=True)
    clump(k, 'JarDrip', [((.030, -.031, .092), (.007, .006, .008)), ((.031, -.0335, .078), (.0055, .004, .014)), ((.031, -.0335, .060), (.0068, .005, .009))], k.flat('jam', '#A80F24', .2), e, voxel=.0016, smooth=3)
    lathe(k, 'JarLid', rounded([(1e-7, 0), (.042, 0), (.044, .004), (.044, .015), (.040, .018), (1e-7, .018)], .004), dteal, e, (.095, -.020, .001), amp=.0012)
    e = k.empty('Knife'); clump(k, 'KnifeBlade', [((.012 * i, 0, .004), (.012, .0095, .0028)) for i in range(9)], M('dsteel', '#A9AFA8', .45), e, voxel=.0018, smooth=3); clump(k, 'KnifeGrip', [((-.014 - .010 * i, 0, .006), (.010, .0082, .0070)) for i in range(7)], wood, e, voxel=.0022); clump(k, 'KnifeJam', [((.078, 0, .0075), (.022, .009, .0032)), ((.058, .003, .0075), (.012, .006, .0026))], k.flat('jam', '#A80F24', .2), e, voxel=.0016, smooth=3)
    e = k.empty('Loaf'); rslab(k, 'LoafBoard', .34, .022, .20, wood, e, (0, 0, .011), .010, amp=.003); crust, crumb = M('dcrust', '#A98B4C', .95), M('dbread', '#E6D6A6', .95)
    clump(k, 'LoafBody', [((-.05 + i * .022, 0, .068), (.030, .056, .046)) for i in range(6)] + [((-.05 + i * .022, 0, .100), (.028, .062, .030)) for i in range(6)], crust, e, voxel=.004, amp=.004, freq=22); clump(k, 'LoafCut', [((.083, 0, .068), (.010, .049, .038)), ((.083, 0, .098), (.010, .054, .024))], crumb, e, voxel=.003, amp=.002, freq=60)
    for i in range(2): clump(k, f'LoafSlice{i}', [((.125 + i * .020, .004, .034 + i * .010), (.050, .050, .0085))], crumb, e, voxel=.003, amp=.002, freq=50, seed=i)
    e = k.empty('LemonBowl'); lathe(k, 'LemonDish', rounded([(1e-7, 0), (.046, 0), (.052, .008), (.110, .052), (.106, .058), (.050, .016), (1e-7, .012)], .006), teal, e, amp=.003, freq=12)
    for i, (x, y, z, m) in enumerate(((-.04, .01, .052, 0), (.035, .03, .050, 0), (.010, -.040, .052, 1), (.000, .010, .086, 0))): clump(k, f'Lemon{i}', [((x, y, z), (.036, .028, .028)), ((x + .034, y, z), (.010, .008, .008))], M('dlemon', '#D6B941', .8) if not m else M('dpear', '#93A052', .85), e, voxel=.0036, amp=.002, seed=i)
    e = k.empty('Towel'); cloth(k, 'TowelCloth', .24, .34, cream, e, (0, 0, 0), seed=1)
    for i, v in enumerate((.60, .68, .84)): cloth(k, f'TowelStripe{i}', .24, .34, teal, e, (0, 0, 0), seed=1, y0=v, y1=v + (.045 if i != 1 else .018), ny=6, lift=.0042)
    e = k.empty('Boots')
    for s in (-1, 1): clump(k, f'Boot{s}', [((s * .058, 0, .04 + i * .02), (.040, .046, .024)) for i in range(9)] + [((s * .058, -.05 - i * .018, .030), (.040 - .002 * i, .030, .030)) for i in range(4)] + [((s * .058, -.030, .008), (.044, .085, .012))], dteal if s < 0 else teal, e, voxel=.0055, amp=.004, seed=s)
    # a braided mat in front of the hall door
    e = k.empty('Mat')
    for i in range(6): R = .035 + i * .030; turned(k, f'MatRing{i}', [(R + .0165 * math.cos(a), .009 + .009 * math.sin(a)) for a in [math.radians(j * 30) for j in range(13)]], (teal, cream, dteal)[i % 3], e, segs=110, sy=.66, cap=False, shape=lambda x, y, z, a, i=i: (x, y, z + .0035 * math.sin(a * (10 + i * 7))), amp=.002, freq=16)
    return [(c, 'prop_squint_dressing.glb')]
