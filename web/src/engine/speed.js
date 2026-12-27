// Render speed 2 (lane 4, 27 Dec 2026): less work per frame for the Squint sets, aimed at the same picture.
// On by default for episodes made after 27 Dec 2026; every episode that existed then keeps the old path (OLD_EPISODES below), so delivered
// and booked videos render bit for bit as before. Switches:
//   shots.js   export const speed = false;        old path for this episode          export const speed = { shadows: false }  one part off
//   page URL   &speed=0 / &speed=1                force off / on (A/B without editing the episode; render-frames --speed 0|1); &speed=lens,floor = only those parts
// Parts (docs/upgrade/speed.md has the measurements):
//   lens     Squint's lens shows the room behind him from a second render of the whole scene (540x960). Only the patch of that picture the lens can
//            reach is drawn now (a scissor round the lens, with a margin), and nothing at all when the lens is out of view. Same pixels where they are used.
//   floor    The kitchen's mirror floor renders the mirrored room at half size. Only the part the visible floor reads is drawn, nothing when no floor is in view.
//   shadows  The contact-hardening soft-shadow filter (look.js) takes 26 shadow-map taps per light per pixel. It now takes every third tap first; when
//            all of them agree (deep shadow, or open light) that is the answer, otherwise it takes the rest exactly as before.
//   facing   No shadow lookups where a light cannot add anything: outside a spot's cone, and on surfaces turned away from the light. Same pixels.
//   reuse    The mirror floor already drew this frame's shadow maps (the floor and the prints cast none), so the main render uses them instead of drawing them again.
//   instances  An instanced mesh whose last copies are hidden by a zero-size matrix (squint_p2's 420 wrappers: 400 of them until the burst) is drawn
//            only up to its last visible copy, in the main picture and in every shadow map. A zero-size copy draws nothing, so the pixels are the same.
//   oneshadow  OPT-IN (export const speed = { oneshadow: true }): all shadow maps drawn once per frame for all renders. Visible change: the room seen
//            through the lens then has Squint's own shadow in it (PSNR down to 33 dB on lens close-ups), so it is not part of the default.
import * as THREE from 'three';

// every episode folder on main or any origin branch on 27 Dec 2026: these never get speed 2 unless they ask for it (export const speed = true)
export const OLD_EPISODES = new Set(('acttest arm_wrestling_test camdemo cardtest dec02 dec02b dec02c dec03 dec03b dec04 dec04b dec05b dec06 dec06b dec07 dec08 dec09 dec09b dec10 dec11 ' +
  'dec12 dec14 dec17 dec18 dec18b dec23 dec24 dec24b dec25 ep01 ep02 ep03 ep04 ep05 ep06 ep07 ep08 ep09 ep10 ep10_room hour kg onescene qseat seat sp01 ' +
  'sp02 sp03 sp04 squint_blink squint_cover squint_family squint_lift squint_look squint_look2 squint_p1 squint_p2 squint_p3 three upnoon vfxdemo').split(' '));
const PARTS = ['lens', 'floor', 'shadows', 'facing', 'reuse', 'instances', 'oneshadow'];

export function speedConfig(ep, episode, params) {
  const url = params.get('speed'), E = episode.speed;
  let on = url !== null ? url !== '0' : E !== undefined ? E !== false : !OLD_EPISODES.has(ep);
  const only = url && /[a-z]/.test(url) ? url.split(',') : null;          // &speed=lens,floor = only these parts (for checking one part at a time)
  const OPT_IN = ['oneshadow'];                                            // changes the picture a little (see shadowsOnce): only when asked for by name
  const parts = Object.fromEntries(PARTS.map(k => [k, on && (only ? only.includes(k) : OPT_IN.includes(k) ? typeof E === 'object' && E[k] === true : !(typeof E === 'object' && E[k] === false))]));
  return on ? parts : null;
}

