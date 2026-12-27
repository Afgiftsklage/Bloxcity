// Deterministic frame renderer: window.BT.renderFrame(n) poses everything for frame n and draws it.
import * as THREE from 'three';
import { fastPost, fixedNoise } from './engine/fastpost.js';
import { installSpeed, speedConfig, trimInstances } from './engine/speed.js';
import { Stage } from './engine/stage.js';
import { resolveShot, applyShot, applyFraming } from './engine/camera.js';
import { makeWhen } from './engine/when.js';
import { compileTracks } from './engine/tracks.js';
import { compileCamera } from './engine/cam.js';
import { createActing } from './engine/acting.js';
import { makeEffects } from './engine/fx.js';
import { makeVfx } from './engine/vfx.js';
import { QUALITY as Q, WIDE } from './quality.js';

const params = new URLSearchParams(location.search), ep = params.get('ep') || 'ep01';
const shotMods = import.meta.glob('../../episodes/*/shots.js'), tlMods = import.meta.glob('../../episodes/*/timeline.json');
const episode = await shotMods[`../../episodes/${ep}/shots.js`]();
const timeline = (await tlMods[`../../episodes/${ep}/timeline.json`]()).default;
const canvas = document.getElementById('c');
const stage = await new Stage().init(canvas, episode.characters, { look: episode.look, ...episode.set });
if (episode.props) {                               // extra library GLBs (props/creatures that are not v1 rigs): stage.lib[name] = scene
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js'), gl = new GLTFLoader(); stage.lib = {};
  for (const p of episode.props) { const g = (await gl.loadAsync('/models/' + p.file)).scene; g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); stage.lib[p.name] = g; stage.scene.add(g); }
}
stage.THREE = THREE; if (!params.has('oldnoise')) fixedNoise(stage);
if (!params.has('nofast')) fastPost(stage);          // same picture, fewer redundant passes (engine/fastpost.js)
if (episode.locations) { const { initLocations } = await import('./locations.js'); await initLocations(stage, episode, THREE, Q); }   // several sets in one episode (locations.js)
episode.setup?.(stage); await stage.townLook?.ready;
installSpeed(stage, speedConfig(ep, episode, params));      // render speed 2 (engine/speed.js): new episodes only, `export const speed = false` / &speed=0 = off
const beatDefs = Object.fromEntries(episode.beats.map(b => [b.id, b])), beatTimes = Object.fromEntries(timeline.beats.map(b => [b.id, b]));
const fps = timeline.fps, V = THREE.Vector3;
// One-scene episodes (Mads 2026-12-10): `export const scene = { tracks, camera }` in shots.js. Every character runs on its own track on the
// video's clock (several move at once, walks run across line changes) and the camera makes eased moves in long takes instead of cutting.
const when = makeWhen(timeline), SC = episode.scene;
const headYs = Object.fromEntries(Object.entries(stage.chars).map(([n, c]) => [n, { ...episode.characters[n], headY: episode.characters[n]?.headY ?? c.reset().headPos(new V()).y }]));
Object.assign(headYs, episode.trackOnly ?? {});     // tracks for non-rig actors (sp02: Waffles, Duchess): { name: { scale, headY } }; shots.js poses them from stage.tracks
const TRACKS = SC?.tracks ? compileTracks(SC.tracks, when, headYs) : null;
stage.tracks = TRACKS;
const CAM = SC?.camera ? compileCamera(SC.camera, when, TRACKS, { duration: timeline.duration }) : null;
let EFFECTS = await makeEffects(stage, episode, timeline, { wide: WIDE });      // `export const fx = [...]` / a beat's `fx: [...]` in shots.js (engine/fx-list.mjs); null = none
for (const w of TRACKS?.warnings ?? []) console.warn('track:', w);
const VFX = makeVfx(stage, episode, timeline, { params, wide: WIDE });      // film finish on for new episodes; motion blur, impact frames, hit-stop only when the episode or the URL asks (engine/vfx.js)

