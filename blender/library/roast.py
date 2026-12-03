# Roast-battle prop pack (dec07 "When your sister starts a ROAST battle", then any kitchen / chores story).
# prop_roast_pack.glb roots (each an empty with the origin at the bottom centre, authored in stage space):
#   DishTower    wobbly stack of dirty plates, bowls and cups, about 0.56 m tall. Pieces Dish0..DishN are direct children,
#                bottom to top, so code can sway each one a little more than the one below.
#   FishBowl     glass bowl with water, gravel and a plant; Fish (pivot at the fish centre, nose toward +x) with FishTail.
#                Flip Fish.rotation.x by PI and lift it to play dead.
#   Potato       lumpy potato with two staring eyes (faces +z).
#   SockA/SockB  striped socks on tiny legs (toes toward +x) for a "your socks ran away" gag; hop them in code.
#   DogBowl      empty red food bowl; DogBowlLabel empty on the front for a canvas label.
#   BabyPhoto    framed picture, 0.44 x 0.36; BabyPhotoFace empty for a canvas picture (faces +z, origin at the frame centre).
#   WashTub      washing-up tub with water and foam (Foam0..) for doing the dishes on a table.
#   Sponge       yellow sponge with a green scrub side (origin at the centre).
#   CleanPlate   one clean plate to hold (origin at the centre).
import math, random

