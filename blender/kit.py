# Shared helpers for the Bloxcity set & prop library (blender/library/*.py).
# Same look as build_assets.py: flat + Poly Haven PBR materials, bevelled boxes, weighted normals.
# Coordinates are authored in STAGE space (Three.js): x right, y up, z toward camera.  Origins at floor level.
#
# Runs either headless (blender -b --python blender/build_library.py -- door kitchen)
# or inside an open Blender through exec(); see build_library.py.
import bpy, bmesh, math, os, random
from mathutils import Vector, noise

ROOT = os.environ.get('BT_ROOT') or os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
TEX = os.path.join(ROOT, 'assets_src', 'textures')
OUT = os.environ.get('BT_OUT') or os.path.join(ROOT, 'web', 'public', 'models', 'lib')

# v1 toy-character scale (char_*.glb at scale 1): Bean 0.86 m, Dottie 0.96 m, Mom 1.42 m.
# Furniture is ~0.85 x real size so props sit at kid height; doors stay 2.02 m like room.glb.
DOOR_W, DOOR_H = 0.95, 2.02
WALL_H = 2.7

def P(x, y, z): return Vector((x, -z, y))          # stage -> blender position
def S(w, h, d): return (w, d, h)                   # stage -> blender size

# ---------------------------------------------------------------- scene
def fresh_scene(name='BTLib'):
    """A clean scene. Headless: factory-empty file. Inside an open Blender: a scene of our own, so the open file is untouched."""
    if bpy.app.background:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        _mats.clear(); random.seed(7)
        return bpy.context.scene
    old = bpy.data.scenes.get(name)
    if old:
        for o in list(old.collection.all_objects): bpy.data.objects.remove(o, do_unlink=True)
        for c in list(old.collection.children_recursive): bpy.data.collections.remove(c)
        sc = old
    else:
        sc = bpy.data.scenes.new(name)
    if not bpy.app.background and bpy.context.window: bpy.context.window.scene = sc
    _mats.clear()
    random.seed(7)
    return sc

def scene(): return bpy.context.window.scene if (not bpy.app.background and bpy.context.window) else bpy.context.scene

# ---------------------------------------------------------------- materials
_mats = {}
def _lin(hexcol): return [pow(int(hexcol[i:i + 2], 16) / 255, 2.2) for i in (1, 3, 5)] + [1]

def flat(name, hexcol, rough=0.6, metal=0.0, emit=0.0):
    if name in _mats: return _mats[name]
    m = bpy.data.materials.new(name); m.name = name; m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']; c = _lin(hexcol)
    b.inputs['Base Color'].default_value = c
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if emit > 0:
        b.inputs['Emission Color'].default_value = c
        b.inputs['Emission Strength'].default_value = emit
    _mats[name] = m
    return m

def pbr(name, tex, tint=None):
    """Poly Haven maps from assets_src/textures (base colour, GL normal, roughness). Falls back to flat if missing."""
    if name in _mats: return _mats[name]
    if not os.path.exists(os.path.join(TEX, f'{tex}_diff.jpg')):
        return flat(name, tint or '#B9A48A', 0.7)
    m = bpy.data.materials.new(name); m.name = name; m.use_nodes = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    def img(suffix, cs):
        n = nt.nodes.new('ShaderNodeTexImage')
        n.image = bpy.data.images.load(os.path.join(TEX, f'{tex}_{suffix}.jpg'), check_existing=True)
        n.image.colorspace_settings.name = cs
        return n
    d = img('diff', 'sRGB')
    if tint:   # multiply the texture by a tint (glTF exports this as baseColorFactor)
        mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs['Factor'].default_value = 1.0
        nt.links.new(d.outputs['Color'], mix.inputs[6]); mix.inputs[7].default_value = _lin(tint)
        nt.links.new(mix.outputs[2], b.inputs['Base Color'])
    else:
        nt.links.new(d.outputs['Color'], b.inputs['Base Color'])
    r = img('rough', 'Non-Color'); nt.links.new(r.outputs['Color'], b.inputs['Roughness'])
    n = img('nor', 'Non-Color'); nm = nt.nodes.new('ShaderNodeNormalMap')
    nt.links.new(n.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], b.inputs['Normal'])
    _mats[name] = m
    return m

# ---------------------------------------------------------------- mesh helpers
BEVEL_SEGS = 3     # big sets (the town) drop this to 1 to keep the vertex count down
col = None
def new_collection(name):
    global col
    col = bpy.data.collections.new(name); scene().collection.children.link(col)
    return col

