# EP06 set: the kitchen at night.  Run headless:  blender -b --python blender/build_ep06.py   -> web/public/models/kitchen.glb
# Same shell as the EP01 room (4.8 x 4.8 m, window on the back wall, door on the left wall at z = 1.05, ceiling lamp) so the
# night lighting preset, setDoor() and setLights() work unchanged. Stage space: x right, y up, z toward camera.
# Named objects the episode animates: FridgePivot (door hinge), FridgeSlice / FridgeCrumbs (the cake), ClothFrontPivot (tablecloth flap),
# ClockFace (oven clock), HoodLight, Bowl / FlourBag / SprinkleJar / Eggs / NewCake (baking props), DoorPivot, CeilingLamp.
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
import bt
from bt import *

new_collection('kitchen')
W, H = 2.4, 2.7
M_floor, M_wall, M_wood = pbr('ktile', 'ktile'), pbr('kwall', 'wall'), pbr('kwood', 'wood')
M_splash = pbr('backsplash', 'backsplash')
white = flat('kwhite', '#F3EEE6', 0.7); dark = flat('kdark', '#23232B', 0.5)
trim = flat('ktrim', '#EFE6D8', 0.5)
cab = flat('cabinet', '#8FD3C1', 0.55)            # mint cabinets
counter = flat('countertop', '#F4F0E8', 0.35)
steel = flat('steel', '#C9CED6', 0.32, 0.8)
brass = flat('kbrass', '#C9A24B', 0.3, 1.0)

# ---------------------------------------------------------------- shell
sbox('Floor', (0, -0.05, 0), (2 * W + 0.4, 0.1, 2 * W + 0.4), M_floor, bevel=0, tile=1.2)
sbox('Wall_Back', (0, H / 2, -W - 0.1), (2 * W + 0.4, H, 0.2), M_wall, bevel=0, tile=2.0)
sbox('Wall_Front', (0, H / 2, W + 0.1), (2 * W + 0.4, H, 0.2), M_wall, bevel=0, tile=2.0)
sbox('Wall_Left', (-W - 0.1, H / 2, 0), (0.2, H, 2 * W + 0.4), M_wall, bevel=0, tile=2.0)
sbox('Wall_Right', (W + 0.1, H / 2, 0), (0.2, H, 2 * W + 0.4), M_wall, bevel=0, tile=2.0)
sbox('Ceiling', (0, H + 0.05, 0), (2 * W + 0.4, 0.1, 2 * W + 0.4), white, bevel=0)
for nm, c, s in [('Back', (0, 0.06, -W + 0.015), (2 * W, 0.12, 0.03)), ('Front', (0, 0.06, W - 0.015), (2 * W, 0.12, 0.03)),
                 ('Left', (-W + 0.015, 0.06, 0), (0.03, 0.12, 2 * W)), ('Right', (W - 0.015, 0.06, 0), (0.03, 0.12, 2 * W))]:
    sbox('Skirting_' + nm, c, s, trim, bevel=0.008)

# ---------------------------------------------------------------- counter run along the back wall (x -1.45 .. 1.15)
CX0, CX1, CD, CH = -1.45, 1.15, 0.62, 0.9
cz = -W + CD / 2
sbox('CounterBase', ((CX0 + CX1) / 2, (CH - 0.04) / 2 + 0.05, cz), (CX1 - CX0, CH - 0.04 - 0.1, CD - 0.04), cab, bevel=0.01)
sbox('CounterKick', ((CX0 + CX1) / 2, 0.05, cz + 0.03), (CX1 - CX0 - 0.04, 0.1, CD - 0.1), dark, bevel=0.005)
sbox('Countertop', ((CX0 + CX1) / 2, CH - 0.02, cz + 0.01), (CX1 - CX0 + 0.04, 0.04, CD + 0.02), counter, bevel=0.008)
# cabinet doors with knobs (skip the oven bay)
for i, x in enumerate([-0.25, 0.15, 0.55, 0.95]):
    sbox(f'CabDoor{i}', (x, 0.5, -W + CD + 0.002), (0.37, 0.66, 0.02), flat('cabdoor', '#9FDCCB', 0.5), bevel=0.008)
    ball(f'CabKnob{i}', 0.018, P(x + (0.13 if i % 2 else -0.13), 0.72, -W + CD + 0.02), brass)
