# INSPECTOR SQUINT, pilot 2 (23 Dec 2026): Wren's bedroom at dusk, Moss, and the small things of "the candy Mom ate".
#   lib/set_squint_bedroom.glb   seen side-on from Squint's height (camera looks along -z).  Back wall z = -2.10.  Metres.
#                                bed along the back wall (headboard LEFT, low footboard RIGHT, a dark gap under it), bedside lamp left,
#                                window over the bed, doorway on the far RIGHT with a dim hall behind.  Teal walls.  No red anywhere.
#   lib/prop_squint_bedroom.glb  Basket, Towel, Suit (SuitBody + SuitLidPivot > SuitLid; hinge at the back), Sock, Wrapper (the ONLY red thing),
#                                CandyJar (JarGlass2, JarLid2, JarLabel), Moss (MossRoot > MossBody, tufts, eyes, MossArmL/R > MossHandL/R).
#   Moss: huge, shaggy, sage green, tiny hands always raised.  1.0 m wide, 0.62 m tall at scale 1; MossRoot sits on the floor at his centre.
import math, random, bmesh
from mathutils import Vector
from library.squint import lathe, rounded, blob
from library.squint2 import clump

B = -2.10
BED = dict(x0=-1.15, x1=0.75, z0=B + 0.02, z1=B + 0.97, top=0.46)


