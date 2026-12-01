# Kitchen set (Dec 3 "candy too high", then any kitchen story).
# set_kitchen.glb: 4.6 x 4.4 m room, mint/cream check floor, butter-yellow walls.
#   Hero at head height: the tall cream fridge with the CandyJar on top (out of reach; no climbable furniture nearby).
#   Named moving parts (stage space; open = 0..1):
#     FridgeDoorPivot  rotation.y = +rad(100)*open   (main door, hinge on the right; reveals the lit interior to camera)
#     FreezerDoorPivot rotation.y = +rad(100)*open
#     OvenDoorPivot    rotation.x = +rad(80)*open    (hinge at the bottom)
#     KitchenDoor_Pivot rotation.y = -rad(105)*open  (left wall, opens onto a dark stub)
#     ClockHourPivot / ClockMinutePivot  rotation.z = -angle (wall clock on the right wall)
#     CandyJar (group: jar, lid CandyJarLid, candies) sits on the fridge; CandyJarLabel empty for a canvas label
#   Practical lights to motivate in code: PendantLamp (over the table), FridgeLight (inside), OvenGlow, window moon.
# prop_grabber.glb: toy grabber claw.  Origin at the grip; the pole runs along -y (down a hanging arm), so
#   char.hold('grabber', obj) with obj.position (0, -0.26, 0) puts it in the hand.  GrabberJawL/R: rotation.z = +/-rad(25)*open.
# prop_candyjar.glb: the same jar on its own (for close-ups / when it is carried).
import math, random

W, D, H = 4.6, 4.4, 2.7
BACK = -D / 2

def candy_jar(k, name, loc, parent=None):
    root = k.empty(name, loc, parent)
    k.cyl(name + 'Glass', 0.11, 0.22, (0, 0, 0.11), k.glass(), root, bevel=0.02, segs=40)
    k.cyl(name + 'Rim', 0.085, 0.03, (0, 0, 0.235), k.glass(), root, bevel=0.008, segs=40)
    k.cyl(name + 'Lid', 0.095, 0.04, (0, 0, 0.265), k.flat('jarlid', '#E8434F', 0.35), root, bevel=0.015, segs=40)
    k.ball(name + 'LidKnob', 0.025, (0, 0, 0.295), k.flat('jarlid', '#E8434F'), root)
    cols = ['#FF4D6D', '#FFD23F', '#3BCEAC', '#7B6CF6', '#FF8C42', '#F7F7F7', '#4CC9F0']
    rnd = random.Random(3); n = 0
    for layer in range(5):
        for j in range(7 - layer % 2):
            a = j / (7 - layer % 2) * 2 * math.pi + layer * 0.5; r = 0.06 + rnd.random() * 0.02
            c = cols[(n * 3 + layer) % len(cols)]
            k.ball(f'{name}Candy{n}', 0.024, (r * math.cos(a), r * math.sin(a), 0.03 + layer * 0.038), k.flat('candy' + c, c, 0.25), root, scale=(1, 1, 0.8), segs=(12, 8))
            n += 1
    k.empty(name + 'Label', (0, -0.112, 0.12), root)
    return root

def grabber(k, name='Grabber'):
    root = k.empty(name, (0, 0, 0))
    red, yel, blu = k.flat('grab_red', '#F2545B', 0.4), k.flat('grab_yel', '#FFC93C', 0.4), k.flat('grab_blue', '#3E7CB1', 0.35)
    # pistol grip + trigger at the origin, pole straight down (-z in blender = -y stage)
    k.box(name + 'Grip', (0.05, 0.06, 0.13), (0, 0.03, 0.0), red, root, bevel=0.02)
    k.box(name + 'Trigger', (0.03, 0.035, 0.07), (0, -0.025, -0.01), yel, root, bevel=0.012)
    k.box(name + 'Head', (0.06, 0.13, 0.06), (0, -0.01, -0.08), red, root, bevel=0.02)
    k.cyl(name + 'Pole', 0.014, 0.82, (0, -0.02, -0.5), k.flat('grab_pole', '#D9DDE3', 0.3, 0.8), root, segs=16)
    k.box(name + 'ClawBase', (0.07, 0.07, 0.06), (0, -0.02, -0.93), blu, root, bevel=0.02)
    for side, sx in (('L', 1), ('R', -1)):
        jaw = k.empty(name + 'Jaw' + side, (sx * 0.03, -0.02, -0.955), root)
        k.box(name + 'JawArm' + side, (0.018, 0.04, 0.09), (sx * 0.02, 0, -0.045), yel, jaw, bevel=0.007, rot=(0, sx * -0.35, 0))
        k.box(name + 'JawCup' + side, (0.03, 0.05, 0.03), (sx * 0.045, 0, -0.095), red, jaw, bevel=0.01)
    return root