sbox('Drawer0', (-1.3, 0.72, -W + CD + 0.002), (0.26, 0.2, 0.02), flat('cabdoor', '#9FDCCB'), bevel=0.008)
sbox('Drawer1', (-1.3, 0.38, -W + CD + 0.002), (0.26, 0.4, 0.02), flat('cabdoor', '#9FDCCB'), bevel=0.008)
# backsplash tiles
sbox('Backsplash', ((CX0 + CX1) / 2, 1.2, -W + 0.012), (CX1 - CX0, 0.56, 0.02), M_splash, bevel=0, tile=0.6)

# stove + oven (x = -0.82) with a backguard that holds the oven clock
SX = -0.82
sbox('OvenFront', (SX, 0.48, -W + CD + 0.004), (0.66, 0.72, 0.02), steel, bevel=0.008)
sbox('OvenWindow', (SX, 0.45, -W + CD + 0.016), (0.46, 0.3, 0.01), flat('ovenglass', '#151519', 0.15), bevel=0.004)
sbox('OvenHandle', (SX, 0.7, -W + CD + 0.045), (0.5, 0.025, 0.025), steel, bevel=0.008)
sbox('Cooktop', (SX, CH + 0.005, cz + 0.01), (0.68, 0.02, CD - 0.02), dark, bevel=0.005)
for i, (dx, dz) in enumerate([(-0.16, -0.12), (0.16, -0.12), (-0.16, 0.13), (0.16, 0.13)]):
    cyl(f'Burner{i}', 0.085 if i % 3 else 0.065, 0.012, P(SX + dx, CH + 0.021, cz + dz), flat('burner', '#3A3A44', 0.4, 0.5), bevel=0.003)
sbox('Backguard', (SX, CH + 0.12, -W + 0.06), (0.68, 0.22, 0.06), steel, bevel=0.01)
sbox('ClockPanel', (SX, CH + 0.13, -W + 0.092), (0.3, 0.13, 0.008), dark, bevel=0.003)
empty('ClockFace', P(SX, CH + 0.13, -W + 0.097))
for i, dx in enumerate([-0.27, -0.21, 0.21, 0.27]):
    cyl(f'StoveKnob{i}', 0.022, 0.025, P(SX + dx, CH + 0.12, -W + 0.1), flat('knob', '#EDEDED', 0.4), rot=(math.pi / 2, 0, 0), bevel=0.004)
# range hood with a warm night light
sbox('Hood', (SX, 1.72, -W + 0.26), (0.72, 0.16, 0.5), steel, bevel=0.02)
sbox('HoodChimney', (SX, 2.2, -W + 0.15), (0.3, 0.84, 0.26), steel, bevel=0.01)
sbox('HoodLight', (SX, 1.637, -W + 0.3), (0.42, 0.012, 0.08), flat('hoodlight', '#FFC07A', 0.4, emit=6.0), bevel=0)
# a pot on the stove
cyl('Pot', 0.12, 0.13, P(SX - 0.16, CH + 0.09, cz + 0.13), flat('potred', '#E4572E', 0.35), bevel=0.01)
cyl('PotLid', 0.125, 0.015, P(SX - 0.16, CH + 0.16, cz + 0.13), flat('potred', '#E4572E'), bevel=0.005)
ball('PotKnob', 0.018, P(SX - 0.16, CH + 0.175, cz + 0.13), dark)

# sink under the window
sbox('Sink', (0.12, CH + 0.002, cz + 0.02), (0.56, 0.01, 0.42), steel, bevel=0.004)
sbox('SinkBasin', (0.12, CH - 0.002, cz + 0.02), (0.48, 0.012, 0.34), flat('basin', '#7D838C', 0.3, 0.8), bevel=0.004)
cyl('Faucet', 0.016, 0.3, P(0.12, CH + 0.15, -W + 0.08), steel, segs=16)
sbox('FaucetArm', (0.12, CH + 0.29, -W + 0.15), (0.03, 0.03, 0.16), steel, bevel=0.01)
# dish rack + plates
sbox('DishRack', (0.62, CH + 0.04, cz - 0.05), (0.32, 0.06, 0.24), flat('rack', '#E8E8EE', 0.4, 0.6), bevel=0.006)
for i in range(4):
    cyl(f'RackPlate{i}', 0.1, 0.012, P(0.5 + i * 0.07, CH + 0.12, cz - 0.05), flat(f'plate{i % 2}', ['#FAFAFA', '#FFD6A5'][i % 2], 0.25), rot=(0, math.pi / 2, 0), bevel=0.004)