function runAct(t) {
  stage.reset();
  const bt = timeline.beats.find(b => t < b.end) || timeline.beats.at(-1), def = beatDefs[bt.id] || {};
  if (stage.setLocation) stage.setLocation(def.loc ?? episode.defaultLoc ?? Object.keys(stage.locs)[0]);
  TRACKS?.apply(stage, t);                          // one-scene episodes: everyone's track first, then base/act add on top
  const tl = t - bt.start, dur = bt.end - bt.start, f = Math.min(timeline.frames - 1, Math.max(0, Math.round(t * fps)));
  const level = n => timeline.mouth[n]?.[f] ?? 0;
  const ctx = { id: bt.id, t: tl, u: tl / dur, dur, T: t, tm: when, vt: tl - (bt.vo ?? 0), vdur: bt.vdur ?? dur, level,
    w: (word, nth = 0) => { const ws = (bt.words || []).filter(x => x.text.toLowerCase().replace(/[^a-z0-9]/g, '') === word.toLowerCase()); return ws[nth] ? ws[nth].start : 0; } };
  episode.base?.(stage, ctx); def.act?.(stage, ctx);
  for (const [n, c] of Object.entries(stage.chars)) if (c.group.visible) c.finish(t, level(n), !ACT.enabled);
  return { bt, def };
}
const ACT = createActing({ stage, timeline, episode, tracks: TRACKS });      // springs, life, gaze, speech, reactions, planted feet (engine/acting.js); `export const acting = false` = the old look
// Natural motion (Mads 2026-12-10): blend each character's joints with where they were a moment ago, so pose switches ease in,
// the head leads a turn and the arms follow through. Samples are clamped to the start of the shot (no slides across cuts, and the
// same weights on every frame: dropping samples near a cut made motion that starts there stutter).
// Smoothing window per joint kind (frames back). Hann-shaped weights (tiny weight on the current frame) turn any hard pose switch
// into a smooth S-curve over the window instead of a pop. v2 used exponential weights: the current frame kept ~36 % so snaps still popped.
const N_LAG = 10, LAG = Object.fromEntries(Object.entries({ head: 7, body: 10, arm: 10, leg: 8 }).map(([k, n]) => [k, Array.from({ length: N_LAG + 1 }, (_, i) => i > n ? 0 : Math.sin(Math.PI * (i + 1) / (n + 2)) ** 2)]));   // samples 1 frame apart (no aliasing)
function runActSmooth(t, t0, t1 = timeline.shots.find(s => t < s.end)?.end ?? timeline.duration) {
  if (ACT.enabled) return ACT.smooth(runAct, t, t0, t1);
  if (episode.smooth === false || window.NOSMOOTH) return runAct(t);
  const dt = 1 / fps, snaps = [];
  for (let k = N_LAG; k >= 1; k--) { const ts = Math.max(t0, t - k * dt); if (t - t0 < 0.5 / fps) break; runAct(ts); const sn = {}; for (const [n, c] of Object.entries(stage.chars)) sn[n] = c.snapshot(); snaps.push({ k, sn }); }
  const out = runAct(t);
  if (!snaps.length) return out;
  const q = new THREE.Quaternion();
  for (const [n, c] of Object.entries(stage.chars)) {
    if (!c.group.visible) continue;
    const now = c.snapshot(), use = snaps.filter(s => s.sn[n].vis && s.sn[n].pos.distanceTo(now.pos) < 0.35);
    if (!use.length) continue;
    c.joints().forEach(([o, kind], i) => {
      const W = LAG[kind]; let wsum = W[0]; q.copy(now.q[i]);
      for (const s of use) { const w = W[s.k]; if (!w) continue; wsum += w; const sq = s.sn[n].q[i]; if (q.dot(sq) < 0) sq.set(-sq.x, -sq.y, -sq.z, -sq.w); q.slerp(sq, w / wsum); }
      o.quaternion.copy(q);
    });
    const W = LAG.body; let wsum = W[0]; const p = now.pos.clone();
    for (const s of use) { const w = W[s.k]; wsum += w; p.lerp(s.sn[n].pos, w / wsum); }
    c.group.position.copy(p);
  }
  return out;
}
function setFrameBase(f) {
  const t = (f + 0.5) / fps;
  const shot = timeline.shots.find(s => t < s.end) || timeline.shots.at(-1), def = beatDefs[shot.beat] || {};
  if (CAM && !shot.legacy) {                         // one-scene episode: a camera take (shot = camera seg; smoothing never crosses a cut)
    runActSmooth(t, shot.start); if (ACT.enabled) ACT.life(t); episode.afterActing?.(stage, t);      // afterActing (opt-in, 22 Dec 2026): one body carrying another is solved on the finished poses, so the lint and overlap checks see it too
    const fr = CAM.at(t); applyFraming(stage.camera, fr, t, fr.seg.i);
    const fp = new V(...fr.focus);
    return { shot, focusDist: fp.distanceTo(stage.camera.position), focus: fp, res: { look: new V(...fr.look) }, cam: fr };
  }
  const spec = def.shots[shot.setup];
  let res;
  if (spec.track) { runActSmooth(t, shot.start); res = resolveShot(spec, stage); }
  else { runAct((spec.anchor != null ? beatTimes[shot.beat].start + spec.anchor : shot.start) + 0.5 / fps); res = resolveShot(spec, stage); runActSmooth(t, shot.start); }
  if (ACT.enabled) ACT.life(t);                      // after the shot is framed, so a nod or a breath never moves the camera
  applyShot(stage.camera, res, (t - shot.start) / (shot.end - shot.start), t, shot.i, shot.rep);
  let focusName = res.focus ?? def.focus ?? def.speaker ?? beatTimes[shot.beat].speaker, fp;
  if (Array.isArray(focusName)) fp = new V(...focusName); else if (stage.chars[focusName]) fp = stage.chars[focusName].headPos(new V()); else fp = res.look;
  const focusDist = typeof focusName === 'number' ? focusName : fp.distanceTo(stage.camera.position);
  return { shot, focusDist, focus: fp, res };
}
const setFrame = f => setFrameWide(f);
// 16:9 version: keep the camera's aim and turn the vertical frame's field of view into the wide one (see quality.js `wide`)
const WIDE_TAN = episode.wide?.tan ?? Q.wide.tan, WIDE_LIFT = episode.wide?.lift ?? Q.wide.lift;
function setFrameWide(f) {
  const info = setFrameBase(f); if (!WIDE) return info;
  const c = stage.camera, T = Math.tan(c.fov * Math.PI / 360), k = WIDE_TAN, mid = (1 - k) * WIDE_LIFT;   // mid = centre of the wide frame, in vertical-frame half-heights
  c.fov = 2 * Math.atan(k * T) * 180 / Math.PI; c.updateProjectionMatrix();
  c.projectionMatrix.elements[9] = mid / k; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();   // off-axis: the same picture as a crop of the vertical frame, shifted up by `lift`
  return info;
}
// town scenes (town-look.js): move the background life, and look at the whole shot first so nothing of it gets in the way of the action
function townTick(f, info) {
  if (!stage.townLook || (stage.locs && !stage.townLook.root.visible)) return info;
  const shot = info.cam ? { i: 'cam' + info.cam.seg.i, start: info.shot.start, end: info.shot.end } : info.shot, a = Math.ceil(shot.start * fps - 0.49), b = Math.max(a, Math.floor(shot.end * fps - 0.51)); let moved = false;
  const samples = cb => { moved = true; return [0, 0.25, 0.5, 0.75, 1].map(u => { const g = Math.min(timeline.frames - 1, Math.round(a + (b - a) * u)), k = setFrame(g), c = stage.camera; c.updateMatrixWorld();
    const q = { t: (g + 0.5) / fps, cam: c.position.clone(), focus: k.focus.clone(), chars: Object.values(stage.chars).filter(ch => ch.group.visible).map(ch => { const h = ch.headPos(new V()), n = h.clone().project(c); return { x: h.x, y: h.y, z: h.z, inView: n.z < 1 && Math.abs(n.x) < 1 && Math.abs(n.y) < 1 && h.distanceTo(c.position) < 9 }; }) }; cb(q); return q; }); };
  stage.townLook.tick({ t: (f + 0.5) / fps, shot, focus: info.focus, samples });
  if (!moved) return info; const again = setFrame(f); stage.townLook.tick({ t: (f + 0.5) / fps, shot, focus: again.focus }); return again;
}
function renderFrame(f) {
  stage._shadowsFresh = false;                                                         // engine/speed.js: shadow maps are drawn fresh for every frame
  const fz = VFX?.freeze(f), fp = fz ? fz.f : f;                                      // hit-stop: hold the pose of the hit's first frame
  const info = townTick(fp, setFrame(fp)); if (fz) VFX.shake(stage.camera, fz);
  if (VFX) {                                                                           // motion blur: sub-renders at fractional frames, never across a cut
    const sh = info.shot, sg = info.cam?.seg, lo = Math.max(sh.start, sg?.a ?? -1e9) * fps - 0.5, hi = Math.min(sh.end, sg?.b ?? 1e9) * fps - 0.5;
    VFX.frame(f, g => { const z = VFX.freeze(g); setFrame(z ? z.f : g); }, () => { const again = setFrame(fp); if (stage.townLook) townTick(fp, again); if (fz) VFX.shake(stage.camera, fz); }, { lo, hi });
  }
  const untrim = trimInstances(stage);                                                 // engine/speed.js: hidden trailing instances are not drawn
  try { episode.beforeRender?.(stage, info); stage.render(info.focusDist, info.focus); if (!VFX?.impactAt(f)) EFFECTS?.draw(info, f); } finally { untrim?.(); }
  return info;      // no stickers on an impact frame; beforeRender (dec12): e.g. a live phone screen rendered to a texture
}   // beforeRender (dec12): e.g. a live phone screen rendered to a texture