def build(k):
    c = k.new_collection('roast')
    rnd = random.Random(7)
    f = k.flat

    # ---- dish tower
    tw = k.empty('DishTower', (0, 0, 0))
    cols = ['#F7F3E9', '#BEE3DB', '#FFD6A5', '#F7F3E9', '#CDB4DB', '#A0C4FF', '#F7F3E9', '#FFADAD']
    y = 0.0; n = 0
    kinds = ['plate', 'plate', 'bowl', 'plate', 'plate', 'cup', 'plate', 'bowl', 'plate', 'plate', 'bowl', 'plate', 'cup', 'plate', 'plate', 'cup']
    for i, kind in enumerate(kinds):
        dx, dz = (rnd.random() - 0.5) * 0.03, (rnd.random() - 0.5) * 0.03
        col = cols[i % len(cols)]; m = f('dish' + col, col, 0.25)
        piv = k.empty(f'Dish{n}', k.P(dx, y, dz), tw); n += 1
        if kind == 'plate':
            k.scyl(f'DishPlate{i}', 0.075, 0.012, (0, 0.006, 0), m, piv, r2=0.125, segs=40, bevel=0.004)
            k.scyl(f'DishPlateRim{i}', 0.125, 0.006, (0, 0.015, 0), m, piv, segs=40, bevel=0.002)
            if i % 2 == 0:   # food smear
                sc = ['#B5651D', '#D62828', '#6A994E'][i % 3]
                k.ball(f'DishSmear{i}', 0.03, k.P(0.05 * math.cos(i), 0.02, 0.05 * math.sin(i)), f('smear' + sc, sc, 0.6), piv, scale=(1.4, 1, 0.25), segs=(12, 8))
            y += 0.022
        elif kind == 'bowl':
            k.scyl(f'DishBowl{i}', 0.05, 0.06, (0, 0.03, 0), m, piv, r2=0.1, segs=40, bevel=0.006)
            k.scyl(f'DishBowlIn{i}', 0.085, 0.004, (0, 0.058, 0), f('soup', '#E9A03B', 0.3), piv, segs=32, bevel=0)
            y += 0.058
        else:
            k.scyl(f'DishCup{i}', 0.042, 0.085, (0, 0.0425, 0), m, piv, r2=0.05, segs=32, bevel=0.006)
            k.sbox(f'DishCupHandle{i}', (0.06, 0.045, 0), (0.035, 0.05, 0.014), m, piv, bevel=0.006)
            y += 0.083
    top = k.empty(f'Dish{n}', k.P(0, y, 0), tw)
    k.sbox('DishFork', (0.02, 0.07, 0), (0.012, 0.16, 0.004), f('steel', '#C7CDD3', 0.25, 0.9), top, bevel=0.002, rot=(0, 0.35, 0))
    k.sbox('DishSpoon', (-0.02, 0.06, 0.01), (0.014, 0.14, 0.004), f('steel', '#C7CDD3', 0.25, 0.9), top, bevel=0.002, rot=(0, -0.3, 0))

    # ---- goldfish bowl
    fb = k.empty('FishBowl', (0, 0, 0))
    k.scyl('FishBowlBase', 0.06, 0.012, (0, 0.006, 0), f('bowlbase', '#DDE7EE', 0.2), fb, segs=32, bevel=0.003)
    k.ball('FishBowlGlass', 0.115, k.P(0, 0.105, 0), k.glass('fishglass', '#E6F7FF', 0.16), fb, scale=(1, 1, 0.9))
    k.ball('FishBowlWater', 0.105, k.P(0, 0.098, 0), k.glass('fishwater', '#6EC6FF', 0.3), fb, scale=(1, 1, 0.78))
    k.scyl('FishBowlRim', 0.07, 0.012, (0, 0.2, 0), k.glass('fishglass', '#E6F7FF', 0.16), fb, segs=32, bevel=0.004)
    k.scyl('FishBowlGravel', 0.075, 0.014, (0, 0.03, 0), f('gravel', '#F4A261', 0.9), fb, segs=24, bevel=0.004)
    for j in range(7):
        a = j * 0.9; k.ball(f'FishPebble{j}', 0.012, k.P(0.05 * math.cos(a), 0.04, 0.05 * math.sin(a)), f('pebble' + str(j % 3), ['#E76F51', '#2A9D8F', '#E9C46A'][j % 3], 0.7), fb, segs=(10, 6))
    for j in range(3):
        k.sbox(f'FishPlant{j}', (-0.05 + j * 0.012, 0.07 + j * 0.008, -0.03), (0.01, 0.07 + j * 0.016, 0.004), f('leaf', '#4C9A5B', 0.6), fb, bevel=0.002, rot=(0, (j - 1) * 0.25, 0))
    fish = k.empty('Fish', k.P(0.01, 0.1, 0.02), fb)
    org = f('goldfish', '#FF7B1C', 0.35)
    k.ball('FishBody', 0.026, (0, 0, 0), org, fish, scale=(1.55, 0.6, 1.0), segs=(20, 12))
    k.ball('FishBelly', 0.02, k.P(0.004, -0.008, 0), f('goldbelly', '#FFC078', 0.4), fish, scale=(1.4, 0.6, 0.8), segs=(16, 10))
    tail = k.empty('FishTail', k.P(-0.036, 0, 0), fish)
    k.ball('FishTailFin', 0.02, k.P(-0.014, 0, 0), org, tail, scale=(1.0, 0.18, 1.25), segs=(14, 8))
    k.ball('FishTopFin', 0.012, k.P(0, 0.024, 0), org, fish, scale=(1.3, 0.2, 0.9), segs=(12, 8))
    for sz in (-1, 1):
        k.ball(f'FishEye{sz}', 0.0065, k.P(0.024, 0.006, sz * 0.0125), f('eyewhite', '#FFFFFF', 0.3), fish, segs=(10, 8))
        k.ball(f'FishPupil{sz}', 0.0035, k.P(0.027, 0.006, sz * 0.0165), f('dark', '#23232B', 0.4), fish, segs=(8, 6))

    # ---- potato with a stare
    po = k.empty('Potato', (0, 0, 0))
    k.ball('PotatoBody', 0.055, k.P(0, 0.05, 0), f('potato', '#B98B56', 0.85), po, scale=(1.35, 1.0, 0.92), jitter=0.012, segs=(24, 16))
    for j, (px, py) in enumerate([(-0.045, 0.07), (0.05, 0.035), (0.01, 0.085)]):
        k.ball(f'PotatoSpot{j}', 0.006, k.P(px, py, 0.04), f('potatospot', '#8A6238', 0.9), po, segs=(8, 6))
    for sx in (-1, 1):
        k.ball(f'PotatoEye{sx}', 0.013, k.P(sx * 0.022, 0.06, 0.048), f('eyewhite', '#FFFFFF', 0.3), po, segs=(12, 8))
        k.ball(f'PotatoPupil{sx}', 0.006, k.P(sx * 0.022, 0.06, 0.059), f('dark', '#23232B', 0.4), po, segs=(8, 6))

    # ---- runaway socks
    for nm, col2, stripe in (('SockA', '#F25F5C', '#FFFFFF'), ('SockB', '#3E7CB1', '#FFE066')):
        so = k.empty(nm, (0, 0, 0))
        m1, m2 = f('sock' + col2, col2, 0.9), f('sock' + stripe, stripe, 0.9)
        k.scyl(nm + 'Leg', 0.032, 0.11, (0, 0.155, 0), m1, so, segs=20, bevel=0.01)
        for j in range(2): k.scyl(f'{nm}Stripe{j}', 0.0335, 0.016, (0, 0.17 + j * 0.03, 0), m2, so, segs=20, bevel=0)
        k.scyl(nm + 'Cuff', 0.036, 0.02, (0, 0.215, 0), m2, so, segs=20, bevel=0.006)
        k.ball(nm + 'Foot', 0.036, k.P(0.03, 0.095, 0), m1, so, scale=(1.9, 1.0, 0.95), segs=(18, 12))
        k.ball(nm + 'Toe', 0.03, k.P(0.085, 0.092, 0), m2, so, segs=(14, 10))
        k.ball(nm + 'Heel', 0.03, k.P(-0.012, 0.092, 0), m2, so, segs=(14, 10))
        for sz in (-1, 1):
            lg = k.empty(f'{nm}Step{sz}', k.P(0.02, 0.07, sz * 0.018), so)
            k.scyl(f'{nm}Shin{sz}', 0.006, 0.06, (0, -0.03, 0), f('dark', '#23232B', 0.5), lg, segs=8, bevel=0)
            k.ball(f'{nm}Shoe{sz}', 0.014, k.P(0.008, -0.062, 0), f('dark', '#23232B', 0.5), lg, scale=(1.5, 0.7, 1), segs=(10, 6))
        for sz in (-1, 1):
            k.ball(f'{nm}Eye{sz}', 0.01, k.P(0.062, 0.118, sz * 0.016), f('eyewhite', '#FFFFFF', 0.3), so, segs=(10, 8))
            k.ball(f'{nm}Pupil{sz}', 0.005, k.P(0.07, 0.118, sz * 0.016), f('dark', '#23232B', 0.4), so, segs=(8, 6))

    # ---- empty dog bowl
    db = k.empty('DogBowl', (0, 0, 0))
    k.scyl('DogBowlBody', 0.12, 0.07, (0, 0.035, 0), f('dogbowl', '#E63946', 0.35), db, r2=0.095, segs=40, bevel=0.008)
    k.scyl('DogBowlInside', 0.085, 0.004, (0, 0.069, 0), f('dogbowlin', '#B7BEC6', 0.3, 0.6), db, segs=32, bevel=0)
    k.empty('DogBowlLabel', k.P(0, 0.035, 0.112), db)

    # ---- framed baby photo
    bp = k.empty('BabyPhoto', (0, 0, 0))
    k.sbox('BabyPhotoFrame', (0, 0, 0), (0.44, 0.36, 0.03), f('photoframe', '#C98B4E', 0.5), bp, bevel=0.012)
    k.sbox('BabyPhotoPaper', (0, 0, 0.014), (0.38, 0.30, 0.006), f('photopaper', '#FFF8EC', 0.8), bp, bevel=0)
    k.empty('BabyPhotoFace', k.P(0, 0, 0.0185), bp)

    # ---- washing-up tub
    wt = k.empty('WashTub', (0, 0, 0))
    k.scyl('WashTubBody', 0.2, 0.13, (0, 0.065, 0), f('washtub', '#2A9D8F', 0.4), wt, r2=0.24, segs=40, bevel=0.01)
    k.scyl('WashTubWater', 0.225, 0.006, (0, 0.118, 0), k.glass('tubwater', '#9BD9F2', 0.7), wt, segs=32, bevel=0)
    foam = f('foam', '#FFFFFF', 0.9)
    for j in range(22):
        a = j * 2.4; r = 0.03 + 0.17 * rnd.random()
        k.ball(f'Foam{j}', 0.028 + 0.03 * rnd.random(), k.P(r * math.cos(a), 0.125 + 0.03 * rnd.random(), r * math.sin(a)), foam, wt, segs=(12, 8))

    # ---- sponge + clean plate
    sp = k.empty('Sponge', (0, 0, 0))
    k.sbox('SpongeBody', (0, -0.006, 0), (0.1, 0.03, 0.065), f('sponge', '#FFD43B', 0.95), sp, bevel=0.01)
    k.sbox('SpongeScrub', (0, 0.015, 0), (0.1, 0.012, 0.065), f('spongescrub', '#2F9E44', 0.95), sp, bevel=0.005)
    cp = k.empty('CleanPlate', (0, 0, 0))
    wm = f('cleanplate', '#FFFFFF', 0.15)
    k.scyl('CleanPlateBody', 0.075, 0.012, (0, 0, 0), wm, cp, r2=0.125, segs=40, bevel=0.004)
    k.scyl('CleanPlateRim', 0.125, 0.006, (0, 0.009, 0), wm, cp, segs=40, bevel=0.002)
    return [(c, 'prop_roast_pack.glb')]