def box_uv(bm, tile):
    uv = bm.loops.layers.uv.verify()
    for f in bm.faces:
        n = f.normal; ax = max(range(3), key=lambda i: abs(n[i]))
        a, b = [(1, 2), (0, 2), (0, 1)][ax]
        for l in f.loops:
            l[uv].uv = (l.vert.co[a] / tile + 0.37, l.vert.co[b] / tile + 0.21)

def finish(name, bm, mat, loc, parent, bevel, tile=1.0, rot=None, uv=True, bevel_angle=30, smooth=True):
    bm.normal_update()
    if uv: box_uv(bm, tile)
    me = bpy.data.meshes.new(name + 'Mesh'); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); col.objects.link(ob)
    ob.location = loc
    if rot: ob.rotation_euler = rot
    for m in (mat if isinstance(mat, (list, tuple)) else [mat]): me.materials.append(m)
    for p in me.polygons: p.use_smooth = smooth
    if bevel > 0:
        md = ob.modifiers.new('bevel', 'BEVEL'); md.width = bevel; md.segments = BEVEL_SEGS
        md.limit_method = 'ANGLE'; md.angle_limit = math.radians(bevel_angle)
    wn = ob.modifiers.new('wn', 'WEIGHTED_NORMAL'); wn.keep_sharp = False; wn.weight = 100
    if parent: ob.parent = parent
    return ob

def box(name, size, loc, mat, parent=None, bevel=0.015, tile=1.0, rot=None):
    """size/loc in BLENDER space (use sbox for stage space)."""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts: v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    return finish(name, bm, mat, loc, parent, min(bevel, min(size) * 0.45), tile, rot)

def sbox(name, c, s, mat, parent=None, bevel=0.015, tile=1.0, rot=None):
    """Box with centre c and size s in STAGE space (relative to parent if given)."""
    return box(name, S(*s), P(*c), mat, parent, bevel, tile, rot)

def cyl(name, r, h, loc, mat, parent=None, bevel=0.01, segs=48, r2=None, tile=1.0, rot=None):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=segs, radius1=r, radius2=r if r2 is None else r2, depth=h)
    return finish(name, bm, mat, loc, parent, min(bevel, h * 0.45, r * 0.45), tile, rot)

def scyl(name, r, h, c, mat, parent=None, **kw):
    """Upright cylinder (stage y axis) centred at stage point c."""
    return cyl(name, r, h, P(*c), mat, parent, **kw)

def ball(name, r, loc, mat, parent=None, scale=(1, 1, 1), jitter=0.0, tile=1.0, segs=(32, 20)):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=segs[0], v_segments=segs[1], radius=r, calc_uvs=True)
    for v in bm.verts:
        if jitter: v.co += v.co.normalized() * noise.noise(v.co * 5.0) * jitter
        v.co = Vector((v.co.x * scale[0], v.co.y * scale[1], v.co.z * scale[2]))
    if tile != 1.0:
        uv = bm.loops.layers.uv.verify()
        for f in bm.faces:
            for l in f.loops: l[uv].uv = l[uv].uv * (1.0 / tile)
    return finish(name, bm, mat, loc, parent, 0, uv=False)

def plane(name, w, h, loc, mat, parent=None, rot=None):
    bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=0.5)
    for v in bm.verts: v.co = Vector((v.co.x * w, v.co.y * h, 0))
    return finish(name, bm, mat, loc, parent, 0, rot=rot, smooth=False)

def empty(name, loc=(0, 0, 0), parent=None):
    ob = bpy.data.objects.new(name, None); col.objects.link(ob); ob.location = loc
    ob.empty_display_size = 0.05
    if parent: ob.parent = parent
    return ob

def export(collection, filename, out=None):
    out = out or OUT; os.makedirs(out, exist_ok=True)
    sc = next(s for s in bpy.data.scenes if collection.name in s.collection.children)
    vl = sc.view_layers[0]
    for o in bpy.data.objects:
        try: o.select_set(False, view_layer=vl)
        except RuntimeError: pass
    for o in collection.all_objects: o.select_set(True, view_layer=vl)
    path = os.path.join(out, filename)
    kw = {} if sc == bpy.context.scene else dict(scene=sc, view_layer=vl)
    with bpy.context.temp_override(**kw):
        bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True,
                                  export_apply=True, export_yup=True, export_extras=True,
                                  export_image_format='JPEG', export_jpeg_quality=88, export_animations=False)
    for o in collection.all_objects: o.select_set(False, view_layer=vl)
    return path