// automatic framing lint used by the contact sheet: camera inside the room / not inside objects, speaker's head in frame and not occluded
function lint(f) {
  const { shot, focus } = townTick(f, setFrame(f)), cam = stage.camera, issues = [];
  const p = cam.position, B = stage.loc?.bounds ?? episode.set?.bounds ?? { x: [-2.33, 2.33], y: [0.08, 2.62], z: [-2.33, 2.33] };
  if (p.x < B.x[0] || p.x > B.x[1] || p.z < B.z[0] || p.z > B.z[1] || p.y < B.y[0] || p.y > B.y[1]) issues.push('camera outside the set');
  stage.scene.updateMatrixWorld(true);
  const solids = []; stage.scene.traverse(o => { if (o.isMesh && o.visible && o.name !== 'FaceDecal') { let v = true; o.traverseAncestors(a => { if (!a.visible) v = false; }); if (v) solids.push(o); } });
  const box = new THREE.Box3(), SKIP = /^(Wall|Floor|Ceiling|Grass|Sidewalk|Road|Curb|Fan(Floor|Back|Side)|House(Interior|Roof)|Shop(Ceil|Floor)|Hill|PorchStep|Town(Far|Houses|Street|Trees|LifeWire))/;
  for (const o of solids) { if (o.isInstancedMesh) continue; box.setFromObject(o); if (box.containsPoint(p) && !SKIP.test(o.name)) issues.push('camera inside ' + o.name); if (box.distanceToPoint(p) < 0.06 && !SKIP.test(o.name)) issues.push('camera touching ' + o.name); }
  const def = beatDefs[shot.beat] || {}, sc = CAM && !shot.legacy, spec = sc ? {} : def.shots[shot.setup];
  const names = sc ? [].concat(CAM.segAt((f + 0.5) / fps).subject ?? []).filter(n => typeof n === 'string' && stage.chars[n]) : (spec.on ? [spec.on] : typeof spec.focus === 'string' ? [spec.focus] : typeof spec.look === 'string' ? [spec.look] : []).filter(n => stage.chars[n]);   // lint the subject of the shot
  for (const n of names) {
    const c = stage.chars[n]; if (!c.group.visible) continue;
    const h = c.headPos(new V()), ndc = h.clone().project(cam), r = c.headR * c.scale, d = h.distanceTo(p);
    const rn = r / (d * Math.tan(rad(cam.fov / 2)));           // head radius in NDC (vertical)
    if (ndc.z > 1 || Math.abs(ndc.x) + rn / cam.aspect > 1.0 || Math.abs(ndc.y) + rn > 1.0) issues.push(`${n} head cut off`);
    if (ndc.y - rn < -0.42 + 0.0) { /* overlaps caption band (68% height = ndc -0.36; 16:9: 86% = ndc -0.72) */ if (ndc.y < (WIDE ? -0.6 : -0.2)) issues.push(`${n} head behind captions`); }
    const ray = new THREE.Raycaster(p, h.clone().sub(p).normalize(), 0.01, d - r * 1.2);
    const hit = ray.intersectObjects(solids, false).find(x => { let own = false; x.object.traverseAncestors(a => { if (a === c.group) own = true; }); return !own || /Arm|Hand/.test(x.object.name); });
    if (hit) issues.push(`${n} face blocked by ${hit.object.name}`);
  }
  return issues.concat(overlaps(solids));
}
const rad = d => d * Math.PI / 180;

