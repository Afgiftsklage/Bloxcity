# Small creature rig with skins.  Every skin is the exact v1 toy rig (Root > Torso > Head / arms / legs), so the
# existing Character class, poses, faces and lip sync work unchanged.  Use them at scale ~0.5 (knee-high to Bean):
#   characters: { ginger: { model: 'lib/char_gingerbread', scale: 0.5, skin: '#B8743B' } }
# char_gingerbread.glb   gingerbread man: icing trim, gumdrop buttons (12-12 B)
# char_helper.glb        ORIGINAL helper-elf design: mint onesie, orange striped beanie with pompom, big round ears,
#                        no red suit, no shelf pose.  skin '#F2C9A0' (12-16 B)
# char_toysoldier.glb    toy soldier: red jacket, white cross belts, tall shako, WindKey pivot on the back
#                        (rotation.z spins it) (12-19 B).  skin '#F5CBA7'
# char_cat.glb           cat as a quadruped with its own names: CatRoot > CatBody > CatHead (CatEarL/R), CatTail
#                        (pivot, sway rotation.y / rotation.x), CatLegFL/FR/BL/BR (pivots at the hip, swing rotation.x).
#                        Face is modelled (eyes CatEyeL/R; scale y to blink).  Real size: 0.3 m at the shoulder.
import math

def rename(coll, tag):
    for o in list(coll.all_objects):
        o.name = f'{tag}_{o.name}'
        if o.data: o.data.name = f'{tag}_{o.data.name}'