def build(k):
    c = k.new_collection('kitchen')
    rnd = random.Random(11)
    check = k.img_mat('kitchen_floor', (8, 8), lambda u, v: ((0.62, 0.83, 0.77) if (int(u * 8) + int(v * 8)) % 2 else (0.96, 0.93, 0.86)), rough=0.35)
    wall = k.paint('kitchen_wall', '#E3B95E')
    door_z, door_w = 0.75, k.DOOR_W + 0.22
    win_x, win_w = -0.95, 1.1
    k.room_shell('kitchen_', W, D, H, wall, check,
                 back=[(win_x, win_w + 0.08, 1.12, 2.06)], left=[(door_z, door_w, 0.0, k.DOOR_H + 0.1)])
    k.door_unit('KitchenDoor_', (-W / 2, 0, door_z), rot_y=math.pi / 2, color='#E88D67')
    k.window_unit('KitchenWin_', (win_x, 0, BACK), w=win_w, h=0.86, sill=1.16)

    # ---- counter run along the back wall: x from -W/2 to 0.75
    CH, CD = 0.78, 0.6                         # counter height (kid scale), depth
    x0, x1 = -W / 2, 0.75
    zc = BACK + CD / 2
    cab = k.paint('kitchen_cab', '#9DBF9E', tex='wood', nor=0.4)
    top = k.pbr('kitchen_counter', 'wood')
    kick = k.flat('kitchen_kick', '#5E7A63', 0.7)
    oven_x, oven_w, sink_x = 0.3, 0.64, win_x
    k.sbox('CounterBase', ((x0 + x1) / 2, (CH - 0.04) / 2 + 0.04, zc - 0.02), (x1 - x0, CH - 0.04, CD - 0.04), cab, bevel=0.01, tile=0.8)
    k.sbox('CounterKick', ((x0 + x1) / 2, 0.04, zc - 0.06), (x1 - x0, 0.08, CD - 0.1), kick, bevel=0)
    k.sbox('CounterTop', ((x0 + x1) / 2, CH + 0.02, zc + 0.01), (x1 - x0, 0.04, CD + 0.03), top, bevel=0.01, tile=0.7)
    brass = k.flat('brass', '#C9A24B', 0.3, 1.0)
    front = zc + CD / 2 - 0.02
    x = x0 + 0.04; i = 0
    while x + 0.42 <= x1 + 0.01:
        if not (oven_x - oven_w / 2 - 0.02 < x + 0.21 < oven_x + oven_w / 2 + 0.02):
            k.sbox(f'CabDoor{i}', (x + 0.21, 0.08 + (CH - 0.16) / 2 + 0.02, front + 0.012), (0.4, CH - 0.2, 0.025), cab, bevel=0.008, tile=0.8)
            k.ball(f'CabKnob{i}', 0.018, k.P(x + 0.21 + (0.14 if i % 2 else -0.14), CH - 0.2, front + 0.035), brass)
            i += 1
            x += 0.44
        else:
            x = oven_x + oven_w / 2 + 0.02
    # sink
    steel = k.flat('steel', '#C7CDD3', 0.25, 0.9)
    k.sbox('SinkBasin', (sink_x, CH + 0.025, zc + 0.02), (0.56, 0.012, 0.38), k.flat('sinkdark', '#8B939B', 0.3, 0.8), bevel=0.01)
    k.sbox('SinkRim', (sink_x, CH + 0.03, zc + 0.02), (0.62, 0.01, 0.44), steel, bevel=0.005)
    k.scyl('FaucetBase', 0.025, 0.06, (sink_x, CH + 0.07, BACK + 0.08), steel, segs=16)
    k.scyl('FaucetNeck', 0.016, 0.26, (sink_x, CH + 0.2, BACK + 0.08), steel, segs=16)
    k.sbox('FaucetSpout', (sink_x, CH + 0.32, BACK + 0.15), (0.03, 0.03, 0.16), steel, bevel=0.012)
    # oven + stove
    ov_front = front + 0.01
    k.sbox('OvenBody', (oven_x, (CH) / 2, zc), (oven_w, CH, CD - 0.02), k.flat('oven', '#E2DBD0', 0.4), bevel=0.012)
    k.sbox('OvenCavity', (oven_x, 0.33, ov_front - 0.02), (oven_w - 0.1, 0.38, 0.02), k.flat('ovencav', '#1C1A1E', 0.6), bevel=0)
    k.sbox('OvenGlow', (oven_x, 0.33, ov_front - 0.015), (oven_w - 0.2, 0.02, 0.01), k.flat('ovenglow', '#FF7A2F', 0.4, emit=0.3), bevel=0)
    opv = k.empty('OvenDoorPivot', k.P(oven_x, 0.1, ov_front))
    k.sbox('OvenDoor', (0, 0.23, 0.015), (oven_w - 0.04, 0.46, 0.03), k.flat('oven', '#F2EDE4'), opv, bevel=0.01)
    k.sbox('OvenWindow', (0, 0.25, 0.032), (oven_w - 0.2, 0.22, 0.006), k.flat('ovenwin', '#2A2A33', 0.1), opv, bevel=0.004)
    k.cyl('OvenHandle', 0.012, oven_w - 0.16, k.P(0, 0.42, 0.07), steel, opv, rot=(0, math.pi / 2, 0), segs=12)
    for sx in (-1, 1): k.sbox(f'OvenHandleLeg{sx}', (sx * (oven_w / 2 - 0.1), 0.42, 0.05), (0.02, 0.02, 0.04), steel, opv, bevel=0.005)
    k.sbox('DishTowel', (0.08, 0.32, 0.075), (0.12, 0.2, 0.01), k.img_mat('towel', (8, 8), lambda u, v: (0.9, 0.3, 0.3) if (int(u * 4) % 2 == 0 or int(v * 4) % 2 == 0) else (0.97, 0.95, 0.9), rough=0.9), opv, bevel=0.004)
    k.sbox('StoveTop', (oven_x, CH + 0.045, zc), (oven_w, 0.012, CD - 0.04), k.flat('stovetop', '#2B2B30', 0.25), bevel=0.004)
    for j, (dx, dz, r) in enumerate([(-0.15, -0.12, 0.09), (0.15, -0.12, 0.07), (-0.15, 0.12, 0.07), (0.15, 0.12, 0.09)]):
        k.scyl(f'Burner{j}', r, 0.008, (oven_x + dx, CH + 0.055, zc + dz), k.flat('burner', '#4A4A52', 0.4, 0.5), segs=24)
    for j in range(4):
        k.cyl(f'StoveKnob{j}', 0.022, 0.025, k.P(oven_x - 0.21 + j * 0.14, CH - 0.06, ov_front + 0.015), k.flat('knob', '#2B2B30', 0.4), rot=(math.pi / 2, 0, 0), segs=16)
    # range hood + upper cabinets + open shelf
    k.sbox('Hood', (oven_x, 1.82, BACK + 0.24), (oven_w + 0.06, 0.16, 0.46), k.flat('hood', '#E9E3DA', 0.4, 0.2), bevel=0.02)
    k.sbox('HoodChimney', (oven_x, 2.3, BACK + 0.12), (0.3, 0.8, 0.22), k.flat('hood', '#E9E3DA'), bevel=0.01)
    for j, ux in enumerate([-2.03, -1.63]):
        k.sbox(f'UpperCab{j}', (ux, 1.75, BACK + 0.17), (0.38, 0.62, 0.32), cab, bevel=0.01, tile=0.8)
        k.ball(f'UpperKnob{j}', 0.016, k.P(ux + (0.13 if j else -0.13), 1.52, BACK + 0.34), brass)
    k.sbox('Shelf', (-0.12, 1.55, BACK + 0.11), (0.5, 0.03, 0.22), top, bevel=0.006, tile=0.6)
    mug_cols = ['#F25F5C', '#FFE066', '#70C1B3', '#247BA0']
    for j, mc in enumerate(mug_cols[:3]):
        mx = -0.3 + j * 0.17
        k.scyl(f'ShelfMug{j}', 0.04, 0.09, (mx, 1.61, BACK + 0.1), k.flat('mug' + mc, mc, 0.3), segs=20)
    # backsplash tiles between counter and uppers
    tiles = k.img_mat('backsplash', (32, 32), lambda u, v: (0.82, 0.8, 0.76) if (u * 32) % 8 < 1 or (v * 32) % 8 < 1 else (0.98, 0.97, 0.95), rough=0.2)
    k.sbox('Backsplash', ((x0 + x1) / 2, CH + 0.3, BACK + 0.006), (x1 - x0, 0.52, 0.012), tiles, bevel=0, tile=0.4)
    # counter clutter: kettle, cutting board, fruit-free bread box, plant on the sill
    k.scyl('Kettle', 0.08, 0.16, (-0.35, CH + 0.12, zc - 0.05), k.flat('kettle', '#E8434F', 0.3), r2=0.06, segs=24)
    k.scyl('KettleLid', 0.035, 0.03, (-0.35, CH + 0.215, zc - 0.05), k.flat('knob', '#2B2B30'), segs=16)
    k.sbox('CuttingBoard', (-1.65, CH + 0.05, zc + 0.02), (0.36, 0.02, 0.24), k.pbr('kitchen_counter', 'wood'), bevel=0.006, rot=(0, 0, 0.08))
    k.sbox('BreadBox', (-2.0, CH + 0.12, zc - 0.05), (0.34, 0.2, 0.26), k.flat('breadbox', '#E9C46A', 0.5), bevel=0.04)
    k.scyl('SillPot', 0.06, 0.09, (win_x + 0.38, 1.21, BACK + 0.07), k.flat('pot', '#E07A5F', 0.7), segs=20, r2=0.07)
    for j in range(4):
        k.ball(f'SillLeaf{j}', 0.05, k.P(win_x + 0.38 + 0.03 * math.cos(j * 1.6), 1.3 + 0.03 * j, BACK + 0.07 + 0.03 * math.sin(j * 1.6)), k.flat('leaf', '#4C9A5B', 0.6), scale=(1, 1, 1.3))
    for sx in (-1, 1):   # cafe curtains
        k.sbox(f'Curtain{sx}', (win_x + sx * (win_w / 2 - 0.12), 1.55, BACK + 0.09), (0.3, 0.5, 0.03), k.img_mat('gingham', (16, 16), lambda u, v: (0.95, 0.55, 0.45) if (int(u * 8) + int(v * 8)) % 2 else (0.99, 0.94, 0.88), rough=0.9), bevel=0.01, tile=0.3)
    k.cyl('CurtainRod', 0.012, win_w + 0.3, k.P(win_x, 1.82, BACK + 0.09), brass, rot=(0, math.pi / 2, 0), segs=12)

    # ---- fridge (hero): back wall, right side, 1.75 m tall, hollow with lit interior
    fx, fw, fd, fh = 1.6, 0.82, 0.7, 1.75
    fz = BACK + fd / 2 + 0.02
    body = k.flat('fridge', '#E4DCCB', 0.35)
    inner = k.flat('fridge_inner', '#C9D6DE', 0.5)
    t = 0.04
    k.sbox('FridgeBack', (fx, fh / 2, BACK + 0.04), (fw, fh, t), body, bevel=0.01)
    for sx in (-1, 1): k.sbox(f'FridgeSide{sx}', (fx + sx * (fw / 2 - t / 2), fh / 2, fz), (t, fh, fd), body, bevel=0.03)
    k.sbox('FridgeTop', (fx, fh - t / 2, fz), (fw, t, fd), body, bevel=0.03)
    k.sbox('FridgeBottom', (fx, 0.05, fz), (fw, 0.1, fd), k.flat('kitchen_kick', '#5E7A63'), bevel=0.01)
    k.sbox('FridgeDivider', (fx, 1.28, fz), (fw - 2 * t, 0.04, fd - 0.02), body, bevel=0.005)
    k.sbox('FridgeLiner', (fx, 0.68, BACK + 0.065), (fw - 2 * t, 1.16, 0.01), inner, bevel=0)
    k.sbox('FridgeLight', (fx, 1.235, fz - 0.1), (0.3, 0.02, 0.1), k.flat('fridgelight', '#FFFBEA', 0.3, emit=1.6), bevel=0.005)
    gl = k.glass('fridgeshelf', '#E6F6FF', 0.45)
    for j, sy in enumerate([0.42, 0.78]): k.sbox(f'FridgeShelf{j}', (fx, sy, fz), (fw - 2 * t - 0.01, 0.012, fd - 0.06), gl, bevel=0)
    k.sbox('FridgeCrisper', (fx, 0.22, fz + 0.05), (fw - 0.12, 0.2, fd - 0.16), k.glass('crisper', '#D8F1E2', 0.5), bevel=0.01)
    for j, (dx, cc) in enumerate([(-0.18, '#FF6B6B'), (0.0, '#8BC34A'), (0.17, '#FFA94D')]):
        k.ball(f'Veg{j}', 0.06, k.P(fx + dx, 0.2, fz + 0.04), k.flat('veg' + cc, cc, 0.4))
    k.sbox('MilkCarton', (fx - 0.2, 0.55, fz - 0.05), (0.1, 0.22, 0.1), k.img_mat('milk', (16, 32), lambda u, v: (0.25, 0.5, 0.9) if 0.35 < v < 0.6 else (0.98, 0.98, 0.98), rough=0.6), bevel=0.01, tile=0.25)
    k.scyl('JuiceBottle', 0.045, 0.24, (fx + 0.05, 0.56, fz - 0.08), k.flat('juice', '#FFA62B', 0.2), segs=20)
    k.scyl('Jelly', 0.07, 0.07, (fx + 0.22, 0.47, fz + 0.02), k.flat('jelly', '#E5383B', 0.15), segs=24)
    k.sbox('EggBox', (fx + 0.05, 0.83, fz), (0.3, 0.07, 0.12), k.flat('eggbox', '#D8C3A5', 0.9), bevel=0.01)
    # doors: hinge on the right edge, panel extends to -x; +rotation.y swings them toward the camera
    for nm, y0, y1 in (('Fridge', 0.1, 1.26), ('Freezer', 1.3, fh)):
        pv = k.empty(nm + 'DoorPivot', k.P(fx + fw / 2, 0, fz + fd / 2))
        dh = y1 - y0 - 0.01
        k.sbox(nm + 'Door', (-fw / 2, y0 + dh / 2, 0.04), (fw, dh, 0.08), body, pv, bevel=0.035)
        k.sbox(nm + 'DoorLiner', (-fw / 2, y0 + dh / 2, -0.005), (fw - 0.08, dh - 0.08, 0.01), inner, pv, bevel=0)
        hy = y0 + (0.18 if nm == 'Freezer' else dh - 0.32)
        k.sbox(nm + 'Handle', (-fw + 0.06, hy, 0.11), (0.03, 0.28 if nm == 'Fridge' else 0.16, 0.03), steel, pv, bevel=0.012)
        if nm == 'Fridge':   # door shelves with bottles + kid drawing + magnets on the front
            for j, sy in enumerate([0.35, 0.75]):
                k.sbox(f'DoorBin{j}', (-fw / 2, y0 + sy, -0.06), (fw - 0.14, 0.08, 0.08), k.glass('crisper'), pv, bevel=0.01)
                k.scyl(f'DoorBottle{j}', 0.03, 0.18, (-fw / 2 - 0.15 + j * 0.25, y0 + sy + 0.1, -0.06), k.flat('sauce' + str(j), ['#C1121F', '#FFB703'][j], 0.3), pv, segs=16)
            def drawing(u, v):
                if (u - 0.7) ** 2 + (v - 0.75) ** 2 < 0.02: return (1.0, 0.82, 0.2)
                if v < 0.25: return (0.45, 0.75, 0.35)
                if 0.3 < u < 0.55 and 0.25 < v < 0.5: return (0.9, 0.35, 0.3)
                if abs((v - 0.5) - (0.425 - abs(u - 0.425))) < 0.03 and 0.3 < u < 0.55: return (0.6, 0.3, 0.25)
                return (0.99, 0.98, 0.95)
            k.sbox('KidDrawing', (-fw / 2 + 0.05, y0 + 0.72, 0.084), (0.26, 0.2, 0.004), k.img_mat('kiddrawing', (48, 36), drawing, rough=0.9), pv, bevel=0, tile=1.0)
            for j, (mx, my, mc) in enumerate([(-0.5, 0.83, '#FF4D6D'), (-0.3, 0.83, '#3BCEAC'), (-0.62, 0.45, '#FFD23F'), (-0.2, 0.3, '#7B6CF6')]):
                k.ball(f'Magnet{j}', 0.022, k.P(mx, y0 + my, 0.09), k.flat('magnet' + mc, mc, 0.3), pv, scale=(1, 0.5, 1))
    # the candy jar: on top of the fridge, front edge (visible from the floor, out of reach)
    candy_jar(k, 'CandyJar', k.P(fx - 0.08, fh, fz + 0.12))

    # ---- table + chairs (centre-left), pendant lamp over it
    tx, tz, th = -0.55, 0.45, 0.62
    tw = k.pbr('kitchen_table', 'wood')
    k.sbox('TableTop', (tx, th - 0.025, tz), (1.2, 0.05, 0.8), tw, bevel=0.02, tile=0.7)
    for j, (dx, dz) in enumerate([(-0.52, -0.33), (0.52, -0.33), (-0.52, 0.33), (0.52, 0.33)]):
        k.sbox(f'TableLeg{j}', (tx + dx, (th - 0.05) / 2, tz + dz), (0.06, th - 0.05, 0.06), tw, bevel=0.015, tile=0.6)
    chair_cols = ['#E76F51', '#2A9D8F', '#E9C46A', '#5E81AC']
    for j, (dx, dz, ry) in enumerate([(-0.3, -0.62, 0), (0.3, -0.62, 0), (-0.3, 0.62, math.pi), (0.3, 0.62, math.pi)]):
        ch = k.empty(f'Chair{j}', k.P(tx + dx, 0, tz + dz)); ch.rotation_euler = (0, 0, ry)
        cm = k.paint('chair' + str(j), chair_cols[j], tex='wood', nor=0.4)
        k.sbox(f'ChairSeat{j}', (0, 0.36, 0), (0.38, 0.04, 0.36), cm, ch, bevel=0.012, tile=0.6)
        k.sbox(f'ChairBack{j}', (0, 0.6, -0.17), (0.38, 0.32, 0.03), cm, ch, bevel=0.012, tile=0.6)
        for q, (lx, lz) in enumerate([(-0.16, -0.15), (0.16, -0.15), (-0.16, 0.15), (0.16, 0.15)]):
            k.sbox(f'ChairLeg{j}_{q}', (lx, 0.17, lz), (0.035, 0.34, 0.035), cm, ch, bevel=0.008, tile=0.6)
    k.scyl('FruitBowl', 0.16, 0.08, (tx, th + 0.04, tz), k.flat('bowl', '#F7F3E9', 0.3), r2=0.1, segs=32)
    for j, (dx, dz, cc, rr) in enumerate([(-0.05, -0.04, '#D62828', 0.05), (0.06, 0.0, '#F77F00', 0.05), (0.0, 0.07, '#D62828', 0.045), (-0.06, 0.06, '#8AC926', 0.045)]):
        k.ball(f'Fruit{j}', rr, k.P(tx + dx, th + 0.1, tz + dz), k.flat('fruit' + cc, cc, 0.35))
    k.ball('Banana', 0.05, k.P(tx + 0.03, th + 0.13, tz - 0.02), k.flat('banana', '#FFD60A', 0.5), scale=(2.2, 0.8, 0.7))
    k.scyl('PendantCord', 0.006, 0.7, (tx, H - 0.35, tz), k.flat('cord', '#222222', 0.5), segs=8)
    k.scyl('PendantShade', 0.22, 0.2, (tx, H - 0.8, tz), k.flat('pendant', '#2E6F73', 0.5), r2=0.06, segs=40)
    k.scyl('PendantLamp', 0.1, 0.04, (tx, H - 0.89, tz), k.flat('pendantbulb', '#FFF1C9', 0.3, emit=2.2), segs=24)

    # ---- right wall: analog clock, calendar, kid art
    rx = W / 2 - 0.02
    clk = k.empty('Clock', k.P(rx, 1.95, -0.45)); clk.rotation_euler = (0, 0, math.pi / 2)
    k.cyl('ClockRim', 0.2, 0.05, (0, 0, 0), k.flat('clockrim', '#E76F51', 0.4), clk, rot=(math.pi / 2, 0, 0), segs=48)
    k.cyl('ClockFace', 0.175, 0.01, (0, -0.026, 0), k.flat('clockface', '#FFFDF5', 0.5), clk, rot=(math.pi / 2, 0, 0), segs=48)
    for j in range(12):
        a = j * math.pi / 6
        k.box(f'ClockTick{j}', (0.012, 0.004, 0.03 if j % 3 == 0 else 0.016), (0.15 * math.sin(a), -0.033, 0.15 * math.cos(a)), k.flat('dark', '#23232B', 0.5), clk, bevel=0, rot=(0, a, 0))
    for nm, ln, wd in (('Hour', 0.09, 0.016), ('Minute', 0.14, 0.01)):
        pv = k.empty(f'Clock{nm}Pivot', (0, -0.04 - (0.004 if nm == 'Minute' else 0), 0), clk)
        k.box(f'Clock{nm}Hand', (wd, 0.004, ln), (0, 0, ln / 2 - 0.015), k.flat('dark', '#23232B'), pv, bevel=0)
    k.ball('ClockPin', 0.012, (0, -0.046, 0), k.flat('brass', '#C9A24B'), clk)
    cal = k.img_mat('calendar', (28, 40), lambda u, v: (0.85, 0.2, 0.25) if v > 0.82 else ((0.85, 0.85, 0.85) if (int(u * 28) % 4 == 0 or int(v * 40) % 5 == 0) else (1, 1, 1)), rough=0.9)
    k.sbox('Calendar', (rx - 0.005, 1.45, 0.55), (0.01, 0.5, 0.36), cal, bevel=0)
    k.sbox('CalendarNail', (rx - 0.012, 1.72, 0.55), (0.01, 0.02, 0.02), k.flat('brass', '#C9A24B'), bevel=0)
    # floor mat by the sink
    k.sbox('SinkMat', (sink_x, 0.008, BACK + CD + 0.3), (0.8, 0.016, 0.45), k.img_mat('mat', (16, 8), lambda u, v: (0.25, 0.45, 0.55) if int(v * 8) % 2 else (0.35, 0.6, 0.65), rough=0.95), bevel=0.006, tile=0.8)

    # ---- separate props
    g = k.new_collection('grabber'); grabber(k)
    j = k.new_collection('candyjar'); candy_jar(k, 'CandyJarProp', (0, 0, 0))
    return [(c, 'set_kitchen.glb'), (g, 'prop_grabber.glb'), (j, 'prop_candyjar.glb')]