# ---------------------------------------------------------------- shared building blocks
TRIM = '#EFE6D8'
def door_unit(prefix, loc, rot_y=0.0, color='#7FB7BE', w=DOOR_W, h=DOOR_H, stub=True, glow=None, wall_t=0.2, knob_side=1, glow_emit=2.5):
    """Standard hinged door: <prefix>Frame*, <prefix>Pivot (hinge empty; rotate stage-y to open, -105 deg = open inward
    toward the camera), <prefix> (panel), <prefix>Knob, and <prefix>Stub: a dark box behind the opening so an open
    door shows a shadowy space instead of the void.  glow='#FFE2B0' makes the stub a lit room instead.
    Root empty <prefix>Root sits on the floor at the centre of the opening, facing stage +z (into the room)."""
    root = empty(prefix + 'Root', P(*loc)); root.rotation_euler = (0, 0, rot_y)
    trim = flat('trim', TRIM, 0.5)
    for nm, c, s in [('T', (0, h + 0.05, 0.0), (w + 0.2, 0.1, 0.07)), ('L', (-w / 2 - 0.05, h / 2, 0.0), (0.1, h, 0.07)),
                     ('R', (w / 2 + 0.05, h / 2, 0.0), (0.1, h, 0.07))]:
        sbox(prefix + 'Frame' + nm, (c[0], c[1], c[2] + 0.02), s, trim, root, bevel=0.012)
    if stub:   # open-fronted dark box behind the opening (thin walls, so it reads as space, not a black panel)
        depth, t = 1.0, 0.02
        m = flat(prefix + 'stub', glow, 0.6, emit=glow_emit) if glow else flat('doorstub', '#2A2630', 0.95)
        zc = -wall_t / 2 - depth / 2
        sbox(prefix + 'StubBack', (0, h / 2, -wall_t / 2 - depth), (w + 0.6, h + 0.3, t), m, root, bevel=0)
        for sx in (-1, 1):
            sbox(f'{prefix}StubSide{"L" if sx < 0 else "R"}', (sx * (w / 2 + 0.3), h / 2, zc), (t, h + 0.3, depth), m, root, bevel=0)
        sbox(prefix + 'StubTop', (0, h + 0.15, zc), (w + 0.6, t, depth), m, root, bevel=0)
        sbox(prefix + 'StubFloor', (0, 0.0, zc), (w + 0.6, t, depth + wall_t), flat('doorstubfloor', '#3A332C', 0.9), root, bevel=0)
    hx = -knob_side * w / 2
    piv = empty(prefix + 'Pivot', P(hx, 0, 0.0), root)
    panel = flat(prefix.rstrip('_') + '_paint', color, 0.55)
    sbox(prefix + 'Panel', (knob_side * w / 2, h / 2, 0), (w, h, 0.05), panel, piv, bevel=0.012)
    # two raised panels so the door reads as a door in close-up
    for i, (py, ph) in enumerate([(h * 0.71, h * 0.36), (h * 0.27, h * 0.36)]):
        sbox(f'{prefix}Inset{i}', (knob_side * w / 2, py, 0.028), (w * 0.72, ph, 0.012), panel, piv, bevel=0.01)
    brass = flat('brass', '#C9A24B', 0.3, 1.0)
    for sz in (1, -1):
        ball(f'{prefix}Knob{"F" if sz > 0 else "B"}', 0.035, P(knob_side * (w - 0.1), 0.98, sz * 0.055), brass, piv)
    return root, piv

def paint(name, hexcol, tex='wall', rough=None, nor=1.0):
    """Flat paint colour + the texture's normal/roughness maps (keeps plaster/wood detail, any colour)."""
    if name in _mats: return _mats[name]
    if not os.path.exists(os.path.join(TEX, f'{tex}_nor.jpg')): return flat(name, hexcol, rough or 0.7)
    m = bpy.data.materials.new(name); m.name = name; m.use_nodes = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = _lin(hexcol)
    def img(suffix):
        n = nt.nodes.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(os.path.join(TEX, f'{tex}_{suffix}.jpg'), check_existing=True)
        n.image.colorspace_settings.name = 'Non-Color'; return n
    if rough is None: nt.links.new(img('rough').outputs['Color'], b.inputs['Roughness'])
    else: b.inputs['Roughness'].default_value = rough
    nm = nt.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = nor
    nt.links.new(img('nor').outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], b.inputs['Normal'])
    _mats[name] = m
    return m

