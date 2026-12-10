# Family bathroom (Secret Puppy ep 4 "floods the house giving a puppy a bath", and any bath-time story).
# set_bathroom.glb: 3.0 x 3.2 m, mint walls with a white tile wainscot, checker floor.  Hero at head height: the mirror
# over the sink; hero on the floor: the clawfoot tub on the back wall.
#   BathDoor_Pivot     rotation.y = -rad(105)*open (right wall, opens onto the hallway stub)
#   BathWater          water surface in the tub (move position.y 0 .. +0.18 to fill), BathBubble* foam balls on top
#   FloodWater         a shallow water sheet on the whole floor: hide by default, scale y / raise to flood
#   ShowerCurtain0..4  pleated curtain bunched at the left end of the tub (open)
#   ToiletLidPivot     rotation.x = -rad(100)*open
#   RubberDuck         loose prop on the tub rim
#   Window: BathWin_* (frosted, night by default; swap material 'nightsky' for day)
import math

W, D, H = 3.0, 3.2, 2.5

def build(k):
    c = k.new_collection('bathroom')
    wall = k.paint('bath_wall', '#A8DCCB')
    def checker(u, v): return (0.97, 0.96, 0.93) if (int(u * 8) + int(v * 8)) % 2 else (0.33, 0.62, 0.66)
    floor = k.img_mat('bath_floor', (64, 64), checker, rough=0.35)
    door_z, win_x = 0.85, -0.55
    k.room_shell('bath_', W, D, H, wall, floor, ceiling='#F1F7F4',
                 back=[(win_x, 0.7, 1.45, 2.05)], right=[(door_z, k.DOOR_W + 0.22, 0.0, k.DOOR_H + 0.1)])
    k.door_unit('BathDoor_', (W / 2, 0, door_z), rot_y=-math.pi / 2, color='#F7F3EA')
    k.window_unit('BathWin_', (win_x, 0, -D / 2), w=0.6, h=0.55, sill=1.48, moon=False)
    k.sbox('BathWinFrost', (win_x, 1.48 + 0.275, -D / 2 - 0.02), (0.6, 0.55, 0.01), k.glass('frost', '#E8F4F2', 0.55), bevel=0)

    # white tile wainscot to 1.2 m on the three solid walls (thin slabs in front of the wall, grout lines baked in)
    def tiles(u, v): return (0.82, 0.86, 0.85) if (u * 10) % 1 < 0.06 or (v * 6) % 1 < 0.08 else (0.98, 0.98, 0.96)
    tm = k.img_mat('bath_tiles', (80, 48), tiles, rough=0.25)
    k.sbox('Tiles_Back', (0, 0.6, -D / 2 + 0.012), (W, 1.2, 0.02), tm, bevel=0, tile=1.0)
    k.sbox('Tiles_Left', (-W / 2 + 0.012, 0.6, 0), (0.02, 1.2, D), tm, bevel=0, tile=1.0)
    k.sbox('Tiles_Front', (0, 0.6, D / 2 - 0.012), (W, 1.2, 0.02), tm, bevel=0, tile=1.0)
    k.sbox('TileCap_Back', (0, 1.21, -D / 2 + 0.025), (W, 0.03, 0.05), k.flat('trim', k.TRIM, 0.5), bevel=0.006)
    k.sbox('TileCap_Left', (-W / 2 + 0.025, 1.21, 0), (0.05, 0.03, D), k.flat('trim', k.TRIM, 0.5), bevel=0.006)

    # ---- clawfoot tub along the back wall (hero, low: the puppy and kids fit in it)
    tx, tz, tw, tl = 0.55, -D / 2 + 0.42, 0.72, 1.55
    enamel = k.flat('enamel', '#FFFFFF', 0.18)
    outside = k.flat('tub_outside', '#F28C8C', 0.35)
    tub = k.empty('Tub', k.P(tx, 0, tz))
    # hollow tub: low body + four side walls, a rim frame on top, the enamel floor inside, so water sits IN it
    k.sbox('TubShell', (0, 0.24, 0), (tl, 0.34, tw), outside, tub, bevel=0.12)
    wt = 0.07
    for nm, c_, s_ in [('Back', (0, 0.48, -tw / 2 + wt / 2), (tl, 0.26, wt)), ('Front', (0, 0.48, tw / 2 - wt / 2), (tl, 0.26, wt)),
                       ('L', (-tl / 2 + wt / 2, 0.48, 0), (wt, 0.26, tw)), ('R', (tl / 2 - wt / 2, 0.48, 0), (wt, 0.26, tw))]:
        k.sbox('TubWall' + nm, c_, s_, outside, tub, bevel=0.03)
        k.sbox('TubRim' + nm, (c_[0], 0.62, c_[2]), (s_[0] + 0.02, 0.035, s_[2] + 0.02), enamel, tub, bevel=0.015)
    k.sbox('TubInside', (0, 0.4, 0), (tl - 2 * wt, 0.03, tw - 2 * wt), k.flat('tub_inside', '#E9F1F2', 0.2), tub, bevel=0.01)
    for nm, c_, s_ in [('Back', (0, 0.5, -tw / 2 + wt + 0.004), (tl - 2 * wt, 0.2, 0.008)), ('Front', (0, 0.5, tw / 2 - wt - 0.004), (tl - 2 * wt, 0.2, 0.008)),
                       ('L', (-tl / 2 + wt + 0.004, 0.5, 0), (0.008, 0.2, tw - 2 * wt)), ('R', (tl / 2 - wt - 0.004, 0.5, 0), (0.008, 0.2, tw - 2 * wt))]:
        k.sbox('TubLining' + nm, c_, s_, enamel, tub, bevel=0)
    for j, (dx, dz) in enumerate([(-0.6, -0.25), (0.6, -0.25), (-0.6, 0.25), (0.6, 0.25)]):
        k.ball(f'TubFoot{j}', 0.06, k.P(dx, 0.07, dz), k.flat('gold', '#E9B949', 0.25, 1.0), tub, scale=(1, 1, 1.3))
    k.sbox('BathWater', (0, 0.52, 0), (tl - 0.14, 0.02, tw - 0.14), k.glass('bathwater', '#8FD3E8', 0.55), tub, bevel=0.01)
    for j in range(9):
        k.ball(f'BathBubble{j}', 0.045 + (j % 3) * 0.012, k.P(-0.5 + j * 0.12, 0.55, (j % 2) * 0.16 - 0.08), k.flat('foam', '#FFFFFF', 0.6), tub, scale=(1, 1, 0.7))
    k.cyl('Faucet', 0.02, 0.22, k.P(-tl / 2 + 0.1, 0.75, 0), k.flat('steel', '#C7CDD3', 0.25, 0.9), tub, segs=12)
    k.cyl('FaucetSpout', 0.018, 0.14, k.P(-tl / 2 + 0.16, 0.85, 0), k.flat('steel', '#C7CDD3', 0.25, 0.9), tub, rot=(0, math.pi / 2, 0), segs=12)
    duck = k.empty('RubberDuck', k.P(tx + 0.62, 0.64, tz + 0.3))
    k.ball('DuckBody', 0.05, (0, 0, 0.04), k.flat('duck', '#FFD23F', 0.3), duck, scale=(1, 1.3, 0.85))
    k.ball('DuckHead', 0.032, (0, -0.04, 0.1), k.flat('duck', '#FFD23F', 0.3), duck)
    k.ball('DuckBeak', 0.016, (0, -0.07, 0.095), k.flat('beak', '#F28C28', 0.3), duck, scale=(1.2, 1, 0.5))
    # shower rod + curtain over the tub
    k.cyl('ShowerRod', 0.012, tl + 0.1, k.P(tx, 2.05, tz + tw / 2 + 0.02), k.flat('steel', '#C7CDD3', 0.25, 0.9), rot=(0, math.pi / 2, 0), segs=12)
    for j, cc in enumerate(['#FDF3E1', '#7DBFE0', '#FDF3E1', '#7DBFE0', '#FDF3E1']):   # bunched, pleated curtain
        k.scyl(f'ShowerCurtain{j}', 0.035, 1.25, (tx - tl / 2 + 0.06 + j * 0.055, 1.42, tz + tw / 2 + 0.02 + (j % 2) * 0.02), k.flat('curtain' + cc, cc, 0.9), segs=14)

    # ---- toilet in the back-left corner, sink with the hero mirror on the left wall
    ox, oz = -W / 2 + 0.35, -D / 2 + 0.45
    k.sbox('ToiletTank', (ox - 0.17, 0.62, oz), (0.18, 0.36, 0.42), enamel, bevel=0.04, rot=None)
    k.scyl('ToiletBowl', 0.2, 0.38, (ox + 0.05, 0.19, oz), enamel, segs=32)
    lid = k.empty('ToiletLidPivot', k.P(ox - 0.08, 0.4, oz))
    k.scyl('ToiletLid', 0.2, 0.03, (0.13, 0.015, 0), k.flat('toiletlid', '#FFFFFF', 0.2), lid, segs=32)
    sx_, sz = -W / 2 + 0.3, 0.45
    k.sbox('SinkCabinet', (sx_, 0.4, sz), (0.48, 0.8, 0.62), k.paint('sink_cab', '#6FA8DC', tex='wood', nor=0.5), bevel=0.03, tile=0.7)
    k.sbox('SinkTop', (sx_, 0.82, sz), (0.52, 0.04, 0.66), enamel, bevel=0.015)
    k.sbox('SinkBasin', (sx_ + 0.02, 0.83, sz), (0.32, 0.02, 0.4), k.flat('tub_inside', '#E9F1F2', 0.2), bevel=0.04)
    k.cyl('SinkTap', 0.015, 0.16, k.P(sx_ - 0.17, 0.92, sz), k.flat('steel', '#C7CDD3', 0.25, 0.9), segs=12)
    k.sbox('Mirror', (-W / 2 + 0.03, 1.55, sz), (0.03, 0.62, 0.5), k.flat('mirror', '#D5E9F2', 0.05, 0.9), bevel=0.01)
    k.sbox('MirrorFrame', (-W / 2 + 0.02, 1.55, sz), (0.03, 0.7, 0.58), k.flat('gold', '#E9B949', 0.25, 1.0), bevel=0.02)
    for j, cc in enumerate(['#FF8FAB', '#7BD389', '#FFD23F']):
        k.scyl(f'Toothbrush{j}', 0.008, 0.18, (sx_ - 0.12, 0.93, sz + 0.18 + j * 0.03), k.flat('brush' + cc, cc, 0.4), segs=8)
    # towels, bath mat, basket
    k.cyl('TowelRail', 0.012, 0.8, k.P(-0.3, 1.2, D / 2 - 0.06), k.flat('steel', '#C7CDD3', 0.25, 0.9), rot=(0, math.pi / 2, 0), segs=12)
    for j, cc in enumerate(['#F4A259', '#5B8E7D']):
        k.sbox(f'Towel{j}', (-0.5 + j * 0.42, 0.95, D / 2 - 0.06), (0.34, 0.55, 0.05), k.paint('towel' + cc, cc, tex='blanket', rough=1.0), bevel=0.02)
    k.sbox('BathMat', (tx - 0.1, 0.012, tz + 0.75), (0.9, 0.02, 0.5), k.paint('bathmat', '#F7B2BD', tex='blanket', rough=1.0), bevel=0.01)
    k.scyl('LaundryBasket', 0.2, 0.42, (0.95, 0.21, D / 2 - 0.35), k.paint('basket', '#D9B48F', tex='wood', nor=0.6), segs=24)
    k.sbox('BasketSock', (0.95, 0.44, D / 2 - 0.3), (0.12, 0.05, 0.2), k.flat('sock', '#E15554', 0.8), bevel=0.02, rot=(0, 0, 0.4))
    # flood layer: hidden by episodes unless the scene needs it
    k.sbox('FloodWater', (0, 0.03, 0), (W - 0.02, 0.02, D - 0.02), k.glass('floodwater', '#7CC6DE', 0.45), bevel=0)
    k.cyl('CeilingLamp', 0.22, 0.07, k.P(0, H - 0.035, 0), k.flat('ceilinglamp', '#FFF4DC', 0.4, emit=0.02), bevel=0.03)
    return [(c, 'set_bathroom.glb')]