// ---- scissor helpers: the smallest rectangle of a render target that covers a set of world points as `cam` sees them
const _v = new THREE.Vector4();
// clip a convex polygon (homogeneous clip coordinates) to the view volume; returns the NDC bounding box or null when nothing is left
function clipBox(pts) {
  const planes = [p => p.w + p.x, p => p.w - p.x, p => p.w + p.y, p => p.w - p.y, p => p.w + p.z];
  let poly = pts;
  for (const d of planes) {
    const out = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], da = d(a), db = d(b);
      if (da >= 0) out.push(a); if ((da >= 0) !== (db >= 0)) { const t = da / (da - db); out.push(a.clone().lerp(b, t)); } }
    poly = out; if (!poly.length) return null;
  }
  const box = [1, 1, -1, -1]; for (const p of poly) { const x = p.x / p.w, y = p.y / p.w; box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], y); }
  return box;
}
// convex hull is not needed: a box of the clipped faces of a convex solid is enough. faces = lists of world points (each a convex polygon)
export function screenRect(cam, faces, w, h, margin) {
  cam.updateMatrixWorld(); const VP = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  let box = null;
  for (const f of faces) { const b = clipBox(f.map(p => _v.set(p.x, p.y, p.z, 1).applyMatrix4(VP).clone())); if (!b) continue;
    box = box ? [Math.min(box[0], b[0]), Math.min(box[1], b[1]), Math.max(box[2], b[2]), Math.max(box[3], b[3])] : b; }
  if (!box) return null;
  const x0 = Math.max(0, Math.floor((box[0] * 0.5 + 0.5) * w) - margin), y0 = Math.max(0, Math.floor((box[1] * 0.5 + 0.5) * h) - margin);
  const x1 = Math.min(w, Math.ceil((box[2] * 0.5 + 0.5) * w) + margin), y1 = Math.min(h, Math.ceil((box[3] * 0.5 + 0.5) * h) + margin);
  return x1 > x0 && y1 > y0 ? [x0, y0, x1 - x0, y1 - y0] : null;
}
const boxFaces = (min, max, M) => {        // the 6 faces of an (oriented) box, in world space
  const c = (i, j, k) => new THREE.Vector3(i ? max.x : min.x, j ? max.y : min.y, k ? max.z : min.z).applyMatrix4(M);
  const P = [0, 1].flatMap(i => [0, 1].flatMap(j => [0, 1].map(k => c(i, j, k)))), q = (a, b, c2, d) => [P[a], P[b], P[c2], P[d]];
  return [q(0, 1, 3, 2), q(4, 5, 7, 6), q(0, 1, 5, 4), q(2, 3, 7, 6), q(0, 2, 6, 4), q(1, 3, 7, 5)];
};
// render `scene` into `rt` with only `rect` drawn (the rest cleared); rect null = nothing to draw (just cleared).
// keepShadows: this frame's shadow maps are already drawn (shadowsOnce / the mirror floor), use them as they are
export function scissorRender(r, rt, scene, cam, rect, keepShadows = false) {
  const old = r.getRenderTarget(), sm = r.shadowMap, au = sm.autoUpdate; rt.scissorTest = false; r.setRenderTarget(rt); r.setClearColor(0, 1); r.clear();
  if (rect) { rt.scissor.set(...rect); rt.scissorTest = true; r.setRenderTarget(rt); if (keepShadows) { sm.autoUpdate = false; sm.needsUpdate = false; } r.render(scene, cam); sm.autoUpdate = au; rt.scissorTest = false; }
  r.setRenderTarget(old);
}
// oneshadow: draw every shadow map once per frame, with the whole cast in it, before the first of the frame's renders (lens background, mirror floor,
// main picture) and let all of them use it. The only change in the picture: the room seen through Squint's lens now has Squint's own shadow in it
// (before, that render drew its own maps without him). Drawn through a camera that sees nothing, into a 1 px target. main.js clears the flag per frame.
export function shadowsOnce(stage) {
  if (stage._shadowsFresh || !stage.speed?.oneshadow) return; const r = stage.renderer, sm = r.shadowMap; if (!sm.enabled) return;
  const cam = stage._nullCam ??= new THREE.PerspectiveCamera(1, 1, 1e-4, 2e-4), rt = stage._nullRT ??= new THREE.WebGLRenderTarget(1, 1);
  cam.layers.mask = stage.camera.layers.mask; cam.position.set(0, -1e4, 0); cam.lookAt(0, -2e4, 0); cam.updateMatrixWorld();
  const old = r.getRenderTarget(), au = sm.autoUpdate; sm.autoUpdate = false; sm.needsUpdate = true; r.setRenderTarget(rt); r.render(stage.scene, cam); r.setRenderTarget(old); sm.autoUpdate = au;
  stage._shadowsFresh = true;
}

// ---- lens: the scaled lens disc the lens_back shader reads from (squint2.js: position.xy * (2.15 + 1.7 r^3), r <= 1, radius 0.186)
const LENS_REACH = 0.186 * 3.86;
export function lensRect(sq, cam) {
  const back = sq.back; if (!back) return undefined;
  let vis = true; back.traverseAncestors(a => { if (!a.visible) vis = false; }); if (!back.visible || !vis) return null;      // lens not drawn: its texture is not read
  back.updateWorldMatrix(true, false); const g = back.geometry; if (!g.boundingBox) g.computeBoundingBox();
  const own = screenRect(cam, boxFaces(g.boundingBox.min, g.boundingBox.max, back.matrixWorld), 1, 1, 0); if (!own) return null;      // the lens itself is off screen
  const min = new THREE.Vector3(-LENS_REACH, -LENS_REACH, g.boundingBox.min.z), max = new THREE.Vector3(LENS_REACH, LENS_REACH, g.boundingBox.max.z);
  return screenRect(cam, boxFaces(min, max, back.matrixWorld), sq.bg.width, sq.bg.height, 48);
}