def build(k):
    # ---------------- gingerbread
    cols = dict(skin='#B8743B', top='#B8743B', pants='#B8743B', shoe='#B8743B', hair='#B8743B', accent='#FFFFFF')
    def ginger(b, m):
        icing = k.flat('icing', '#FFFDF8', 0.35)
        for o in list(k.col.objects):
            if o.name in ('TorsoAccent',): k.bpy.data.objects.remove(o, do_unlink=True)
        T = k.TORSO
        for j, (z, cc) in enumerate([(0.08, '#E63946'), (0.0, '#2EC4B6'), (-0.08, '#FFD23F')]):
            k.ball(f'Gumdrop{j}', 0.022, (0, -T[1] / 2 - 0.01, z), k.flat('gumdrop' + cc, cc, 0.2), b['torso'], scale=(1, 0.7, 0.9))
        for side in ('Left', 'Right'):
            arm = b['armL' if side == 'Left' else 'armR']
            for z in (-0.17, -0.2):
                k.box(f'{side}ArmIcing{int(-z * 100)}', (k.ARM[0] + 0.006, k.ARM[1] + 0.006, 0.012), (0, 0, z), icing, arm, bevel=0.004)
            leg = b['legL' if side == 'Left' else 'legR']
            for z in (-0.2, -0.23):
                k.box(f'{side}LegIcing{int(-z * 100)}', (k.LEG[0] + 0.006, k.LEG[1] + 0.006, 0.012), (0, 0, z), icing, leg, bevel=0.004)
        k.cyl('HeadIcing', k.HEAD_R + 0.004, 0.012, (0, 0, k.HEAD_H - 0.03), icing, b['head'], segs=48, bevel=0.004)
    k.v1_character('ginger', cols, None, ginger); c1 = k.col; k.export(c1, 'char_gingerbread.glb'); rename(c1, 'gb')

    # ---------------- helper (original elf design)
    cols = dict(skin='#F2C9A0', top='#7FD8BE', pants='#7FD8BE', shoe='#3D405B', hair='#E07A5F', accent='#F2CC8F')
    def helper(b, m):
        H_R, H_H = k.HEAD_R, k.HEAD_H
        skin = m['skin']
        stripes = k.img_mat('beanie', (8, 32), lambda u, v: (0.95, 0.5, 0.25) if int(v * 8) % 2 else (0.99, 0.95, 0.88), rough=0.9)
        for sx in (-1, 1):
            k.ball(f'Ear{sx}', 0.055, (sx * (H_R + 0.03), 0, H_H * 0.5), skin, b['head'], scale=(0.45, 0.9, 1.0))
        k.cone('Beanie', H_R + 0.012, 0.2, (0, 0, H_H - 0.06), stripes, b['head'], segs=32, r2=0.03)
        k.cyl('BeanieCuff', H_R + 0.02, 0.05, (0, 0, H_H - 0.04), k.flat('beaniecuff', '#E07A5F', 0.9), b['head'], segs=40, bevel=0.015)
        k.ball('BeaniePom', 0.04, (0, 0, H_H + 0.16), k.paint('pom', '#FFF8EE', tex='blanket', rough=1.0), b['head'])
        k.box('Satchel', (0.08, 0.04, 0.09), (0.09, -k.TORSO[1] / 2 - 0.01, -0.08), k.flat('satchel', '#A0673A', 0.7), b['torso'], bevel=0.015)
        k.box('Strap', (0.02, 0.012, 0.38), (0.0, -k.TORSO[1] / 2 - 0.006, 0.02), k.flat('satchel', '#A0673A'), b['torso'], bevel=0.004, rot=(0, -0.6, 0))
    k.v1_character('helper', cols, None, helper); c2 = k.col; k.export(c2, 'char_helper.glb'); rename(c2, 'hp')

    # ---------------- toy soldier
    cols = dict(skin='#F5CBA7', top='#C1272D', pants='#1F2A44', shoe='#111111', hair='#3A2A1A', accent='#E9B949')
    def soldier(b, m):
        H_R, H_H = k.HEAD_R, k.HEAD_H
        white = k.flat('soldier_white', '#F4F1EA', 0.5); gold = k.flat('gold', '#E9B949', 0.25, 1.0)
        T = k.TORSO
        for o in list(k.col.objects):
            if o.name == 'TorsoAccent': k.bpy.data.objects.remove(o, do_unlink=True)
        for sgn in (-1, 1):
            k.box(f'CrossBelt{sgn}', (0.035, 0.012, 0.36), (0, -T[1] / 2 - 0.006, 0), white, b['torso'], bevel=0.004, rot=(0, sgn * 0.62, 0))
        for j in range(3): k.ball(f'TunicButton{j}', 0.012, (0, -T[1] / 2 - 0.014, 0.09 - j * 0.07), gold, b['torso'])
        for sx in (-1, 1): k.box(f'Epaulette{sx}', (0.07, 0.11, 0.025), (sx * (T[0] / 2 + 0.03), 0, T[2] / 2 - 0.005), gold, b['torso'], bevel=0.01)
        k.cyl('Shako', H_R + 0.005, 0.22, (0, 0, H_H + 0.07), k.flat('shako', '#141414', 0.5), b['head'], segs=40, bevel=0.012)
        k.cyl('ShakoBrim', H_R + 0.01, 0.025, (0, -0.02, H_H - 0.03), k.flat('shako', '#141414'), b['head'], segs=40, bevel=0.008)
        k.box('ShakoPlate', (0.07, 0.01, 0.08), (0, -H_R - 0.006, H_H + 0.07), gold, b['head'], bevel=0.008)
        k.ball('ShakoPlume', 0.03, (0, 0, H_H + 0.2), k.flat('plume', '#C1272D', 0.8), b['head'], scale=(1, 1, 1.6))
        key = k.empty('WindKey', (0, T[1] / 2 + 0.01, 0.03), b['torso'])
        k.cyl('WindKeyShaft', 0.012, 0.06, (0, 0.03, 0), gold, key, rot=(math.pi / 2, 0, 0), segs=12)
        for sx in (-1, 1): k.ball(f'WindKeyWing{sx}', 0.035, (sx * 0.035, 0.065, 0), gold, key, scale=(1.2, 0.3, 0.8))
        for side in ('Left', 'Right'):
            leg = b['legL' if side == 'Left' else 'legR']
            k.box(f'{side}Stripe', (0.012, k.LEG[1] + 0.004, k.LEG[2] - 0.1), (-0.05 if side == 'Left' else 0.05, 0, -(k.LEG[2] - 0.07) / 2), white, leg, bevel=0.003)
    k.v1_character('soldier', cols, None, soldier); c3 = k.col; k.export(c3, 'char_toysoldier.glb'); rename(c3, 'ts')

    # ---------------- cat (quadruped)
    c4 = k.new_collection('cat')
    fur = k.paint('catfur', '#F2A65A', tex='blanket', rough=1.0, nor=0.9)
    white = k.paint('catwhite', '#FFF6EA', tex='blanket', rough=1.0, nor=0.9)
    root = k.empty('CatRoot', (0, 0, 0))
    body = k.empty('CatBody', (0, 0, 0.2), root)
    k.ball('CatTorso', 0.12, (0, 0, 0), fur, body, scale=(0.8, 1.55, 0.8))
    k.ball('CatChest', 0.08, (0, -0.12, -0.02), white, body, scale=(0.8, 0.6, 0.9))
    head = k.empty('CatHead', (0, -0.19, 0.08), body)
    k.ball('CatSkull', 0.085, (0, 0, 0), fur, head, scale=(1.1, 0.95, 0.95))
    k.ball('CatMuzzle', 0.04, (0, -0.07, -0.025), white, head, scale=(1.3, 0.8, 0.8))
    k.ball('CatNose', 0.011, (0, -0.105, -0.01), k.flat('catnose', '#E07A8B', 0.4), head)
    for sx, side in ((1, 'L'), (-1, 'R')):
        ear = k.empty(f'CatEar{side}', (sx * 0.05, 0.0, 0.065), head)
        k.cone(f'CatEarMesh{side}', 0.035, 0.07, (0, 0, 0), fur, ear, segs=4, rot=(0, sx * -0.25, 0.78))
        k.cone(f'CatEarInner{side}', 0.022, 0.05, (0, -0.012, 0.004), k.flat('catnose', '#E07A8B'), ear, segs=4, rot=(0, sx * -0.25, 0.78))
        eye = k.empty(f'CatEye{side}', (sx * 0.038, -0.075, 0.015), head)
        k.ball(f'CatEyeWhite{side}', 0.022, (0, 0, 0), k.flat('cateye', '#C9F27A', 0.2, emit=0.3), eye, scale=(1, 0.5, 1.15))
        k.ball(f'CatPupil{side}', 0.011, (0, -0.009, 0), k.flat('dark', '#1A1A1A', 0.3), eye, scale=(0.55, 0.4, 1.4))
        for j in range(2): k.box(f'CatWhisker{side}{j}', (0.07, 0.002, 0.002), (sx * 0.06, -0.1, -0.025 - j * 0.012), k.flat('whisker', '#FFFFFF', 0.4), head, bevel=0, rot=(0, sx * (0.15 - j * 0.3), 0))
    for nm, x, y in (('FL', 0.05, -0.1), ('FR', -0.05, -0.1), ('BL', 0.05, 0.11), ('BR', -0.05, 0.11)):
        leg = k.empty(f'CatLeg{nm}', (x, y, -0.04), body)
        k.cyl(f'CatLegMesh{nm}', 0.025, 0.15, (0, 0, -0.08), fur, leg, segs=16)
        k.ball(f'CatPaw{nm}', 0.03, (0, -0.01, -0.155), white, leg, scale=(1, 1.2, 0.6))
    tail = k.empty('CatTail', (0, 0.17, 0.04), body)
    for j in range(6):
        k.ball(f'CatTailSeg{j}', 0.024 - j * 0.0015, (0, 0.03 + j * 0.035, 0.02 + j * j * 0.008), fur if j < 5 else white, tail)
    for j in range(3):   # tabby stripes on the back
        k.box(f'CatStripe{j}', (0.15, 0.025, 0.02), (0, -0.05 + j * 0.06, 0.09), k.flat('catstripe', '#C46A2B', 0.9), body, bevel=0.008)
    k.export(c4, 'char_cat.glb')
    return []