# microwave
sbox('Microwave', (0.92, CH + 0.16, -W + 0.24), (0.42, 0.28, 0.34), flat('microwave', '#ECEAE4', 0.4), bevel=0.02)
sbox('MicroDoor', (0.87, CH + 0.16, -W + 0.412), (0.28, 0.2, 0.01), flat('microglass', '#1B1D24', 0.15), bevel=0.004)
sbox('MicroPanel', (1.07, CH + 0.2, -W + 0.412), (0.08, 0.08, 0.01), dark, bevel=0.003)
# cookie jar, kettle, fruit bowl
cyl('CookieJar', 0.09, 0.2, P(-0.42, CH + 0.1, cz - 0.1), flat('jarglass', '#C9E4F2', 0.15), bevel=0.02)
cyl('CookieJarLid', 0.095, 0.03, P(-0.42, CH + 0.215, cz - 0.1), flat('jarlid', '#E07A5F', 0.5), bevel=0.01)
for i in range(5):
    cyl(f'Cookie{i}', 0.04, 0.012, P(-0.42 + (i % 2 - 0.5) * 0.04, CH + 0.03 + i * 0.03, cz - 0.1 + (i % 3 - 1) * 0.02), flat('cookie', '#C98A4B', 0.8), rot=(0.4 * i, 0.3, 0), bevel=0.004)
cyl('Kettle', 0.1, 0.18, P(-1.25, CH + 0.09, cz - 0.08), flat('kettle', '#F25F5C', 0.35), r2=0.07, bevel=0.02)
sbox('KettleHandle', (-1.25, CH + 0.22, cz - 0.08), (0.12, 0.03, 0.03), dark, bevel=0.01)
# upper cabinets either side of the window
for i, (x, w) in enumerate([(-1.08, 0.74), (0.86, 0.58)]):
    if i == 0: x, w = -1.32, 0.26                       # narrow cabinet left of the hood
    sbox(f'UpperCab{i}', (x, 1.92, -W + 0.18), (w, 0.72, 0.34), cab, bevel=0.012)
    sbox(f'UpperDoor{i}', (x, 1.92, -W + 0.352), (w - 0.04, 0.68, 0.02), flat('cabdoor', '#9FDCCB'), bevel=0.008)
    ball(f'UpperKnob{i}', 0.018, P(x + w / 2 - 0.06, 1.66, -W + 0.37), brass)

# window above the sink (moon + stars) — rim light comes through here
wx, wy = 0.12, 1.86
sbox('MoonGlass', (wx, wy, -W + 0.012), (0.72, 0.62, 0.02), flat('nightsky', '#22346E', 0.2, emit=1.4), bevel=0)
cyl('Moon', 0.09, 0.012, P(wx + 0.17, wy + 0.13, -W + 0.03), flat('moon', '#F4F1D0', 0.4, emit=7.0), rot=(math.pi / 2, 0, 0), bevel=0)
for i in range(6):
    sx, sy = wx - 0.3 + random.random() * 0.6, wy - 0.25 + random.random() * 0.5
    if abs(sx - wx - 0.17) < 0.13 and abs(sy - wy - 0.13) < 0.13: continue
    ball(f'Star{i}', 0.01, P(sx, sy, -W + 0.03), flat('star', '#FFFFFF', 0.4, emit=6.0))
for nm, c, s in [('T', (wx, wy + 0.35, -W + 0.04), (0.86, 0.07, 0.08)), ('B', (wx, wy - 0.35, -W + 0.06), (0.92, 0.06, 0.14)),
                 ('L', (wx - 0.39, wy, -W + 0.04), (0.07, 0.76, 0.08)), ('R', (wx + 0.39, wy, -W + 0.04), (0.07, 0.76, 0.08)),
                 ('V', (wx, wy, -W + 0.035), (0.04, 0.62, 0.05))]:
    sbox('WinFrame' + nm, c, s, trim, bevel=0.01)
