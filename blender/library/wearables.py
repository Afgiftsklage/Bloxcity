# Wearables as full character variants on the exact v1 rig (same bone names, so every pose/animation works):
#   char_bean_monster.glb  Bean in a fuzzy green monster costume: hood with horns, glowing costume eyes
#                          (HoodEye*, emissive), back spikes, tail, claw mitts and slippers.  Face stays visible.
#   char_mom_santa.glb     Mom in a Santa suit: hat (SantaHat group), fur trim, belt, boots and a strap-on Beard group
#                          (hide 'Beard' for the reveal).
# Use in an episode:  characters: { bean: { model: 'lib/char_bean_monster', scale: 1.0, skin: '#F7C59A' } }
import math

def build(k):
    out = []
    # ---------------- Bean monster costume
    cols = dict(skin='#F7C59A', top='#5DB84A', pants='#5DB84A', shoe='#4E9E3E', hair='#6B3F22', accent='#FFD23F')
    def monster(b, m):
        fur = k.paint('monsterfur', '#5DB84A', tex='blanket', rough=0.95, nor=1.4)
        belly = k.paint('monsterbelly', '#B8E07A', tex='blanket', rough=0.95, nor=1.2)
        for o in list(k.col.objects):
            if o.type == 'MESH' and any(o.name.startswith(p) for p in ('TorsoMesh', 'LeftArmMesh', 'RightArmMesh', 'LeftLegMesh', 'RightLegMesh')):
                o.data.materials[0] = fur
            if o.name == 'TorsoAccent': o.data.materials[0] = belly; o.scale = (0.9, 1, 3.2); o.location.z = -0.02
        horn = k.flat('monsterhorn', '#FFF1D0', 0.5); claw = k.flat('monsterclaw', '#FFFFFF', 0.4)
        H_R, H_H = k.HEAD_R, k.HEAD_H
        k.arc_shell('Hood', H_R + 0.045, H_H + 0.03, (0, 0.0, -0.025), fur, b['head'], open_deg=105, thick=0.05)
        k.box('HoodBrow', (0.26, 0.05, 0.045), (0, -H_R - 0.01, H_H - 0.005), fur, b['head'], bevel=0.02)
        for sx in (-1, 1):
            k.cone(f'Horn{sx}', 0.04, 0.12, (sx * 0.1, 0.0, H_H + 0.03), horn, b['head'], rot=(0, sx * 0.45, 0))
            eye = k.ball(f'HoodEye{sx}', 0.045, (sx * 0.065, -H_R - 0.03, H_H + 0.035), k.flat('hoodeye', '#FFE45C', 0.3, emit=2.5), b['head'], scale=(1, 0.7, 1))
            k.ball(f'HoodPupil{sx}', 0.018, (sx * 0.065, -H_R - 0.062, H_H + 0.035), k.flat('dark', '#23232B', 0.5), b['head'], scale=(1, 0.5, 1.4))
            k.ball(f'HoodEar{sx}', 0.05, (sx * (H_R + 0.035), 0.02, H_H - 0.05), fur, b['head'], scale=(0.5, 1, 1.2))
        for i, z in enumerate((0.11, 0.03, -0.05)):
            k.cone(f'BackSpike{i}', 0.035, 0.07, (0, k.TORSO[1] / 2 + 0.005, z), k.flat('monsterspike', '#FFD23F', 0.5), b['torso'], rot=(-math.pi / 2, 0, 0))
        tail = k.empty('Tail', (0, k.TORSO[1] / 2, -0.12), b['torso'])
        for i in range(4):
            k.ball(f'TailSeg{i}', 0.05 - i * 0.008, (0, 0.04 + i * 0.06, -0.02 - i * i * 0.012), fur, tail)
        k.cone('TailTip', 0.022, 0.06, (0, 0.27, -0.12), k.flat('monsterspike', '#FFD23F'), tail, rot=(-2.2, 0, 0))
        for side in ('Left', 'Right'):
            arm = b['armL' if side == 'Left' else 'armR']
            mitt = k.box(side + 'Mitt', (k.ARM[0] + 0.02, k.ARM[1] + 0.02, 0.09), (0, 0, 0.035 - k.ARM[2] + 0.04), fur, arm, bevel=0.03)
            for j, dx in enumerate((-0.03, 0, 0.03)):
                k.cone(f'{side}Claw{j}', 0.011, 0.035, (dx, -0.04, 0.035 - k.ARM[2] - 0.0), claw, arm, rot=(math.pi, 0, 0))
            leg = b['legL' if side == 'Left' else 'legR']
            k.box(side + 'Slipper', (k.LEG[0] + 0.03, k.LEG[1] + 0.07, 0.085), (0, -0.025, -k.LEG[2] + 0.04), fur, leg, bevel=0.035)
            for j, dx in enumerate((-0.035, 0, 0.035)):
                k.cone(f'{side}Toe{j}', 0.012, 0.035, (dx, -0.095, -k.LEG[2] + 0.02), claw, leg, rot=(math.pi / 2, 0, 0))
    k.v1_character('bean_monster', cols, k.hair_bean, monster); c = k.col
    k.export(c, 'char_bean_monster.glb'); rename(k, c, 'bm')

    # ---------------- Mom Santa suit
    cols = dict(skin='#EDB48C', top='#D7263D', pants='#C0202F', shoe='#1E1E24', hair='#5A2E1C', accent='#FFFFFF')
    def santa(b, m):
        fur = k.paint('santafur', '#FAF7F0', tex='blanket', rough=1.0, nor=1.5)
        red = k.paint('santared', '#D7263D', tex='couch', rough=0.85, nor=0.6)
        for o in list(k.col.objects):
            if o.type == 'MESH' and any(o.name.startswith(p) for p in ('TorsoMesh', 'LeftArmMesh', 'RightArmMesh')): o.data.materials[0] = red
            if o.name == 'TorsoAccent': k.bpy.data.objects.remove(o, do_unlink=True); continue
            if o.name == 'Bun': o.scale = (0.6, 0.6, 0.6)
        T = k.TORSO
        k.box('FurHem', (T[0] + 0.03, T[1] + 0.03, 0.06), (0, 0, -T[2] / 2 + 0.03), fur, b['torso'], bevel=0.025)
        k.box('FurPlacket', (0.06, 0.012, T[2] - 0.05), (0, -T[1] / 2 - 0.008, 0.02), fur, b['torso'], bevel=0.01)
        k.box('Belt', (T[0] + 0.02, T[1] + 0.02, 0.05), (0, 0, -0.045), k.flat('belt', '#1E1E24', 0.35), b['torso'], bevel=0.01)
        k.box('Buckle', (0.08, 0.012, 0.065), (0, -T[1] / 2 - 0.016, -0.045), k.flat('gold', '#E9B949', 0.25, 1.0), b['torso'], bevel=0.008)
        k.box('BuckleHole', (0.045, 0.014, 0.032), (0, -T[1] / 2 - 0.018, -0.045), k.flat('belt', '#1E1E24'), b['torso'], bevel=0.004)
        for side in ('Left', 'Right'):
            arm = b['armL' if side == 'Left' else 'armR']
            k.box(side + 'Cuff', (k.ARM[0] + 0.025, k.ARM[1] + 0.025, 0.05), (0, 0, 0.035 - k.ARM[2] + 0.095), fur, arm, bevel=0.02)
            leg = b['legL' if side == 'Left' else 'legR']
            k.box(side + 'BootTop', (k.LEG[0] + 0.025, k.LEG[1] + 0.025, 0.045), (0, 0, -k.LEG[2] + 0.11), fur, leg, bevel=0.018)
        H_R, H_H = k.HEAD_R, k.HEAD_H
        hat = k.empty('SantaHat', (0, 0, H_H - 0.03), b['head'])
        k.cyl('HatBrim', H_R + 0.03, 0.06, (0, 0, 0.03), fur, hat, bevel=0.025, segs=40)
        k.cone('HatCone', H_R + 0.01, 0.26, (0, 0.0, 0.05), red, hat, rot=(0.55, 0, 0), segs=32)
        k.ball('HatPompom', 0.05, (0, 0.17, 0.23), fur, hat)
        beard = k.empty('Beard', (0, -H_R + 0.01, -0.035), b['head'])
        for i, (x, z, r) in enumerate([(0, -0.03, 0.06), (-0.065, -0.005, 0.048), (0.065, -0.005, 0.048), (-0.04, -0.075, 0.05), (0.04, -0.075, 0.05), (0, -0.11, 0.045), (-0.105, 0.03, 0.035), (0.105, 0.03, 0.035)]):
            k.ball(f'BeardPuff{i}', r, (x, -0.02, z), fur, beard, scale=(1, 0.55, 1), jitter=0.006)
        for sx in (-1, 1):
            k.box(f'BeardStrap{sx}', (0.012, 0.16, 0.012), (sx * (H_R + 0.003), 0.07, 0.03), k.flat('strap', '#F1EDE4', 0.6), beard, bevel=0.004)
    k.v1_character('mom_santa', cols, k.hair_mom, santa); c2 = k.col
    k.export(c2, 'char_mom_santa.glb'); rename(k, c2, 'ms')
    return out

def rename(k, coll, tag):
    """After export: free the generic rig names (Root, Torso, Head ...) for the next character built in this file."""
    for o in list(coll.all_objects):
        o.name = f'{tag}_{o.name}'
        if o.data: o.data.name = f'{tag}_{o.data.name}'
