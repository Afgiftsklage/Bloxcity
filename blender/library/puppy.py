# Waffles, the puppy of "Sister Stories: The Secret Puppy" (season 1, from 15 Dec 2026).
# char_puppy.glb   quadruped with the same naming scheme as the cat:
#   PuppyRoot > PuppyBody > PuppyHead (PuppyEarL/R: floppy, swing rotation.x / rotation.z;
#   PuppyEyeL/R: scale y to blink; PuppyTongue: scale to 0 to hide; PuppyJaw: rotation.x opens the mouth for a bark),
#   PuppyTail (pivot at the base: wag rotation.y, raise rotation.x), PuppyLegFL/FR/BL/BR (hip pivots, swing rotation.x).
#   PuppyCollar (red collar + gold tag, its own group so it can be hidden: ep 9/10 the cat steals it).
# Real size: about 0.24 m at the shoulder, a little smaller than the cat (0.3 m), big head and paws (puppy proportions).
# Same materials and fur texture family as the cat so the two read as one world.
import math


def build(k):
    c = k.new_collection('puppy')
    fur = k.paint('pupfur', '#E8B26A', tex='blanket', rough=1.0, nor=0.9)       # golden waffle colour
    cream = k.paint('pupcream', '#FFF3E0', tex='blanket', rough=1.0, nor=0.9)
    earfur = k.paint('pupear', '#B9783A', tex='blanket', rough=1.0, nor=0.9)
    dark = k.flat('dark', '#1A1A1A', 0.3)
    shine = k.flat('eyeshine', '#FFFFFF', 0.2, emit=0.6)
    pink = k.flat('puptongue', '#F07C8C', 0.35)
    nose = k.flat('pupnose', '#2A1F1C', 0.25)

    root = k.empty('PuppyRoot', (0, 0, 0))
    body = k.empty('PuppyBody', (0, 0, 0.17), root)
    k.ball('PuppyTorso', 0.105, (0, 0, 0), fur, body, scale=(0.85, 1.35, 0.85))
    k.ball('PuppyBelly', 0.075, (0, -0.02, -0.035), cream, body, scale=(0.85, 1.25, 0.7))
    k.ball('PuppyChest', 0.07, (0, -0.1, -0.005), cream, body, scale=(0.9, 0.6, 1.0))
    k.ball('PuppySpot', 0.045, (0.045, 0.04, 0.07), earfur, body, scale=(1.0, 1.3, 0.45))

    # head: big and round, set forward and up (puppy proportions)
    head = k.empty('PuppyHead', (0, -0.16, 0.1), body)
    k.ball('PuppySkull', 0.098, (0, 0, 0), fur, head, scale=(1.05, 0.95, 0.95))
    k.ball('PuppyBlaze', 0.05, (0, -0.07, 0.02), cream, head, scale=(0.55, 0.5, 1.2))
    k.ball('PuppyMuzzle', 0.05, (0, -0.085, -0.03), cream, head, scale=(1.15, 0.9, 0.75))
    k.ball('PuppyNose', 0.02, (0, -0.13, -0.012), nose, head, scale=(1.3, 0.9, 0.9))
    jaw = k.empty('PuppyJaw', (0, -0.06, -0.055), head)
    k.ball('PuppyChin', 0.035, (0, -0.035, -0.005), cream, jaw, scale=(1.1, 1.0, 0.55))
    tongue = k.empty('PuppyTongue', (0, -0.075, -0.012), jaw)
    k.ball('PuppyTongueMesh', 0.02, (0, -0.005, -0.012), pink, tongue, scale=(0.9, 0.6, 1.4))
    for side, sx in (('L', 1), ('R', -1)):
        eye = k.empty(f'PuppyEye{side}', (sx * 0.042, -0.082, 0.025), head)
        k.ball(f'PuppyEyeBall{side}', 0.024, (0, 0, 0), dark, eye, scale=(1, 0.55, 1.15))
        k.ball(f'PuppyEyeShine{side}', 0.008, (sx * -0.006, -0.012, 0.01), shine, eye)
        ear = k.empty(f'PuppyEar{side}', (sx * 0.085, 0.0, 0.05), head)
        k.ball(f'PuppyEarMesh{side}', 0.045, (sx * 0.02, 0.0, -0.06), earfur, ear, scale=(0.4, 0.9, 1.5))

    # collar with a gold bone tag (story prop)
    collar = k.empty('PuppyCollar', (0, -0.12, 0.06), body)
    k.cyl('PuppyCollarBand', 0.072, 0.025, (0, 0, 0), k.flat('pupcollar', '#D62839', 0.5), collar, segs=32, rot=(math.pi / 2 - 0.5, 0, 0), bevel=0.006)
    k.cyl('PuppyTag', 0.018, 0.006, (0, -0.06, -0.05), k.flat('gold', '#E9B949', 0.25, 1.0), collar, segs=20, rot=(math.pi / 2, 0, 0), bevel=0.002)

    # legs: short with big paws
    for nm, x, y in (('FL', 0.055, -0.085), ('FR', -0.055, -0.085), ('BL', 0.055, 0.085), ('BR', -0.055, 0.085)):
        leg = k.empty(f'PuppyLeg{nm}', (x, y, -0.03), body)
        k.cyl(f'PuppyLegMesh{nm}', 0.03, 0.12, (0, 0, -0.065), fur, leg, segs=16)
        k.ball(f'PuppyPaw{nm}', 0.038, (0, -0.012, -0.128), cream, leg, scale=(1, 1.25, 0.6))

    # tail: short, curled up, wags
    tail = k.empty('PuppyTail', (0, 0.135, 0.04), body)
    for j in range(6):   # short stubby tail, angled up and back, overlapping balls so it reads as one piece
        k.ball(f'PuppyTailSeg{j}', 0.026 - j * 0.0022, (0, 0.012 + j * 0.016, 0.006 + j * 0.011), fur if j < 5 else cream, tail)

    k.export(c, 'char_puppy.glb')
    return []