M_curtain = flat('kcurtain', '#F28482', 0.9)
sbox('CurtainValance', (wx, wy + 0.3, -W + 0.1), (0.98, 0.16, 0.04), M_curtain, bevel=0.02)
cyl('CurtainRod', 0.012, 1.0, P(wx, wy + 0.39, -W + 0.1), brass, rot=(0, math.pi / 2, 0), segs=16)
cyl('SillPlant', 0.05, 0.08, P(wx - 0.25, wy - 0.28, -W + 0.08), flat('pot', '#E07A5F', 0.7), r2=0.06, bevel=0.01)
for i in range(4):
    ball(f'SillLeaf{i}', 0.045, P(wx - 0.25 + (i % 2 - 0.5) * 0.04, wy - 0.18 + 0.03 * i, -W + 0.08), flat('leaf', '#4C9A5B', 0.6), scale=(1, 1, 1.3))

# ---------------------------------------------------------------- the fridge (back-right corner), door hinged on its right edge
FX, FZ, FW, FD, FH = 1.72, -1.98, 0.86, 0.78, 1.86
fridge_w = flat('fridge', '#F5F2EA', 0.3)
liner = flat('liner', '#FFFFFF', 0.45)
fb = FZ + FD / 2                                               # front plane of the cabinet
sbox('FridgeBack', (FX, FH / 2, FZ - FD / 2 + 0.03), (FW, FH, 0.06), fridge_w, bevel=0.02)
for sx in (-1, 1): sbox(f'FridgeSide{sx}', (FX + sx * (FW / 2 - 0.03), FH / 2, FZ), (0.06, FH, FD), fridge_w, bevel=0.02)
sbox('FridgeTop', (FX, FH - 0.03, FZ), (FW, 0.06, FD), fridge_w, bevel=0.02)
sbox('FridgeBottom', (FX, 0.05, FZ), (FW, 0.1, FD), fridge_w, bevel=0.02)
sbox('FridgeDivider', (FX, 1.3, FZ), (FW - 0.1, 0.05, FD - 0.04), fridge_w, bevel=0.01)
sbox('FridgeLiner', (FX, 0.7, FZ - FD / 2 + 0.065), (FW - 0.12, 1.15, 0.01), liner, bevel=0)
sbox('FreezerDoor', (FX, 1.58, fb + 0.03), (FW, 0.54, 0.06), fridge_w, bevel=0.025)
sbox('FreezerHandle', (FX - FW / 2 + 0.07, 1.48, fb + 0.08), (0.03, 0.22, 0.04), steel, bevel=0.012)
sbox('FridgeLamp', (FX, 1.255, FZ - 0.05), (0.18, 0.02, 0.08), flat('fridgelamp', '#EAF4FF', 0.3, emit=0.02), bevel=0.005)
for i, y in enumerate([0.36, 0.66, 0.98]):
    sbox(f'FridgeShelf{i}', (FX, y, FZ + 0.02), (FW - 0.12, 0.012, FD - 0.12), flat('shelfglass', '#DDF2FF', 0.1), bevel=0.003)
# fridge contents
cyl('MilkJug', 0.055, 0.2, P(FX + 0.25, 0.47, FZ - 0.1), flat('milk', '#FFFFFF', 0.4), bevel=0.01)
cyl('MilkCap', 0.025, 0.03, P(FX + 0.25, 0.585, FZ - 0.1), flat('milkcap', '#3FA0FF', 0.4), bevel=0.005)
sbox('JuiceBox', (FX - 0.25, 0.47, FZ - 0.12), (0.1, 0.2, 0.08), flat('juice', '#FF9F1C', 0.5), bevel=0.01)
for i in range(3):
    ball(f'Apple{i}', 0.04, P(FX - 0.22 + i * 0.07, 1.025, FZ + 0.05 * (i % 2)), flat('apple', '#D81E3A', 0.35))