// Hand / prop overlap check (from the Afgiftsklage pipeline, where a hand went through the phone in every pose until a
// collision check was added). Oriented boxes in each mesh's own space, so rotated arms and props are tested properly:
//   a hand inside a prop (hand through the phone / present / remote), a prop or a hand inside a head, a prop inside a body.
// Boxes are shrunk a little, so touching (a hand on the side of a present) passes and only real overlaps are listed.
const _m4 = new THREE.Matrix4(), _lp = new V();
function inside(mesh, pw, k) {
  const g = mesh.geometry; if (!g || mesh.isInstancedMesh) return false; if (!g.boundingBox) g.computeBoundingBox();
  const b = g.boundingBox; _lp.copy(pw).applyMatrix4(_m4.copy(mesh.matrixWorld).invert());
  for (const a of ['x', 'y', 'z']) { const c = (b.min[a] + b.max[a]) / 2, h = (b.max[a] - b.min[a]) / 2 * k; if (!(Math.abs(_lp[a] - c) < h)) return false; }
  return true;
}
function points(mesh, k) {     // the box centre and its 8 corners pulled toward the centre by k, in world space
  const g = mesh.geometry; if (!g.boundingBox) g.computeBoundingBox();
  const b = g.boundingBox, c = b.getCenter(new V()), h = b.getSize(new V()).multiplyScalar(k / 2), out = [c.clone().applyMatrix4(mesh.matrixWorld)];
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) out.push(new V(c.x + sx * h.x, c.y + sy * h.y, c.z + sz * h.z).applyMatrix4(mesh.matrixWorld));
  return out;
}
const label = o => { for (let a = o; a; a = a.parent) if (a.name && a.name !== 'Scene') return a.name;
  const d = new THREE.Box3().setFromObject(o).getSize(new V()); return `prop ${[d.x, d.y, d.z].map(v => Math.round(v * 100)).join('x')} cm`; };