def img_mat(name, size, fn, rough=0.5, emit=0.0, alpha=False):
    """Material from a generated image: fn(u, v) -> (r, g, b[, a]) in 0..1 sRGB.  size = (w, h) pixels."""
    if name in _mats: return _mats[name]
    w, h = size
    im = bpy.data.images.new(name + '_img', w, h, alpha=alpha)
    px = [0.0] * (w * h * 4)
    for y in range(h):
        for x in range(w):
            c = fn((x + 0.5) / w, (y + 0.5) / h); i = (y * w + x) * 4
            px[i:i + 4] = [c[0], c[1], c[2], c[3] if len(c) > 3 else 1.0]
    im.pixels = px; im.file_format = 'PNG' if alpha else 'JPEG'; im.pack()
    m = bpy.data.materials.new(name); m.name = name; m.use_nodes = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    n = nt.nodes.new('ShaderNodeTexImage'); n.image = im; n.interpolation = 'Closest' if max(w, h) <= 64 else 'Linear'
    nt.links.new(n.outputs['Color'], b.inputs['Base Color']); b.inputs['Roughness'].default_value = rough
    if alpha: nt.links.new(n.outputs['Alpha'], b.inputs['Alpha']); m.blend_method = 'BLEND' if hasattr(m, 'blend_method') else None
    if emit > 0: nt.links.new(n.outputs['Color'], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = emit
    _mats[name] = m
    return m

def glass(name='glass', hexcol='#DDF3FF', alpha=0.28):
    if name in _mats: return _mats[name]
    m = bpy.data.materials.new(name); m.name = name; m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = _lin(hexcol)
    b.inputs['Roughness'].default_value = 0.05; b.inputs['Alpha'].default_value = alpha
    try: m.surface_render_method = 'BLENDED'
    except Exception: pass
    _mats[name] = m
    return m

def wall_run(name, axis, fixed, a0, a1, h, t, mat, openings=(), tile=2.0):
    """A straight wall from a0 to a1 along stage x (axis='x', at z=fixed) or z (axis='z', at x=fixed).
    openings: (centre, width, bottom, top).  Pieces are named <name>_<i> and start with 'Wall_' so the stage
    treats them as walls (no shadow casting, lint skip)."""
    ops = sorted(openings); cur = a0; i = 0
    def piece(c0, c1, y0, y1):
        nonlocal i
        if c1 - c0 < 0.005 or y1 - y0 < 0.005: return
        mid = (c0 + c1) / 2
        if axis == 'x': sbox(f'{name}_{i}', (mid, (y0 + y1) / 2, fixed), (c1 - c0, y1 - y0, t), mat, bevel=0, tile=tile)
        else:           sbox(f'{name}_{i}', (fixed, (y0 + y1) / 2, mid), (t, y1 - y0, c1 - c0), mat, bevel=0, tile=tile)
        i += 1
    for c, w, y0, y1 in ops:
        piece(cur, c - w / 2, 0, h); piece(c - w / 2, c + w / 2, y1, h); piece(c - w / 2, c + w / 2, 0, y0); cur = c + w / 2
    piece(cur, a1, 0, h)

def room_shell(prefix, W, D, H, wall, floor, ceiling='#F3EEE6', trim=TRIM, back=(), left=(), right=(), front=(), t=0.2, skirting=True):
    """Box room centred on the origin: x in [-W/2, W/2], z in [-D/2, D/2], floor at y=0.  The camera lives inside.
    back/left/right/front: openings (centre, width, bottom, top) along that wall (x for back/front, z for left/right)."""
    sbox('Floor', (0, -0.05, 0), (W + 2 * t, 0.1, D + 2 * t), floor, bevel=0, tile=1.6)
    sbox('Ceiling', (0, H + 0.05, 0), (W + 2 * t, 0.1, D + 2 * t), flat(prefix + 'ceiling', ceiling, 0.8), bevel=0)
    wall_run('Wall_Back', 'x', -D / 2 - t / 2, -W / 2 - t, W / 2 + t, H, t, wall, back)
    wall_run('Wall_Front', 'x', D / 2 + t / 2, -W / 2 - t, W / 2 + t, H, t, wall, front)
    wall_run('Wall_Left', 'z', -W / 2 - t / 2, -D / 2, D / 2, H, t, wall, left)
    wall_run('Wall_Right', 'z', W / 2 + t / 2, -D / 2, D / 2, H, t, wall, right)
    if not skirting: return
    tm = flat('trim', trim, 0.5)
    def skirt(nm, axis, fixed, a0, a1, ops):
        cur, i = a0, 0
        for c, w, y0, y1 in sorted(ops) + [(a1 + 1, 0, 1, 1)]:
            e = min(c - w / 2, a1) if y0 < 0.13 else None
            if e is None: continue
            if e - cur > 0.01:
                mid = (cur + e) / 2
                if axis == 'x': sbox(f'Skirting_{nm}{i}', (mid, 0.06, fixed), (e - cur, 0.12, 0.03), tm, bevel=0.008)
                else: sbox(f'Skirting_{nm}{i}', (fixed, 0.06, mid), (0.03, 0.12, e - cur), tm, bevel=0.008)
                i += 1
            cur = c + w / 2
    skirt('Back', 'x', -D / 2 + 0.015, -W / 2, W / 2, back); skirt('Front', 'x', D / 2 - 0.015, -W / 2, W / 2, front)
    skirt('Left', 'z', -W / 2 + 0.015, -D / 2, D / 2, left); skirt('Right', 'z', W / 2 - 0.015, -D / 2, D / 2, right)

def window_unit(prefix, loc, rot_y=0.0, w=1.0, h=0.9, sill=1.05, sky='#22346E', moon=True, frame=TRIM):
    """Window set into a wall opening: night-sky pane (emissive, swap the material for day), frame, sill.
    Root on the wall plane at the opening centre bottom (floor level), facing +z."""
    root = empty(prefix + 'Root', P(*loc)); root.rotation_euler = (0, 0, rot_y)
    tm = flat('trim', frame, 0.5)
    sbox(prefix + 'Sky', (0, sill + h / 2, -0.12), (w + 0.1, h + 0.1, 0.02), flat('nightsky', sky, 0.2, emit=1.4), root, bevel=0)
    if moon:
        cyl(prefix + 'Moon', 0.09, 0.01, P(w * 0.22, sill + h * 0.72, -0.105), flat('moon', '#F4F1D0', 0.4, emit=7.0), root, rot=(math.pi / 2, 0, 0), bevel=0)
    for i in range(6):
        ball(f'{prefix}Star{i}', 0.01, P(-w * 0.4 + random.random() * w * 0.5, sill + 0.1 + random.random() * (h - 0.2), -0.105), flat('star', '#FFFFFF', 0.4, emit=6.0), root, segs=(8, 6))
    for nm, c, s in [('T', (0, sill + h + 0.04, 0.0), (w + 0.16, 0.08, 0.08)), ('B', (0, sill - 0.04, 0.03), (w + 0.24, 0.08, 0.16)),
                     ('L', (-w / 2 - 0.04, sill + h / 2, 0.0), (0.08, h + 0.16, 0.08)), ('R', (w / 2 + 0.04, sill + h / 2, 0.0), (0.08, h + 0.16, 0.08)),
                     ('V', (0, sill + h / 2, -0.05), (0.04, h, 0.04)), ('H', (0, sill + h / 2, -0.05), (w, 0.04, 0.04))]:
        sbox(prefix + 'Frame' + nm, c, s, tm, root, bevel=0.01)
    return root

# ---------------------------------------------------------------- characters
# Shared proportions (metres, before Root scale). Keep in sync with web/src/engine/rig.js
LEG = (0.115, 0.115, 0.30)      # w, d, h
TORSO = (0.27, 0.16, 0.30)
ARM = (0.095, 0.095, 0.29)
HEAD_R, HEAD_H = 0.145, 0.25

def v1_character(name, c, hair, extra=None):
    """Exact copy of the v1 'toy' rig from build_assets.py (Root > Torso > Head/arms/legs). extra(parts, mats) adds costume pieces."""
    new_collection(name)
    skin = flat(name + '_skin', c['skin'], 0.55)
    top = flat(name + '_top', c['top'], 0.75)
    pants = flat(name + '_pants', c['pants'], 0.8)
    shoe = flat(name + '_shoe', c['shoe'], 0.5)
    hairm = flat(name + '_hair', c['hair'], 0.65)
    acc = flat(name + '_accent', c['accent'], 0.6)
    hip = LEG[2]; sh = hip + TORSO[2]
    root = empty('Root', (0, 0, 0))
    torso = empty('Torso', (0, 0, hip + TORSO[2] / 2), root)
    box('TorsoMesh', TORSO, (0, 0, 0), top, torso, bevel=0.03)
    # hoodie pocket / stripe accent on the front (blender -y is front)
    box('TorsoAccent', (TORSO[0] * 0.62, 0.012, 0.07), (0, -TORSO[1] / 2 - 0.002, -0.06), acc, torso, bevel=0.005)
    # legs: pivot at the hip
    for side, sx in (('Left', 1), ('Right', -1)):       # stage-left of the character = +x
        leg = empty(side + 'Leg', (sx * (LEG[0] / 2 + 0.008), 0, -TORSO[2] / 2), torso)
        box(side + 'LegMesh', (LEG[0], LEG[1], LEG[2] - 0.07), (0, 0, -(LEG[2] - 0.07) / 2), pants, leg, bevel=0.022)
        box(side + 'Shoe', (LEG[0] + 0.012, LEG[1] + 0.045, 0.075), (0, -0.018, -LEG[2] + 0.0375), shoe, leg, bevel=0.025)
        arm = empty(side + 'Arm', (sx * (TORSO[0] / 2 + ARM[0] / 2 + 0.004), 0, TORSO[2] / 2 - 0.035), torso)
        box(side + 'ArmMesh', (ARM[0], ARM[1], ARM[2] - 0.075), (0, 0, 0.035 - (ARM[2] - 0.075) / 2), top, arm, bevel=0.022)
        box(side + 'Hand', (ARM[0] - 0.006, ARM[1] - 0.006, 0.08), (0, 0, 0.035 - ARM[2] + 0.04), skin, arm, bevel=0.025)
    # head: pivot at the neck
    head = empty('Head', (0, 0, TORSO[2] / 2 + 0.005), torso)
    cyl('HeadMesh', HEAD_R, HEAD_H, (0, 0, HEAD_H / 2), skin, head, bevel=0.035, segs=64)
    if hair: hair(head, hairm, acc)
    if extra:
        g = lambda n: next(o for o in col.objects if o.name == n)
        extra(dict(root=root, torso=torso, head=head, armL=g('LeftArm'), armR=g('RightArm'), legL=g('LeftLeg'), legR=g('RightLeg')),
              dict(skin=skin, top=top, pants=pants, shoe=shoe, hair=hairm, acc=acc))
    return root

def hair_bean(head, hm, acc):
    cyl('HairCap', HEAD_R + 0.008, 0.085, (0, 0, HEAD_H - 0.03), hm, head, bevel=0.03)
    cyl('HairBack', HEAD_R - 0.012, 0.15, (0, 0.052, HEAD_H - 0.11), hm, head, bevel=0.03)   # hugs the back of the head, hidden from the front
    for i, (x, y, s) in enumerate([(-0.07, -0.09, 0.07), (0.02, -0.11, 0.08), (0.09, -0.07, 0.06)]):
        box(f'Tuft{i}', (s, s, s), (x, y, HEAD_H + 0.01), hm, head, bevel=0.02, rot=(0.3, 0.2, 0.5 * i))

def hair_dottie(head, hm, acc):
    cyl('HairCap', HEAD_R + 0.008, 0.09, (0, 0, HEAD_H - 0.03), hm, head, bevel=0.03)
    cyl('HairBack', HEAD_R - 0.012, 0.2, (0, 0.052, HEAD_H - 0.13), hm, head, bevel=0.03)   # hugs the back of the head, hidden from the front
    box('Fringe', (0.22, 0.03, 0.05), (0, -HEAD_R + 0.012, HEAD_H - 0.045), hm, head, bevel=0.012)
    for sx in (-1, 1):
        ball(f'Pigtail{sx}', 0.062, (sx * (HEAD_R + 0.055), 0.01, HEAD_H - 0.07), hm, head, scale=(1, 1, 1.25))
        cyl(f'Band{sx}', 0.03, 0.03, (sx * (HEAD_R + 0.008), 0.01, HEAD_H - 0.06), acc, head, rot=(0, math.pi / 2, 0))

def hair_mom(head, hm, acc):
    cyl('HairCap', HEAD_R + 0.008, 0.09, (0, 0, HEAD_H - 0.03), hm, head, bevel=0.03)
    cyl('HairBack', HEAD_R - 0.012, 0.24, (0, 0.052, HEAD_H - 0.15), hm, head, bevel=0.03)   # hugs the back of the head, hidden from the front
    ball('Bun', 0.07, (0, 0.03, HEAD_H + 0.06), hm, head)
    box('Fringe', (0.2, 0.03, 0.04), (0.03, -HEAD_R + 0.012, HEAD_H - 0.04), hm, head, bevel=0.012, rot=(0, 0.25, 0))

CHARS = {
    'bean':   (dict(skin='#F7C59A', top='#FFC93C', pants='#3B5BA9', shoe='#F4F1EA', hair='#6B3F22', accent='#FF8A3C'), hair_bean),
    'dottie': (dict(skin='#F2B890', top='#FF7EB6', pants='#7A5CC9', shoe='#FFF3D6', hair='#3A2452', accent='#6FE3D0'), hair_dottie),
    'mom':    (dict(skin='#EDB48C', top='#3FA7A0', pants='#2E6F73', shoe='#F6D8E0', hair='#5A2E1C', accent='#F6E6B4'), hair_mom),
}

def arc_shell(name, r, h, loc, mat, parent=None, open_deg=140, thick=0.02, segs=40, front=(0, -1), cap=True, bevel=0.01):
    """Partial tube (blender z up) open toward `front` (default blender -y = character front) by open_deg degrees,
    with an optional top cap: a hood that frames the face without covering it."""
    bm = bmesh.new(); fa = math.atan2(front[1], front[0]); half = math.radians(open_deg) / 2
    a0, a1 = fa + half, fa + 2 * math.pi - half
    rings = []
    for rr in (r, r - thick):
        ring = []
        for i in range(segs + 1):
            a = a0 + (a1 - a0) * i / segs
            ring.append((bm.verts.new((rr * math.cos(a), rr * math.sin(a), 0)), bm.verts.new((rr * math.cos(a), rr * math.sin(a), h))))
        rings.append(ring)
    o, n = rings
    for i in range(segs):
        bm.faces.new((o[i][0], o[i + 1][0], o[i + 1][1], o[i][1]))
        bm.faces.new((n[i][1], n[i + 1][1], n[i + 1][0], n[i][0]))
        bm.faces.new((o[i][1], o[i + 1][1], n[i + 1][1], n[i][1]))
        bm.faces.new((n[i][0], n[i + 1][0], o[i + 1][0], o[i][0]))
    for e in (0, segs):
        bm.faces.new((o[e][0], o[e][1], n[e][1], n[e][0]) if e == 0 else (n[e][0], n[e][1], o[e][1], o[e][0]))
    if cap:
        c = bm.verts.new((0, 0, h + thick)); top = [bm.verts.new((r * math.cos(2 * math.pi * i / segs), r * math.sin(2 * math.pi * i / segs), h + thick)) for i in range(segs)]
        for i in range(segs): bm.faces.new((c, top[i], top[(i + 1) % segs]))
        bot = [bm.verts.new((v.co.x, v.co.y, h)) for v in top]
        for i in range(segs): bm.faces.new((top[i], bot[i], bot[(i + 1) % segs], top[(i + 1) % segs]))
        bm.faces.new(list(reversed(bot)))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return finish(name, bm, mat, loc, parent, bevel, tile=0.3)

def cone(name, r, h, loc, mat, parent=None, rot=None, segs=24, r2=0.0, bevel=0.004):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=segs, radius1=r, radius2=r2, depth=h)
    bmesh.ops.translate(bm, verts=bm.verts, vec=(0, 0, h / 2))
    return finish(name, bm, mat, loc, parent, bevel, rot=rot)

