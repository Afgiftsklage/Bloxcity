# Pets for "Kindness Grows" (Dec 2026 narrated-run test): Nugget the hamster, Mrs. Lee's goldfish, Grandpa Joe's turtle.
# All three are built at their real "size one" and are scaled up in three.js (the story's whole joke is that they grow).
#   char_hamster.glb  HamsterRoot > HamsterBody > HamsterHead (HamsterEyeL/R: scale y to blink; HamsterEarL/R; HamsterCheekL/R:
#                     scale to puff; HamsterJaw: rotation.x opens the mouth; HamsterNose: wiggle), HamsterPawFL/FR/BL/BR (pivots),
#                     HamsterTail. ~0.11 m long, 0.07 m tall: a teacup hamster. Golden with a cream belly and big cheeks.
#   char_goldfish.glb FishRoot > FishBody (FishTail pivot: swing rotation.z; FishFinL/R; FishEyeL/R). ~0.12 m long.
#   char_turtle.glb   TurtleRoot > TurtleShell, TurtleHead (pivot: rotation.x/z), TurtleLegFL/FR/BL/BR (pivots). ~0.2 m long.
# Blender axes here: z up, -y = the animal's front (same as the puppy).
import math


def hamster(k):
    c = k.new_collection('hamster')
    fur = k.paint('hamfur', '#E9A45A', tex='blanket', rough=1.0, nor=0.9)
    cream = k.paint('hamcream', '#FFF1DC', tex='blanket', rough=1.0, nor=0.9)
    pinkm = k.flat('hampink', '#F49AA6', 0.45)
    dark = k.flat('dark', '#151515', 0.25)
    shine = k.flat('eyeshine', '#FFFFFF', 0.2, emit=0.6)
    root = k.empty('HamsterRoot', (0, 0, 0))
    body = k.empty('HamsterBody', (0, 0, 0.036), root)
    k.ball('HamsterTorso', 0.045, (0, 0.006, 0), fur, body, scale=(1.0, 1.25, 0.82))
    k.ball('HamsterBelly', 0.034, (0, -0.004, -0.012), cream, body, scale=(0.95, 1.15, 0.7))
    k.ball('HamsterBack', 0.022, (0, 0.02, 0.026), k.paint('hamdark', '#C9813F', tex='blanket', rough=1.0, nor=0.9), body, scale=(1.2, 1.6, 0.5))
    head = k.empty('HamsterHead', (0, -0.04, 0.012), body)
    k.ball('HamsterSkull', 0.034, (0, 0, 0.004), fur, head, scale=(1.05, 0.95, 0.95))
    k.ball('HamsterFace', 0.024, (0, -0.02, -0.006), cream, head, scale=(1.05, 0.8, 0.85))
    for side, sx in (('L', 1), ('R', -1)):
        ch = k.empty(f'HamsterCheek{side}', (sx * 0.024, -0.012, -0.008), head)
        k.ball(f'HamsterCheekMesh{side}', 0.019, (0, 0, 0), cream, ch, scale=(1.0, 1.0, 0.9))
        eye = k.empty(f'HamsterEye{side}', (sx * 0.017, -0.03, 0.012), head)
        k.ball(f'HamsterEyeBall{side}', 0.0075, (0, 0, 0), dark, eye, scale=(1, 0.7, 1.1))
        k.ball(f'HamsterEyeShine{side}', 0.0026, (sx * -0.002, -0.005, 0.003), shine, eye)
        ear = k.empty(f'HamsterEar{side}', (sx * 0.022, 0.004, 0.03), head)
        k.ball(f'HamsterEarMesh{side}', 0.011, (0, 0, 0.004), fur, ear, scale=(1.0, 0.45, 1.0))
        k.ball(f'HamsterEarIn{side}', 0.007, (0, -0.004, 0.004), pinkm, ear, scale=(1.0, 0.3, 1.0))
    nose = k.empty('HamsterNose', (0, -0.043, 0.0), head)
    k.ball('HamsterNoseMesh', 0.004, (0, 0, 0), pinkm, nose)
    jaw = k.empty('HamsterJaw', (0, -0.036, -0.012), head)
    k.ball('HamsterMouthMesh', 0.006, (0, -0.002, -0.002), k.flat('hammouth', '#7A2E35', 0.5), jaw, scale=(1.2, 0.6, 0.8))
    k.box('HamsterTeeth', (0.006, 0.002, 0.005), (0, -0.005, -0.003), k.flat('hamtooth', '#FFFFFF', 0.3), jaw, bevel=0.0008)
    for nm, x, y in (('FL', 0.022, -0.03), ('FR', -0.022, -0.03), ('BL', 0.026, 0.03), ('BR', -0.026, 0.03)):
        paw = k.empty(f'HamsterPaw{nm}', (x, y, -0.026), body)
        k.ball(f'HamsterPawMesh{nm}', 0.0085, (0, -0.002, -0.004), pinkm, paw, scale=(1, 1.3, 0.6))
    tail = k.empty('HamsterTail', (0, 0.06, -0.004), body)
    k.ball('HamsterTailMesh', 0.006, (0, 0.002, 0), pinkm, tail, scale=(1, 1.4, 0.9))
    k.export(c, 'char_hamster.glb')