cyl('Jar', 0.05, 0.1, P(FX + 0.22, 1.035, FZ - 0.05), flat('jam', '#9B2D5F', 0.3), bevel=0.01)
cyl('Broccoli', 0.03, 0.1, P(FX - 0.05, 0.42, FZ + 0.02), flat('stem', '#7FB069', 0.6), bevel=0.01)
ball('BroccoliTop', 0.065, P(FX - 0.05, 0.5, FZ + 0.02), flat('leaf', '#4C9A5B'), jitter=0.02)
# the cake on the middle shelf: plate + one wedge + crumbs (the wedge vanishes, the crumbs stay)
cake = empty('FridgeCake', P(FX, 0.672, FZ + 0.05))
cyl('FridgePlate', 0.13, 0.014, (0, 0, 0.007), flat('plate', '#FAFAFA', 0.25), cake, bevel=0.005)
frost = flat('frosting', '#FF9EC4', 0.45); sponge = flat('sponge', '#F4D58A', 0.9); cherry = flat('cherry', '#D81E3A', 0.25)
CR, CHT = 0.12, 0.1
bm = bmesh.new(); n = 6; a0, a1 = -0.45, 0.45
cb, ct = bm.verts.new((0, 0, 0)), bm.verts.new((0, 0, CHT))
lo = [bm.verts.new((CR * math.cos(a0 + (a1 - a0) * k / n), CR * math.sin(a0 + (a1 - a0) * k / n), 0)) for k in range(n + 1)]
hi = [bm.verts.new((v.co.x, v.co.y, CHT)) for v in lo]
for k in range(n):
    bm.faces.new((ct, hi[k], hi[k + 1])).material_index = 0
    bm.faces.new((cb, lo[k + 1], lo[k])).material_index = 1
    bm.faces.new((lo[k], lo[k + 1], hi[k + 1], hi[k])).material_index = 0
bm.faces.new((cb, lo[0], hi[0], ct)).material_index = 1
bm.faces.new((cb, ct, hi[n], lo[n])).material_index = 1
sl = finish('FridgeSlice', bm, [frost, sponge], (-0.05, 0.03, 0.014), cake, 0.006, uv=False, bevel_angle=40, rot=(0, 0, -math.pi / 2))
ball('FridgeCherry', 0.018, (0.085, 0, CHT + 0.012), cherry, sl)
ball('FridgeCream', 0.022, (0.085, 0, CHT - 0.004), flat('cream', '#FFF8EE', 0.5), sl, scale=(1, 1, 0.6))
crumbs = empty('FridgeCrumbs', (0, 0, 0.014), cake)
for i in range(9):
    a = random.random() * math.tau; r = 0.02 + random.random() * 0.08
    box(f'FCrumb{i}', (0.016, 0.014, 0.01), (r * math.cos(a), r * math.sin(a), 0.006), sponge if i % 3 else frost, crumbs, bevel=0.004, rot=(0, 0, random.random() * 3))
box('FridgeFork', (0.012, 0.11, 0.006), (0.06, -0.06, 0.012), steel, crumbs, bevel=0.002, rot=(0, 0, 0.6))
# the door: FridgePivot at the hinge (front-right edge); the door extends to -x. rotation.y > 0 swings it open toward the viewer.
piv = empty('FridgePivot', P(FX + FW / 2, 0.08, fb))
door = flat('fridgedoor', '#F5F2EA', 0.3)
sbox('FridgeDoor', (-FW / 2, 0.61, 0.03), (FW, 1.18, 0.06), door, piv, bevel=0.025)
sbox('FridgeHandle', (-FW + 0.07, 0.95, 0.085), (0.03, 0.42, 0.04), steel, piv, bevel=0.012)
sbox('DoorLiner', (-FW / 2, 0.61, -0.004), (FW - 0.08, 1.1, 0.01), liner, piv, bevel=0)
for i, y in enumerate([0.25, 0.62, 0.95]):
    sbox(f'DoorBin{i}', (-FW / 2, y, -0.06), (FW - 0.14, 0.09, 0.1), flat('doorbin', '#D9EEFF', 0.15), piv, bevel=0.008)
for i, (x, c) in enumerate([(-0.22, '#F6C343'), (-0.38, '#76B041'), (-0.6, '#E4572E')]):
    cyl(f'Bottle{i}', 0.03, 0.17, P(x, 0.38, -0.06), flat('bottle' + c, c, 0.3), piv, bevel=0.008)
cyl('EggCup', 0.035, 0.05, P(-0.3, 1.02, -0.06), flat('egg', '#FFF4E0', 0.5), piv, bevel=0.01)
# kid drawings + magnets on the door front
for i, (x, y, c) in enumerate([(-0.28, 0.82, '#FFF7EA'), (-0.6, 0.62, '#FFE8F1')]):
    sbox(f'Drawing{i}', (x, y, 0.062), (0.24, 0.3, 0.004), flat(f'paper{i}', c, 0.9), piv, bevel=0, rot=(0, 0, 0.08 - 0.16 * i))
    ball(f'Magnet{i}', 0.018, P(x, y + 0.13, 0.068), flat('magnet' + str(i), ['#E4572E', '#17BEBB'][i], 0.4), piv, scale=(1, 0.5, 1))
    ball(f'DrawSun{i}', 0.04, P(x + 0.05, y + 0.06, 0.065), flat('drawsun', '#FFC914', 0.8), piv, scale=(1, 0.1, 1))
    sbox(f'DrawHouse{i}', (x - 0.03, y - 0.06, 0.065), (0.1, 0.09, 0.002), flat('drawhouse', '#F28482', 0.8), piv, bevel=0)

