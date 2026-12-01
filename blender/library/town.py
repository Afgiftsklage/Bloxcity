# THE TOWN ("In This Town" universe): a whole toy town in one set.  Flat colours, no textures, everything static is merged
# into a handful of meshes so it stays cheap:  TownGround, TownHouses, TownStreet, TownTrees, TownFar, TownBunting.
#
# Stage map (x right, z toward camera, metres; characters stand at y = 0 everywhere):
#   MAIN STREET runs along x at z = 0 (road z -2.5..2.5, sidewalks out to z = +/-4.7).
#   CROSS STREETS run along z at x = -21 and x = +21.
#   TOWN SQUARE: x -7..7, z -19.5..-4.7 (north of Main Street): fountain (0,-10), two market stalls, TOWN HALL with a clock tower behind.
#   PICKLE'S general store: north side at x = -11.5, front z = -5.2 (hero shop: real interior, hinged door, breakable window).
#   BAKERY x = +11.5, POST OFFICE on the west side of the square, TOYS on the east side, CAFE at x = 29.5.
#   Houses line both sides of Main Street and the cross streets.  PARK: x 27..45, z 6..22 (pond, gazebo).
#   Beyond: outer houses, forest and hills all the way round (no world edge from the camera zone x -40..40, z -30..25, y 0..30).
# Separate, named objects (not merged):
#   ShopDoor_Pivot            rotation.y = -rad(105)*open (swings out onto the sidewalk)
#   ShopWindowGlass           the intact pane;  ShopWindowBroken: same pane with a ball-sized hole + cracks (hide one of the two)
#   ShopLight                 emissive ceiling panel inside the shop (material town_shoplight)
#   ClockTowerHourPivot / ClockTowerMinutePivot   rotation.z = -angle
#   TownFlagPivot             flag on the town hall (rotation.y to wave; scale.x 0.3 = hanging still)
#   TownBunting               the flag strings (hide for a plain street)
#   FountainWater             water jet (scale.y to animate)
# Materials to drive from code: town_win (all house windows: set emissive for dusk), town_lamp (street lamp glass),
#   town_shopwin (shop display windows), town_shoplight, town_water.  Lamp positions are in LAMPS (also in the manifest).
import math, random

LAMPS = []          # stage [x, y, z] of every street-lamp lantern, filled by build()
WALLS = ['#F6E3B4', '#F4C7A1', '#BFE3D0', '#BCD9F2', '#D8C8EE', '#FBE9A8', '#F2A99A', '#F7F3EA', '#C9E4A6', '#F3BCD0']
ROOFS = ['#C8553D', '#4E6E8E', '#3F8F86', '#7B4F7D', '#8A5A3C', '#D98A3A']
DOORS = ['#3F7CAC', '#D9534F', '#2E8B6A', '#F2B134', '#7A5CC9', '#E07A5F', '#2F4858']

def stall(k, add, e, awn='#E0554F', goods=('#F2A541', '#D9534F', '#7CC36A'), name=None):
    """Market stall, 2.2 m wide, front toward local +z.  add(obj) collects the parts; e = parent empty."""
    wood = k.flat('town_wood', '#B98552', 0.8); cloth2 = k.flat('town_awnwhite', '#FBF6EA', 0.8); cloth = k.flat('town_awn_' + awn, awn, 0.8)
    add(k.sbox('t', (0, 0.45, 0), (2.2, 0.9, 1.0), wood, e, bevel=0.03))
    add(k.sbox('t', (0, 0.93, 0), (2.3, 0.06, 1.1), k.flat('town_woodlight', '#D9B07A', 0.7), e, bevel=0.02))
    for sx in (-1.05, 1.05):
        for sz in (-0.45, 0.45): add(k.sbox('t', (sx, 1.5, sz), (0.07, 1.3, 0.07), wood, e, bevel=0.01))
    for i in range(6):
        add(k.sbox('t', (-0.96 + i * 0.385, 2.2, 0.08), (0.385, 0.05, 1.45), cloth if i % 2 == 0 else cloth2, e, bevel=0.0, rot=(0.2, 0, 0)))
        add(k.sbox('t', (-0.96 + i * 0.385, 1.96, 0.8), (0.385, 0.2, 0.03), cloth if i % 2 == 0 else cloth2, e, bevel=0.0))
    for i in range(3):      # three crates of goods, tilted toward the customer
        add(k.sbox('t', (-0.7 + i * 0.7, 1.02, 0.1), (0.6, 0.14, 0.7), wood, e, bevel=0.02, rot=(0.18, 0, 0)))
        gm = k.flat('town_goods_' + goods[i], goods[i], 0.5)
        for a in range(3):
            for b in range(3):
                add(k.ball('t', 0.085, k.P(-0.7 + i * 0.7 - 0.18 + a * 0.18, 1.15 - b * 0.03, -0.1 + b * 0.2), gm, e, segs=(8, 6)))