function overlaps(solids) {
  const issues = [], body = new Set(), parts = [];
  for (const [n, c] of Object.entries(stage.chars)) {
    if (!solids.some(o => c.rest.has(o))) continue;                     // hidden character
    for (const o of c.rest.keys()) if (o.isMesh) body.add(o);
    const g = name => { const o = c.group.getObjectByName(name); return o && o.isMesh && c.rest.has(o) ? o : null; };
    parts.push({ n, c, head: g('HeadMesh'), torso: g('TorsoMesh'), hands: [g('LeftHand'), g('RightHand')].filter(Boolean) });
  }
  const box = new THREE.Box3(), size = new V();
  const solid = m => [].concat(m).every(x => !x.transparent || x.opacity > 0.9);   // smoke puffs, glows and beams pass through things on purpose
  const props = solids.filter(o => !body.has(o) && o.name !== 'FaceDecal' && o.geometry && solid(o.material) && (box.setFromObject(o).getSize(size).length(), size.length() < 0.6 && size.length() > 0.08));   // props (phone, remote, present), not the set; crumbs and shards skipped
  for (const P of parts) {
    const handPts = P.hands.map(h => ({ h, p: points(h, 0)[0] }));
    for (const pr of props) {
      let onHead = false, own = false; pr.traverseAncestors(a => { if (a === P.c.head) onHead = true; if (a === P.c.group) own = true; });     // hats, frosting: meant to sit on the head
      if (own && /Skin$|^Tube_/.test(pr.name)) continue;          // the clay family's own cloth (collar, tee, towel) and Squint's sleeve tubes are part of the body, not props (27 Dec 2026)
      for (const { h, p } of handPts) if (inside(pr, p, 0.85)) issues.push(`${P.n} ${h.name === 'LeftHand' ? 'left' : 'right'} hand inside ${label(pr)}`);
      if (!onHead && P.head && points(pr, 0.7).some(q => inside(P.head, q, 0.9))) issues.push(`${label(pr)} inside ${P.n}'s head`);
      if (P.torso && inside(P.torso, points(pr, 0)[0], 0.9)) issues.push(`${label(pr)} inside ${P.n}'s body`);
    }
    for (const Q of parts) if (Q.head) for (const { h, p } of handPts) if (inside(Q.head, p, 0.95)) issues.push(`${P.n} ${h.name === 'LeftHand' ? 'left' : 'right'} hand inside ${Q === P ? 'own' : Q.n + "'s"} head`);
  }
  return issues;
}