def room(k):
    c = k.new_collection('squint_bedroom'); f = lambda n, col, r=.85, e=0.0: k.flat('clay_' + n, col, r, emit=e)
    wall, trim, wood, dark = f('bwall', '#3F7D80'), f('btrim', '#E6DBBE'), f('bwood', '#9A7F55', .7), k.flat('underbed', '#07080b', 1.0)
    k.sbox('Floor', (0, -.02, 0), (9, .04, 9), f('bfloor', '#B39A72', .55), bevel=0)
    dx, dw, dh = 1.62, .80, 1.92
    wx0, wx1, wy0, wy1 = -.62, .30, .98, 1.70
    for n, x0, x1, y0, y1 in (('L', -4, wx0, 0, 2.8), ('U', wx0, wx1, wy1, 2.8), ('D', wx0, wx1, 0, wy0), ('M', wx1, dx - dw / 2, 0, 2.8), ('T', dx - dw / 2, dx + dw / 2, dh, 2.8), ('R', dx + dw / 2, 4, 0, 2.8)):
        k.sbox('Wall_Back' + n, ((x0 + x1) / 2, (y0 + y1) / 2, B - .06), (x1 - x0, y1 - y0, .12), wall, bevel=0)
    for sx in (-1, 1): k.sbox(f'Wall_Side{sx}', (sx * 2.6, 1.4, 0), (.12, 2.8, 6), wall, bevel=0)
    k.sbox('Skirting', (0, .07, B + .02), (5.2, .14, .04), trim, bevel=.01)
    # doorway on the far right, a dim hall behind it
    for n, x, y, w, h in (('L', dx - dw / 2 - .045, dh / 2, .10, dh), ('R', dx + dw / 2 + .045, dh / 2, .10, dh), ('T', dx, dh + .05, dw + .20, .10)):
        k.sbox('DoorFrame' + n, (x, y, B + .02), (w, h, .10), trim, bevel=.014)
    hall = f('bhall', '#2B505A'); k.sbox('HallBack', (dx, 1.3, B - 1.4), (3.0, 2.8, .05), hall, bevel=0); k.sbox('HallSide', (dx + .55, 1.3, B - .7), (.05, 2.8, 1.4), hall, bevel=0)
    k.sbox('HallFloor', (dx, .0, B - .7), (3.0, .02, 1.4), f('bhallfloor', '#6E6450'), bevel=0)
    # the door itself, open into the room against the wall on the right (hinge on the right of the frame)
    piv = k.empty('BedroomDoor_Pivot', k.P(dx + dw / 2, 0, B + .02)); piv.rotation_euler = (0, 0, math.radians(-100))
    k.sbox('BedroomDoor', (-dw / 2 + .01, dh / 2 - .01, 0), (dw - .04, dh - .03, .045), f('bdoor', '#E9DFC6'), parent=piv, bevel=.012)
    k.ball('DoorKnob', .025, (-dw + .12, -.05, .95), f('bbrass', '#B59F48', .4), parent=piv)
    # window over the bed: dusk
    k.sbox('BedroomWin_Sky', ((wx0 + wx1) / 2, (wy0 + wy1) / 2, B - .10), (wx1 - wx0, wy1 - wy0, .01), k.flat('nightsky', '#000000', 1, emit=1.0), bevel=0)
    xm, ym = (wx0 + wx1) / 2, (wy0 + wy1) / 2
    for n, x, y, w, h in (('L', wx0, ym, .07, wy1 - wy0 + .07), ('R', wx1, ym, .07, wy1 - wy0 + .07), ('T', xm, wy1, wx1 - wx0 + .07, .07), ('B', xm, wy0, wx1 - wx0 + .14, .06), ('V', xm, ym, .035, wy1 - wy0)):
        k.sbox('WinFrame' + n, (x, y, B + (.02 if n in 'LRTB' else -.02)), (w, h, .09), trim, bevel=.012)
    cur = f('bcurtain', '#D9B85C', .9)
    for sx, x in ((-1, wx0 - .10), (1, wx1 + .10)):
        clump(k, f'Curtain{sx}', [((x, -(B + .10), y), (.07, .03, .10)) for y in (1.05, 1.22, 1.40, 1.58, 1.76, 1.90)], cur, voxel=.008, smooth=4, amp=.004, freq=14, seed=sx + 3)
    # the bed: frame with a dark gap under it, headboard left, low footboard right, mustard duvet, cream pillow
    b = BED; bx, bz, bl, bw = (b['x0'] + b['x1']) / 2, (b['z0'] + b['z1']) / 2, b['x1'] - b['x0'], b['z1'] - b['z0']
    k.sbox('UnderBed', (bx, .12, bz - .02), (bl - .10, .22, bw - .10), dark, bevel=0)
    k.sbox('BedFrame', (bx, .30, bz), (bl + .04, .13, bw + .04), wood, bevel=.03)
    for j, (sx, sz) in enumerate(((-1, -1), (1, -1), (-1, 1), (1, 1))): k.sbox(f'BedLeg{j}', (bx + sx * (bl / 2 - .03), .12, bz + sz * (bw / 2 - .03)), (.07, .24, .07), wood, bevel=.012)
    k.sbox('Headboard', (b['x0'] - .02, .62, bz), (.08, 1.0, bw + .08), wood, bevel=.035)
    k.sbox('Footboard', (b['x1'] + .02, .42, bz), (.06, .52, bw + .08), wood, bevel=.03)
    k.sbox('Mattress', (bx, .40, bz), (bl - .02, .13, bw - .03), f('bmattress', '#F1E9D6', .8), bevel=.04)
    clump(k, 'Duvet', [((bx + .18 + i * .30 - .45, -bz, .47 + .015 * math.sin(i * 1.7)), (.22, bw / 2 + .02, .05)) for i in range(5)] + [((bx + .02, -(bz + .44), .40), (bl / 2 - .08, .03, .07))], f('bduvet', '#D9B24A', .9), voxel=.01, smooth=6, amp=.006, freq=9, seed=2)
    clump(k, 'Pillow', [((b['x0'] + .22, -(bz - .05), .53), (.13, .28, .06))], f('bpillow', '#F4EEDF', .9), voxel=.008, smooth=6, amp=.003, freq=12, seed=5)
    # bedside table + lamp (the warm practical), a shelf with books, a framed drawing
    tx = b['x0'] - .40
    k.sbox('NightTable', (tx, .27, B + .32), (.42, .54, .40), f('bnight', '#E3D8BC'), bevel=.02)
    k.sbox('NightDrawer', (tx, .36, B + .525), (.34, .14, .02), f('bnight2', '#D2C49F'), bevel=.008)
    lathe(k, 'BedLampFoot', rounded([(1e-7, 0), (.06, 0), (.065, .015), (.03, .05), (.04, .12), (.015, .17), (.015, .24), (1e-7, .24)], .008), f('bteal', '#4F9290'), None, k.P(tx, .54, B + .30), amp=.001)
    lathe(k, 'BedLampShade', rounded([(.14, .20), (.085, .36), (1e-7, .362)], .004), k.flat('bedlamp', '#FFD694', .9, emit=1.0), None, k.P(tx, .54, B + .30), amp=.001)
    k.sbox('Shelf', (-1.55, 1.30, B + .10), (.80, .04, .20), wood, bevel=.01)
    for i, (w, h, col) in enumerate(((.05, .24, '#4F9290'), (.04, .20, '#E3D8BC'), (.06, .26, '#D9B24A'), (.045, .22, '#2F6468'))):
        k.sbox(f'Book{i}', (-1.85 + i * .07, 1.32 + h / 2, B + .10), (w, h, .16), f(f'book{i}', col), bevel=.006)
    k.sbox('Frame', (1.0, 1.35, B + .01), (.40, .32, .03), trim, bevel=.01); k.sbox('FrameArt', (1.0, 1.35, B + .03), (.32, .24, .01), f('bart', '#9DB89A'), bevel=0)
    clump(k, 'Rug', [((-.25 + i * .25, -(-.62), .012), (.32, .28, .014)) for i in range(4)], f('brug', '#9DB89A', .95), voxel=.012, smooth=4)
    return c