def build(k):
    c = k.new_collection('town'); k.BEVEL_SEGS = 1
    R = random.Random(11); P = k.P; pi = math.pi
    M = lambda n, h, r=0.8, **kw: k.flat('town_' + n, h, r, **kw)
    G = {n: [] for n in ('Ground', 'Houses', 'Street', 'Trees', 'Far')}
    tmp = []                                             # helper empties, removed after the merge
    A = lambda g: G[g].append
    def bx(g, cc, s, mat, par=None, bevel=0.03, rot=None): o = k.sbox('t', cc, s, mat, par, bevel=bevel, rot=rot); G[g].append(o); return o
    def cy(g, r, h, cc, mat, par=None, segs=16, r2=None, bevel=0.0, rot=None): o = k.cyl('t', r, h, P(*cc), mat, par, bevel=bevel, segs=segs, r2=r2, rot=rot); G[g].append(o); return o
    def bl(g, r, cc, mat, par=None, scale=(1, 1, 1), segs=(12, 8)): o = k.ball('t', r, P(*cc), mat, par, scale=scale, segs=segs); G[g].append(o); return o
    def cn(g, r, h, cc, mat, par=None, segs=12, r2=0.0, rot=None): o = k.cone('t', r, h, P(*cc), mat, par, rot=rot, segs=segs, r2=r2, bevel=0); G[g].append(o); return o
    def em(x, z, ry=0.0, y=0.0, par=None): e = k.empty('e', P(x, y, z), par); e.rotation_euler = (0, 0, ry); tmp.append(e); return e

    trim = M('trim', '#FBF6EA', 0.6); stone = M('stone', '#CFC8BC', 0.85); dark = M('dark', '#3A4050', 0.6)
    win = M('win', '#8FB8D8', 0.25); wood = M('wood', '#B98552', 0.8); brass = M('brass', '#E0B24A', 0.35, metal=0.8)
    flowers = [M('flower' + str(i), h, 0.7) for i, h in enumerate(['#F2545B', '#F7C948', '#F78FB3', '#FFFFFF', '#B07CF2'])]
    greens = [M('leaf' + str(i), h, 0.9) for i, h in enumerate(['#5FB65A', '#7CCB5E', '#4FA36B', '#9AD36A'])]
    trunk = M('trunk', '#8A5A3C', 0.9)

    # ------------------------------------------------------------------ ground
    grass = M('grass', '#86C96B', 0.95); road = M('road', '#5C616E', 0.9); walk = M('sidewalk', '#B3AB9E', 0.9); line = M('line', '#F6F2E6', 0.8)
    cy('Ground', 112, 0.2, (0, -0.13, 0), grass, segs=64)
    def slab(x0, x1, z0, z1, mat, top=0.0, t=0.1): bx('Ground', ((x0 + x1) / 2, top - t / 2, (z0 + z1) / 2), (x1 - x0, t, z1 - z0), mat, bevel=0)
    slab(-84, 84, -2.5, 2.5, road)
    for sx in (-1, 1):
        cx = sx * 21
        slab(cx - 2.5, cx + 2.5, -84, -2.5, road); slab(cx - 2.5, cx + 2.5, 2.5, 84, road)
        for sz in (-1, 1):
            z0, z1 = (4.7, 84) if sz > 0 else (-84, -4.7)
            slab(cx - 4.7, cx - 2.5, z0, z1, walk); slab(cx + 2.5, cx + 4.7, z0, z1, walk)
    for sz in (-1, 1):
        z0, z1 = (2.5, 4.7) if sz > 0 else (-4.7, -2.5)
        for x0, x1 in ((-84, -23.5), (-18.5, 18.5), (23.5, 84)): slab(x0, x1, z0, z1, walk)
        for sx in (-1, 1): slab(sx * 21 - 4.7, sx * 21 - 2.5, z0, z1, walk); slab(sx * 21 + 2.5, sx * 21 + 4.7, z0, z1, walk)
    for i in range(-40, 41):                                              # centre dashes
        x = i * 2.0
        if abs(abs(x) - 21) > 4.5: slab(x - 0.5, x + 0.5, -0.07, 0.07, line, 0.006, 0.012)
    for sx in (-1, 1):
        for i in range(3, 40):
            for sz in (-1, 1): slab(sx * 21 - 0.07, sx * 21 + 0.07, sz * (i * 2.0) - 0.5, sz * (i * 2.0) + 0.5, line, 0.006, 0.012)
    for cx in (-16.9, -3.0, 3.0, 16.9, -25.1, 25.1):                      # zebra crossings over Main Street
        for i in range(7): slab(cx - 0.9, cx + 0.9, -2.1 + i * 0.7 - 0.2, -2.1 + i * 0.7 + 0.2, line, 0.006, 0.012)
    for sx in (-1, 1):
        for cz in (-5.6, 5.6):
            for i in range(7): slab(sx * 21 - 2.1 + i * 0.7 - 0.2, sx * 21 - 2.1 + i * 0.7 + 0.2, cz - 0.9, cz + 0.9, line, 0.006, 0.012)
    plaza = M('plaza', '#C9AE86', 0.9); plaza2 = M('plaza2', '#B39368', 0.9)
    slab(-7.6, 7.6, -20.4, -4.7, plaza)
    cy('Ground', 4.6, 0.012, (0, 0.0, -10), plaza2, segs=48); cy('Ground', 3.6, 0.014, (0, 0.002, -10), plaza, segs=48)
    for i in range(-3, 4): slab(i * 2.1 - 0.06, i * 2.1 + 0.06, -20.4, -15.2, plaza2, 0.004, 0.008)
    for cx, cz, w, d in ((-6, 12, 30, 0), ):   pass

    # ------------------------------------------------------------------ houses
    def side(sd, w, d):
        return {'front': ((0, d / 2), (1, 0), (0, 1)), 'back': ((0, -d / 2), (-1, 0), (0, -1)),
                'right': ((w / 2, 0), (0, -1), (1, 0)), 'left': ((-w / 2, 0), (0, 1), (-1, 0))}[sd]
    def fb(g, S, cx, cy_, off, ww, wh, t, mat, par, bevel=0.015):
        o, u, n = S; pos = (o[0] + u[0] * cx + n[0] * off, cy_, o[1] + u[1] * cx + n[1] * off)
        return bx(g, pos, (ww, wh, t) if n[0] == 0 else (t, wh, ww), mat, par, bevel=bevel)
    def window(g, S, cx, cy_, par, ww=1.0, wh=1.15, shutters=None, box=False, lod=False, pane=None):
        fb(g, S, cx, cy_, 0.03, ww + 0.18, wh + 0.18, 0.07, trim, par); fb(g, S, cx, cy_, 0.06, ww, wh, 0.05, pane or win, par, bevel=0)
        if lod: return
        fb(g, S, cx, cy_, 0.085, 0.05, wh, 0.03, trim, par, bevel=0); fb(g, S, cx, cy_, 0.085, ww, 0.05, 0.03, trim, par, bevel=0)
        fb(g, S, cx, cy_ - wh / 2 - 0.1, 0.09, ww + 0.34, 0.08, 0.2, trim, par)
        if shutters:
            for s in (-1, 1): fb(g, S, cx + s * (ww / 2 + 0.24), cy_, 0.05, 0.34, wh + 0.1, 0.05, shutters, par)
        if box:
            fb(g, S, cx, cy_ - wh / 2 - 0.26, 0.2, ww + 0.1, 0.2, 0.26, wood, par)
            o, u, n = S
            for i in range(5):
                t = cx - ww / 2 + 0.1 + i * (ww - 0.2) / 4
                bl(g, 0.1, (o[0] + u[0] * t + n[0] * 0.2, cy_ - wh / 2 - 0.1, o[1] + u[1] * t + n[1] * 0.2), flowers[(i + int(cx * 7)) % 5], par, segs=(8, 6))
    def roof_gable(g, par, w, d, H, wm, rm, across=False):
        e = par
        if across:
            e = k.empty('e', (0, 0, 0), par); e.rotation_euler = (0, 0, pi / 2); tmp.append(e); w, d = d, w
        rise = min(d * 0.45, 2.7)
        A(g)(k.prism('t', w, d, rise, (0, H, 0), wm, e)); A(g)(k.gable('t', w, d, rise + 0.05, (0, H + 0.02, 0), rm, e, overhang=0.35, thick=0.16))
        return rise
    def house(x, z, ry, w=5.5, d=5.0, floors=1, wall=None, roof=None, door=None, kind=None, lod=False, g='Houses', flip=None, chimney=True):
        e = em(x, z, ry); H = 3.0 if floors == 1 else 5.3
        wall = wall or R.choice(WALLS); roof = roof or R.choice(ROOFS); door = door or R.choice(DOORS); kind = kind or R.choice(['gable', 'gable', 'front'])
        wm = M('wall_' + wall, wall, 0.85); rm = M('roof_' + roof, roof, 0.75); dm = M('door_' + door, door, 0.6)
        flip = R.choice([-1, 1]) if flip is None else flip
        bx(g, (0, H / 2, 0), (w, H, d), wm, e, bevel=0.05)
        rise = roof_gable(g, e, w, d, H, wm, rm, across=(kind == 'front'))
        F = side('front', w, d)
        if lod:
            for s in (-1, 1): window(g, F, s * w * 0.24, 1.6, e, lod=True)
            if floors == 2:
                for s in (-1, 1): window(g, F, s * w * 0.24, 4.0, e, lod=True)
            return e
        bx(g, (0, 0.14, 0), (w + 0.12, 0.28, d + 0.12), stone, e, bevel=0.03)
        dx = flip * w * 0.24
        fb(g, F, dx, 1.08, 0.03, 1.2, 2.2, 0.08, trim, e); fb(g, F, dx, 1.03, 0.06, 0.96, 2.04, 0.06, dm, e)
        fb(g, F, dx, 1.5, 0.095, 0.5, 0.5, 0.03, win, e, bevel=0)
        bl(g, 0.045, (dx + 0.34 * flip, 1.0, d / 2 + 0.11), brass, e, segs=(8, 6))
        bx(g, (dx, 0.07, d / 2 + 0.5), (1.6, 0.14, 0.9), stone, e, bevel=0.03)
        if R.random() < 0.5: bx(g, (dx, 2.42, d / 2 + 0.4), (1.7, 0.1, 0.9), rm, e, bevel=0.02, rot=(0.12, 0, 0))
        sh = dm if R.random() < 0.6 else None; fl = R.random() < 0.5
        window(g, F, -dx, 1.65, e, ww=1.3, shutters=sh, box=fl)
        if floors == 2:
            for s in (-1, 1): window(g, F, s * w * 0.24, 4.05, e, shutters=sh, box=(fl and s == 1))
        if kind == 'front': window(g, F, 0, H + rise * 0.38, e, ww=0.7, wh=0.7)
        for sd in ('left', 'right', 'back'):
            S = side(sd, w, d); L = d if sd != 'back' else w
            window(g, S, L * 0.2, 1.65, e); window(g, S, -L * 0.2, 1.65, e)
            if floors == 2: window(g, S, 0, 4.05, e)
        if chimney:
            cxx = -flip * w * 0.28
            bx(g, (cxx, H + rise * 0.55 + 0.6, -d * (0.0 if kind == 'front' else 0.2)), (0.6, 1.6, 0.6), M('brick', '#B8674A', 0.9), e, bevel=0.03)
            bx(g, (cxx, H + rise * 0.55 + 1.44, -d * (0.0 if kind == 'front' else 0.2)), (0.74, 0.12, 0.74), stone, e, bevel=0.02)
        r = R.random()
        if r < 0.45:                                                        # potted bushes by the door
            for s in (-1, 1):
                cy(g, 0.2, 0.3, (dx + s * 0.95, 0.15, d / 2 + 0.3), M('pot', '#C7724E', 0.8), e, r2=0.26); bl(g, 0.3, (dx + s * 0.95, 0.55, d / 2 + 0.3), R.choice(greens), e, segs=(8, 6))
        elif r < 0.8:                                                       # mailbox
            cy(g, 0.04, 1.0, (-dx * 0.2, 0.5, d / 2 + 0.55), dark, e, segs=8); bx(g, (-dx * 0.2, 1.05, d / 2 + 0.55), (0.26, 0.2, 0.4), dm, e, bevel=0.04)
        return e

    def shop(x, z, ry, name, wall, awn, w=7.0, d=6.0, H=3.7, door='#2F4858', sign_bg='#2F4858', two=False):
        """Shop with a flat roof, striped awning, lettered sign and a lit display window (material town_shopwin)."""
        e = em(x, z, ry); wm = M('wall_' + wall, wall, 0.85); dm = M('door_' + door, door, 0.6)
        HH = H + (2.3 if two else 0)
        bx('Houses', (0, HH / 2, 0), (w, HH, d), wm, e, bevel=0.05); bx('Houses', (0, 0.14, 0), (w + 0.12, 0.28, d + 0.12), stone, e)
        bx('Houses', (0, HH + 0.12, 0), (w + 0.3, 0.24, d + 0.3), trim, e, bevel=0.04); bx('Houses', (0, HH + 0.3, 0), (w - 0.4, 0.2, d - 0.4), M('roofflat', '#8D8F9A', 0.9), e, bevel=0)
        F = side('front', w, d); sw = M('shopwin', '#BFE0F0', 0.2)
        fb('Houses', F, -0.9, 1.5, 0.03, w - 2.6, 2.0, 0.08, trim, e); fb('Houses', F, -0.9, 1.5, 0.06, w - 2.9, 1.7, 0.05, sw, e, bevel=0)
        fb('Houses', F, w / 2 - 1.1, 1.08, 0.03, 1.2, 2.2, 0.08, trim, e); fb('Houses', F, w / 2 - 1.1, 1.03, 0.06, 0.96, 2.04, 0.06, dm, e)
        fb('Houses', F, w / 2 - 1.1, 1.45, 0.095, 0.6, 0.9, 0.03, sw, e, bevel=0)
        awning(e, 0, 2.75, d / 2, w - 0.6, awn)
        fb('Houses', F, 0, H - 0.25, 0.06, w * 0.78, 0.62, 0.1, M('sign_' + sign_bg, sign_bg, 0.6), e, bevel=0.04)
        A('Houses')(k.text('t', name, 0.42, P(0, H - 0.27, d / 2 + 0.12), trim, e, extrude=0.025))
        if two:
            for s in (-1, 0, 1): window('Houses', F, s * w * 0.3, H + 1.2, e, ww=1.0, wh=1.1)
        for sd in ('left', 'right'):
            S = side(sd, w, d); window('Houses', S, 0, 1.7, e, ww=1.4)
        return e
    def awning(e, cx, y, zf, w, col, depth=1.15):
        a = M('awn_' + col, col, 0.8); b = M('awnwhite', '#FBF6EA', 0.8); n = max(4, int(round(w / 0.5))); sw = w / n
        for i in range(n):
            bx('Houses', (cx - w / 2 + sw * (i + 0.5), y, zf + depth / 2), (sw, 0.05, depth + 0.1), a if i % 2 == 0 else b, e, bevel=0, rot=(0.3, 0, 0))
            bx('Houses', (cx - w / 2 + sw * (i + 0.5), y - 0.27, zf + depth + 0.02), (sw, 0.2, 0.03), a if i % 2 == 0 else b, e, bevel=0)

    # Main Street, north side (fronts at z = -5.2, facing +z) and south side (fronts at z = 5.2, facing -z)
    for i, x in enumerate((-42.5, -36.0, -29.5)): house(x, -5.2 - 2.5, 0, floors=1 + (i % 2), wall=WALLS[i], roof=ROOFS[i])
    for i, x in enumerate((36.0, 42.5)): house(x, -5.2 - 2.5, 0, floors=2 - (i % 2), wall=WALLS[i + 4], roof=ROOFS[i + 2])
    for i, x in enumerate((-13.0, -6.5, 0.0, 6.5, 13.0)):
        house(x, 5.2 + 2.5, pi, floors=(2, 1, 2, 1, 2)[i], wall=WALLS[(i * 3 + 1) % 10], roof=ROOFS[(i + 1) % 6], door=DOORS[i], kind=('gable', 'front', 'gable', 'front', 'gable')[i])
    for i, x in enumerate((-42.5, -36.0, -29.5)): house(x, 5.2 + 2.5, pi, floors=2 - (i % 2), wall=WALLS[(i + 6) % 10], roof=ROOFS[(i + 3) % 6])
    # cross streets: houses face the street
    for sx in (-1, 1):
        for j, z in enumerate((-14.5, -21.0, -27.5, 14.5, 21.0, 27.5)):
            if sx > 0 and z > 0: continue                                   # the park
            house(sx * 28.7, z, sx * -pi / 2, floors=1 + ((j + (sx > 0)) % 2))
        for j, z in enumerate((-25.0, -31.5, 14.2, 20.7, 27.2)):
            house(sx * 14.3, z, sx * pi / 2, floors=1 + (j % 2))
    # low-detail filler behind the front rows
    for x in (-6.5, 0.0, 6.5): house(x, 19.0, pi, lod=True, floors=1 + (x == 0)); house(x * 1.3, -33.5, 0, lod=True, floors=2)
    for x in (-42.5, -36.0, 36.0, 42.5): house(x, -18.5, 0, lod=True); house(x, 18.5 if x < 0 else 30.0, pi, lod=True)

    # shops
    shop(11.5, -5.2 - 3.0, 0, 'BAKERY', '#F7D9C4', '#E58FA8', sign_bg='#A8516E')
    shop(29.5, -5.2 - 3.0, 0, 'CAFE', '#CFE8D8', '#3F8F86', sign_bg='#2E6F68', two=True, w=6.0)
    shop(-10.7, -15.2, pi / 2, 'POST', '#F4D58D', '#D9534F', w=6.0, d=6.0, sign_bg='#C0392B')
    shop(10.7, -15.2, -pi / 2, 'TOYS', '#D8C8EE', '#F2B134', w=6.0, d=6.0, sign_bg='#6B4FB0')

    # ---- PICKLE'S: the hero shop (hollow, real interior).  Local frame: front at z = +3, facing +z.
    e = em(-11.5, -8.2, 0); w, d, H = 7.0, 6.0, 3.7; wm = M('wall_pickle', '#BFE3D0', 0.85); t = 0.2
    for cc, s in (((0, H / 2, -d / 2 + t / 2), (w, H, t)), ((-w / 2 + t / 2, H / 2, 0), (t, H, d)), ((w / 2 - t / 2, H / 2, 0), (t, H, d)),   # back, sides
                  ((-3.25, H / 2, d / 2 - t / 2), (0.5, H, t)), ((1.3, H / 2, d / 2 - t / 2), (0.65, H, t)), ((3.14, H / 2, d / 2 - t / 2), (0.72, H, t)),   # front piers
                  ((-1.0, 0.3, d / 2 - t / 2), (4.0, 0.6, t)), ((0, 3.15, d / 2 - t / 2), (w, 1.1, t)), ((2.2, 2.36, d / 2 - t / 2), (1.16, 0.48, t))):
        bx('Houses', cc, s, wm, e, bevel=0.02)
    bx('Houses', (0, H + 0.12, 0), (w + 0.3, 0.24, d + 0.3), trim, e, bevel=0.04); bx('Houses', (0, H + 0.3, 0), (w - 0.4, 0.2, d - 0.4), M('roofflat', '#8D8F9A', 0.9), e, bevel=0)
    bx('Houses', (0, 0.01, 0), (w - 0.3, 0.04, d - 0.3), M('shopfloor', '#C9A27A', 0.8), e, bevel=0)
    bx('Houses', (0, 0.14, -0.2), (w + 0.12, 0.28, d - 0.3), stone, e)
    F = side('front', w, d)
    for cx_, yy, ww, hh in ((-1.0, 0.62, 4.2, 0.1), (-1.0, 2.62, 4.2, 0.1), (-3.04, 1.6, 0.1, 2.1), (1.04, 1.6, 0.1, 2.1)): fb('Houses', F, cx_, yy, 0.0, ww, hh, 0.3, trim, e)
    awning(e, 0, 2.95, d / 2, w - 0.4, '#3F8F4F', depth=1.25)
    fb('Houses', F, 0, H - 0.22, 0.06, w * 0.8, 0.58, 0.1, M('sign_pickle', '#2E6B3A', 0.6), e, bevel=0.04)
    A('Houses')(k.text('t', "PICKLE'S", 0.4, P(0, H - 0.24, d / 2 + 0.12), trim, e, extrude=0.025))
    # interior: shelves with goods along the back and left walls, a counter, crates in the window
    shelf = M('woodlight', '#D9B07A', 0.7); goodsm = [M('goods' + str(i), h, 0.5) for i, h in enumerate(['#E4572E', '#F3A712', '#76B041', '#3D7EA6', '#A05195', '#F9DC5C'])]
    for row in range(4):
        bx('Houses', (-0.3, 0.55 + row * 0.6, -d / 2 + 0.42), (5.6, 0.05, 0.42), shelf, e, bevel=0)
        for i in range(22):
            if R.random() < 0.85:
                hh = R.choice([0.2, 0.26, 0.32, 0.38])
                (bx if R.random() < 0.6 else None) and bx('Houses', (-2.95 + i * 0.255, 0.58 + row * 0.6 + hh / 2, -d / 2 + 0.42), (0.19, hh, 0.22), R.choice(goodsm), e, bevel=0.02)
    bx('Houses', (-0.3, 1.35, -d / 2 + 0.25), (5.8, 2.7, 0.08), wood, e, bevel=0)
    bx('Houses', (1.6, 0.5, -0.6), (2.4, 1.0, 0.7), wood, e, bevel=0.03); bx('Houses', (1.6, 1.03, -0.6), (2.5, 0.06, 0.8), shelf, e, bevel=0.02)
    bx('Houses', (2.3, 1.2, -0.6), (0.4, 0.3, 0.36), dark, e, bevel=0.03)                                   # till
    for i in range(4):
        bx('Houses', (-2.4 + i * 0.95, 0.75, d / 2 - 0.65), (0.8, 0.3, 0.6), wood, e, bevel=0.02)
        for a in range(3):
            for b in range(2): bl('Houses', 0.11, (-2.62 + i * 0.95 + a * 0.22, 0.95, d / 2 - 0.78 + b * 0.24), goodsm[(i * 2 + a) % 6], e, segs=(8, 6))
    light = k.sbox('ShopLight', (0, H - 0.34, -0.2), (3.0, 0.05, 2.0), M('shoplight', '#FFF1CF', 0.5, emit=1.6), e, bevel=0)
    glass = k.glass('town_glass', '#DDF3FF', 0.22)
    pane = k.sbox('ShopWindowGlass', (-1.0, 1.62, d / 2 - 0.1), (4.0, 2.0, 0.02), glass, e, bevel=0)
    broken = broken_pane(k, 'ShopWindowBroken', 4.0, 2.0, (0.55, -0.1), glass, M('crack', '#FFFFFF', 0.4, emit=0.4)); broken.parent = e; broken.location = P(-1.0, 1.62, d / 2 - 0.1)
    droot, dpiv = k.door_unit('ShopDoor_', (2.2, 0.02, d / 2 - 0.1), 0.0, color='#2E6B3A', stub=False); droot.parent = e
    keep = [light, pane, broken]

    # ------------------------------------------------------------------ town hall + clock tower
    e = em(0, -23.6, 0); hw = M('wall_hall', '#F7F3EA', 0.85); hr = M('roof_hall', '#4E6E8E', 0.75)
    bx('Houses', (0, 2.9, 0), (13, 5.8, 6), hw, e, bevel=0.06); bx('Houses', (0, 0.2, 0.3), (13.4, 0.4, 6.8), stone, e)
    roof_gable('Houses', e, 13, 6, 5.8, hw, hr)
    for i in range(4): bx('Houses', (0, 0.35 - i * 0.1, 3.5 + i * 0.4), (7.0, 0.1, 0.5), stone, e, bevel=0.02)
    for s in (-2.7, -0.9, 0.9, 2.7): cy('Houses', 0.24, 3.9, (s, 2.35, 3.55), trim, e, segs=14); bx('Houses', (s, 4.38, 3.55), (0.7, 0.16, 0.7), trim, e)
    bx('Houses', (0, 4.75, 3.4), (7.2, 0.6, 1.0), trim, e, bevel=0.04)
    A('Houses')(k.prism('t', 1.0, 7.2, 1.3, (0, 5.05, 0), hw, em(0, 3.4, pi / 2, par=e)))
    A('Houses')(k.text('t', 'TOWN HALL', 0.36, P(0, 4.75, 3.93), dark, e, extrude=0.02))
    F = side('front', 13, 6)
    fb('Houses', F, 0, 1.6, 0.03, 1.9, 2.6, 0.08, trim, e); fb('Houses', F, 0, 1.55, 0.06, 1.6, 2.4, 0.06, M('door_hall', '#7A4E2D', 0.6), e)
    for s in (-4.6, -2.9, 2.9, 4.6): window('Houses', F, s, 1.9, e, wh=1.6); window('Houses', F, s, 4.4, e, wh=1.0)
    for sd in ('left', 'right', 'back'):
        S = side(sd, 13, 6)
        for s in ((-1.5, 1.5) if sd != 'back' else (-4.5, -1.5, 1.5, 4.5)): window('Houses', S, s, 1.9, e, wh=1.6); window('Houses', S, s, 4.4, e, wh=1.0)
    bx('Houses', (0, 8.0, -0.6), (2.8, 6.0, 2.8), hw, e, bevel=0.05); bx('Houses', (0, 11.1, -0.6), (3.2, 0.3, 3.2), trim, e, bevel=0.05)
    A('Houses')(k.cone('t', 2.3, 2.6, P(0, 11.2, -0.6), hr, e, segs=4, rot=(0, 0, pi / 4), bevel=0)); cy('Houses', 0.05, 1.2, (0, 14.3, -0.6), dark, e, segs=8); bl('Houses', 0.16, (0, 14.95, -0.6), brass, e)
    for sd, ry in (('front', 0), ('left', -pi / 2), ('right', pi / 2)):
        ce = em(0, -0.6, ry, par=e); cy('Houses', 0.95, 0.1, (0, 9.6, 1.42), trim, ce, segs=32, rot=(pi / 2, 0, 0)); cy('Houses', 1.05, 0.06, (0, 9.6, 1.4), dark, ce, segs=32, rot=(pi / 2, 0, 0))
        for h in range(12):
            a = h / 12 * 2 * pi; bx('Houses', (0.78 * math.sin(a), 9.6 + 0.78 * math.cos(a), 1.48), (0.06, 0.16 if h % 3 == 0 else 0.08, 0.02), dark, ce, bevel=0, rot=(0, -a, 0))
    for nm, L, wd in (('Hour', 0.5, 0.09), ('Minute', 0.75, 0.06)):
        pv = k.empty('ClockTower' + nm + 'Pivot', P(0, 9.6, 0.92 + (0.02 if nm == 'Minute' else 0)), e)
        keep.append(k.sbox('ClockTower' + nm + 'Hand', (0, L / 2 - 0.06, 0), (wd, L, 0.02), dark, pv, bevel=0)); pv.rotation_euler = (0, -(1.0 if nm == 'Hour' else 5.2), 0)
    cy('Houses', 0.05, 3.0, (4.5, 8.6, 1.0), dark, e, segs=8)
    fp = k.empty('TownFlagPivot', P(4.5, 9.6, 1.0), e); keep.append(k.sbox('TownFlag', (0.62, 0, 0), (1.2, 0.75, 0.02), M('flag', '#E0554F', 0.8), fp, bevel=0)); keep.append(k.sbox('TownFlagStripe', (0.62, 0, 0), (1.21, 0.2, 0.025), trim, fp, bevel=0))

    # ------------------------------------------------------------------ fountain + stalls on the square
    water = M('water', '#6EC3E8', 0.1)
    cy('Street', 2.3, 0.5, (0, 0.25, -10), stone, segs=32, bevel=0.05); cy('Street', 2.0, 0.06, (0, 0.47, -10), water, segs=32)
    cy('Street', 0.35, 1.3, (0, 0.65, -10), stone, segs=16); cy('Street', 0.9, 0.16, (0, 1.36, -10), stone, segs=24, r2=1.1); cy('Street', 0.95, 0.04, (0, 1.44, -10), water, segs=24)
    cy('Street', 0.14, 0.5, (0, 1.65, -10), stone, segs=12)
    keep.append(k.cyl('FountainWater', 0.07, 0.7, P(0, 2.2, -10), water, None, bevel=0, segs=10, r2=0.16))
    stall(k, A('Street'), em(4.9, -13.2, -pi / 2), '#E0554F', ('#F2A541', '#D9534F', '#7CC36A'))
    stall(k, A('Street'), em(-4.9, -17.2, pi / 2), '#3D7EA6', ('#9FD3E6', '#C8D3DC', '#F28F6B'))

    # ------------------------------------------------------------------ street furniture
    lampm = M('lamp', '#FFF3C4', 0.3, emit=0.6); iron = M('iron', '#2F4858', 0.5)
    def lamp(x, z):
        cy('Street', 0.16, 0.3, (x, 0.15, z), iron, segs=12); cy('Street', 0.065, 3.3, (x, 1.8, z), iron, segs=10)
        bx('Street', (x, 3.72, z), (0.34, 0.44, 0.34), lampm, bevel=0.04); bx('Street', (x, 3.47, z), (0.44, 0.07, 0.44), iron, bevel=0.02)
        cn('Street', 0.34, 0.26, (x, 3.94, z), iron, segs=4, rot=(0, 0, pi / 4)); LAMPS.append([x, 3.72, z])
    for x in (-40, -30, -14, 14, 30, 40): lamp(x, -3.0)
    for x in (-35, -26, -10, 0, 10, 26, 35): lamp(x, 3.0)
    for x, z in ((-6.6, -6.4), (6.6, -6.4), (-6.6, -18.6), (6.6, -18.6)): lamp(x, z)
    for sx in (-1, 1):
        for z in (-28, -15, 15, 28): lamp(sx * 18.0, z)
    def bench(x, z, ry=0.0):
        e = em(x, z, ry)
        for s in (-0.7, 0.7): bx('Street', (s, 0.25, 0), (0.08, 0.5, 0.5), iron, e, bevel=0.01)
        bx('Street', (0, 0.5, 0.02), (1.7, 0.06, 0.5), wood, e, bevel=0.02); bx('Street', (0, 0.85, -0.22), (1.7, 0.4, 0.06), wood, e, bevel=0.02, rot=(-0.15, 0, 0))
    def bin_(x, z): cy('Street', 0.24, 0.8, (x, 0.4, z), M('bin', '#3F8F86', 0.6), segs=12, r2=0.28); cy('Street', 0.3, 0.06, (x, 0.83, z), iron, segs=12)
    def hydrant(x, z):
        red = M('hydrant', '#E0483C', 0.5); cy('Street', 0.13, 0.55, (x, 0.275, z), red, segs=10); bl('Street', 0.14, (x, 0.58, z), red, segs=(10, 6)); cy('Street', 0.06, 0.34, (x, 0.38, z), red, segs=8, rot=(0, pi / 2, 0))
    def postbox(x, z):
        red = M('postbox', '#D7263D', 0.5); cy('Street', 0.28, 1.1, (x, 0.55, z), red, segs=14); cy('Street', 0.31, 0.12, (x, 1.14, z), red, segs=14, r2=0.2); bx('Street', (x, 0.85, z + 0.27), (0.3, 0.05, 0.04), dark, bevel=0)
    def planter(x, z, n=3):
        bx('Street', (x, 0.22, z), (1.5, 0.44, 0.6), M('planter', '#B98552', 0.8), bevel=0.04)
        for i in range(5): bl('Street', 0.2, (x - 0.5 + i * 0.25, 0.52, z + R.uniform(-0.1, 0.1)), R.choice(greens[:2] + flowers), segs=(8, 6))
    def sign(x, z, col='#D7263D', ry=0.0, round_=True):
        e = em(x, z, ry); cy('Street', 0.04, 2.4, (0, 1.2, 0), M('pole', '#9AA0A8', 0.5), e, segs=8)
        if round_: cy('Street', 0.3, 0.04, (0, 2.3, 0.03), M('sign_' + col, col, 0.5), e, segs=20, rot=(pi / 2, 0, 0)); bx('Street', (0, 2.3, 0.06), (0.36, 0.08, 0.02), trim, e, bevel=0)
        else: bx('Street', (0, 2.3, 0.03), (0.6, 0.5, 0.04), M('sign_' + col, col, 0.5), e, bevel=0.03)
    for x, z, ry in ((-3.2, 4.1, pi), (3.4, 4.1, pi), (-3.6, -7.3, pi / 2), (3.6, -7.3, -pi / 2), (-2.6, -13.2, 0.6), (2.6, -7.0, -0.5), (-32, 4.1, pi), (33, -4.1, 0), (-17.2, -12, pi / 2), (17.2, 12, -pi / 2)): bench(x, z, ry)
    for x, z in ((-1.8, 4.2), (6.0, -4.2), (-8.3, -4.3), (-6.9, -12), (6.9, -9), (24.6, 4.2), (-24.6, -4.2), (32, 4.2)): bin_(x, z)
    for x, z in ((-16.9, 3.1), (16.9, -3.1), (-38, 3.1), (38, -3.1)): hydrant(x, z)
    postbox(-7.9, -11.6); postbox(15.9, 3.3)
    for x, z in ((8.6, -4.25), (14.4, -4.25), (-6.9, -15.5), (6.9, -12.3), (26.6, -4.25), (32.4, -4.25), (-3.0, -19.6), (3.0, -19.6)): planter(x, z)
    sign(-17.4, 3.2, '#D7263D', pi / 2); sign(17.4, -3.2, '#D7263D', -pi / 2); sign(24.6, 3.2, '#3D7EA6', -pi / 2, False); sign(-24.6, -3.2, '#3D7EA6', pi / 2, False)
    # bus stop shelter on the south side
    e = em(5.2, 4.0, pi); bsm = M('busstop', '#3D7EA6', 0.5)
    for s in (-1.3, 1.3): bx('Street', (s, 1.2, -0.45), (0.08, 2.4, 0.08), bsm, e, bevel=0.01); bx('Street', (s, 1.2, 0.35), (0.08, 2.4, 0.08), bsm, e, bevel=0.01)
    bx('Street', (0, 2.44, 0), (3.0, 0.1, 1.3), bsm, e, bevel=0.03); bx('Street', (0, 1.3, -0.47), (2.6, 1.7, 0.03), k.glass('town_glass', '#DDF3FF', 0.22), e, bevel=0)
    bx('Street', (0, 0.5, -0.2), (2.2, 0.07, 0.4), wood, e, bevel=0.02); cy('Street', 0.04, 2.6, (1.9, 1.3, 0.3), M('pole', '#9AA0A8', 0.5), e, segs=8)
    bx('Street', (1.9, 2.4, 0.3), (0.5, 0.5, 0.05), M('bussign', '#F2B134', 0.5), e, bevel=0.03); A('Street')(k.text('t', 'BUS', 0.17, P(1.9, 2.4, 0.335), dark, e, extrude=0.01))
    # picket fences + hedges between houses
    fence = M('fence', '#FBF6EA', 0.7)
    def picket(x0, z0, x1, z1):
        n = max(2, int(math.hypot(x1 - x0, z1 - z0) / 0.28)); ry = math.atan2(-(z1 - z0), x1 - x0)
        for i in range(n + 1):
            u = i / n; bx('Street', (x0 + (x1 - x0) * u, 0.4, z0 + (z1 - z0) * u), (0.12, 0.8, 0.04), fence, bevel=0, rot=(0, 0, ry))
        for y in (0.25, 0.6): bx('Street', ((x0 + x1) / 2, y, (z0 + z1) / 2), (math.hypot(x1 - x0, z1 - z0), 0.07, 0.03), fence, bevel=0, rot=(0, 0, ry))
    def hedge(x0, z0, x1, z1, h=0.9):
        ry = math.atan2(-(z1 - z0), x1 - x0); bx('Trees', ((x0 + x1) / 2, h / 2, (z0 + z1) / 2), (math.hypot(x1 - x0, z1 - z0), h, 0.7), greens[2], bevel=0.15, rot=(0, 0, ry))
    for x in (-9.75, -3.25, 3.25, 9.75): picket(x, 5.4, x, 10.0)
    for x in (-39.25, -32.75): picket(x, -5.4, x, -10.0); picket(x, 5.4, x, 10.0)
    picket(39.25, -5.4, 39.25, -10.0)
    hedge(26.4, 5.3, 34.5, 5.3); hedge(37.5, 5.3, 46, 5.3); hedge(26.2, 5.3, 26.2, 22.5); hedge(26.2, 22.5, 46, 22.5); hedge(46, 5.3, 46, 22.5)

    # ------------------------------------------------------------------ trees
    def tree(x, z, s=1.0, kind=None, g='Trees'):
        kind = kind or R.choice(['round', 'round', 'round', 'pine', 'blossom'])
        if kind == 'pine':
            cy(g, 0.14 * s, 0.9 * s, (x, 0.45 * s, z), trunk, segs=8); gm = greens[2]
            for i, (r, h, y) in enumerate(((1.15, 1.6, 0.7), (0.9, 1.4, 1.6), (0.6, 1.2, 2.5))): cn(g, r * s, h * s, (x, y * s, z), gm, segs=9)
        else:
            cy(g, 0.16 * s, 1.7 * s, (x, 0.85 * s, z), trunk, segs=8, r2=0.11 * s); gm = M('blossom', '#F7B6CE', 0.9) if kind == 'blossom' else R.choice(greens)
            bl(g, 1.15 * s, (x, 2.5 * s, z), gm, segs=(12, 8), scale=(1, 1, 0.9))
            bl(g, 0.75 * s, (x + 0.7 * s, 2.1 * s, z + 0.2 * s), gm, segs=(10, 6)); bl(g, 0.7 * s, (x - 0.65 * s, 2.2 * s, z - 0.25 * s), gm, segs=(10, 6)); bl(g, 0.65 * s, (x + 0.1 * s, 3.2 * s, z), gm, segs=(10, 6))
    for x in (-33, -17.2, -5, 5, 17.2, 33, 44): tree(x, 3.7 if x not in (-17.2, 17.2) else 9, 0.9, 'round')
    for x in (-44, -33, -26.3, 20, 25.5, 39.3): tree(x, -3.8 if abs(x) > 26 else -9, 0.9, 'round' if x != 39.3 else 'blossom')
    for x, z in ((-5.9, -8), (5.9, -16.5)): tree(x, z, 0.8, 'blossom')
    for x in (-13, -6.5, 0, 6.5, 13, -42.5, -36, -29.5): tree(x + R.uniform(-1, 1), 13.5 + R.uniform(0, 1.5), R.uniform(0.9, 1.3))
    for x in (-42.5, -36, -29.5, 36, 42.5, 11.5, -11.5, 29.5): tree(x + R.uniform(-1.5, 1.5), -13.5 - R.uniform(1.5, 3.5) - (6 if abs(x) == 11.5 else 0), R.uniform(0.9, 1.3))
    for sx in (-1, 1):
        for z in (-18, -24, -31, 18, 24, 31):
            if not (sx > 0 and z > 0): tree(sx * 33.5 + R.uniform(-1, 1), z + R.uniform(-1, 1), R.uniform(0.9, 1.3))
        for z in (-21.5, -28.2, -35, 17.4, 24, 31): tree(sx * 10.2 + R.uniform(-0.5, 0.5), z, R.uniform(0.8, 1.1))
    # park: pond, gazebo, paths, flower beds
    slab(34.5, 37.5, 4.7, 9.0, plaza); slab(28.5, 44.0, 9.0, 10.6, plaza); slab(35.2, 36.8, 10.6, 20.5, plaza)
    cy('Ground', 3.3, 0.02, (40.5, 0.0, 15.5), M('sand', '#EAD9A8', 0.9), segs=28); cy('Ground', 3.0, 0.03, (40.5, 0.0, 15.5), water, segs=28)
    e = em(31.2, 15.2); cy('Street', 2.4, 0.3, (0, 0.15, 0), stone, e, segs=8, bevel=0.03)
    for i in range(8):
        a = i / 8 * 2 * pi + pi / 8; cy('Street', 0.09, 2.6, (2.1 * math.cos(a), 1.6, 2.1 * math.sin(a)), trim, e, segs=8)
    cn('Street', 2.9, 1.5, (0, 2.9, 0), M('roof_gazebo', '#D9534F', 0.75), e, segs=8); bl('Street', 0.18, (0, 4.45, 0), brass, e)
    for x, z, s in ((28.0, 7.5, 1.2), (44.3, 7.4, 1.1), (27.8, 20.8, 1.3), (44.2, 20.6, 1.2), (33.5, 20.5, 1.0), (38.5, 11.8, 0.9), (30.0, 11.6, 0.8), (43.6, 12.5, 1.0)): tree(x, z, s)
    for x, z in ((33.0, 7.0), (39.0, 7.0), (42.0, 19.8)):
        cy('Ground', 1.1, 0.12, (x, 0.04, z), M('soil', '#8A5A3C', 0.9), segs=14)
        for i in range(14): a = R.uniform(0, 6.28); r = R.uniform(0, 0.9); bl('Trees', 0.17, (x + r * math.cos(a), 0.2, z + r * math.sin(a)), R.choice(flowers), segs=(6, 4))
    bench(36.0, 12.0, pi); bench(37.6, 17.0, -pi / 2); bench(40.5, 11.4, 0)

    # ------------------------------------------------------------------ far ring: outer houses, forest, hills (hides the world edge)
    k.BEVEL_SEGS = 1; n = 0
    while n < 70:
        a = R.uniform(0, 2 * pi); r = R.uniform(40, 78); x, z = r * math.cos(a), r * math.sin(a)
        if (abs(x) < 49 and abs(z) < 37) or abs(z) < 7 or abs(abs(x) - 21) < 7: continue
        if any(math.hypot(x - o[0], z - o[1]) < 8 for o in FAR): continue
        FAR.append((x, z)); n += 1
        e = em(x, z, math.atan2(-x, -z) + R.uniform(-0.3, 0.3)); w, d, H = R.uniform(5, 7), R.uniform(4.5, 6), R.choice([3.0, 3.0, 5.3])
        wm = M('wall_' + (wc := R.choice(WALLS)), wc, 0.85); rm = M('roof_' + (rc := R.choice(ROOFS)), rc, 0.75)
        bx('Far', (0, H / 2, 0), (w, H, d), wm, e, bevel=0); A('Far')(k.prism('t', w, d, d * 0.45, (0, H, 0), wm, e)); A('Far')(k.gable('t', w, d, d * 0.45 + 0.05, (0, H + 0.02, 0), rm, e, overhang=0.3, thick=0.16))
        for s in (-1, 1): bx('Far', (s * w * 0.24, 1.6, d / 2 + 0.03), (1.0, 1.1, 0.05), win, e, bevel=0)
    items = []
    for i in range(520):
        a = R.uniform(0, 2 * pi); r = R.uniform(50, 100); x, z = r * math.cos(a), r * math.sin(a)
        if abs(z) < 5 or abs(abs(x) - 21) < 5 or any(math.hypot(x - o[0], z - o[1]) < 6 for o in FAR): continue
        items.append((x, z, R.uniform(4.5, 8.5), R.uniform(1.6, 2.6)))
    G['Far'].append(k.forest('t', items, M('forest', '#4F9A63', 0.95)))
    hills = [M('hill0', '#78BF68', 0.95), M('hill1', '#6CB36A', 0.95), M('hill2', '#8CCB74', 0.95)]
    for i in range(22):
        a = i / 22 * 2 * pi + R.uniform(-0.08, 0.08); r = R.uniform(96, 108); rad = R.uniform(22, 32)
        bl('Far', rad, (r * math.cos(a), -2, r * math.sin(a)), hills[i % 3], scale=(1, 1, R.uniform(0.42, 0.7)), segs=(20, 10))
    for a in (0, pi / 2, pi, 3 * pi / 2):   # a big hill closes each road
        bl('Far', 30, (104 * math.cos(a) if a in (0, pi) else (21 if a < pi else -21), -2, 104 * math.sin(a) if a not in (0, pi) else 0), hills[0], scale=(1, 1, 0.55), segs=(20, 10))
    for sx in (-1, 1):
        for sz in (-1, 1): bl('Far', 30, (sx * 21, -2, sz * 104), hills[1], scale=(1, 1, 0.55), segs=(20, 10))

    # ------------------------------------------------------------------ bunting (own object: hide it for a plain street)
    bunt = bunting(k, [((-8.0, 3.9, -5.15), (8.0, 3.9, -5.15)), ((-9.6, 3.85, -5.1), (-9.6, 3.25, 5.1)), ((9.6, 3.85, -5.1), (9.6, 3.25, 5.1))],
                   [M('bunt' + str(i), h, 0.8) for i, h in enumerate(['#E0554F', '#F2B134', '#3F8F86', '#3D7EA6', '#F78FB3'])], M('string', '#F6F2E6', 0.8))

    # ------------------------------------------------------------------ merge
    for g, objs in G.items(): k.merge('Town' + g, [o for o in objs if o is not None])
    for o in tmp:
        if not o.children: k.bpy.data.objects.remove(o, do_unlink=True)
    k.BEVEL_SEGS = 3
    return [(c, 'set_town.glb')]

