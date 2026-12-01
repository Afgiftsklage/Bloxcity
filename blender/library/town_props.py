# Props for the town universe.  Two files; every prop has its own root on the ground (y = 0), front toward stage +z,
# and they are laid out in a row along x so the whole file can be loaded for a look.  Move the roots in code.
# prop_town_vehicles.glb
#   Car (CarBody material car_paint: recolour per clone; CarWheelFL/FR/BL/BR pivots rotation.x to roll; CarLightL/R material car_light)
#   Van (van_paint; VanWheel*; VanSign empty for a canvas label), Bus (bus_paint; BusWheel*), Bicycle (BikeWheelF/B rotation.x),
#   Scooter (kick scooter), IceCreamCart (CartWheelL/R; CartUmbrella pivot)
# prop_town_pack.glb
#   Pigeon (PigeonRoot > PigeonBody > PigeonHead pivot [nod rotation.x, turn rotation.y], PigeonWingL/R pivots rotation.z to flap)
#   Dog (DogRoot > DogBody > DogHead, DogTail [wag rotation.y], DogLegFL/FR/BL/BR rotation.x)
#   Ball (football, 0.22 m; BallLabel empty for a canvas name), Sunglasses (origin at the bridge: parent to a Head at (0, 0.112, 0.152))
#   ShoppingBag, Newspaper, Balloons (BalloonsRoot at the hand; Balloon0..2), TrafficCone, IceCream, Crate, Stall (market stall),
#   Trolley (shopping cart), Suitcase, Skateboard, Kite (KiteRoot)
import math
from library.town import stall

def wheel(k, name, r, w, loc, parent, tyre, hub):
    p = k.empty(name, loc, parent)
    k.cyl(name + 'Tyre', r, w, (0, 0, 0), tyre, p, rot=(0, math.pi / 2, 0), segs=20, bevel=0.02)
    k.cyl(name + 'Hub', r * 0.5, w + 0.01, (0, 0, 0), hub, p, rot=(0, math.pi / 2, 0), segs=12, bevel=0.005)
    return p