# ---------------------------------------------------------------- kitchen table with a tablecloth down to the floor (the "monster" hides under it)
TX, TZ, TW, TDp, TH = -0.35, -0.25, 1.1, 0.72, 0.72
for i, (dx, dz) in enumerate([(-0.48, -0.28), (0.48, -0.28), (-0.48, 0.28), (0.48, 0.28)]):
    sbox(f'TableLeg{i}', (TX + dx, (TH - 0.05) / 2, TZ + dz), (0.06, TH - 0.05, 0.06), M_wood, bevel=0.012, tile=0.6)
sbox('TableTop', (TX, TH - 0.025, TZ), (TW, 0.05, TDp), M_wood, bevel=0.015, tile=0.6)
cloth = flat('cloth', '#E85D5D', 0.85)
HEM = 0.17
sbox('ClothTop', (TX, TH + 0.004, TZ), (TW + 0.08, 0.008, TDp + 0.08), cloth, bevel=0.003)
drop = TH - HEM
sbox('ClothBack', (TX, HEM + drop / 2, TZ - TDp / 2 - 0.04), (TW + 0.08, drop, 0.008), cloth, bevel=0.003)
sbox('ClothLeft', (TX - TW / 2 - 0.04, HEM + drop / 2, TZ), (0.008, drop, TDp + 0.08), cloth, bevel=0.003)
sbox('ClothRight', (TX + TW / 2 + 0.04, HEM + drop / 2, TZ), (0.008, drop, TDp + 0.08), cloth, bevel=0.003)
fp = empty('ClothFrontPivot', P(TX, TH, TZ + TDp / 2 + 0.04))          # rotation.x < 0 lifts the flap toward the camera
sbox('ClothFront', (0, -drop / 2, 0), (TW + 0.08, drop, 0.008), cloth, fp, bevel=0.003)
# two chairs behind the table (kids stand on them to bake, Mom sits on one); Chair0/Chair1 empties so the episode can move them
for i, x in enumerate((TX - 0.3, TX + 0.3)):
    ch = empty(f'Chair{i}', P(x, 0, TZ - TDp / 2 - 0.24))
    sbox(f'ChairSeat{i}', (0, 0.45, 0), (0.42, 0.05, 0.42), M_wood, ch, bevel=0.012, tile=0.6)
    sbox(f'ChairBack{i}', (0, 0.78, -0.19), (0.42, 0.6, 0.04), M_wood, ch, bevel=0.012, tile=0.6)
    for j, (dx, dz) in enumerate([(-0.17, -0.17), (0.17, -0.17), (-0.17, 0.17), (0.17, 0.17)]):
        sbox(f'ChairLeg{i}{j}', (dx, 0.215, dz), (0.04, 0.43, 0.04), M_wood, ch, bevel=0.008, tile=0.6)
    sbox(f'ChairPad{i}', (0, 0.485, 0), (0.36, 0.03, 0.36), flat('chairpad', '#FFD58A', 0.9), ch, bevel=0.012)
# fruit bowl (on the table until the baking starts)
cyl('FruitBowl', 0.13, 0.07, P(TX + 0.25, TH + 0.045, TZ - 0.12), flat('bowlblue', '#3D7DD8', 0.35), r2=0.08, bevel=0.01)
for i, c in enumerate(['#FFC914', '#E4572E', '#76B041']):
    ball(f'Fruit{i}', 0.045, P(TX + 0.22 + (i - 1) * 0.06, TH + 0.1, TZ - 0.12 + (i % 2) * 0.03), flat('fruit' + c, c, 0.4))

