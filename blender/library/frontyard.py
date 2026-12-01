# Snowy night front yard (Dec 6 "street blackout", any outside-the-house story).
# set_frontyard.glb, stage space, metres.  The family house faces +z with its front wall at z = 0.
#   Front door:  FrontDoor_Pivot (rotation.y = -rad(105)*open swings it OUT toward the yard), warm lit hall behind.
#   House windows: HouseWin_* panes use material 'win_lit' (warm, emissive) or 'win_dark'; a blackout = set
#     win_lit emissiveIntensity to 0.  StreetLamp*Bulb uses 'streetlamp'; PorchLight uses 'porchlight'.
#   Christmas layer (hide for a non-Christmas story): every object starting with 'Xmas' (eave lights, wreath).
#   Snow layer: ground material 'yard_ground'; objects starting with 'Snow' (roof caps, sill snow, drifts).
#   No world edge: ground disc to r=38, a ring of neighbour houses (r 17-24), a merged pine tree line (r 27-34)
#     and a SkyDome (r=38.5, night gradient + stars, unlit).  QUALITY camera.far is 40, so everything sits inside it.
#     In code: SkyDome material fog=false; scene.fog = Fog('#1b2547', 14, 38).  Camera stays within |x|<9, 0.3<z<12.
import math, random

def house(k, p, x, z, rot, w, d, h, wall_col, roof_col, door_col, rnd, lit_ratio=0.6, detail=False):
    root = k.empty(p + 'Root', k.P(x, 0, z)); root.rotation_euler = (0, 0, rot)
    wall = k.paint(p + 'wall', wall_col, tex='planks' if not detail else 'wall', nor=0.6)
    k.sbox(p + 'Body', (0, h / 2, -d / 2), (w, h, d), wall, root, bevel=0.02, tile=1.5)
    rise = w * 0.32
    k.gable(p + 'Roof', w, d, rise, (0, h, -d / 2), k.paint(p + 'roof', roof_col, tex='roof', nor=0.8), root, overhang=0.3, tile=1.2)
    k.gable(p.replace('N', 'SnowN') + 'RoofSnow' if p.startswith('N') else 'SnowRoof_' + p, w * 0.99, d * 0.99, rise, (0, h + 0.1, -d / 2),
            k.flat('snowcap', '#F2F6FC', 0.85), root, overhang=0.33, thick=0.08)
    k.gable_wall(p + 'Gable', w, rise, (0, h, 0.0), wall, root)
    winlit, windark = k.flat('win_lit', '#FFC877', 0.4, emit=3.0), k.flat('win_dark', '#1E2440', 0.2)
    trim = k.flat('trim', k.TRIM, 0.5)
    cols = 3 if w > 6 else 2
    for row, wy in enumerate([1.1, 3.75] if h > 4 else [1.1]):
        for cidx in range(cols):
            wx = -w / 2 + w * (cidx + 0.5) / cols
            if row == 0 and abs(wx) < 0.9: continue          # door goes there
            m = winlit if rnd.random() < lit_ratio else windark
            k.sbox(f'{p}Win{row}{cidx}', (wx, wy + 0.5, 0.02), (0.9, 1.0, 0.04), m, root, bevel=0)
            for nm, c, s in [('T', (wx, wy + 1.05, 0.05), (1.06, 0.08, 0.08)), ('B', (wx, wy - 0.05, 0.07), (1.12, 0.08, 0.14)),
                             ('L', (wx - 0.49, wy + 0.5, 0.05), (0.08, 1.06, 0.08)), ('R', (wx + 0.49, wy + 0.5, 0.05), (0.08, 1.06, 0.08)),
                             ('V', (wx, wy + 0.5, 0.045), (0.04, 1.0, 0.03))]:
                k.sbox(f'{p}WinF{row}{cidx}{nm}', c, s, trim, root, bevel=0.01)
            k.sbox(f'Snow{p}Sill{row}{cidx}', (wx, wy + 0.01, 0.09), (1.08, 0.05, 0.14), k.flat('snowcap', '#F2F6FC'), root, bevel=0.02)
    if not detail:
        k.sbox(p + 'Door', (0, 1.0, 0.03), (0.95, 2.0, 0.06), k.flat(p + 'door', door_col, 0.5), root, bevel=0.015)
        k.sbox(p + 'DoorLight', (0.7, 2.25, 0.08), (0.1, 0.14, 0.08), k.flat('porchlight', '#FFE2A8', 0.4, emit=4.0), root, bevel=0.01)
    return root

