# Kids' bedroom (Dec 8 door test, every "something in my room at night" story).
# set_bedroom.glb: 4.2 x 4.6 m, periwinkle walls, star duvet.  Hero at head height: the tall closet.
#   ClosetDoorL_Pivot rotation.y = -rad(100)*open, ClosetDoorR_Pivot rotation.y = +rad(100)*open  (dark inside: ClosetDark)
#   BedroomDoor_Pivot rotation.y = -rad(105)*open   (right wall, opens onto a dark stub)
#   ToyChestLidPivot  rotation.x = -rad(100)*open
#   UnderBed: dark gap under the bed (0.22 m) for peeking eyes.  NightLight (material 'nightlight') is the practical;
#   ceiling glow stars use 'glowstar'.  Window: BedroomWin_* (night sky; swap material 'nightsky' for day).
import math, random

W, D, H = 4.2, 4.6, 2.6

def build(k):
    c = k.new_collection('bedroom')
    rnd = random.Random(8)
    wall = k.paint('bedroom_wall', '#8E9BD6')
    floor = k.pbr('bedroom_floor', 'floor')
    door_z, win_x = 1.25, 0.45
    k.room_shell('bedroom_', W, D, H, wall, floor, ceiling='#E9E6F5',
                 back=[(win_x, 1.18, 1.0, 1.98)], right=[(door_z, k.DOOR_W + 0.22, 0.0, k.DOOR_H + 0.1)])
    k.door_unit('BedroomDoor_', (W / 2, 0, door_z), rot_y=-math.pi / 2, color='#F2E8CF')
    k.window_unit('BedroomWin_', (win_x, 0, -D / 2), w=1.1, h=0.9, sill=1.04)
    for sx in (-1, 1):
        for j in range(3):
            k.scyl(f'Curtain{sx}{j}', 0.05, 1.5, (win_x + sx * (0.68 + j * 0.075), 1.32, -D / 2 + 0.1), k.flat('bedroom_curtain', '#F2C14E', 0.9), segs=14)
    k.cyl('CurtainRod', 0.015, 1.9, k.P(win_x, 2.1, -D / 2 + 0.1), k.flat('brass', '#C9A24B', 0.3, 1.0), rot=(0, math.pi / 2, 0), segs=12)

    # ---- bed against the left wall, head at the back; raised so there is a dark gap underneath
    bx, bz, bw, bl = -W / 2 + 0.56, -D / 2 + 1.0, 1.0, 1.9
    wood = k.paint('bed_wood', '#E7A977', tex='wood', nor=0.6)
    k.sbox('UnderBed', (bx, 0.005, bz), (bw - 0.06, 0.01, bl - 0.06), k.flat('underbed', '#08080C', 1.0), bevel=0)
    k.sbox('UnderBedBack', (bx, 0.12, bz), (bw - 0.08, 0.22, 0.02), k.flat('underbed', '#08080C'), bevel=0, rot=None)
    k.sbox('BedFrame', (bx, 0.3, bz), (bw + 0.06, 0.16, bl + 0.04), wood, bevel=0.03, tile=0.8)
    for j, (dx, dz) in enumerate([(-0.48, -0.92), (0.48, -0.92), (-0.48, 0.92), (0.48, 0.92)]):
        k.sbox(f'BedLeg{j}', (bx + dx, 0.12, bz + dz), (0.07, 0.24, 0.07), wood, bevel=0.012)
    k.sbox('Headboard', (bx, 0.75, -D / 2 + 0.06), (bw + 0.1, 0.95, 0.08), wood, bevel=0.04, tile=0.8)
    k.sbox('Footboard', (bx, 0.48, bz + bl / 2 + 0.02), (bw + 0.1, 0.5, 0.06), wood, bevel=0.03, tile=0.8)
    k.sbox('Mattress', (bx, 0.45, bz), (bw - 0.02, 0.14, bl - 0.04), k.flat('mattress', '#FBF6EE', 0.8), bevel=0.04)
    def stars(u, v):
        uu, vv = (u * 6) % 1, (v * 6) % 1
        if abs(uu - 0.5) + abs(vv - 0.5) * 1.6 < 0.18 and int(u * 6 + v * 6) % 2 == 0: return (1.0, 0.86, 0.35)
        return (0.2, 0.28, 0.58)
    duvet = k.img_mat('bedroom_duvet', (96, 96), stars, rough=0.9)
    k.sbox('Duvet', (bx + 0.02, 0.55, bz + 0.25), (bw + 0.08, 0.1, bl - 0.5), duvet, bevel=0.045, tile=0.6)
    k.sbox('DuvetFold', (bx + 0.02, 0.6, bz - 0.52), (bw + 0.06, 0.06, 0.24), duvet, bevel=0.03, tile=0.6, rot=(0.04, 0, 0))
    k.sbox('DuvetDrape', (bx + bw / 2 + 0.04, 0.42, bz + 0.25), (0.04, 0.3, bl - 0.5), duvet, bevel=0.02, tile=0.6)
    k.sbox('Pillow', (bx, 0.58, -D / 2 + 0.32), (0.62, 0.12, 0.34), k.flat('pillow', '#FFF7EA', 0.9), bevel=0.06, rot=(0.12, 0, 0.03))
    # plush bunny on the pillow
    bun = k.empty('Plush', k.P(bx + 0.24, 0.62, -D / 2 + 0.45))
    pm = k.paint('plush', '#F5D0C5', tex='blanket', rough=1.0, nor=1.0)
    k.ball('PlushBody', 0.07, (0, 0, 0.06), pm, bun, scale=(1, 0.9, 1.1)); k.ball('PlushHead', 0.055, (0, 0, 0.16), pm, bun)
    for sx in (-1, 1): k.ball(f'PlushEar{sx}', 0.022, (sx * 0.025, 0, 0.24), pm, bun, scale=(1, 0.6, 2.2))
    for sx in (-1, 1): k.ball(f'PlushEye{sx}', 0.008, (sx * 0.02, -0.05, 0.17), k.flat('dark', '#23232B', 0.5), bun)
    # nightstand + night light
    nx, nz = -W / 2 + 1.35, -D / 2 + 0.3
    k.sbox('Nightstand', (nx, 0.24, nz), (0.42, 0.48, 0.4), wood, bevel=0.03, tile=0.7)
    k.sbox('NightstandDrawer', (nx, 0.3, nz + 0.202), (0.34, 0.14, 0.02), k.flat('drawer', '#F2E3C6', 0.6), bevel=0.008)
    k.ball('NightstandKnob', 0.02, k.P(nx, 0.3, nz + 0.22), k.flat('brass', '#C9A24B'))
    k.scyl('NightLightBase', 0.07, 0.05, (nx, 0.505, nz), k.flat('nlbase', '#7B6CF6', 0.4), segs=24)
    bm = k.bmesh.new(); pts = []
    for i in range(10):
        rr = 0.09 if i % 2 == 0 else 0.04; a = math.pi / 2 + i * math.pi / 5; pts.append((rr * math.cos(a), rr * math.sin(a)))
    f_ = [bm.verts.new((x, -0.025, z)) for x, z in pts]; b_ = [bm.verts.new((x, 0.025, z)) for x, z in pts]
    cf, cb = bm.verts.new((0, -0.035, 0)), bm.verts.new((0, 0.035, 0))
    for i in range(10):
        j = (i + 1) % 10; bm.faces.new((cf, f_[j], f_[i])); bm.faces.new((cb, b_[i], b_[j])); bm.faces.new((f_[i], f_[j], b_[j], b_[i]))
    k.bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    k.finish('NightLight', bm, k.flat('nightlight', '#FFE7A0', 0.3, emit=4.0), k.P(nx, 0.62, nz), None, 0.008, uv=False)
    k.sbox('Book', (nx + 0.12, 0.5, nz + 0.05), (0.14, 0.03, 0.2), k.flat('book#17BEBB', '#17BEBB', 0.7), bevel=0.006, rot=(0, 0, 0.3))

    # ---- closet (hero): right wall, back half; two hinged doors, dark inside with clothes
    cw, ch, cd = 1.3, 2.15, 0.6
    cz = -0.95
    root = k.empty('Closet', k.P(W / 2 - cd, 0, cz)); root.rotation_euler = (0, 0, -math.pi / 2)
    cm = k.paint('closet_paint', '#F4EFE6', tex='wood', nor=0.4)
    k.sbox('ClosetBack', (0, ch / 2, -cd + 0.02), (cw, ch, 0.04), cm, root, bevel=0.01)
    for sx in (-1, 1): k.sbox(f'ClosetSide{sx}', (sx * (cw / 2 - 0.02), ch / 2, -cd / 2), (0.04, ch, cd), cm, root, bevel=0.015)
    k.sbox('ClosetTop', (0, ch - 0.02, -cd / 2), (cw, 0.04, cd), cm, root, bevel=0.015)
    k.sbox('ClosetCrown', (0, ch + 0.04, -cd / 2 + 0.02), (cw + 0.08, 0.08, cd + 0.06), cm, root, bevel=0.02)
    k.sbox('ClosetPlinth', (0, 0.04, -cd / 2), (cw, 0.08, cd), cm, root, bevel=0.01)
    k.sbox('ClosetDark', (0, ch / 2, -cd + 0.045), (cw - 0.08, ch - 0.1, 0.01), k.flat('closetdark', '#0B0B12', 1.0), root, bevel=0)
    k.cyl('ClosetRod', 0.012, cw - 0.08, k.P(0, 1.75, -cd / 2), k.flat('steel', '#C7CDD3', 0.25, 0.9), root, rot=(0, math.pi / 2, 0), segs=12)
    for j in range(5):   # hanging clothes as soft slabs
        cc = ['#E76F51', '#2A9D8F', '#E9C46A', '#8E6C8A', '#577590'][j]
        k.sbox(f'ClosetShirt{j}', (-0.45 + j * 0.22, 1.42, -cd / 2), (0.05, 0.62, 0.42), k.flat('shirt' + cc, cc, 0.9), root, bevel=0.02)
    k.sbox('ClosetShoebox', (0.3, 0.2, -cd / 2), (0.36, 0.2, 0.3), k.flat('shoebox', '#D9A86C', 0.8), root, bevel=0.01)
    for side, sx, sign in (('L', -1, -1), ('R', 1, 1)):
        pv = k.empty(f'ClosetDoor{side}_Pivot', k.P(sx * cw / 2, 0.08, 0.0), root)
        dw = cw / 2 - 0.01
        k.sbox(f'ClosetDoor{side}', (-sx * dw / 2, (ch - 0.12) / 2, 0.015), (dw, ch - 0.14, 0.03), cm, pv, bevel=0.01, tile=0.8)
        for q, (py, ph) in enumerate([((ch - 0.12) * 0.72, 0.7), ((ch - 0.12) * 0.27, 0.7)]):
            k.sbox(f'ClosetInset{side}{q}', (-sx * dw / 2, py, 0.034), (dw - 0.14, ph, 0.01), cm, pv, bevel=0.008)
        k.ball(f'ClosetKnob{side}', 0.025, k.P(-sx * (dw - 0.06), 1.0, 0.05), k.flat('brass', '#C9A24B'), pv)

    # ---- toy chest at the foot of the bed (lid opens; low, nothing to climb on)
    tx, tz = bx + 0.05, bz + bl / 2 + 0.38
    tc = k.paint('toychest', '#E15554', tex='wood', nor=0.5)
    k.sbox('ToyChest', (tx, 0.2, tz), (0.8, 0.4, 0.45), tc, bevel=0.03, tile=0.7)
    pv = k.empty('ToyChestLidPivot', k.P(tx, 0.4, tz - 0.23))
    k.sbox('ToyChestLid', (0, 0.03, 0.23), (0.84, 0.06, 0.48), tc, pv, bevel=0.025, tile=0.7)
    k.sbox('ToyChestInside', (tx, 0.37, tz), (0.72, 0.01, 0.37), k.flat('closetdark', '#0B0B12'), bevel=0)
    for j, cc in enumerate(['#FFC914', '#17BEBB', '#76B041']):
        k.sbox(f'ChestBlock{j}', (tx - 0.2 + j * 0.2, 0.06, tz + 0.36), (0.1, 0.1, 0.1), k.flat('toy' + cc, cc, 0.45), bevel=0.02, rot=(0, 0, j * 0.5))
    # rug, desk-less play corner: shelf with toys on the back wall left of the window, glow stars on the ceiling
    k.scyl('Rug', 0.85, 0.02, (0.35, 0.01, 0.3), k.img_mat('bedroom_rug', (64, 64), lambda u, v: (0.98, 0.83, 0.6) if int(math.hypot(u - 0.5, v - 0.5) * 12) % 2 else (0.95, 0.6, 0.55), rough=0.95), segs=48)
    k.sbox('WallShelf', (-0.55, 1.55, -D / 2 + 0.12), (0.7, 0.03, 0.22), wood, bevel=0.008, tile=0.6)
    k.sbox('ShelfRobot', (-0.72, 1.68, -D / 2 + 0.12), (0.1, 0.2, 0.08), k.flat('robot', '#9AA5B1', 0.3, 0.6), bevel=0.02)
    k.ball('ShelfBall', 0.06, k.P(-0.52, 1.63, -D / 2 + 0.12), k.flat('toyball', '#F25F5C', 0.35))
    k.sbox('ShelfBookA', (-0.33, 1.66, -D / 2 + 0.1), (0.04, 0.2, 0.15), k.flat('book#FFC914', '#FFC914', 0.7), bevel=0.005)
    k.sbox('ShelfBookB', (-0.28, 1.65, -D / 2 + 0.1), (0.04, 0.18, 0.15), k.flat('book#76B041', '#76B041', 0.7), bevel=0.005)
    gs = k.flat('glowstar', '#D8FFB0', 0.4, emit=1.2)
    for j in range(14):
        k.ball(f'GlowStar{j}', 0.035, k.P(rnd.uniform(-1.8, 1.8), H - 0.005, rnd.uniform(-2.0, 2.0)), gs, scale=(1, 1, 0.15), segs=(10, 6))
    k.sbox('KidPoster', (-W / 2 + 0.012, 1.55, 0.7), (0.01, 0.6, 0.45), k.img_mat('poster', (30, 40), lambda u, v: (0.98, 0.95, 0.85) if v < 0.15 else ((0.95, 0.4, 0.3) if (u - 0.5) ** 2 + (v - 0.6) ** 2 < 0.06 else (0.2, 0.25, 0.45)), rough=0.8), bevel=0)
    k.cyl('CeilingLamp', 0.25, 0.08, k.P(0, H - 0.04, 0), k.flat('ceilinglamp', '#FFF4DC', 0.4, emit=0.02), bevel=0.03)
    return [(c, 'set_bedroom.glb')]
