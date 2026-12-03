# Arm-wrestling kit (dec10, the wordless loop Short "When your sister beats you at arm wrestling"):
#   char_bean_buff.glb    Bean after 30 days of training: huge chest and arms, ripped-sleeve tank top, headband, the same tiny legs.
#                         Same node names as the v1 rig (Root > Torso > Head / LeftArm / RightArm / LeftLeg / RightLeg), so pose() works.
#                         Arm parts: <Side>ArmMesh (upper arm), <Side>Bicep, <Side>Forearm, <Side>Hand.
#   char_grandma.glb      Grandma on the v1 rig (use scale ~1.3): grey bun, glasses, lavender cardigan, shawl, pearls, slippers.
#   prop_armwrestle.glb   AWTable (table with elbow pads and grip pegs), RigA / RigB (bent forearms that pivot on the table top:
#                         rotate the rig about stage x to wrestle; RigA = Bean vs Dottie, RigB = buff Bean vs Grandma's ONE finger),
#                         Dumbbell, Barbell, TeaCup, Knitting, Headband (fits the v1 head), JuiceBox.
# The v1 arms are rigid, so a wrestling arm = the character's own arm aimed at the elbow (hand mesh hidden) + a rig forearm.
import math

SKIN_BEAN, TOP_BEAN = '#F7C59A', '#FFC93C'
SKIN_DOT, TOP_DOT = '#F2B890', '#FF7EB6'
SKIN_GRAN, TOP_GRAN = '#EBC0A0', '#B9A5E0'
TABLE_H = 0.42


def done(k, fname, prefix):
    """Export the current collection now, then rename its objects so the next character can reuse the rig names."""
    k.export(k.col, fname)
    for o in k.col.objects: o.name = prefix + o.name