def build(k):
    P = k.P; pi = math.pi
    F = lambda n, h, r=0.5, **kw: k.flat(n, h, r, **kw)
    tyre = F('tyre', '#23232B', 0.8); hub = F('hub', '#D8DBE2', 0.3, metal=0.6); glassm = F('car_glass', '#BFE3F5', 0.1); dark = F('car_dark', '#2F3542', 0.5)
    lightm = F('car_light', '#FFF3C4', 0.3, emit=0.8); red = F('car_tail', '#E0483C', 0.4, emit=0.3)
    # ================================================================ vehicles
    c1 = k.new_collection('vehicles')
    def car(name, x, paint, kind='car'):
        pm = F(name.lower() + '_paint', paint, 0.35); root = k.empty(name, P(x, 0, 0))
        if kind == 'car':   L, W, Hb, cab = 2.5, 1.25, 0.55, (1.3, 0.5, -0.15)
        elif kind == 'van': L, W, Hb, cab = 3.0, 1.4, 1.35, None
        else:               L, W, Hb, cab = 5.2, 1.6, 1.7, None
        k.sbox(name + 'Body', (0, 0.3 + Hb / 2, 0), (W, Hb, L), pm, root, bevel=0.12)
        if cab:
            k.sbox(name + 'Cabin', (0, 0.3 + Hb + cab[1] / 2 - 0.03, cab[2]), (W - 0.14, cab[1], cab[0]), pm, root, bevel=0.14)
            k.sbox(name + 'Windscreen', (0, 0.3 + Hb + cab[1] / 2 - 0.02, cab[2] + cab[0] / 2 - 0.02), (W - 0.3, cab[1] - 0.14, 0.06), glassm, root, bevel=0.02)
            k.sbox(name + 'RearGlass', (0, 0.3 + Hb + cab[1] / 2 - 0.02, cab[2] - cab[0] / 2 + 0.02), (W - 0.3, cab[1] - 0.14, 0.06), glassm, root, bevel=0.02)
            for sx in (-1, 1): k.sbox(f'{name}SideGlass{sx}', (sx * (W / 2 - 0.06), 0.3 + Hb + cab[1] / 2 - 0.02, cab[2]), (0.04, cab[1] - 0.14, cab[0] - 0.3), glassm, root, bevel=0.01)
        elif kind == 'van':
            k.sbox(name + 'Windscreen', (0, 1.25, L / 2 - 0.01), (W - 0.24, 0.5, 0.05), glassm, root, bevel=0.02)
            for sx in (-1, 1): k.sbox(f'{name}SideGlass{sx}', (sx * (W / 2 - 0.01), 1.25, L / 2 - 0.5), (0.04, 0.45, 0.6), glassm, root, bevel=0.01)
            k.empty(name + 'Sign', P(W / 2 + 0.01, 1.05, -0.4), root)
            k.sbox(name + 'Stripe', (0, 0.75, -0.3), (W + 0.02, 0.14, L - 0.9), F('van_stripe', '#FFFFFF'), root, bevel=0.01)
        else:
            k.sbox(name + 'Windscreen', (0, 1.35, L / 2 - 0.01), (W - 0.24, 0.8, 0.05), glassm, root, bevel=0.02)
            for sx in (-1, 1):
                for i in range(5): k.sbox(f'{name}Win{sx}{i}', (sx * (W / 2 - 0.01), 1.45, -L / 2 + 0.7 + i * 0.9), (0.04, 0.6, 0.7), glassm, root, bevel=0.01)
                k.sbox(f'{name}Door{sx}', (sx * (W / 2 - 0.005), 1.0, L / 2 - 0.75), (0.03, 1.4, 0.6), dark, root, bevel=0.01)
            k.sbox(name + 'RoofStripe', (0, 2.02, 0), (W - 0.2, 0.05, L - 0.4), F('bus_roof', '#FFFFFF'), root, bevel=0.02)
            k.empty(name + 'Sign', P(0, 1.88, L / 2 + 0.01), root)
        for sx in (-1, 1):
            k.sbox(f'{name}Light{"L" if sx > 0 else "R"}', (sx * (W / 2 - 0.22), 0.3 + min(Hb, 0.9) * 0.6, L / 2 + 0.005), (0.22, 0.14, 0.03), lightm, root, bevel=0.02)
            k.sbox(f'{name}Tail{"L" if sx > 0 else "R"}', (sx * (W / 2 - 0.2), 0.3 + min(Hb, 0.9) * 0.6, -L / 2 - 0.005), (0.2, 0.12, 0.03), red, root, bevel=0.02)
        k.sbox(name + 'BumperF', (0, 0.32, L / 2 + 0.03), (W + 0.04, 0.14, 0.1), dark, root, bevel=0.04); k.sbox(name + 'BumperB', (0, 0.32, -L / 2 - 0.03), (W + 0.04, 0.14, 0.1), dark, root, bevel=0.04)
        r = 0.28 if kind != 'bus' else 0.36
        for nm, sx, sz in (('FL', 1, 1), ('FR', -1, 1), ('BL', 1, -1), ('BR', -1, -1)):
            wheel(k, f'{name}Wheel{nm}', r, 0.2, P(sx * (W / 2 - 0.06), r, sz * (L / 2 - 0.55 - (0.3 if kind == 'bus' else 0))), root, tyre, hub)
        return root
    car('Car', 0, '#E0554F'); car('Van', 3, '#F2B134', 'van'); car('Bus', 6.5, '#3D7EA6', 'bus')
    # bicycle
    b = k.empty('Bicycle', P(9.5, 0, 0)); fr = F('bike_frame', '#2E8B6A', 0.4)
    for nm, z in (('F', 0.5), ('B', -0.5)):
        p = k.empty('BikeWheel' + nm, P(0, 0.33, z), b)
        k.arc_shell('BikeTyre' + nm, 0.33, 0.04, (0, 0, 0), tyre, p, open_deg=1, thick=0.035, cap=False).rotation_euler = (0, pi / 2, 0)
        for a in range(4): k.box(f'BikeSpoke{nm}{a}', (0.008, 0.6, 0.008), (0, 0, 0), hub, p, bevel=0, rot=(a * pi / 4, 0, 0))
    for a, bb in (((0, 0.33, -0.5), (0, 0.75, -0.15)), ((0, 0.75, -0.15), (0, 0.8, 0.35)), ((0, 0.8, 0.35), (0, 0.33, 0.5)), ((0, 0.33, -0.5), (0, 0.35, 0.0)), ((0, 0.35, 0.0), (0, 0.75, -0.15)), ((0, 0.35, 0), (0, 0.8, 0.35)), ((0, 0.8, 0.35), (0, 1.0, 0.3))):
        L = math.dist(a, bb); m = [(a[i] + bb[i]) / 2 for i in range(3)]; ang = math.atan2(bb[2] - a[2], bb[1] - a[1])
        k.cyl('BikeTube', 0.022, L, P(*m), fr, b, bevel=0, segs=8, rot=(ang, 0, 0))
    k.sbox('BikeSeat', (0, 0.84, -0.18), (0.14, 0.05, 0.26), dark, b, bevel=0.02); k.sbox('BikeBar', (0, 1.0, 0.3), (0.5, 0.03, 0.03), dark, b, bevel=0.01)
    k.sbox('BikeBasket', (0, 0.85, 0.52), (0.3, 0.2, 0.22), F('basket', '#C9995A', 0.8), b, bevel=0.02)
    # kick scooter
    s = k.empty('Scooter', P(11, 0, 0)); sm = F('scooter', '#F2545B', 0.4)
    k.sbox('ScooterDeck', (0, 0.1, 0), (0.14, 0.03, 0.6), sm, s, bevel=0.012); k.scyl('ScooterStem', 0.018, 0.8, (0, 0.5, 0.3), hub, s, segs=8); k.sbox('ScooterBar', (0, 0.9, 0.3), (0.36, 0.03, 0.03), dark, s, bevel=0.01)
    for z in (-0.3, 0.33): k.cyl('ScooterWheel', 0.06, 0.04, P(0, 0.06, z), tyre, s, rot=(0, pi / 2, 0), segs=14, bevel=0.01)
    # ice cream cart
    ic = k.empty('IceCreamCart', P(12.8, 0, 0)); pink = F('cart_pink', '#F7B6CE', 0.5); white = F('cart_white', '#FBF6EA', 0.5)
    k.sbox('CartBody', (0, 0.6, 0), (0.9, 0.7, 1.3), white, ic, bevel=0.05); k.sbox('CartStripe', (0, 0.5, 0), (0.92, 0.2, 1.32), pink, ic, bevel=0.03); k.sbox('CartLid', (0, 0.97, 0), (0.8, 0.05, 1.2), F('cart_lid', '#C8D3DC', 0.3, metal=0.5), ic, bevel=0.02)
    for sx, nm in ((1, 'L'), (-1, 'R')): wheel(k, 'CartWheel' + nm, 0.3, 0.07, P(sx * 0.5, 0.3, -0.2), ic, tyre, hub)
    k.sbox('CartHandle', (0, 0.95, -0.85), (0.8, 0.04, 0.04), dark, ic, bevel=0.015)
    for sx in (-1, 1): k.sbox(f'CartArm{sx}', (sx * 0.38, 0.9, -0.74), (0.03, 0.03, 0.26), dark, ic, bevel=0.01)
    um = k.empty('CartUmbrella', P(0, 0.98, 0.2), ic); k.scyl('UmbrellaPole', 0.02, 1.3, (0, 0.65, 0), hub, um, segs=8)
    for i in range(8):
        a0 = i / 8 * 2 * pi
        seg = k.cone(f'UmbrellaPanel{i}', 0.95, 0.4, P(0, 1.2, 0), pink if i % 2 else white, um, segs=8, bevel=0)
        break
    k.cone('UmbrellaTop', 0.95, 0.4, P(0, 1.2, 0), pink, um, segs=8, bevel=0); k.ball('UmbrellaKnob', 0.04, P(0, 1.62, 0), white, um)
    for i, cc in enumerate(('#F78FB3', '#F6E6B4', '#8A5A3C')):
        k.cone(f'CartCone{i}', 0.05, 0.14, P(-0.25 + i * 0.25, 1.14, 0.35), F('wafer', '#E0A860', 0.7), ic, segs=10, rot=(pi, 0, 0), bevel=0); k.ball(f'CartScoop{i}', 0.06, P(-0.25 + i * 0.25, 1.17, 0.35), F('scoop' + cc, cc, 0.6), ic)
    k.export(c1, 'prop_town_vehicles.glb')
    for o in list(c1.all_objects): o.name = 'v_' + o.name

    # ================================================================ small props
    c2 = k.new_collection('townpack'); x = 0.0
    # pigeon
    pg = k.empty('PigeonRoot', P(x, 0, 0)); grey = F('pigeon', '#8C95A6', 0.7); body = k.empty('PigeonBody', P(0, 0.1, 0), pg)
    k.ball('PigeonTorso', 0.07, (0, 0, 0), grey, body, scale=(0.8, 1.4, 0.85)); k.ball('PigeonChest', 0.05, (0, -0.05, 0.0), F('pigeon_neck', '#6FA08A', 0.5), body, scale=(0.9, 0.8, 1.0))
    hd = k.empty('PigeonHead', P(0, 0.07, 0.07), body); k.ball('PigeonSkull', 0.035, (0, 0, 0), grey, hd); k.cone('PigeonBeak', 0.012, 0.035, (0, -0.03, 0), F('beak', '#F2A541', 0.5), hd, rot=(pi / 2, 0, 0), segs=6, bevel=0)
    for sx in (-1, 1): k.ball(f'PigeonEye{sx}', 0.008, (sx * 0.026, -0.018, 0.008), F('eye_dark', '#1A1A1A', 0.3), hd)
    for sx, nm in ((1, 'L'), (-1, 'R')):
        w = k.empty('PigeonWing' + nm, P(sx * 0.05, 0.03, 0), body); k.ball('PigeonWingMesh' + nm, 0.06, (sx * 0.012, 0.02, -0.01), F('pigeon_wing', '#6E7689', 0.7), w, scale=(0.25, 1.3, 0.7))
        k.cyl(f'PigeonLeg{nm}', 0.006, 0.06, P(sx * 0.025, -0.07, 0), F('beak', '#F2A541'), body, segs=6, bevel=0)
    k.ball('PigeonTail', 0.04, (0, 0.11, 0.0), F('pigeon_wing', '#6E7689'), body, scale=(0.8, 1.2, 0.3)); x += 0.6
    # dog
    dg = k.empty('DogRoot', P(x, 0, 0)); fur = F('dog_fur', '#C98A4B', 0.9); wht = F('dog_white', '#FFF6EA', 0.9); db = k.empty('DogBody', P(0, 0.3, 0), dg)
    k.ball('DogTorso', 0.15, (0, 0, 0), fur, db, scale=(0.85, 1.7, 0.85)); dh = k.empty('DogHead', P(0, 0.13, 0.26), db)
    k.ball('DogSkull', 0.12, (0, 0, 0), fur, dh); k.ball('DogMuzzle', 0.07, (0, -0.1, -0.03), wht, dh, scale=(1, 1.2, 0.8)); k.ball('DogNose', 0.022, (0, -0.18, -0.01), F('eye_dark', '#1A1A1A'), dh)
    for sx in (-1, 1): k.ball(f'DogEar{sx}', 0.05, (sx * 0.1, 0.01, 0.03), F('dog_ear', '#8A5A2E', 0.9), dh, scale=(0.5, 0.9, 1.4)); k.ball(f'DogEye{sx}', 0.016, (sx * 0.045, -0.105, 0.035), F('eye_dark', '#1A1A1A'), dh)
    for nm, sx, sz in (('FL', 1, 1), ('FR', -1, 1), ('BL', 1, -1), ('BR', -1, -1)):
        lg = k.empty('DogLeg' + nm, P(sx * 0.08, -0.06, sz * 0.16), db); k.cyl('DogLegMesh' + nm, 0.035, 0.22, (0, 0, -0.11), fur, lg, segs=10); k.ball('DogPaw' + nm, 0.04, (0, -0.012, -0.225), wht, lg, scale=(1, 1.2, 0.6))
    tl = k.empty('DogTail', P(0, 0.08, -0.24), db); k.cone('DogTailMesh', 0.03, 0.2, (0, 0, 0), fur, tl, rot=(-0.6, 0, 0), segs=8); x += 0.8
    # ball
    bl = k.empty('Ball', P(x, 0.11, 0)); k.ball('BallMesh', 0.11, (0, 0, 0), F('ball_white', '#FFFFFF', 0.4), bl)
    for i, (a, e) in enumerate(((0, 0), (1.2, 0.6), (2.5, -0.5), (3.8, 0.7), (5.0, -0.6), (0, 1.57), (0, -1.57))):
        d = (math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e)); k.ball(f'BallPatch{i}', 0.04, tuple(v * 0.078 for v in d), F('ball_red', '#E0483C', 0.4), bl)
    k.empty('BallLabel', P(0, 0, 0.112), bl); x += 0.5
    # sunglasses
    sg = k.empty('Sunglasses', P(x, 0.9, 0)); sgm = F('shades', '#15161C', 0.15)
    for sx in (-1, 1): k.cyl(f'ShadeLens{sx}', 0.045, 0.012, (sx * 0.048, 0, 0), sgm, sg, rot=(pi / 2, 0, 0), segs=20, bevel=0.003); k.box(f'ShadeArm{sx}', (0.006, 0.12, 0.008), (sx * 0.095, 0.06, 0.005), sgm, sg, bevel=0)
    k.box('ShadeBridge', (0.11, 0.008, 0.01), (0, 0, 0.012), sgm, sg, bevel=0); x += 0.5
    # shopping bag, newspaper, cone, ice cream, crate
    sb = k.empty('ShoppingBag', P(x, 0, 0)); k.sbox('BagPaper', (0, 0.16, 0), (0.26, 0.32, 0.14), F('bagpaper', '#D9B07A', 0.9), sb, bevel=0.01)
    for sz in (-1, 1): k.arc_shell(f'BagHandle{sz}', 0.06, 0.01, (0, 0, 0), F('bagstring', '#8A5A3C'), sb, open_deg=180, thick=0.008, cap=False, front=(0, -1)).rotation_euler = (pi / 2, 0, 0)
    for o in [o for o in c2.objects if o.name.startswith('BagHandle')]: o.location = P(0, 0.32, 0.06 * (1 if o.name.endswith('1') and not o.name.endswith('-1') else -1))
    k.scyl('BagBaguette', 0.03, 0.4, (0.06, 0.3, 0), F('bread', '#E0A860', 0.8), sb, segs=8, rot=(0.15, 0, 0)); k.ball('BagApple', 0.045, P(-0.06, 0.33, 0.01), F('apple', '#D7263D'), sb); x += 0.5
    nw = k.empty('Newspaper', P(x, 0, 0)); k.sbox('NewsPaper', (0, 0.012, 0), (0.3, 0.02, 0.42), F('news', '#EDEAE0', 0.9), nw, bevel=0.004); k.sbox('NewsHead', (0, 0.024, -0.14), (0.24, 0.004, 0.06), F('newsink', '#2A2A33'), nw, bevel=0); k.empty('NewsLabel', P(0, 0.027, 0.04), nw); x += 0.6
    tc = k.empty('TrafficCone', P(x, 0, 0)); k.sbox('ConeBase', (0, 0.02, 0), (0.36, 0.04, 0.36), F('cone_o', '#F2702A', 0.6), tc, bevel=0.01); k.cone('ConeBody', 0.14, 0.5, P(0, 0.04, 0), F('cone_o', '#F2702A'), tc, segs=16, r2=0.03, bevel=0)
    k.cone('ConeStripe', 0.105, 0.1, P(0, 0.2, 0), F('cone_w', '#FFFFFF', 0.4), tc, segs=16, r2=0.082, bevel=0); x += 0.6
    icr = k.empty('IceCream', P(x, 0.9, 0)); k.cone('IceWafer', 0.04, 0.13, P(0, 0, 0), F('wafer', '#E0A860', 0.7), icr, segs=10, rot=(pi, 0, 0), bevel=0); k.ball('IceScoop', 0.052, P(0, 0.03, 0), F('scoop_pink', '#F78FB3', 0.6), icr); k.ball('IceScoop2', 0.045, P(0, 0.095, 0), F('scoop_van', '#F6E6B4', 0.6), icr); x += 0.5
    cr = k.empty('Crate', P(x, 0, 0)); wood = F('crate', '#B98552', 0.8)
    k.sbox('CrateBase', (0, 0.03, 0), (0.6, 0.04, 0.4), wood, cr, bevel=0.005)
    for sz in (-1, 1):
        for yy in (0.12, 0.26): k.sbox('CrateSlat', (0, yy, sz * 0.19), (0.6, 0.09, 0.02), wood, cr, bevel=0.004)
    for sx in (-1, 1): k.sbox('CrateEnd', (sx * 0.29, 0.17, 0), (0.02, 0.3, 0.4), wood, cr, bevel=0.004)
    for a in range(3):
        for b_ in range(2): k.ball('CrateApple', 0.085, P(-0.18 + a * 0.18, 0.27, -0.09 + b_ * 0.18), F('apple', '#D7263D') if (a + b_) % 2 else F('apple_g', '#8CCB5E'), cr, segs=(10, 8))
    x += 1.0
    # balloons
    br = k.empty('BalloonsRoot', P(x, 0.9, 0))
    for i, (cc, dx, h) in enumerate((('#E0483C', -0.16, 0.85), ('#F2B134', 0.02, 1.0), ('#3D7EA6', 0.18, 0.82))):
        g = k.empty(f'Balloon{i}', P(dx, h, 0), br); k.ball(f'BalloonSkin{i}', 0.15, (0, 0, 0), F('balloon' + cc, cc, 0.15), g, scale=(1, 1, 1.2)); k.cone(f'BalloonKnot{i}', 0.02, 0.03, (0, 0, -0.2), F('balloon' + cc, cc), g, segs=6, bevel=0)
        L = math.hypot(dx, h - 0.2); k.cyl(f'BalloonString{i}', 0.003, L, P(dx / 2, (h - 0.2) / 2, 0), F('bagstring', '#FFFFFF'), br, segs=4, bevel=0, rot=(0, math.atan2(dx, h - 0.2), 0))
    x += 1.2
    # trolley, suitcase, skateboard, kite
    tr = k.empty('Trolley', P(x, 0, 0)); met = F('trolley', '#C8D3DC', 0.3, metal=0.7)
    k.sbox('TrolleyBase', (0, 0.25, 0), (0.5, 0.03, 0.8), met, tr, bevel=0.01)
    for sx in (-1, 1): k.sbox('TrolleySide', (sx * 0.25, 0.5, 0), (0.02, 0.5, 0.8), met, tr, bevel=0.005)
    for sz in (-1, 1): k.sbox('TrolleyEnd', (0, 0.5, sz * 0.4), (0.5, 0.5, 0.02), met, tr, bevel=0.005)
    k.sbox('TrolleyHandle', (0, 0.85, -0.5), (0.54, 0.035, 0.035), F('trolley_h', '#E0483C'), tr, bevel=0.012)
    for sx in (-1, 1):
        k.sbox('TrolleyArm', (sx * 0.25, 0.8, -0.45), (0.02, 0.03, 0.12), met, tr, bevel=0)
        for sz in (-1, 1): k.cyl('TrolleyWheel', 0.05, 0.03, P(sx * 0.22, 0.05, sz * 0.33), tyre, tr, rot=(0, pi / 2, 0), segs=12, bevel=0.008); k.scyl('TrolleyLeg', 0.012, 0.2, (sx * 0.22, 0.15, sz * 0.33), met, tr, segs=6)
    x += 0.9
    su = k.empty('Suitcase', P(x, 0, 0)); k.sbox('SuitcaseBody', (0, 0.3, 0), (0.42, 0.56, 0.2), F('suitcase', '#7A5CC9', 0.5), su, bevel=0.04); k.sbox('SuitcaseBand', (0, 0.3, 0), (0.43, 0.06, 0.21), dark, su, bevel=0.01); k.sbox('SuitcaseHandle', (0, 0.62, 0), (0.16, 0.05, 0.03), dark, su, bevel=0.012); x += 0.7
    sk = k.empty('Skateboard', P(x, 0, 0)); k.sbox('SkateDeck', (0, 0.07, 0), (0.2, 0.02, 0.7), F('skate', '#2E8B6A', 0.5), sk, bevel=0.009)
    for sz in (-1, 1):
        for sx in (-1, 1): k.cyl('SkateWheel', 0.03, 0.03, P(sx * 0.08, 0.03, sz * 0.24), F('skate_w', '#F2B134'), sk, rot=(0, pi / 2, 0), segs=12, bevel=0.006)
    x += 0.7
    kt = k.empty('KiteRoot', P(x, 1.2, 0)); kb = k.box('KiteSail', (0.5, 0.01, 0.5), (0, 0, 0), F('kite', '#E0483C', 0.6), kt, bevel=0, rot=(0, pi / 4, 0)); kb.scale = (1, 1, 1.3)
    for i in range(4): k.cone(f'KiteBow{i}', 0.04, 0.05, (0.02 * (i % 2), 0, -0.55 - i * 0.14), F('kite_bow', '#F2B134'), kt, segs=3, bevel=0)
    x += 1.6
    st = k.empty('Stall', P(x, 0, 0)); stall(k, lambda o: None, st, '#7A5CC9', ('#F2A541', '#F78FB3', '#8CCB5E'))
    return [(c2, 'prop_town_pack.glb')]