def moss(k, parent):
    fur, fur2, palm, dark = k.flat('clay_moss', '#8FAE84', .95), k.flat('clay_moss2', '#A3BF95', .95), k.flat('clay_mosshand', '#C3D4AE', .8), k.flat('clay_mosseye', '#141414', .3)
    root = k.empty('MossRoot', (0, 0, 0), parent)
    body = clump(k, 'MossBody', [((0, 0, .30), (.48, .32, .30)), ((-.20, .02, .20), (.30, .30, .20)), ((.22, .0, .22), (.30, .28, .22)), ((0, -.04, .48), (.30, .24, .22))],
                 fur, root, voxel=.012, smooth=5, amp=.022, freq=7, seed=4)
    rnd = random.Random(7)
    for i in range(240):          # felt tufts pointing out of the surface: the shag
        th, ph = rnd.uniform(0, 2 * math.pi), rnd.uniform(.05, 1.45)
        n = Vector((math.cos(th) * math.sin(ph), math.sin(th) * math.sin(ph) * .9, math.cos(ph)))
        p = Vector((n.x * .48, n.y * .32, n.z * .52 + .06))
        if p.z < .05: continue
        rot = Vector((0, 0, 1)).rotation_difference(n).to_euler()
        blob(k, f'MossTuft{i}', .058, fur if i % 3 else fur2, root, tuple(p), (.62, .62, 1.55), amp=.004, freq=20, seed=i, rot=tuple(rot), sub=2)
    for sx in (-1, 1):          # eyes peeking under a fringe
        blob(k, f'MossEye{sx}', .030, dark, root, (sx * .09, -.29, .52), (1, .6, 1.15), amp=0)
        blob(k, f'MossGlint{sx}', .008, k.flat('clay_glint', '#ffffff', .2), root, (sx * .09 - .010, -.306, .54), (1, .5, 1), amp=0)
    for i, x in enumerate((-.16, -.08, 0, .08, .16)):
        n = Vector((x * 1.6, -.8, .55)).normalized(); rot = Vector((0, 0, 1)).rotation_difference(n).to_euler()
        blob(k, f'MossFringe{i}', .045, fur2, root, (x, -.27, .61), (.7, .7, 1.4), amp=.004, freq=20, seed=30 + i, rot=tuple(rot), sub=2)
    for sx, nm in ((-1, 'L'), (1, 'R')):          # tiny arms, pivot at the shoulder; hands up (rest pose = surrender)
        arm = k.empty(f'MossArm{nm}', (sx * .36, -.18, .40), root)
        blob(k, f'MossForearm{nm}', .030, fur2, arm, (sx * .02, 0, .07), (.8, .8, 2.2), amp=.002, sub=2)
        hand = k.empty(f'MossHand{nm}', (sx * .03, 0, .15), arm)
        clump(k, f'MossPalm{nm}', [((0, 0, .02), (.032, .018, .030))] + [((dx, 0, .06), (.009, .009, .020)) for dx in (-.018, 0, .018)] + [((sx * -.034, 0, .025), (.016, .009, .009))], palm, hand, voxel=.003, smooth=4)
    return root


