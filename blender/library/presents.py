# Present & tree kit (Dec 6 and every gift story).  Does NOT touch room.glb: these are separate props to drop in.
# prop_presents.glb: Present_S, Present_M, Present_L, Present_XL, Present_Flat (+ Present_M2 / Present_S2 in other papers).
#   Each root sits on the floor at its centre.  <name>LidPivot = hinge on the back top edge:
#   open with obj('<name>LidPivot').rotation.x = -rad(110) * open.  Wrapping-paper materials are named paper_* so a scene can swap them.
# prop_tree.glb: ChristmasTree (1.9 m) with ornaments, TreeStar, and TreeLight0..N bulbs in four materials
#   treelight_warm / _red / _green / _blue (animate emissiveIntensity in code for twinkle / lights-only night preset).
import math, random

PAPERS = {
    'paper_red':    lambda u, v: (0.85, 0.15, 0.2) if (int(u * 10) + int(v * 10)) % 2 else (0.92, 0.25, 0.28),
    'paper_teal':   lambda u, v: (0.97, 0.95, 0.88) if ((u * 12) % 1 - 0.5) ** 2 + ((v * 12) % 1 - 0.5) ** 2 < 0.06 else (0.12, 0.6, 0.6),
    'paper_gold':   lambda u, v: (0.95, 0.75, 0.25) if int((u + v) * 14) % 2 else (0.99, 0.88, 0.5),
    'paper_purple': lambda u, v: (1.0, 0.85, 0.3) if ((u * 8) % 1 - 0.5) ** 2 + ((v * 8) % 1 - 0.5) ** 2 < 0.04 else (0.45, 0.3, 0.75),
    'paper_green':  lambda u, v: (0.95, 0.95, 0.95) if int(u * 16) % 4 == 0 else (0.2, 0.6, 0.35),
}

def present(k, name, loc, size, paper, ribbon, rot=0.0):
    w, h, d = size
    pm = k.img_mat(paper, (64, 64), PAPERS[paper], rough=0.55)
    rm = k.flat('ribbon_' + ribbon, ribbon, 0.3)
    root = k.empty(name, k.P(*loc)); root.rotation_euler = (0, 0, rot)
    lid_h = min(0.06, h * 0.22)
    body_h = h - lid_h
    k.sbox(name + 'Body', (0, body_h / 2, 0), (w, body_h, d), pm, root, bevel=0.01, tile=0.35)
    k.sbox(name + 'Inside', (0, body_h - 0.004, 0), (w - 0.03, 0.006, d - 0.03), k.flat('giftinside', '#F6EBDD', 0.8), root, bevel=0)
    k.sbox(name + 'RibbonX', (0, body_h / 2, 0), (w + 0.006, body_h, 0.035), rm, root, bevel=0.003)
    k.sbox(name + 'RibbonZ', (0, body_h / 2, 0), (0.035, body_h, d + 0.006), rm, root, bevel=0.003)
    pv = k.empty(name + 'LidPivot', k.P(0, body_h, -d / 2 - 0.01), root)
    k.sbox(name + 'Lid', (0, lid_h / 2, d / 2 + 0.01), (w + 0.02, lid_h, d + 0.02), pm, pv, bevel=0.01, tile=0.35)
    k.sbox(name + 'LidRibbonX', (0, lid_h / 2, d / 2 + 0.01), (w + 0.026, lid_h + 0.004, 0.035), rm, pv, bevel=0.003)
    k.sbox(name + 'LidRibbonZ', (0, lid_h / 2, d / 2 + 0.01), (0.035, lid_h + 0.004, d + 0.026), rm, pv, bevel=0.003)
    s = min(w, d) * 0.22
    for j, a in enumerate((0.6, -0.6)):
        k.ball(f'{name}BowLoop{j}', s * 0.55, k.P(math.sin(a) * s * 0.6, lid_h + s * 0.35, d / 2 + 0.01), rm, pv, scale=(1.2, 0.55, 0.8))
    k.ball(name + 'BowKnot', s * 0.25, k.P(0, lid_h + s * 0.2, d / 2 + 0.01), rm, pv)
    return root