def goldfish(k):
    c = k.new_collection('goldfish')
    o = k.flat('fishorange', '#F7861E', 0.35); o2 = k.flat('fishfin', '#FFB25C', 0.4)
    dark = k.flat('dark', '#151515', 0.25); white = k.flat('fishwhite', '#FFFFFF', 0.3); shine = k.flat('eyeshine', '#FFFFFF', 0.2, emit=0.6)
    root = k.empty('FishRoot', (0, 0, 0)); body = k.empty('FishBody', (0, 0, 0), root)
    k.ball('FishTorso', 0.04, (0, 0, 0), o, body, scale=(0.6, 1.4, 1.0))
    k.ball('FishBelly', 0.028, (0, -0.012, -0.014), o2, body, scale=(0.55, 1.3, 0.7))
    tail = k.empty('FishTail', (0, 0.05, 0), body)
    for sz in (1, -1):
        k.ball(f'FishTailLobe{sz}', 0.026, (0, 0.022, sz * 0.016), o2, tail, scale=(0.15, 1.0, 0.75))
    k.ball('FishTopFin', 0.02, (0, 0.006, 0.036), o2, body, scale=(0.12, 1.3, 0.8))
    for side, sx in (('L', 1), ('R', -1)):
        fin = k.empty(f'FishFin{side}', (sx * 0.02, -0.01, -0.016), body)
        k.ball(f'FishFinMesh{side}', 0.013, (sx * 0.006, 0.006, 0), o2, fin, scale=(0.2, 1.2, 0.6))
        eye = k.empty(f'FishEye{side}', (sx * 0.019, -0.03, 0.008), body)
        k.ball(f'FishEyeWhite{side}', 0.009, (0, 0, 0), white, eye)
        k.ball(f'FishPupil{side}', 0.0055, (sx * 0.004, -0.003, 0), dark, eye)
        k.ball(f'FishEyeShine{side}', 0.002, (sx * 0.007, -0.005, 0.003), shine, eye)
    k.ball('FishLips', 0.007, (0, -0.055, -0.004), k.flat('fishlip', '#F06A3C', 0.4), body, scale=(1.2, 0.7, 0.8))
    k.export(c, 'char_goldfish.glb')


def turtle(k):
    c = k.new_collection('turtle')
    shell = k.flat('turtshell', '#4F8A3E', 0.6); plate = k.flat('turtplate', '#7CB45A', 0.6); skin = k.flat('turtskin', '#9CCB6E', 0.7)
    dark = k.flat('dark', '#151515', 0.25); shine = k.flat('eyeshine', '#FFFFFF', 0.2, emit=0.6)
    root = k.empty('TurtleRoot', (0, 0, 0))
    sh = k.empty('TurtleShell', (0, 0, 0.045), root)
    k.ball('TurtleDome', 0.09, (0, 0, 0), shell, sh, scale=(0.85, 1.1, 0.55))
    k.cyl('TurtleRim', 0.083, 0.014, (0, 0, -0.005), plate, sh, segs=32, bevel=0.004)
    for i, (x, y) in enumerate([(0, 0), (0.04, -0.035), (-0.04, -0.035), (0.04, 0.035), (-0.04, 0.035), (0, -0.065), (0, 0.065)]):
        k.ball(f'TurtlePlate{i}', 0.022, (x, y, 0.04 - 0.25 * (x * x + y * y) * 10), plate, sh, scale=(1, 1, 0.35))
    head = k.empty('TurtleHead', (0, -0.1, 0.045), root)
    k.ball('TurtleNeck', 0.024, (0, 0.02, -0.005), skin, head, scale=(0.9, 1.3, 0.9))
    k.ball('TurtleSkull', 0.03, (0, -0.01, 0.008), skin, head, scale=(1, 1.15, 0.95))
    for side, sx in (('L', 1), ('R', -1)):
        k.ball(f'TurtleEye{side}', 0.007, (sx * 0.017, -0.03, 0.02), dark, head)
        k.ball(f'TurtleEyeShine{side}', 0.0025, (sx * 0.015, -0.036, 0.024), shine, head)
    k.ball('TurtleSmile', 0.012, (0, -0.042, 0.0), k.flat('turtmouth', '#5D7F3A', 0.7), head, scale=(1.3, 0.4, 0.3))
    for nm, x, y in (('FL', 0.06, -0.05), ('FR', -0.06, -0.05), ('BL', 0.06, 0.055), ('BR', -0.06, 0.055)):
        leg = k.empty(f'TurtleLeg{nm}', (x, y, 0.03), root)
        k.ball(f'TurtleLegMesh{nm}', 0.02, (0, 0, -0.016), skin, leg, scale=(1.1, 1.3, 1.1))
    k.ball('TurtleTail', 0.01, (0, 0.105, 0.035), skin, root, scale=(0.8, 1.6, 0.8))
    k.export(c, 'char_turtle.glb')


def build(k):
    hamster(k); k.fresh_scene('BTLib_pets_fish'); goldfish(k); k.fresh_scene('BTLib_pets_turtle'); turtle(k)
    return []
