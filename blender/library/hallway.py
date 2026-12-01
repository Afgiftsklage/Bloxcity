# Upstairs/downstairs hallway (Dec 12 "gingerbread on the loose", any sneak-past-the-doors story).
# set_hallway.glb: 2.3 m wide (camera fits between the walls and frames faces in 9:16), 7 m long along z.
#   Doors (all open with rotation.y = -rad(105)*open onto dark stubs):
#     HallDoorL1_Pivot, HallDoorL2_Pivot (left wall), HallDoorR1_Pivot (right wall, warm lit room behind),
#     FrontDoorIn_Pivot (the front door seen from inside at the +z end; cold night blue behind it).
#   Window at the far (-z) end.  Hero at head height: the GrandfatherClock (ClockPendulumPivot rotation.z swings,
#   GClockHourPivot / GClockMinutePivot rotation.z = -angle).  HallLamp (material 'halllamp') is the practical.
import math, random

W, L, H = 2.3, 7.0, 2.6

def build(k):
    c = k.new_collection('hallway')
    upper = k.paint('hall_wall', '#F1E4C8')
    floor = k.pbr('hall_floor', 'floor')
    dw = k.DOOR_W + 0.22
    k.room_shell('hall_', W, L, H, upper, floor, ceiling='#F3EEE6',
                 left=[(-1.6, dw, 0, k.DOOR_H + 0.1), (1.2, dw, 0, k.DOOR_H + 0.1)],
                 right=[(-0.3, dw, 0, k.DOOR_H + 0.1)],
                 back=[(0, 1.0, 1.0, 2.05)],
                 front=[(0, dw, 0, k.DOOR_H + 0.1)])
    # wainscot: sage panels on the lower walls, skipping the doors
    sage = k.paint('hall_wainscot', '#8DB596', tex='wood', nor=0.5)
    cap = k.flat('trim', k.TRIM, 0.5)
    def wains(axis, fixed, a0, a1, gaps, nm):
        cur, i = a0, 0
        for g0, g1 in sorted(gaps) + [(a1, a1)]:
            if g0 - cur > 0.05:
                mid, ln = (cur + g0) / 2, g0 - cur
                if axis == 'z':
                    k.sbox(f'Wainscot{nm}{i}', (fixed, 0.5, mid), (0.03, 0.9, ln), sage, bevel=0.005, tile=0.8)
                    k.sbox(f'WainscotCap{nm}{i}', (fixed, 0.96, mid), (0.05, 0.05, ln), cap, bevel=0.01)
                else:
                    k.sbox(f'Wainscot{nm}{i}', (mid, 0.5, fixed), (ln, 0.9, 0.03), sage, bevel=0.005, tile=0.8)
                    k.sbox(f'WainscotCap{nm}{i}', (mid, 0.96, fixed), (ln, 0.05, 0.05), cap, bevel=0.01)
                i += 1
            cur = g1
    hd = dw / 2 + 0.06
    wains('z', -W / 2 + 0.03, -L / 2, L / 2, [(-1.6 - hd, -1.6 + hd), (1.2 - hd, 1.2 + hd)], 'L')
    wains('z', W / 2 - 0.03, -L / 2, L / 2, [(-0.3 - hd, -0.3 + hd)], 'R')
    wains('x', -L / 2 + 0.03, -W / 2, W / 2, [], 'B')
    wains('x', L / 2 - 0.03, -W / 2, W / 2, [(-hd, hd)], 'F')
    k.door_unit('HallDoorL1_', (-W / 2, 0, -1.6), rot_y=math.pi / 2, color='#7FB7BE')
    k.door_unit('HallDoorL2_', (-W / 2, 0, 1.2), rot_y=math.pi / 2, color='#E88D67')
    k.door_unit('HallDoorR1_', (W / 2, 0, -0.3), rot_y=-math.pi / 2, color='#F2C14E', glow='#FFD9A0')
    # front door from inside: faces -z (into the hall); glass panel, cold night outside
    root, piv = k.door_unit('FrontDoorIn_', (0, 0, L / 2), rot_y=math.pi, color='#C8443C', glow='#24345F', glow_emit=0.45)
    k.sbox('FrontDoorInGlass', (k.DOOR_W / 2, 1.6, 0.03), (0.4, 0.4, 0.012), k.flat('frontglass', '#3B4D85', 0.1, emit=0.6), piv, bevel=0.005)
    k.window_unit('HallWin_', (0, 0, -L / 2), w=0.9, h=0.95, sill=1.05)
    # runner rug, side table + lamp, coat rack, photo frames
    k.sbox('Runner', (0, 0.008, 0), (0.9, 0.016, L - 1.2), k.img_mat('runner', (16, 64), lambda u, v: (0.7, 0.2, 0.25) if (u < 0.12 or u > 0.88) else ((0.95, 0.85, 0.6) if int(v * 32) % 4 == 0 else (0.55, 0.15, 0.2)), rough=0.95), bevel=0.006, tile=1.0)
    wood = k.pbr('hall_wood', 'wood')
    k.sbox('SideTable', (W / 2 - 0.22, 0.38, 1.6), (0.36, 0.04, 0.6), wood, bevel=0.01, tile=0.6)
    for j, (dx, dz) in enumerate([(-0.14, -0.26), (0.14, -0.26), (-0.14, 0.26), (0.14, 0.26)]):
        k.sbox(f'SideTableLeg{j}', (W / 2 - 0.22 + dx, 0.18, 1.6 + dz), (0.04, 0.36, 0.04), wood, bevel=0.008)
    k.scyl('HallLampBase', 0.08, 0.22, (W / 2 - 0.22, 0.51, 1.7), k.flat('lampbase', '#3E7CB1', 0.3), segs=24, r2=0.05)
    k.scyl('HallLamp', 0.15, 0.18, (W / 2 - 0.22, 0.71, 1.7), k.flat('halllamp', '#FFE0A8', 0.6, emit=3.0), segs=32, r2=0.1)
    k.sbox('KeyBowl', (W / 2 - 0.22, 0.42, 1.45), (0.14, 0.03, 0.14), k.flat('bowl', '#F7F3E9', 0.3), bevel=0.012)
    rack_x, rack_z = -W / 2 + 0.25, 2.6
    k.scyl('CoatRackPole', 0.025, 1.7, (rack_x, 0.85, rack_z), wood, segs=12)
    k.scyl('CoatRackFoot', 0.2, 0.04, (rack_x, 0.02, rack_z), wood, segs=24)
    k.sbox('CoatRed', (rack_x + 0.05, 1.25, rack_z), (0.12, 0.6, 0.38), k.flat('coat_red', '#C0392B', 0.85), bevel=0.05)
    k.sbox('ScarfStripe', (rack_x - 0.07, 1.35, rack_z + 0.1), (0.05, 0.5, 0.1), k.img_mat('scarf', (8, 16), lambda u, v: (0.95, 0.95, 0.9) if int(v * 8) % 2 else (0.2, 0.5, 0.7), rough=0.9), bevel=0.02)
    for j, (z, y, w_, h_, cc) in enumerate([(-2.6, 1.6, 0.36, 0.44, '#F6BD60'), (0.55, 1.55, 0.3, 0.3, '#84A59D'), (2.3, 1.6, 0.34, 0.42, '#F28482')]):
        k.sbox(f'Photo{j}', (W / 2 - 0.02, y, z), (0.03, h_, w_), wood, bevel=0.01, tile=0.5)
        k.sbox(f'PhotoArt{j}', (W / 2 - 0.037, y, z), (0.01, h_ - 0.07, w_ - 0.07), k.flat('art' + cc, cc, 0.8), bevel=0)
    # grandfather clock (hero) against the left wall between the doors
    gx, gz = -W / 2 + 0.22, -0.2
    g = k.empty('GrandfatherClock', k.P(gx, 0, gz)); g.rotation_euler = (0, 0, math.pi / 2)
    gw = k.paint('gclock_wood', '#7A4A2A', tex='wood', nor=0.6)
    k.sbox('GClockBase', (0, 0.25, 0), (0.5, 0.5, 0.36), gw, g, bevel=0.02, tile=0.6)
    k.sbox('GClockTrunk', (0, 1.05, 0), (0.4, 1.1, 0.3), gw, g, bevel=0.015, tile=0.6)
    k.sbox('GClockHoodBox', (0, 1.85, 0), (0.5, 0.5, 0.36), gw, g, bevel=0.02, tile=0.6)
    k.sbox('GClockCrown', (0, 2.15, 0), (0.56, 0.1, 0.4), gw, g, bevel=0.03, tile=0.6)
    k.sbox('GClockWindow', (0, 1.0, 0.152), (0.24, 0.8, 0.01), k.flat('gclockdark', '#1B1410', 0.2), g, bevel=0)
    pend = k.empty('ClockPendulumPivot', k.P(0, 1.38, 0.13), g)
    k.sbox('GClockRod', (0, -0.3, 0), (0.012, 0.6, 0.01), k.flat('gold', '#E9B949', 0.25, 1.0), pend, bevel=0)
    k.cyl('GClockBob', 0.06, 0.015, k.P(0, -0.6, 0), k.flat('gold', '#E9B949', 0.25, 1.0), pend, rot=(math.pi / 2, 0, 0), segs=32)
    k.cyl('GClockFace', 0.17, 0.01, k.P(0, 1.85, 0.18), k.flat('clockface', '#FFFDF5', 0.5), g, rot=(math.pi / 2, 0, 0), segs=48)
    face = k.empty('GClockFaceRoot', k.P(0, 1.85, 0.19), g)
    for j in range(12):
        a = j * math.pi / 6
        k.box(f'GClockTick{j}', (0.01, 0.004, 0.025 if j % 3 == 0 else 0.014), (0.14 * math.sin(a), -0.002, 0.14 * math.cos(a)), k.flat('dark', '#23232B', 0.5), face, bevel=0, rot=(0, a, 0))
    for nm, ln, wd in (('Hour', 0.08, 0.014), ('Minute', 0.125, 0.009)):
        pv = k.empty(f'GClock{nm}Pivot', (0, -0.006 - (0.003 if nm == 'Minute' else 0), 0), face)
        k.box(f'GClock{nm}Hand', (wd, 0.003, ln), (0, 0, ln / 2 - 0.012), k.flat('dark', '#23232B'), pv, bevel=0)
    k.cyl('HallCeilingLamp', 0.2, 0.08, k.P(0, H - 0.04, 0.4), k.flat('ceilinglamp', '#FFF4DC', 0.4, emit=0.02), bevel=0.03)
    return [(c, 'set_hallway.glb')]
