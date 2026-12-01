# Prop pack: small hand props, each its own root with the origin at the grip.  Like the toy grabber, the long axis
# runs along -y (down a hanging arm) where that matters, so char.hold('x', obj) with obj.position (0, -0.26, 0) works.
# prop_pack.glb roots:
#   Phone        PhoneScreen (material 'phonescreen', emissive) + PhoneScreenFace empty: attach a canvas texture there
#                (like the room clock) for a live screen.  Screen faces stage +z when the phone hangs in a hand.
#   Walkie       WalkieLED (material 'walkieled', blink in code), WalkieAntenna, WalkieSpeaker grille. (12-16 B)
#   PauseRemote  big PauseButton (material 'pausebutton') + RemoteLED. (12-17 B)
#   Mug          cocoa mug with handle; MugCocoa top + MugMarshmallow*. (12-13 A)
import math

def build(k):
    c = k.new_collection('props')
    # phone: 0.07 x 0.14 x 0.01, held upright in the hand
    ph = k.empty('Phone', (0, 0, 0))
    k.box('PhoneBody', (0.075, 0.012, 0.145), (0, 0, -0.06), k.flat('phonebody', '#2B2D42', 0.3, 0.4), ph, bevel=0.008)
    k.box('PhoneScreen', (0.066, 0.002, 0.13), (0, -0.0065, -0.06), k.flat('phonescreen', '#5AA9E6', 0.15, emit=1.8), ph, bevel=0)
    k.empty('PhoneScreenFace', (0, -0.008, -0.06), ph)
    k.box('PhoneCase', (0.08, 0.008, 0.15), (0, 0.006, -0.06), k.flat('phonecase', '#FF6B9A', 0.5), ph, bevel=0.01)
    k.cyl('PhoneCamera', 0.008, 0.004, (0.022, 0.011, -0.005), k.flat('dark', '#23232B', 0.5), ph, rot=(math.pi / 2, 0, 0), segs=16, bevel=0)
    ph.location = (-0.6, 0, 0.2)
    # walkie-talkie
    wk = k.empty('Walkie', (0, 0, 0))
    yel = k.flat('walkie_body', '#FFC93C', 0.4)
    k.box('WalkieBody', (0.07, 0.04, 0.16), (0, 0, -0.07), yel, wk, bevel=0.012)
    k.box('WalkieGrip', (0.074, 0.044, 0.05), (0, 0, -0.13), k.flat('walkie_grip', '#2B2D42', 0.6), wk, bevel=0.01)
    k.box('WalkieSpeaker', (0.05, 0.004, 0.05), (0, -0.021, -0.05), k.img_mat('grille', (16, 16), lambda u, v: (0.1, 0.1, 0.12) if (int(u * 8) + int(v * 8)) % 2 else (0.25, 0.25, 0.28), rough=0.6), wk, bevel=0)
    k.cyl('WalkieAntenna', 0.007, 0.12, (0.022, 0, 0.07), k.flat('dark', '#23232B', 0.5), wk, segs=12)
    k.ball('WalkieAntennaTip', 0.011, (0.022, 0, 0.13), k.flat('walkie_tip', '#E63946', 0.4), wk)
    k.ball('WalkieLED', 0.007, (-0.022, -0.02, 0.005), k.flat('walkieled', '#5CFF7A', 0.3, emit=4.0), wk)
    k.box('WalkiePTT', (0.008, 0.03, 0.04), (0.038, 0, -0.06), k.flat('walkie_tip', '#E63946'), wk, bevel=0.004)
    wk.location = (-0.3, 0, 0.2)
    # pause remote (chunky, readable button)
    rm = k.empty('PauseRemote', (0, 0, 0))
    k.box('RemoteBody', (0.055, 0.025, 0.19), (0, 0, -0.08), k.flat('remote', '#3A3F4B', 0.4), rm, bevel=0.012)
    pb = k.cyl('PauseButton', 0.019, 0.01, (0, -0.016, -0.04), k.flat('pausebutton', '#FFD23F', 0.35, emit=0.4), rm, rot=(math.pi / 2, 0, 0), segs=32, bevel=0.003)
    for sx in (-1, 1): k.box(f'PauseBar{sx}', (0.006, 0.004, 0.018), (sx * 0.0055, -0.022, -0.04), k.flat('dark', '#23232B'), rm, bevel=0)
    for j in range(6):
        k.cyl(f'RemoteBtn{j}', 0.007, 0.006, (-0.014 + (j % 3) * 0.014, -0.014, -0.09 - (j // 3) * 0.02), k.flat('remotebtn', '#C9CED6', 0.4), rm, rot=(math.pi / 2, 0, 0), segs=12, bevel=0)
    k.ball('RemoteLED', 0.005, (0, -0.012, 0.012), k.flat('remoteled', '#FF3B3B', 0.3, emit=3.0), rm)
    rm.location = (0.0, 0, 0.2)
    # mug of cocoa (origin at the bottom centre; set it on tables)
    mg = k.empty('Mug', (0, 0, 0))
    k.cyl('MugBody', 0.045, 0.1, (0, 0, 0.05), k.flat('mug_body', '#E63946', 0.3), mg, segs=32, bevel=0.006)
    k.cyl('MugCocoa', 0.04, 0.005, (0, 0, 0.09), k.flat('cocoa', '#6B3E26', 0.2), mg, segs=32, bevel=0)
    bm = k.bmesh.new(); k.bmesh.ops.create_circle(bm, segments=6, radius=0.008)
    import bmesh as _b
    tor = k.bpy.data.meshes.new('MugHandleMesh')
    bm2 = k.bmesh.new()
    seg, ring, R, r = 20, 8, 0.028, 0.008
    verts = []
    for i in range(seg + 1):
        a = -math.pi / 2 + math.pi * i / seg
        row = []
        for j in range(ring):
            b = 2 * math.pi * j / ring
            x = (R + r * math.cos(b)) * math.cos(a); z = (R + r * math.cos(b)) * math.sin(a); y = r * math.sin(b)
            row.append(bm2.verts.new((x, y, z)))
        verts.append(row)
    for i in range(seg):
        for j in range(ring):
            bm2.faces.new((verts[i][j], verts[i + 1][j], verts[i + 1][(j + 1) % ring], verts[i][(j + 1) % ring]))
    k.bmesh.ops.recalc_face_normals(bm2, faces=bm2.faces)
    k.finish('MugHandle', bm2, k.flat('mug_body', '#E63946'), (0.042, 0, 0.05), mg, 0, uv=False)
    for j, (x, y) in enumerate([(-0.012, 0.01), (0.014, -0.008), (0.0, 0.016)]):
        k.box(f'MugMarshmallow{j}', (0.016, 0.016, 0.014), (x, y, 0.095), k.flat('marshmallow', '#FFF8EE', 0.6), mg, bevel=0.004, rot=(0, 0, j))
    mg.location = (0.3, 0, 0.0)
    return [(c, 'prop_pack.glb')]