def gable(name, w, d, rise, loc, mat, parent=None, overhang=0.25, thick=0.12, tile=1.0):
    """Gable roof (ridge along stage x) as a solid: two sloped slabs.  loc = eave-level centre (stage)."""
    bm = bmesh.new()
    hw, hd = w / 2 + overhang, d / 2 + overhang
    # blender coords: x = stage x, y = -stage z, z = stage y
    pts = [(-hw, -hd, 0), (hw, -hd, 0), (hw, 0, rise), (-hw, 0, rise), (-hw, hd, 0), (hw, hd, 0)]
    top = [bm.verts.new(p) for p in pts]
    bot = [bm.verts.new((x, y, z - thick)) for x, y, z in pts]
    F = lambda *v: bm.faces.new(v)
    F(top[0], top[1], top[2], top[3]); F(top[3], top[2], top[5], top[4])
    F(bot[3], bot[2], bot[1], bot[0]); F(bot[4], bot[5], bot[2], bot[3])
    F(top[0], bot[0], bot[1], top[1]); F(top[4], top[5], bot[5], bot[4])
    F(top[0], top[3], bot[3], bot[0]); F(top[3], top[4], bot[4], bot[3])
    F(top[1], bot[1], bot[2], top[2]); F(top[2], bot[2], bot[5], top[5])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return finish(name, bm, mat, P(*loc), parent, 0.02, tile=tile)