def tree(k, name='ChristmasTree', loc=(0, 0, 0), h=1.9):
    root = k.empty(name, k.P(*loc))
    rnd = random.Random(5)
    needle = k.paint('treeneedle', '#3E9A5C', tex='blanket', rough=0.9, nor=1.3)
    k.scyl(name + 'Stand', 0.22, 0.2, (0, 0.1, 0), k.flat('treestand', '#B23A48', 0.5), root, r2=0.18, segs=32)
    k.scyl(name + 'Skirt', 0.55, 0.02, (0, 0.01, 0), k.img_mat('treeskirt', (32, 32), lambda u, v: (0.95, 0.95, 0.93) if v > 0.85 else (0.75, 0.12, 0.18), rough=0.9), root, segs=48)
    k.scyl(name + 'Trunk', 0.06, 0.3, (0, 0.3, 0), k.pbr('treetrunk', 'wood'), root, segs=16)
    tiers = [(0.66, 0.5, 0.3), (0.58, 0.46, 0.52), (0.5, 0.42, 0.74), (0.42, 0.38, 0.95), (0.34, 0.34, 1.15), (0.26, 0.3, 1.34), (0.18, 0.26, 1.52), (0.1, 0.22, 1.68)]
    for i, (r, th, y) in enumerate(tiers):
        ob = k.cone(f'{name}Tier{i}', r, th, k.P(0, y, 0), needle, root, segs=16, bevel=0)
        for v in ob.data.vertices:   # scalloped branch tips: alternate long/short and droop
            rr = math.hypot(v.co.x, v.co.y)
            if rr > r * 0.5 and v.co.z < 0.01:
                a = math.atan2(v.co.y, v.co.x) + i * 0.4
                f = 1.0 + 0.12 * math.cos(a * 8) + rnd.uniform(-0.04, 0.04)
                v.co.x *= f; v.co.y *= f; v.co.z -= 0.05 * (1 + math.cos(a * 8)) * 0.5 + 0.02
        ob.data.update()
    cols = [('#D62839', 0.25, 0.3), ('#F2C14E', 0.2, 0.9), ('#3A86FF', 0.25, 0.4), ('#E5E5E5', 0.15, 1.0), ('#9B5DE5', 0.25, 0.3)]
    n = 0
    for i, (r, th, y) in enumerate(tiers):
        for j in range(7 - i):
            a = j / (7 - i) * 2 * math.pi + i * 0.7; t = 0.22 + 0.2 * rnd.random()
            rr, yy = r * (1 - t) * 0.95 + 0.02, y + th * t
            c, ro, me = cols[n % len(cols)]
            k.ball(f'{name}Ornament{n}', 0.04 if i < 3 else 0.032, k.P(rr * math.cos(a), yy - 0.03, rr * math.sin(a)), k.flat('ornament' + c, c, ro, me), root, segs=(16, 10))
            n += 1
    lights = [('treelight_warm', '#FFD27A'), ('treelight_red', '#FF5A5F'), ('treelight_green', '#7CFFB2'), ('treelight_blue', '#7FB8FF')]
    nl = 44
    for i in range(nl):
        t = i / nl; yy = 0.36 + t * 1.38; a = t * 2 * math.pi * 5.5
        r = 0.64 * (1 - (yy - 0.28) / 1.62) + 0.02
        mn, mc = lights[i % 4]
        k.ball(f'TreeLight{i}', 0.018, k.P(r * math.cos(a), yy, r * math.sin(a)), k.flat(mn, mc, 0.3, emit=5.0), root, segs=(10, 6))
    # star: extruded 5-point star, emissive gold
    bm = k.bmesh.new(); pts = []
    for i in range(10):
        rr = 0.12 if i % 2 == 0 else 0.05; a = math.pi / 2 + i * math.pi / 5
        pts.append((rr * math.cos(a), rr * math.sin(a)))
    front = [bm.verts.new((x, -0.02, z)) for x, z in pts]; back = [bm.verts.new((x, 0.02, z)) for x, z in pts]
    cf, cb = bm.verts.new((0, -0.035, 0)), bm.verts.new((0, 0.035, 0))
    for i in range(10):
        j = (i + 1) % 10
        bm.faces.new((cf, front[j], front[i])); bm.faces.new((cb, back[i], back[j])); bm.faces.new((front[i], front[j], back[j], back[i]))
    k.bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    k.finish('TreeStar', bm, k.flat('treestar', '#FFD447', 0.3, 0.6, emit=3.0), k.P(0, h + 0.05, 0), root, 0.006, uv=False)
    return root

def build(k):
    c = k.new_collection('presents')
    present(k, 'Present_S', (-0.9, 0, 0), (0.2, 0.18, 0.2), 'paper_red', '#F7F3E9', 0.2)
    present(k, 'Present_M', (-0.55, 0, 0), (0.32, 0.26, 0.3), 'paper_teal', '#E63946', -0.15)
    present(k, 'Present_L', (-0.05, 0, 0), (0.46, 0.38, 0.42), 'paper_gold', '#B5179E', 0.1)
    present(k, 'Present_XL', (0.6, 0, 0), (0.64, 0.62, 0.6), 'paper_purple', '#FFD23F', -0.05)
    present(k, 'Present_Flat', (-0.3, 0, 0.45), (0.42, 0.1, 0.3), 'paper_green', '#E63946', 0.3)
    present(k, 'Present_M2', (0.15, 0, 0.5), (0.3, 0.3, 0.3), 'paper_red', '#2EC4B6', 0.4)
    present(k, 'Present_S2', (0.55, 0, 0.55), (0.22, 0.14, 0.18), 'paper_teal', '#FFD23F', -0.3)
    t = k.new_collection('tree')
    tree(k)
    return [(c, 'prop_presents.glb'), (t, 'prop_tree.glb')]