// ---- mirror floor: the part of the mirrored picture the visible floor reads (blur up to ~18 texels + mip footprint, so a 48 texel margin)
export function floorRect(fl, mirrorCam) {
  const m = fl.mesh; if (!m.visible) return null; m.updateWorldMatrix(true, false);
  const b = new THREE.Box3().setFromObject(m), y = fl.y, P = [[b.min.x, b.min.z], [b.max.x, b.min.z], [b.max.x, b.max.z], [b.min.x, b.max.z]].map(([x, z]) => new THREE.Vector3(x, y, z));
  return screenRect(mirrorCam, [P], fl.rt.width, fl.rt.height, 48);
}

// ---- soft shadows: every third tap first, the rest only where those disagree. Patches the chunk look.js installed (and the episode's search count).
export function adaptiveShadows(THREEns) {
  const C = THREEns.ShaderChunk, src = C.shadowmap_pars_fragment; if (!src.includes('LK_TAPS') || src.includes('LK_FIRST')) return false;
  const a = 'float s = 0.0;\n        for (int i = 0; i < LK_TAPS; i++) {', b = 'shadow = s / float(LK_TAPS);';
  const i0 = src.indexOf(a), i1 = src.indexOf(b, i0); if (i0 < 0 || i1 < 0) { console.warn('speed: soft-shadow chunk not found, adaptive shadows off'); return false; }
  const sn = /for \(int i = 0; i < (\d+); i\+\+\) \{ float r = sqrt\(\(float\(i\) \+ 0\.5\) \/ \1\.0\)/.exec(src); if (!sn) { console.warn('speed: blocker search not found, adaptive shadows off'); return false; }
  const body = src.slice(i0 + a.length, i1);              // "float r = ...; s += texture2DCompare(...); }\n        "
  const out = `float s = 0.0, n0 = 0.0;
        #define LK_FIRST 1
        #define LK_SEARCH_N ${sn[1]}.0
        for (int i = 0; i < LK_TAPS; i += 3) { n0 += 1.0; ${body}
        if (!(s == 0.0 && lkCnt == LK_SEARCH_N)) { for (int i = 1; i < LK_TAPS; i++) { if (i % 3 == 0) continue; ${body} shadow = s / float(LK_TAPS); } else shadow = s / n0;`;
  C.shadowmap_pars_fragment = src.slice(0, i0) + out + src.slice(i1 + b.length);
  return true;
}

// ---- no shadow lookups for a light that cannot reach the pixel: outside a spot's cone (three already asked for that, but as a ?: that the software
// GPU evaluates on both sides) or on the side of a surface turned away from the light, where the light adds exactly nothing (irradiance = saturate(N.L) * colour).
// Clearcoat reads its own normal, so it counts too; toon materials can light the far side, so they keep the old code.
export function facingShadows(THREEns) {
  const C = THREEns.ShaderChunk, src = C.lights_fragment_begin; if (src.includes('LK_FACING')) return false;
  const re = /directLight\.color \*= \( directLight\.visible && receiveShadow \) \? (get(?:Point)?Shadow\([^;]*\)) : 1\.0;/g;
  const n = (src.match(re) || []).length; if (n !== 3) { console.warn('speed: lights chunk changed (' + n + ' shadow lines), facing shadows off'); return false; }
  C.lights_fragment_begin = `#if defined( USE_CLEARCOAT )
  #define LK_FACING ( dot( geometryNormal, directLight.direction ) > 0.0 || dot( geometryClearcoatNormal, directLight.direction ) > 0.0 )
#elif defined( TOON )
  #define LK_FACING true
#else
  #define LK_FACING ( dot( geometryNormal, directLight.direction ) > 0.0 )
#endif
` + src.replace(re, (m, call) => `if ( directLight.visible && receiveShadow && LK_FACING ) directLight.color *= ${call};`);
  return true;
}

// ---- instances: per frame, draw an InstancedMesh only up to its last copy that is not scaled to nothing (restored after the frame)
const degenerate = (a, o) => { for (const k of [0, 1, 2, 4, 5, 6, 8, 9, 10]) if (a[o + k] !== 0) return false; return true; };
export function trimInstances(stage) {
  if (!stage.speed?.instances) return null; const undo = [];
  stage.scene.traverse(o => { if (!o.isInstancedMesh || o.count < 16) return; const a = o.instanceMatrix.array; let n = o.count; while (n > 0 && degenerate(a, (n - 1) * 16)) n--;
    if (n < o.count) { undo.push([o, o.count, o.boundingSphere, o.boundingBox]); o.count = n; } });
  return () => { for (const [o, n, bs, bb] of undo) { o.count = n; o.boundingSphere = bs; o.boundingBox = bb; } };      // bounds: a sphere worked out from fewer copies must not stay
}

export function installSpeed(stage, cfg) {
  stage.speed = cfg; if (!cfg) return;
  let changed = false;
  if (cfg.shadows) changed = adaptiveShadows(THREE) || changed;
  if (cfg.facing) changed = facingShadows(THREE) || changed;
  if (changed) stage.scene.traverse(o => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; });
}