def gable_wall(name, w, rise, loc, mat, parent=None, tile=2.0):
    """Triangular gable end (in the stage x/y plane, thin in z)."""
    bm = bmesh.new(); t = 0.1
    f = [bm.verts.new(p) for p in [(-w / 2, -t, 0), (w / 2, -t, 0), (0, -t, rise)]]
    b = [bm.verts.new(p) for p in [(-w / 2, t, 0), (w / 2, t, 0), (0, t, rise)]]
    bm.faces.new(f); bm.faces.new(list(reversed(b)))
    for i in range(3): j = (i + 1) % 3; bm.faces.new((f[i], b[i], b[j], f[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return finish(name, bm, mat, P(*loc), parent, 0, tile=tile)

def forest(name, items, mat, parent=None, segs=7):
    """Many low-poly cone trees merged into ONE mesh (cheap backdrop).  items: (x, z, height, radius) in stage space."""
    from mathutils import Matrix
    bm = bmesh.new()
    for x, z, h, r in items:
        for k_, (rr, hh, yy) in enumerate([(r, h * 0.55, h * 0.18), (r * 0.75, h * 0.5, h * 0.42), (r * 0.48, h * 0.42, h * 0.66)]):
            m = Matrix.Translation(P(x, yy + hh / 2, z))
            bmesh.ops.create_cone(bm, cap_ends=True, segments=segs, radius1=rr, radius2=0, depth=hh, matrix=m)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return finish(name, bm, mat, (0, 0, 0), parent, 0, uv=False, smooth=False)

# ---------------------------------------------------------------- big-set helpers (town)
def merge(name, objs, sharp=35):
    """Bake modifiers + transforms of many objects into ONE mesh (one draw call per material).  The originals are removed."""
    import numpy as np
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
    bm = bmesh.new(); mats = []
    for o in objs:
        if o.type != 'MESH': continue
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.transform(o.matrix_world)
        idx = []
        for m in me.materials:
            if m not in mats: mats.append(m)
            idx.append(mats.index(m))
        if idx and len(me.polygons):
            a = np.empty(len(me.polygons), dtype=np.int32); me.polygons.foreach_get('material_index', a)
            a = np.array(idx, dtype=np.int32)[np.clip(a, 0, len(idx) - 1)]; me.polygons.foreach_set('material_index', a)
        bm.from_mesh(me); bpy.data.meshes.remove(me)
    out = bpy.data.meshes.new(name + 'Mesh'); bm.to_mesh(out); bm.free()
    for m in mats: out.materials.append(m)
    cn = out.attributes.get('custom_normal')
    if cn: out.attributes.remove(cn)        # weighted-normal data goes bad on cone tips; angle-based sharp edges instead
    for p in out.polygons: p.use_smooth = True
    out.set_sharp_from_angle(angle=math.radians(sharp))
    ob = bpy.data.objects.new(name, out); col.objects.link(ob)
    for o in objs: bpy.data.objects.remove(o, do_unlink=True)
    return ob

def prism(name, w, d, rise, loc, mat, parent=None):
    """Solid triangular prism (attic under a gable roof): length w along stage x, base d along stage z, apex `rise` up.  loc = base centre (stage)."""
    bm = bmesh.new()
    a = [bm.verts.new(p) for p in [(-w / 2, -d / 2, 0), (-w / 2, d / 2, 0), (-w / 2, 0, rise)]]
    b = [bm.verts.new(p) for p in [(w / 2, -d / 2, 0), (w / 2, d / 2, 0), (w / 2, 0, rise)]]
    bm.faces.new(a); bm.faces.new(list(reversed(b)))
    for i in range(3): j = (i + 1) % 3; bm.faces.new((a[i], b[i], b[j], a[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return finish(name, bm, mat, P(*loc), parent, 0, smooth=False)

def text(name, body, size, loc, mat, parent=None, extrude=0.02, rot=(math.pi / 2, 0, 0)):
    """3D lettering (Blender's built-in font), centred on loc (BLENDER space).  Default rot faces stage +z."""
    cu = bpy.data.curves.new(name + 'Cu', 'FONT'); cu.body = body; cu.size = size; cu.extrude = extrude
    cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.resolution_u = 3
    tmp = bpy.data.objects.new(name + 'Tmp', cu); col.objects.link(tmp); bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(tmp.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(tmp, do_unlink=True); bpy.data.curves.remove(cu)
    ob = bpy.data.objects.new(name, me); col.objects.link(ob); me.materials.append(mat)
    ob.location = loc; ob.rotation_euler = rot
    if parent: ob.parent = parent
    return ob