# baking props (hidden until the deal; the episode toggles them)
bowl = empty('Bowl', P(TX - 0.12, TH + 0.008, TZ + 0.05))
cyl('BowlMesh', 0.16, 0.12, (0, 0, 0.06), flat('mixbowl', '#F6F1E8', 0.35), bowl, r2=0.09, bevel=0.012)
cyl('Batter', 0.145, 0.01, (0, 0, 0.105), flat('batter', '#F7E1A8', 0.6), bowl, bevel=0.004)
cyl('Whisk', 0.008, 0.26, (0.05, 0.02, 0.2), steel, bowl, rot=(0.4, 0.3, 0), segs=12)
flour = empty('FlourBag', P(TX + 0.32, TH + 0.008, TZ - 0.15))
sbox('FlourBagMesh', (0, 0.13, 0), (0.17, 0.26, 0.11), flat('flourbag', '#F4EBD9', 0.9), flour, bevel=0.02)
sbox('FlourLabel', (0, 0.13, 0.057), (0.12, 0.08, 0.004), flat('flourlabel', '#3FA0FF', 0.6), flour, bevel=0)
sj = empty('SprinkleJar', P(TX + 0.05, TH + 0.008, TZ - 0.2))
cyl('SprinkleJarMesh', 0.04, 0.12, (0, 0, 0.06), flat('jarglass', '#C9E4F2'), sj, bevel=0.01)
cyl('SprinkleJarLid', 0.042, 0.025, (0, 0, 0.13), flat('jarlidpink', '#FF5FB4', 0.5), sj, bevel=0.006)
eggs = empty('Eggs', P(TX - 0.4, TH + 0.008, TZ - 0.18))
sbox('EggCarton', (0, 0.025, 0), (0.2, 0.05, 0.1), flat('carton', '#D9C7A7', 0.9), eggs, bevel=0.01)
for i in range(3):
    ball(f'Egg{i}', 0.028, (-0.06 + i * 0.06, 0, 0.065), flat('egg', '#FFF4E0', 0.5), eggs, scale=(1, 1, 1.3))
# the NEW cake: tall, lopsided, way too many sprinkles
nc = empty('NewCake', P(TX + 0.02, TH + 0.008, TZ + 0.02))
cyl('NewCakePlate', 0.2, 0.016, (0, 0, 0.008), flat('plate', '#FAFAFA'), nc, bevel=0.005)
for i, (r, h, z, dx, c) in enumerate([(0.17, 0.11, 0.016, 0, '#FF9EC4'), (0.135, 0.1, 0.126, 0.012, '#9AD4FF'), (0.1, 0.09, 0.226, -0.015, '#FFE07A')]):
    cyl(f'NewTier{i}', r, h, (dx, 0, z + h / 2), flat('tier' + c, c, 0.45), nc, bevel=0.02, rot=(0.04 * (i - 1), 0.05 * i, 0))
sprinkle_cols = ['#E4572E', '#17BEBB', '#FFC914', '#76B041', '#8E6C8A', '#FFFFFF']
for i in range(70):
    tier = i % 3; r = [0.17, 0.135, 0.1][tier]; z0 = [0.016, 0.126, 0.226][tier]; hh = [0.11, 0.1, 0.09][tier]
    a = random.random() * math.tau
    if random.random() < 0.5: p = (r * 1.01 * math.cos(a), r * 1.01 * math.sin(a), z0 + 0.01 + random.random() * (hh - 0.02))
    else: rr = random.random() * r * 0.9; p = (rr * math.cos(a), rr * math.sin(a), z0 + hh + 0.004)
    box(f'Sprinkle{i}', (0.014, 0.005, 0.005), p, flat('spr' + str(i % 6), sprinkle_cols[i % 6], 0.5), nc, bevel=0.002, rot=(random.random() * 3, random.random() * 3, random.random() * 3))
for i in range(3):
    cyl(f'Candle{i}', 0.008, 0.07, (-0.04 + i * 0.04, 0.01 * (i - 1), 0.351), flat('candle' + str(i), ['#FF5FB4', '#3FA0FF', '#76B041'][i], 0.5), nc, bevel=0.002)
    ball(f'Flame{i}', 0.011, (-0.04 + i * 0.04, 0.01 * (i - 1), 0.396), flat('flame', '#FFB347', 0.3, emit=8.0), nc, scale=(1, 1, 1.6))