FAR = []

def broken_pane(k, name, w, h, hole, glass, crack):
    """Glass pane (stage x/y plane) with a jagged ball-sized hole at `hole` (x, y from the centre) and cracks radiating from it."""
    import bmesh
    from mathutils import Vector
    bm = bmesh.new(); R = random.Random(5); hx, hy = hole
    outer = [bm.verts.new((x, 0, y)) for x, y in ((-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2))]
    n = 14; inner = []
    for i in range(n):
        a = i / n * 2 * math.pi; r = 0.2 + (0.13 if i % 2 else 0.0) + R.uniform(0, 0.05)
        inner.append(bm.verts.new((hx + r * math.cos(a), 0, hy + r * math.sin(a))))
    edges = [bm.edges.new((outer[i], outer[(i + 1) % 4])) for i in range(4)] + [bm.edges.new((inner[i], inner[(i + 1) % n])) for i in range(n)]
    bmesh.ops.triangle_fill(bm, use_beauty=True, use_dissolve=False, edges=edges)
    for f in bm.faces: f.material_index = 0
    for i in range(1, n, 2):                       # cracks from the outer points
        a = i / n * 2 * math.pi + R.uniform(-0.15, 0.15); L = R.uniform(0.2, 0.55); r0 = 0.3
        p0 = Vector((hx + r0 * math.cos(a), -0.004, hy + r0 * math.sin(a))); p1 = Vector((hx + (r0 + L) * math.cos(a + R.uniform(-0.2, 0.2)), -0.004, hy + (r0 + L) * math.sin(a)))
        p1.x = max(-w / 2, min(w / 2, p1.x)); p1.z = max(-h / 2, min(h / 2, p1.z))
        nrm = Vector((-(p1.z - p0.z), 0, p1.x - p0.x)).normalized() * 0.012
        f = bm.faces.new([bm.verts.new(p0 - nrm), bm.verts.new(p0 + nrm), bm.verts.new(p1)]); f.material_index = 1
    me = k.bpy.data.meshes.new(name + 'Mesh'); bm.to_mesh(me); bm.free(); me.materials.append(glass); me.materials.append(crack)
    ob = k.bpy.data.objects.new(name, me); k.col.objects.link(ob); return ob

