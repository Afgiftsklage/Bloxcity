# Family living room (Secret Puppy: Grandma hears whining ep 5, fireworks under Grandma's chair ep 17, the search ep 24,
# training the last trick ep 28; any "whole family on the sofa" story).
# set_livingroom.glb: 5.0 x 4.6 m, warm peach walls, wood floor.  Hero at head height: the big window with the street
# beyond it on the back wall; hero on the floor: the long green sofa facing the TV.
#   LivingDoor_Pivot   rotation.y = -rad(105)*open (left wall, to the hallway; warm lit stub)
#   UnderSofa          dark 0.16 m gap under the sofa (a puppy hides there, eyes peek out)
#   GrandmaChair       Grandma's armchair with a knitted blanket (GrandmaBlanket) by the lamp
#   TVScreen           material 'tvscreen' (emissive; set emissiveIntensity 0 when off)
#   LivingWin_*        night sky by default (swap material 'nightsky' for day)
#   SofaCushion0..2    loose seat cushions (lift/tilt to hide something under them)
import math, random

W, D, H = 5.0, 4.6, 2.6

def build(k):
    c = k.new_collection('livingroom')
    rnd = random.Random(5)
    wall = k.paint('living_wall', '#F2B897')
    floor = k.pbr('living_floor', 'floor')
    door_z, win_x = 1.65, 0.2
    k.room_shell('living_', W, D, H, wall, floor, ceiling='#FBF3EA',
                 back=[(win_x, 1.8, 0.75, 2.05)], left=[(door_z, k.DOOR_W + 0.22, 0.0, k.DOOR_H + 0.1)])
    k.door_unit('LivingDoor_', (-W / 2, 0, door_z), rot_y=math.pi / 2, color='#F2E8CF', glow='#FFD9A0')
    k.window_unit('LivingWin_', (win_x, 0, -D / 2), w=1.7, h=1.2, sill=0.78)
    for sx in (-1, 1):
        for j in range(3):
            k.scyl(f'Curtain{sx}{j}', 0.055, 1.85, (win_x + sx * (1.0 + j * 0.08), 1.2, -D / 2 + 0.12), k.flat('living_curtain', '#C8553D', 0.9), segs=14)
    k.cyl('CurtainRod', 0.016, 2.6, k.P(win_x, 2.2, -D / 2 + 0.12), k.flat('brass', '#C9A24B', 0.3, 1.0), rot=(0, math.pi / 2, 0), segs=12)
    k.sbox('WindowSeatPlant', (win_x + 0.65, 0.92, -D / 2 + 0.08), (0.16, 0.18, 0.16), k.flat('pot', '#D17A47', 0.6), bevel=0.03)
    k.ball('PlantLeaves', 0.14, k.P(win_x + 0.65, 1.12, -D / 2 + 0.08), k.flat('leaves', '#5FA052', 0.8), jitter=0.02)

    # ---- sofa (hero): long and green, on the left side of the room facing the TV on the right wall (+x)
    sofa = k.empty('Sofa', k.P(-1.35, 0, 0.35)); sofa.rotation_euler = (0, 0, math.pi / 2)
    fab = k.paint('sofa_fabric', '#4F9D69', tex='blanket', rough=1.0, nor=0.8)
    fab2 = k.paint('sofa_cushion', '#5DB079', tex='blanket', rough=1.0, nor=0.8)
    sw, sd = 2.1, 0.85
    k.sbox('UnderSofa', (0, 0.08, 0), (sw - 0.1, 0.16, sd - 0.1), k.flat('underbed', '#08080C', 1.0), sofa, bevel=0)
    for j, (dx, dz) in enumerate([(-0.95, -0.35), (0.95, -0.35), (-0.95, 0.35), (0.95, 0.35)]):
        k.sbox(f'SofaLeg{j}', (dx, 0.08, dz), (0.06, 0.16, 0.06), k.flat('sofa_leg', '#6B4226', 0.5), sofa, bevel=0.01)
    k.sbox('SofaBase', (0, 0.28, 0), (sw, 0.24, sd), fab, sofa, bevel=0.06)
    k.sbox('SofaBack', (0, 0.62, -sd / 2 + 0.12), (sw, 0.6, 0.24), fab, sofa, bevel=0.09)
    for sx in (-1, 1): k.sbox(f'SofaArm{sx}', (sx * (sw / 2 - 0.1), 0.5, 0.02), (0.22, 0.34, sd), fab, sofa, bevel=0.08)
    for j in range(3):
        k.sbox(f'SofaCushion{j}', (-0.56 + j * 0.56, 0.45, 0.08), (0.54, 0.12, 0.6), fab2, sofa, bevel=0.05)
    for j, cc in enumerate(['#F2C14E', '#E76F51']):
        k.sbox(f'ThrowPillow{j}', (-0.7 + j * 1.35, 0.68, -0.18), (0.34, 0.32, 0.12), k.paint('pillow' + cc, cc, tex='blanket', rough=1.0), sofa, bevel=0.06, rot=(0.25, 0, (j - 0.5) * 0.3))
    k.sbox('Rug', (0.3, 0.008, 0.4), (2.4, 0.016, 2.0), k.img_mat('living_rug', (64, 48), lambda u, v: (0.95, 0.88, 0.7) if (int(u * 10) + int(v * 8)) % 3 else (0.35, 0.55, 0.7), rough=0.95), bevel=0)
    # coffee table
    wood = k.paint('living_wood', '#B97A4F', tex='wood', nor=0.6)
    k.sbox('CoffeeTable', (0.0, 0.36, 0.4), (0.6, 0.06, 1.1), wood, bevel=0.02, tile=0.8)
    for j, (dx, dz) in enumerate([(-0.48, -0.24), (0.48, -0.24), (-0.48, 0.24), (0.48, 0.24)]):
        k.sbox(f'TableLeg{j}', (0.0 + dz, 0.17, 0.4 + dx), (0.05, 0.34, 0.05), wood, bevel=0.01)
    k.sbox('Remote', (0.1, 0.4, 0.25), (0.05, 0.02, 0.16), k.flat('remote', '#2B2D42', 0.4), bevel=0.008, rot=(0, 0, 0.3))
    k.scyl('Bowl', 0.12, 0.06, (-0.05, 0.42, 0.65), k.flat('bowl', '#F4F1EA', 0.3), segs=24)

    # ---- TV on a low cabinet against the right wall, facing the sofa
    k.sbox('TVCabinet', (W / 2 - 0.25, 0.25, 0.4), (0.45, 0.5, 1.5), wood, bevel=0.03, tile=0.8)
    k.sbox('TVBody', (W / 2 - 0.18, 0.9, 0.4), (0.06, 0.62, 1.05), k.flat('tvbody', '#1F1F24', 0.4), bevel=0.02)
    k.sbox('TVScreen', (W / 2 - 0.215, 0.9, 0.4), (0.01, 0.55, 0.98), k.flat('tvscreen', '#6EC6FF', 0.2, emit=1.5), bevel=0)
    k.sbox('GameConsole', (W / 2 - 0.25, 0.52, 0.05), (0.3, 0.05, 0.25), k.flat('console', '#F4F1EA', 0.3), bevel=0.01)

    # ---- Grandma's armchair by the window with a standing lamp and her knitting
    gx, gz = 1.55, -1.45
    gc = k.empty('GrandmaChair', k.P(gx, 0, gz)); gc.rotation_euler = (0, 0, math.radians(-30))
    velvet = k.paint('chair_velvet', '#8E5572', tex='blanket', rough=1.0, nor=0.8)
    k.sbox('ChairBase', (0, 0.25, 0), (0.8, 0.3, 0.75), velvet, gc, bevel=0.06)
    k.sbox('ChairBack', (0, 0.72, -0.3), (0.8, 0.75, 0.18), velvet, gc, bevel=0.08)
    for sx in (-1, 1): k.sbox(f'ChairArm{sx}', (sx * 0.36, 0.48, 0.0), (0.12, 0.26, 0.72), velvet, gc, bevel=0.05)
    for j, (dx, dz) in enumerate([(-0.33, -0.3), (0.33, -0.3), (-0.33, 0.3), (0.33, 0.3)]):
        k.sbox(f'ChairLeg{j}', (dx, 0.05, dz), (0.05, 0.1, 0.05), k.flat('sofa_leg', '#6B4226', 0.5), gc, bevel=0.01)
    def knit(u, v): return (0.95, 0.85, 0.45) if int(v * 10) % 2 else (0.85, 0.35, 0.35)
    k.sbox('GrandmaBlanket', (0.05, 0.62, -0.18), (0.62, 0.5, 0.06), k.img_mat('knit', (16, 40), knit, rough=1.0), gc, bevel=0.03, rot=(-0.25, 0, 0.05))
    k.ball('YarnBall', 0.07, k.P(gx + 0.5, 0.07, gz + 0.35), k.paint('yarn', '#5DADE2', tex='blanket', rough=1.0))
    lx, lz = gx + 0.65, gz - 0.35
    k.scyl('LampPole', 0.02, 1.5, (lx, 0.75, lz), k.flat('brass', '#C9A24B', 0.3, 1.0), segs=12)
    k.scyl('LampBase', 0.15, 0.04, (lx, 0.02, lz), k.flat('brass', '#C9A24B', 0.3, 1.0), segs=24)
    k.cyl('LampShade', 0.24, 0.3, k.P(lx, 1.55, lz), k.flat('lampshade', '#FFE8B8', 0.6, emit=1.2), r2=0.15, segs=32)

    # ---- bookshelf on the front-left, family photos, ceiling lamp
    bx, bz = -W / 2 + 0.2, -1.2
    k.sbox('BookshelfBack', (bx - 0.15, 0.9, bz), (0.04, 1.8, 1.0), wood, bevel=0.01, tile=0.8)   # open front faces +x
    for sz_ in (-1, 1): k.sbox(f'BookshelfSide{sz_}', (bx, 0.9, bz + sz_ * 0.49), (0.34, 1.8, 0.03), wood, bevel=0.01, tile=0.8)
    k.sbox('BookshelfTop', (bx, 1.8, bz), (0.36, 0.04, 1.02), wood, bevel=0.01, tile=0.8)
    for r in range(4):
        y = 0.25 + r * 0.43
        k.sbox(f'Shelf{r}', (bx + 0.02, y, bz), (0.32, 0.03, 0.94), k.flat('shelfboard', '#8A5A3B', 0.6), bevel=0.005)
        x0 = bz - 0.42
        for j in range(rnd.randint(5, 8)):
            hgt = rnd.uniform(0.22, 0.34); cc = rnd.choice(['#E63946', '#2A9D8F', '#E9C46A', '#457B9D', '#F4A261', '#8E6C8A'])
            k.sbox(f'Book{r}_{j}', (bx - 0.02, y + 0.015 + hgt / 2, x0), (0.24, hgt, 0.05), k.flat('book' + cc, cc, 0.7), bevel=0.005)
            x0 += 0.07
    for j, cc in enumerate(['#F2C14E', '#7FB7BE', '#E76F51']):
        k.sbox(f'Photo{j}', (-2.1 + j * 0.4, 1.6, -D / 2 + 0.03), (0.32, 0.4, 0.03), k.flat('photoframe', '#F4F1EA', 0.4), bevel=0.01)
        k.sbox(f'PhotoPic{j}', (-2.1 + j * 0.4, 1.6, -D / 2 + 0.05), (0.24, 0.3, 0.01), k.flat('photo' + cc, cc, 0.6), bevel=0)
    k.cyl('CeilingLamp', 0.3, 0.08, k.P(0, H - 0.04, 0.3), k.flat('ceilinglamp', '#FFF4DC', 0.4, emit=0.02), bevel=0.03)
    # a dog bed is NOT here on purpose (Mom doesn't know about Waffles); the cat's basket is
    k.scyl('CatBasket', 0.28, 0.14, (0.55, 0.07, -1.55), k.paint('basket', '#D9B48F', tex='wood', nor=0.6), segs=28)
    k.scyl('CatCushion', 0.24, 0.06, (0.55, 0.13, -1.55), k.paint('catcushion', '#B5838D', tex='blanket', rough=1.0), segs=28)
    return [(c, 'set_livingroom.glb')]