window.BT = { ready: true, frames: timeline.frames, fps, timeline, stage, renderFrame, lint, vfx: VFX && { blur: VFX.blur, film: VFX.film, hits: VFX.hits }, cam: CAM, tracks: TRACKS, setFx: async fx => { EFFECTS = await makeEffects(stage, { ...episode, fx }, timeline, { wide: WIDE }); },      // setFx: try effects from the console
  overlapCheck: f => { setFrame(f); stage.scene.updateMatrixWorld(true); const solids = []; stage.scene.traverse(o => { if (o.isMesh && o.visible) { let v = true; o.traverseAncestors(a => { if (!a.visible) v = false; }); if (v) solids.push(o); } }); return overlaps(solids); },
  png: f => { renderFrame(f); return canvas.toDataURL('image/png'); },
  jpg: (f, q = 0.9) => { renderFrame(f); return canvas.toDataURL('image/jpeg', q); } };

window.BT.pose = setFrame; window.BT.speed = stage.speed;                            // pose a frame without drawing it (tools/check-scene.mjs)
if (params.has('draft')) { stage.renderer.setSize(Q.width / 2, Q.height / 2, false); stage.composer.setSize(Q.width / 2, Q.height / 2); stage.fx.ao = stage.fx.dof = false; }   // quick look (render-frames --draft)

if (params.has('preview')) {                       // simple scrub/play preview (npm run dev -> http://localhost:5173/?preview)
  document.body.classList.add('preview'); Object.assign(stage.fx, { ao: !params.has('fast'), dof: !params.has('fast') });
  const scrub = document.getElementById('scrub'), info = document.getElementById('info'); scrub.max = timeline.frames - 1;
  let playing = false, f = +(params.get('frame') || 0), t0 = 0;
  const draw = () => { const i = renderFrame(f); scrub.value = f; info.textContent = `frame ${f} / ${timeline.frames}  shot ${i.shot.i} (${i.shot.beat})`; };
  scrub.oninput = () => { f = +scrub.value; draw(); };
  document.getElementById('play').onclick = () => { playing = !playing; t0 = performance.now() - f / fps * 1000; if (playing) loop(); };
  const loop = () => { if (!playing) return; f = Math.floor((performance.now() - t0) / 1000 * fps) % timeline.frames; draw(); requestAnimationFrame(loop); };
  draw();
}