def bunting(k, runs, mats, string):
    import bmesh
    bm = bmesh.new(); P = k.P; j = 0
    for (a, b) in runs:
        L = math.dist(a, b); n = int(L / 0.42)
        pts = []
        for i in range(n + 1):
            u = i / n; sag = 0.55 * 4 * u * (1 - u)
            pts.append((a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - sag, a[2] + (b[2] - a[2]) * u))
        for i in range(n):
            p, q = pts[i], pts[i + 1]
            f = bm.faces.new([bm.verts.new(P(p[0], p[1] + 0.012, p[2])), bm.verts.new(P(q[0], q[1] + 0.012, q[2])), bm.verts.new(P(q[0], q[1] - 0.012, q[2])), bm.verts.new(P(p[0], p[1] - 0.012, p[2]))]); f.material_index = len(mats)
            m = ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 0.36, (p[2] + q[2]) / 2); g = 0.07
            p2 = (p[0] + (q[0] - p[0]) * g, p[1], p[2] + (q[2] - p[2]) * g); q2 = (q[0] - (q[0] - p[0]) * g, q[1], q[2] - (q[2] - p[2]) * g)
            f = bm.faces.new([bm.verts.new(P(*p2)), bm.verts.new(P(*q2)), bm.verts.new(P(*m))]); f.material_index = j % len(mats); j += 1
    me = k.bpy.data.meshes.new('TownBuntingMesh'); bm.to_mesh(me); bm.free()
    for m in mats: me.materials.append(m)
    me.materials.append(string)
    ob = k.bpy.data.objects.new('TownBunting', me); k.col.objects.link(ob); return ob