def props(k):
    c = k.new_collection('squint_bedroom_props'); f = lambda n, col, r=.85: k.flat('clay_' + n, col, r)
    # laundry basket: oval tub, cream, with two hand holes suggested by dark slots and three ridges
    bas = f('basket', '#E3D6B0', .8)
    lathe(k, 'Basket', rounded([(1e-7, .012), (.20, .012), (.215, .0), (.235, .26), (.245, .27), (.235, .28), (.22, .28), (.198, .03), (1e-7, .03)], .006), bas, None, (0, 0, 0), sy=.70, amp=.0015)
    for i, z in enumerate((.08, .15, .22)): lathe(k, f'BasketRib{i}', [(.214 + z * .075, z - .008), (.221 + z * .075, z), (.214 + z * .075, z + .008)], bas, None, (0, 0, 0), sy=.70, amp=0, thick=.004)
    for sx in (-1, 1): k.sbox(f'BasketSlot{sx}', (sx * .236, .225, 0), (.012, .035, .10), k.flat('basketslot', '#5c5240'), bevel=.006)
    clump(k, 'Towel', [((x, y, .27 + .02 * math.sin(3 * x + 5 * y)), (.10, .09, .035)) for x in (-.13, 0, .13) for y in (-.07, .06)] + [((.20, -.10, .16), (.05, .03, .11))], f('towel', '#9CC3CF', .95), voxel=.006, smooth=6, amp=.004, freq=16, seed=8)
    # tiny suitcase: body + lid on a hinge at the back; mustard with cream straps and a brass clasp
    sc, st = f('suit', '#C98F2E', .6), f('suitstrap', '#EDE2C4')
    k.sbox('SuitBody', (0, .035, 0), (.24, .07, .16), sc, bevel=.012)
    lp = k.empty('SuitLidPivot', k.P(0, .07, -.08))
    k.sbox('SuitLid', (0, .02, .08), (.24, .04, .16), sc, parent=lp, bevel=.012)
    for sx in (-1, 1): k.sbox(f'SuitStrap{sx}', (sx * .06, .022, .08), (.022, .046, .165), st, parent=lp, bevel=.004)
    k.sbox('SuitHandle', (0, .02, .165), (.07, .016, .014), st, parent=lp, bevel=.006)
    k.sbox('SuitClasp', (0, .03, .0805), (.03, .02, .006), f('bbrass', '#B59F48', .4), bevel=.003)
    # sock: grey tube with a heel bend; Moss's snack
    clump(k, 'Sock', [((0, 0, -.02 * i), (.022, .020, .022)) for i in range(7)] + [((.025, 0, -.135), (.034, .020, .020)), ((.05, 0, -.14), (.026, .019, .018))], f('sock', '#9A9A96', .95), voxel=.003, smooth=5, amp=.0015, freq=30, seed=3)
    # the candy wrapper: the evidence, twisted ends; material 'wrapper' is the only red in the film
    red = k.flat('wrapper', '#C4122D', .35)
    clump(k, 'Wrapper', [((0, 0, 0), (.016, .010, .006)), ((-.022, 0, 0), (.010, .008, .004)), ((.022, 0, 0), (.010, .008, .004)), ((-.033, 0, 0), (.008, .012, .002)), ((.033, 0, 0), (.008, .012, .002))], red, voxel=.0015, smooth=3, amp=.001, freq=60, seed=1)
    # Wren's candy jar: glass, cream lid, a paper label (her face is drawn on it in the episode)
    lathe(k, 'JarGlass2', rounded([(1e-7, 0), (.075, 0), (.085, .02), (.085, .19), (.060, .215), (.055, .235), (1e-7, .235)], .01), k.flat('jarglass2', '#cfe0da', .1), None, (0, 0, 0), amp=0)
    lathe(k, 'JarLid2', rounded([(1e-7, .228), (.062, .228), (.064, .262), (1e-7, .262)], .006), f('jarlid', '#E9DFC6', .6), None, (0, 0, 0), amp=.0008)
    lathe(k, 'JarLabel', [(.0865, .07), (.0865, .15)], f('jarlabel', '#F6F0DF', .9), None, (0, 0, 0), a0=-60, a1=60, amp=0, thick=.001)
    moss(k, None)
    return c


def build(k):
    p = props(k); k.export(p, 'prop_squint_bedroom.glb')
    return [(room(k), 'set_squint_bedroom.glb')]