def build(k):
    out = []
    H_R, H_H = k.HEAD_R, k.HEAD_H

    def headband(parent, mat, z=0.176):
        k.cyl('Headband', H_R + 0.007, 0.034, (0, 0, z), mat, parent, bevel=0.008, segs=48)
        for i, (dx, rz) in enumerate(((-0.03, 0.5), (0.035, -0.35))):
            k.box(f'HeadbandTail{i}', (0.03, 0.012, 0.11), (dx, H_R + 0.012, z - 0.05), mat, parent, bevel=0.005, rot=(0.25, rz, 0))

    # ------------------------------------------------------------ buff Bean
    k.new_collection('bean_buff')
    skin = k.flat('bb_skin', SKIN_BEAN, 0.5); top = k.flat('bb_top', TOP_BEAN, 0.75); pants = k.flat('bb_pants', '#3B5BA9', 0.8)
    shoe = k.flat('bb_shoe', '#F4F1EA', 0.5); hairm = k.flat('bb_hair', '#6B3F22', 0.65); acc = k.flat('bb_accent', '#FF8A3C', 0.6)
    shade = k.flat('bb_skinline', '#E2A67A', 0.55); red = k.flat('bb_band', '#E5383B', 0.7)
    LEG = k.LEG; hip = LEG[2]; TH = 0.40
    root = k.empty('Root', (0, 0, 0))
    torso = k.empty('Torso', (0, 0, hip + TH / 2), root)
    k.box('TorsoWaist', (0.27, 0.165, 0.17), (0, 0, -TH / 2 + 0.085), top, torso, bevel=0.03)
    k.box('TorsoMesh', (0.47, 0.23, 0.27), (0, 0, TH / 2 - 0.135), top, torso, bevel=0.045)
    k.box('TorsoAccent', (0.17, 0.012, 0.06), (0, -0.0835, -TH / 2 + 0.07), acc, torso, bevel=0.005)
    for sx in (-1, 1):   # pecs under the shirt + the bare shoulders of the ripped sleeves
        k.box(f'Pec{sx}', (0.19, 0.03, 0.11), (sx * 0.105, -0.112, TH / 2 - 0.1), top, torso, bevel=0.022)
        k.ball(f'Shoulder{sx}', 0.1, (sx * 0.26, 0, TH / 2 - 0.065), skin, torso, scale=(1, 0.95, 0.9))
        for j in range(3):   # ripped sleeve edge
            k.cone(f'Rip{sx}_{j}', 0.03, 0.05, (sx * 0.2, -0.07 + j * 0.07, TH / 2 - 0.03), top, torso, rot=(0, sx * 1.9, 0), segs=4)
    k.box('Neck', (0.15, 0.13, 0.05), (0, 0, TH / 2 + 0.0), skin, torso, bevel=0.02)
    for side, sx in (('Left', 1), ('Right', -1)):
        leg = k.empty(side + 'Leg', (sx * (LEG[0] / 2 + 0.008), 0, -TH / 2), torso)
        k.box(side + 'LegMesh', (LEG[0], LEG[1], LEG[2] - 0.07), (0, 0, -(LEG[2] - 0.07) / 2), pants, leg, bevel=0.022)
        k.box(side + 'Shoe', (LEG[0] + 0.012, LEG[1] + 0.045, 0.075), (0, -0.018, -LEG[2] + 0.0375), shoe, leg, bevel=0.025)
        arm = k.empty(side + 'Arm', (sx * 0.325, 0, TH / 2 - 0.075), torso)
        k.box(side + 'ArmMesh', (0.155, 0.155, 0.19), (0, 0, -0.06), skin, arm, bevel=0.04)
        k.ball(side + 'Bicep', 0.075, (0, -0.035, -0.06), skin, arm, scale=(0.95, 1, 1.15))
        k.box(side + 'Forearm', (0.13, 0.13, 0.15), (0, 0, -0.215), skin, arm, bevel=0.035)
        k.box(side + 'Wrist', (0.137, 0.137, 0.035), (0, 0, -0.262), red, arm, bevel=0.012)
        k.box(side + 'Hand', (0.145, 0.145, 0.11), (0, 0, -0.325), skin, arm, bevel=0.035)
    head = k.empty('Head', (0, 0, TH / 2 + 0.015), torso)
    k.cyl('HeadMesh', H_R, H_H, (0, 0, H_H / 2), skin, head, bevel=0.035, segs=64)
    k.hair_bean(head, hairm, acc)
    headband(head, red)
    done(k, 'char_bean_buff.glb', 'bb_')

    # ------------------------------------------------------------ Grandma
    cols = dict(skin=SKIN_GRAN, top=TOP_GRAN, pants='#7B6A9C', shoe='#F4B8C8', hair='#E6E6EC', accent='#F6E6B4')

    def hair_gran(head, hm, acc):
        k.cyl('HairCap', H_R + 0.01, 0.085, (0, 0, H_H - 0.03), hm, head, bevel=0.03)
        k.cyl('HairBack', H_R - 0.012, 0.16, (0, 0.052, H_H - 0.11), hm, head, bevel=0.03)
        k.ball('Bun', 0.075, (0, 0.02, H_H + 0.065), hm, head, scale=(1.1, 1.1, 0.9))
        for i, x in enumerate((-0.1, -0.035, 0.035, 0.1)):
            k.ball(f'Curl{i}', 0.04, (x, -H_R + 0.03 + abs(x) * 0.35, H_H - 0.035), hm, head)

    def gran(b, m):
        dark = k.flat('gr_frame', '#6B4A3A', 0.4, 0.3); pearl = k.flat('gr_pearl', '#FFF8EC', 0.25); shawl = k.flat('gr_shawl', '#8E6FC9', 0.85)
        T = k.TORSO
        for o in list(k.col.objects):
            if o.name == 'TorsoAccent': o.scale = (0.28, 1, 3.4); o.location.z = 0.0         # the cardigan's button band
        for i in range(3): k.ball(f'Button{i}', 0.013, (0, -T[1] / 2 - 0.012, 0.07 - i * 0.07), pearl, b['torso'], scale=(1, 0.5, 1))
        k.box('Skirt', (T[0] + 0.035, T[1] + 0.035, 0.13), (0, 0, -T[2] / 2 - 0.035), m['pants'], b['torso'], bevel=0.03)
        k.box('Shawl', (T[0] + 0.05, T[1] + 0.045, 0.075), (0, 0, T[2] / 2 - 0.03), shawl, b['torso'], bevel=0.03)
        for sx in (-1, 1):
            k.box(f'ShawlEnd{sx}', (0.07, 0.02, 0.12), (sx * 0.06, -T[1] / 2 - 0.02, T[2] / 2 - 0.1), shawl, b['torso'], bevel=0.01, rot=(0, sx * 0.25, 0))
        for i in range(7):
            a = (i - 3) * 0.3
            k.ball(f'Pearl{i}', 0.014, (math.sin(a) * 0.085, -T[1] / 2 - 0.027, T[2] / 2 - 0.075 - math.cos(a) * 0.035), pearl, b['torso'])
        # square glasses in front of the eyes (the face decal's eyes sit ~0.115 above the neck)
        gz = 0.118
        for sx in (-1, 1):
            cx = sx * 0.052
            for nm, dx, dz, w, h in (('T', 0, 0.027, 0.07, 0.008), ('B', 0, -0.027, 0.07, 0.008), ('L', -0.031, 0, 0.008, 0.062), ('R', 0.031, 0, 0.008, 0.062)):
                k.box(f'Glass{sx}{nm}', (w, 0.008, h), (cx + dx, -H_R - 0.012 + abs(cx + dx) ** 2 * 3.2, gz + dz), dark, b['head'], bevel=0.003)
            k.box(f'GlassArm{sx}', (0.008, 0.11, 0.008), (sx * 0.1, -H_R + 0.075, gz + 0.02), dark, b['head'], bevel=0.003, rot=(0, 0, sx * 0.5))
        k.box('GlassBridge', (0.04, 0.008, 0.008), (0, -H_R - 0.011, gz + 0.012), dark, b['head'], bevel=0.003)
    k.v1_character('grandma', cols, hair_gran, gran)
    done(k, 'char_grandma.glb', 'gr_')

    # ------------------------------------------------------------ props
    k.new_collection('armwrestle')
    wood = k.pbr('aw_wood', 'wood', '#C98B5A'); woodd = k.flat('aw_wood_dark', '#8A5A36', 0.6); pad = k.flat('aw_pad', '#D7263D', 0.75)
    steel = k.flat('aw_steel', '#B9BEC8', 0.3, 0.9); rubber = k.flat('aw_rubber', '#2B2D36', 0.7); white = k.flat('aw_white', '#FAF6EE', 0.35)

    # table: origin on the floor under the centre; the kids stand at the -x and +x ends
    tb = k.empty('AWTable', (0, 0, 0))
    k.sbox('AWTop', (0, TABLE_H - 0.025, 0), (0.66, 0.05, 0.4), wood, tb, bevel=0.018, tile=0.6)
    k.sbox('AWApron', (0, TABLE_H - 0.085, 0), (0.56, 0.07, 0.3), woodd, tb, bevel=0.012)
    for i, (sx, sz) in enumerate(((-1, -1), (1, -1), (-1, 1), (1, 1))):
        k.sbox(f'AWLeg{i}', (sx * 0.25, (TABLE_H - 0.05) / 2, sz * 0.13), (0.06, TABLE_H - 0.05, 0.06), woodd, tb, bevel=0.015)
    for sx in (-1, 1):
        k.sbox(f'AWPad{sx}', (sx * 0.11, TABLE_H + 0.012, 0), (0.13, 0.025, 0.13), pad, tb, bevel=0.012)
        k.scyl(f'AWPeg{sx}', 0.018, 0.13, (sx * 0.29, TABLE_H + 0.065, -sx * 0.13), steel, tb, bevel=0.008, segs=24)
        k.ball(f'AWPegTop{sx}', 0.026, k.P(sx * 0.29, TABLE_H + 0.135, -sx * 0.13), rubber, tb)
    k.sbox('AWLine', (0, TABLE_H + 0.002, 0), (0.012, 0.004, 0.4), white, tb, bevel=0)

    def forearm(name, parent, E, Hp, thick, sleeve, skinm, fist, cuff=None, sleeve_frac=0.62):
        """Forearm from elbow E to hand Hp (stage x, y in the rig's plane; z = 0), built upright on an empty and tilted."""
        dx, dy = Hp[0] - E[0], Hp[1] - E[1]; L = math.hypot(dx, dy)
        piv = k.empty(name, k.P(E[0], E[1], 0), parent); piv.rotation_euler = (0, math.atan2(dx, dy), 0)
        ls = (L - fist / 2) * sleeve_frac
        k.box(name + 'Elbow', (thick + 0.012, thick + 0.012, 0.05), (0, 0, 0.0), sleeve, piv, bevel=0.02)
        k.box(name + 'Sleeve', (thick, thick, ls + 0.02), (0, 0, ls / 2), sleeve, piv, bevel=0.022)
        if cuff: k.box(name + 'Cuff', (thick + 0.012, thick + 0.012, 0.03), (0, 0, ls + 0.005), cuff, piv, bevel=0.01)
        k.box(name + 'Wrist', (thick - 0.012, thick - 0.012, L - fist / 2 - ls + 0.02), (0, 0, (L - fist / 2 + ls) / 2), skinm, piv, bevel=0.02)
        k.box(name + 'Fist', (fist, fist, fist), (0, 0, L), skinm, piv, bevel=0.028)
        return piv, L

    s_bean = k.flat('aw_bean_skin', SKIN_BEAN, 0.55); t_bean = k.flat('aw_bean_top', TOP_BEAN, 0.75)
    s_dot = k.flat('aw_dot_skin', SKIN_DOT, 0.55); t_dot = k.flat('aw_dot_top', TOP_DOT, 0.75)
    s_gran = k.flat('aw_gran_skin', SKIN_GRAN, 0.55); t_gran = k.flat('aw_gran_top', TOP_GRAN, 0.75)
    band = k.flat('aw_band', '#E5383B', 0.7)

    # RigA: Bean (left, -x) vs Dottie (right, +x).  Origin on the table top between the elbows.
    ra = k.empty('RigA', k.P(0, TABLE_H, 0))
    pb, _ = forearm('RigA_Bean', ra, (-0.11, 0.045), (-0.012, 0.225), 0.085, t_bean, s_bean, 0.092)
    pd, _ = forearm('RigA_Dottie', ra, (0.11, 0.045), (0.012, 0.225), 0.085, t_dot, s_dot, 0.092)
    pb.location.y += 0.016; pd.location.y -= 0.016           # fists interlock: Bean's a little behind, Dottie's a little in front

    # RigB: buff Bean vs Grandma, who offers one finger
    rb = k.empty('RigB', k.P(0, TABLE_H, 0))
    pbb, _ = forearm('RigB_Bean', rb, (-0.13, 0.065), (-0.03, 0.31), 0.14, s_bean, s_bean, 0.165, cuff=band, sleeve_frac=0.72)
    k.ball('RigB_BeanMuscle', 0.07, (-0.045, 0.0, 0.1), s_bean, pbb, scale=(0.9, 1, 1.5))
    pg, Lg = forearm('RigB_Gran', rb, (0.125, 0.045), (0.085, 0.235), 0.082, t_gran, s_gran, 0.085)
    # the finger: from Grandma's fist to Bean's fist, hooked over it
    k.box('RigB_GranFinger', (0.026, 0.026, 0.12), (-0.055, 0, Lg + 0.045), s_gran, pg, bevel=0.01, rot=(0, -1.05, 0))
    k.box('RigB_GranFingerTip', (0.026, 0.026, 0.045), (-0.104, 0, Lg + 0.055), s_gran, pg, bevel=0.01, rot=(0, 0.2, 0))

    # small dumbbell (origin at the grip centre, bar along stage x)
    db = k.empty('Dumbbell', (0, 0, 0))
    k.cyl('DumbbellBar', 0.014, 0.2, (0, 0, 0), steel, db, rot=(0, math.pi / 2, 0), bevel=0.004, segs=20)
    for sx in (-1, 1):
        k.cyl(f'DumbbellW{sx}', 0.05, 0.05, (sx * 0.085, 0, 0), k.flat('aw_dbw', '#3E7BEA', 0.5), db, rot=(0, math.pi / 2, 0), bevel=0.012, segs=8)
    # barbell (origin at the bar centre, bar along stage x)
    bb = k.empty('Barbell', (0, 0, 0))
    k.cyl('BarbellBar', 0.018, 1.3, (0, 0, 0), steel, bb, rot=(0, math.pi / 2, 0), bevel=0.004, segs=20)
    for sx in (-1, 1):
        for j, (r, c) in enumerate(((0.2, '#E5383B'), (0.2, '#E5383B'), (0.165, '#3E7BEA'), (0.13, '#FFC93C'))):
            k.cyl(f'BarbellP{sx}_{j}', r, 0.045, (sx * (0.42 + j * 0.052), 0, 0), k.flat('aw_plate' + c, c, 0.55), bb, rot=(0, math.pi / 2, 0), bevel=0.012, segs=40)
        k.cyl(f'BarbellCollar{sx}', 0.035, 0.05, (sx * 0.635, 0, 0), steel, bb, rot=(0, math.pi / 2, 0), bevel=0.008, segs=20)

    # tea cup on a saucer (origin under the saucer)
    tc = k.empty('TeaCup', (0, 0, 0))
    china = k.flat('aw_china', '#FFFDF6', 0.2); rose = k.flat('aw_rose', '#E77A9B', 0.4)
    k.cyl('TeaSaucer', 0.062, 0.01, (0, 0, 0.005), china, tc, bevel=0.004, segs=32)
    k.cyl('TeaCupBody', 0.042, 0.055, (0, 0, 0.04), china, tc, bevel=0.01, segs=32, r2=0.03)
    k.cyl('TeaCupBand', 0.0425, 0.012, (0, 0, 0.052), rose, tc, bevel=0.003, segs=32)
    k.cyl('TeaLiquid', 0.036, 0.004, (0, 0, 0.0665), k.flat('aw_tea', '#B5651D', 0.15), tc, bevel=0, segs=32)
    k.box('TeaHandle', (0.03, 0.012, 0.035), (0.05, 0, 0.04), china, tc, bevel=0.006)

    # knitting: a ball of yarn, two needles and a strip of scarf (origin at the hands)
    kn = k.empty('Knitting', (0, 0, 0))
    yarn = k.paint('aw_yarn', '#3FB8AF', tex='blanket', rough=0.95, nor=1.6)
    k.box('KnitScarf', (0.13, 0.012, 0.2), (0, 0.0, -0.1), yarn, kn, bevel=0.005)
    k.box('KnitRow', (0.14, 0.02, 0.022), (0, 0, 0.0), yarn, kn, bevel=0.008)
    for sx in (-1, 1):
        k.cyl(f'KnitNeedle{sx}', 0.006, 0.22, (sx * 0.03, 0, 0.02), k.flat('aw_needle', '#F2D7A0', 0.4), kn, rot=(0, sx * 1.1, 0), bevel=0.002, segs=12)
    k.ball('YarnBall', 0.06, (0, 0, 0), yarn, k.empty('Yarn', (0, 0, 0)))

    # headband for the normal v1 head (origin at the neck pivot: parent it to the character's Head node)
    hb = k.empty('HeadbandKit', (0, 0, 0)); headband(hb, band)
    for o in list(k.col.objects):
        if o.parent == hb: o.name = 'Kit' + o.name

    # juice box with a straw (origin under the box)
    jb = k.empty('JuiceBox', (0, 0, 0))
    k.box('JuiceBody', (0.06, 0.04, 0.085), (0, 0, 0.0425), k.flat('aw_juice', '#FF9F1C', 0.5), jb, bevel=0.006)
    k.box('JuiceLabel', (0.05, 0.004, 0.035), (0, -0.021, 0.045), white, jb, bevel=0.002)
    k.cyl('JuiceStraw', 0.004, 0.06, (0.015, 0.008, 0.105), white, jb, rot=(0.2, 0.25, 0), bevel=0.001, segs=10)
    out.append((k.col, 'prop_armwrestle.glb'))
    return out