def build(k):
    c = k.new_collection('frontyard')
    rnd = random.Random(21)
    R = 38.0
    # ---- ground: one big disc of snow, with a shovelled path and the road
    snow = k.paint('yard_ground', '#E4ECF6', tex='blanket', rough=0.92, nor=0.35)
    bm = k.bmesh.new(); k.bmesh.ops.create_circle(bm, cap_ends=True, segments=64, radius=R)
    k.finish('Ground', bm, snow, (0, 0, 0), None, 0, tile=2.5)
    path = k.pbr('yard_path', 'pavement')
    k.sbox('FrontPath', (0, 0.012, 4.4), (1.3, 0.024, 8.6), path, bevel=0.005, tile=1.2)
    k.sbox('Sidewalk', (0, 0.015, 9.6), (2 * R * 0.9, 0.03, 1.8), path, bevel=0.005, tile=1.2)
    k.sbox('Road', (0, 0.01, 13.2), (2 * R * 0.95, 0.02, 5.4), k.pbr('yard_road', 'asphalt'), bevel=0, tile=2.0)
    for sz in (10.55, 15.85):
        k.sbox(f'SnowBank{int(sz)}', (0, 0.09, sz), (2 * R * 0.9, 0.18, 0.5), k.flat('snowcap', '#F2F6FC', 0.85), bevel=0.08)
    # ---- the family house (detailed front)
    HW, HD, HH = 8.0, 7.0, 5.4
    wall = k.paint('house_wall', '#8FB8C9', tex='planks', nor=0.7)
    trim = k.flat('trim', k.TRIM, 0.5)
    door_x = 0.0
    # front wall with door opening + 4 windows, built from pieces so the door can open onto a lit hall
    k.wall_run('Wall_HouseFront', 'x', -0.1, -HW / 2, HW / 2, HH, 0.2, wall,
               [(door_x, k.DOOR_W + 0.22, 0, k.DOOR_H + 0.1), (-2.6, 1.0, 0.95, 2.1), (2.6, 1.0, 0.95, 2.1), (-2.2, 1.0, 3.45, 4.6), (2.2, 1.0, 3.45, 4.6), (0.0, 0.8, 3.55, 4.5)], tile=1.5)
    k.sbox('HouseBody', (0, HH / 2, -HD / 2 - 0.2), (HW, HH, HD - 0.4), wall, bevel=0.02, tile=1.5)
    k.gable('HouseRoof', HW, HD, 2.6, (0, HH, -HD / 2), k.paint('house_roof', '#7A3B3B', tex='roof', nor=0.9), overhang=0.45, tile=1.0)
    k.gable('SnowHouseRoof', HW * 0.99, HD * 0.99, 2.6, (0, HH + 0.11, -HD / 2), k.flat('snowcap', '#F2F6FC', 0.85), overhang=0.5, thick=0.1)
    k.gable_wall('HouseGable', HW, 2.6, (0, HH, -0.1), wall)
    k.sbox('Chimney', (2.3, HH + 2.2, -2.2), (0.8, 2.6, 0.8), k.pbr('house_brick', 'brick'), bevel=0.02, tile=0.8)
    k.sbox('SnowChimney', (2.3, HH + 3.53, -2.2), (0.9, 0.08, 0.9), k.flat('snowcap', '#F2F6FC'), bevel=0.03)
    k.door_unit('FrontDoor_', (door_x, 0, 0.0), rot_y=0.0, color='#C8443C', glow='#FFD9A0')
    for wx, wy, ww, wh, lit in [(-2.6, 0.95, 1.0, 1.15, True), (2.6, 0.95, 1.0, 1.15, True), (-2.2, 3.45, 1.0, 1.15, False), (2.2, 3.45, 1.0, 1.15, True), (0.0, 3.55, 0.8, 0.95, False)]:
        n = f'HouseWin_{int(wx * 10)}_{int(wy * 10)}'
        k.sbox(n, (wx, wy + wh / 2, -0.14), (ww, wh, 0.02), k.flat('win_lit', '#FFC877', 0.4, emit=3.0) if lit else k.flat('win_dark', '#1E2440', 0.2), bevel=0)
        for nm, cc, s in [('T', (wx, wy + wh + 0.04, 0.03), (ww + 0.16, 0.08, 0.1)), ('B', (wx, wy - 0.04, 0.06), (ww + 0.26, 0.08, 0.16)),
                          ('L', (wx - ww / 2 - 0.04, wy + wh / 2, 0.03), (0.08, wh + 0.16, 0.1)), ('R', (wx + ww / 2 + 0.04, wy + wh / 2, 0.03), (0.08, wh + 0.16, 0.1)),
                          ('V', (wx, wy + wh / 2, -0.08), (0.04, wh, 0.04)), ('H', (wx, wy + wh * 0.55, -0.08), (ww, 0.04, 0.04))]:
            k.sbox(n + 'F' + nm, cc, s, trim, bevel=0.01)
        k.sbox('Snow' + n + 'Sill', (wx, wy + 0.01, 0.1), (ww + 0.24, 0.05, 0.16), k.flat('snowcap', '#F2F6FC'), bevel=0.02)
        if wy < 2: # shutters
            for sx in (-1, 1): k.sbox(f'{n}Shutter{sx}', (wx + sx * (ww / 2 + 0.24), wy + wh / 2, 0.04), (0.36, wh + 0.1, 0.04), k.paint('shutter', '#2F5D6E', tex='planks', nor=0.5), bevel=0.01)
    # porch: step, roof, posts, light
    k.sbox('PorchStep', (door_x, 0.09, 0.55), (2.2, 0.18, 1.1), k.pbr('house_step', 'pavement'), bevel=0.02, tile=1.0)
    k.sbox('SnowPorchStepL', (door_x - 0.9, 0.19, 0.6), (0.35, 0.04, 0.9), k.flat('snowcap', '#F2F6FC'), bevel=0.02)
    k.sbox('PorchRoof', (door_x, 2.55, 0.65), (2.4, 0.12, 1.3), trim, bevel=0.02)
    k.sbox('SnowPorchRoof', (door_x, 2.64, 0.65), (2.45, 0.07, 1.33), k.flat('snowcap', '#F2F6FC'), bevel=0.03)
    for sx in (-1, 1): k.scyl(f'PorchPost{sx}', 0.06, 2.4, (door_x + sx * 1.05, 1.2, 1.2), trim, segs=16)
    k.sbox('PorchLight', (door_x + 0.75, 2.15, 0.08), (0.14, 0.22, 0.12), k.flat('porchlight', '#FFE2A8', 0.4, emit=5.0), bevel=0.02)
    k.sbox('DoorMat', (door_x, 0.185, 0.45), (0.9, 0.012, 0.5), k.flat('doormat', '#6B4F3A', 0.95), bevel=0.004)
    # Christmas layer: eave lights + wreath
    lights = [('xmas_red', '#FF4D5A'), ('xmas_gold', '#FFD27A'), ('xmas_green', '#6CFFB0'), ('xmas_blue', '#7FB8FF')]
    for i in range(34):
        x = -HW / 2 - 0.3 + (HW + 0.6) * i / 33
        mn, mc = lights[i % 4]
        k.ball(f'XmasEaveLight{i}', 0.05, k.P(x, HH - 0.08 - 0.06 * math.sin(i * 0.9) ** 2, 0.42), k.flat(mn, mc, 0.3, emit=6.0), segs=(10, 6))
    k.sbox('XmasEaveWire', (0, HH - 0.05, 0.42), (HW + 0.6, 0.012, 0.012), k.flat('dark', '#23232B', 0.5), bevel=0)
    wreath = k.empty('XmasWreath', k.P(door_x, 1.68, 0.1))
    for i in range(14):
        a = i / 14 * 2 * math.pi
        k.ball(f'XmasWreathLeaf{i}', 0.07, (0.17 * math.cos(a), -0.02, 0.17 * math.sin(a)), k.flat('leaf', '#2F7D4A', 0.6), wreath, scale=(1, 0.6, 1))
    k.ball('XmasWreathBow', 0.05, (0, -0.06, -0.19), k.flat('ribbon_#E63946', '#E63946', 0.3), wreath, scale=(1.6, 0.6, 1))
    # ---- yard: picket fence with gate gap, hedges, mailbox, a pine and a bare tree, street lamps
    picket = k.paint('fence', '#F4F1EA', tex='planks', nor=0.4)
    for side in (-1, 1):
        x0, x1 = (0.9, 7.6)
        for i in range(int((x1 - x0) / 0.26)):
            x = side * (x0 + i * 0.26)
            k.sbox(f'Picket{side}_{i}', (x, 0.42, 8.4), (0.1, 0.84, 0.04), picket, bevel=0.01, tile=0.5)
        for y in (0.25, 0.65):
            k.sbox(f'FenceRail{side}{int(y * 100)}', (side * (x0 + x1) / 2, y, 8.36), (x1 - x0, 0.07, 0.04), picket, bevel=0.008)
        k.sbox(f'SnowFenceTop{side}', (side * (x0 + x1) / 2, 0.86, 8.4), (x1 - x0, 0.04, 0.07), k.flat('snowcap', '#F2F6FC'), bevel=0.015)
        hedge = k.paint('hedge', '#2F6B3E', tex='blanket', rough=0.95, nor=1.5)
        k.sbox(f'Hedge{side}', (side * 2.8, 0.45, 0.9), (2.6, 0.9, 0.9), hedge, bevel=0.2, tile=0.5)
        k.sbox(f'SnowHedge{side}', (side * 2.8, 0.93, 0.9), (2.65, 0.1, 0.92), k.flat('snowcap', '#F2F6FC'), bevel=0.05)
        lx = side * 6.5
        k.scyl(f'StreetLamp{side}Pole', 0.07, 3.6, (lx, 1.8, 10.3), k.flat('lamppole', '#2B2F3A', 0.4, 0.6), segs=16)
        k.sbox(f'StreetLamp{side}Head', (lx, 3.68, 10.3), (0.4, 0.22, 0.4), k.flat('lamppole', '#2B2F3A'), bevel=0.04)
        k.sbox(f'StreetLamp{side}Bulb', (lx, 3.52, 10.3), (0.3, 0.06, 0.3), k.flat('streetlamp', '#FFE3A6', 0.3, emit=6.0), bevel=0.02)
    k.scyl('MailboxPost', 0.05, 1.0, (1.4, 0.5, 8.9), k.pbr('house_step', 'pavement'), segs=12)
    k.sbox('Mailbox', (1.4, 1.1, 8.9), (0.26, 0.26, 0.5), k.flat('mailbox', '#3E7CB1', 0.4, 0.3), bevel=0.08)
    k.sbox('SnowMailbox', (1.4, 1.25, 8.9), (0.28, 0.05, 0.52), k.flat('snowcap', '#F2F6FC'), bevel=0.02)
    pine = k.paint('pine', '#24573A', tex='blanket', rough=0.95, nor=1.0)
    k.forest('YardPine', [(-5.6, 4.2, 4.2, 1.3)], pine)
    k.forest('SnowYardPine', [(-5.6, 4.2, 4.15, 1.05)], k.flat('snowcap', '#F2F6FC'), segs=7)
    # snow drifts near the house
    for i, (x, z, s) in enumerate([(-3.9, 1.9, 0.9), (4.2, 2.3, 1.1), (5.6, 6.0, 0.8), (-3.0, 6.8, 0.7)]):
        k.ball(f'SnowDrift{i}', s, k.P(x, -s * 0.55, z), k.flat('snowcap', '#F2F6FC'), scale=(1.6, 1.0, 1.0), jitter=0.05)
    # ---- neighbour ring (r 17-24): across the street and wrapping round, all facing the yard
    cols = [('#D9A86C', '#4D3B5C'), ('#B5C99A', '#5B3A29'), ('#E8C4C4', '#3C4F76'), ('#C4B7E0', '#4A3B30'), ('#9CC5B9', '#6B2E2E'), ('#E6D5A8', '#2F4858')]
    ring = []
    for i, ang in enumerate([-75, -55, -35, -15, 5, 25, 45, 65, 85, 120, 150, 210, 240]):
        a = math.radians(ang); r = 21 + rnd.uniform(-2.5, 2.5)
        x, z = r * math.sin(a), r * math.cos(a) - 2 + (6 if abs(ang) < 90 else 0)
        if abs(ang) > 100: x, z = r * math.sin(a), r * math.cos(a) - 6
        rot = math.atan2(-x, -z)             # face the origin (blender z-rotation of stage +z front)
        wc, rc = cols[i % len(cols)]
        house(k, f'N{i:02d}_', x, z, rot, rnd.uniform(6.5, 8.5), 6.0, rnd.choice([3.0, 5.4]), wc, rc, '#6B4F3A', rnd, lit_ratio=0.55)
    # ---- tree line (merged) and sky dome
    trees = []
    for i in range(110):
        a = i / 110 * 2 * math.pi + rnd.uniform(-0.02, 0.02); r = rnd.uniform(28, 34)
        trees.append((r * math.sin(a), r * math.cos(a), rnd.uniform(6, 11), rnd.uniform(1.6, 2.6)))
    k.forest('TreeLine', trees, k.flat('treeline', '#14301F', 0.95))
    k.forest('SnowTreeLine', [(x, z, h * 0.98, r * 0.6) for x, z, h, r in trees], k.flat('snowcap_far', '#C9D3E6', 0.95))
    def sky(u, v):
        y = v * 2 - 1                                  # sphere uv: v 0 bottom .. 1 top
        t = max(0.0, min(1.0, (y + 0.05) / 0.75))
        hor, zen = (0.105, 0.145, 0.28), (0.02, 0.03, 0.09)
        col = tuple(hor[i] * (1 - t) + zen[i] * t for i in range(3))
        sr = random.Random(int(u * 512) * 7919 + int(v * 256))
        if y > 0.12 and sr.random() < 0.012: col = (0.9, 0.92, 1.0)
        return col
    skym = k.img_mat('skydome', (512, 256), sky, rough=1.0, emit=1.0)
    bm = k.bmesh.new(); k.bmesh.ops.create_uvsphere(bm, u_segments=48, v_segments=24, radius=R + 0.5, calc_uvs=True)
    k.bmesh.ops.reverse_faces(bm, faces=bm.faces)
    k.finish('SkyDome', bm, skym, (0, 0, -2.0), None, 0, uv=False)
    k.cyl('SkyMoon', 1.6, 0.05, k.P(-14, 22, -30), k.flat('moon', '#F4F1D0', 0.4, emit=6.0), rot=(math.pi / 2 - 0.45, 0, 0.45), segs=40, bevel=0)
    return [(c, 'set_frontyard.glb')]