# ---------------------------------------------------------------- right wall + front wall dressing
sbox('TrashCan', (2.15, 0.3, -1.1), (0.32, 0.6, 0.32), steel, bevel=0.03)
sbox('TrashLid', (2.15, 0.61, -1.1), (0.34, 0.03, 0.34), flat('trashlid', '#9BA3AE', 0.3, 0.8), bevel=0.012)
# open shelf with jars on the right wall
sbox('WallShelf', (2.25, 1.45, -0.4), (0.26, 0.03, 1.0), M_wood, bevel=0.008, tile=0.6)
for i, (z, c, h) in enumerate([(-0.8, '#E07A5F', 0.18), (-0.6, '#F2CC8F', 0.14), (-0.42, '#81B29A', 0.2), (-0.22, '#3D405B', 0.12), (-0.05, '#F4F1DE', 0.16)]):
    cyl(f'ShelfJar{i}', 0.055, h, P(2.25, 1.465 + h / 2, z), flat('sjar' + c, c, 0.4), bevel=0.01)
# wall clock (decor) and calendar on the left wall
cyl('WallClock', 0.17, 0.04, P(-W + 0.03, 1.95, -0.6), flat('wallclock', '#FFF7EA', 0.5), rot=(0, math.pi / 2, 0), bevel=0.01)
cyl('WallClockRim', 0.18, 0.03, P(-W + 0.02, 1.95, -0.6), flat('clockrim', '#E07A5F', 0.4), rot=(0, math.pi / 2, 0), bevel=0.008)
sbox('ClockHandH', (-W + 0.055, 1.98, -0.6), (0.006, 0.08, 0.012), dark, bevel=0)
sbox('ClockHandM', (-W + 0.056, 1.95, -0.55), (0.006, 0.012, 0.11), dark, bevel=0)
sbox('Calendar', (-W + 0.015, 1.5, -1.5), (0.01, 0.42, 0.32), flat('calendar', '#FFFFFF', 0.9), bevel=0)
sbox('CalendarTop', (-W + 0.02, 1.64, -1.5), (0.01, 0.14, 0.32), flat('calendartop', '#17BEBB', 0.7), bevel=0)
sbox('LightSwitch', (-W + 0.015, 1.15, 0.38), (0.01, 0.12, 0.08), flat('switch', '#FFFFFF', 0.4), bevel=0.003)
# front wall: a pantry cupboard and a framed picture (seen in reverse shots)
sbox('Pantry', (1.6, 1.0, W - 0.25), (0.9, 2.0, 0.5), cab, bevel=0.015)
for sx in (-1, 1): sbox(f'PantryDoor{sx}', (1.6 + sx * 0.22, 1.0, W - 0.51), (0.42, 1.9, 0.02), flat('cabdoor', '#9FDCCB'), bevel=0.008)
sbox('Frame0', (-0.6, 1.6, W - 0.02), (0.5, 0.4, 0.04), M_wood, bevel=0.012, tile=0.5)
sbox('Art0', (-0.6, 1.6, W - 0.042), (0.43, 0.33, 0.01), flat('artfront', '#84A59D', 0.8), bevel=0)
# a little floor mat in front of the sink
sbox('SinkMat', (0.12, 0.008, -1.55), (0.9, 0.016, 0.45), flat('mat', '#F6BD60', 0.95), bevel=0.006)

# ---------------------------------------------------------------- door on the left wall (same as the EP01 room) + ceiling lamp
dz, dw, dh = 1.05, 0.95, 2.02
sbox('DoorGlow', (-W + 0.006, dh / 2, dz), (0.01, dh, dw), flat('hallglow', '#FFE2B0', 0.5, emit=6.0), bevel=0)
for nm, c, s in [('T', (-W + 0.03, dh + 0.05, dz), (0.07, 0.1, dw + 0.2)), ('L', (-W + 0.03, dh / 2, dz - dw / 2 - 0.05), (0.07, dh, 0.1)),
                 ('R', (-W + 0.03, dh / 2, dz + dw / 2 + 0.05), (0.07, dh, 0.1))]:
    sbox('DoorFrame' + nm, c, s, trim, bevel=0.012)
dpiv = empty('DoorPivot', P(-W + 0.05, 0, dz + dw / 2))
sbox('Door', (0, dh / 2, -dw / 2), (0.05, dh, dw), flat('door', '#7FB7BE', 0.55), dpiv, bevel=0.012)
ball('DoorKnob', 0.035, P(0.05, 1.0, -dw + 0.1), brass, dpiv)
cyl('CeilingLamp', 0.28, 0.1, P(-0.2, H - 0.05, -0.4), flat('ceilinglamp', '#FFF4DC', 0.4, emit=0.02), bevel=0.04)

bt.export(bt.col, 'kitchen.glb')
