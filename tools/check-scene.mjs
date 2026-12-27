// What the camera really shows while someone talks, worked out from the 3D scene (no rendering, about a minute):
//   NO FACE   0.8 s or more (2 s in a cut-in whose subject is a prop or an animal) without any face turned to the camera (fully covered, turned away or out of the picture) while a line is spoken
//   SPEAKER   the character who says the line is on the set but not once in the picture during the whole line (an off-screen voice is hard to follow with the sound off)
//   CAPTION   a caption word lies over a visible face
//   FIRST     frame 1: is a face visible and big enough to read on a phone?
//   WALL      0.5 s or more where a body standing close to the lens (not the shot's subject) fills a quarter of the picture or more (a leg or a back as a foreground wall; found on the first autostaged draft)
//   HEAD OUT  the top of a head pops out of the picture for a few frames and comes back inside the same shot (a hop, a big reaction or a wind-up in a tight framing); every frame is looked at
//   NECK / TINY / HIDDEN   a head cut off by the frame while the body stands in it, a subject too small to read, a talking subject whose face is covered: see tools/lib/cast-framing.mjs
//   node tools/check-scene.mjs dec18 [--step 6] [--tops]      -> episodes/<ep>/scene.json, exit code 1 on a FAIL (WARN = look at it); --tops also saves every frame's head tops
import fs from 'node:fs'; import { launchChromium, startVite } from './lib/browser.mjs'; import { castFlags } from './lib/cast-framing.mjs';
const args = process.argv.slice(2), ep = args.find(a => !a.startsWith('--') && isNaN(+a)), step = +(args[args.indexOf('--step') + 1] || 0) || 6, dir = `episodes/${ep}`;
const script = JSON.parse(fs.readFileSync(`${dir}/script.json`)), { server, port } = await startVite(5250), b = await launchChromium(), page = await b.newPage({ viewport: { width: 1080, height: 1920 } });
page.on('pageerror', e => console.error('PAGE ERROR', e.message)); await page.goto(`http://localhost:${port}/?ep=${ep}`); await page.waitForFunction(() => window.BT?.ready, null, { timeout: 300000 });
const tl = await page.evaluate(() => BT.timeline), fps = tl.fps, want = new Set([0]);
for (let f = 0; f < tl.frames; f += step) want.add(f);
const words = (tl.captions ?? []).map(w => ({ text: w.text, f: Math.min(tl.frames - 1, Math.round((w.startMs + w.endMs) / 2000 * fps)) })); for (const w of words) want.add(w.f);
await page.evaluate(() => {
  const S = BT.stage, T = S.THREE, V = () => new T.Vector3(), ray = new T.Raycaster(); ray.camera = S.camera;
  window.facts = f => {
    const info = BT.pose(f), sub = info.cam?.seg?.subject; S.scene.updateMatrixWorld(true); const cam = S.camera, p = cam.getWorldPosition(V()), solids = [];
    (function walk(o) { if (!o.visible) return; const m = [].concat(o.material ?? [])[0]; if (o.isMesh && m && o.name !== 'FaceDecal' && !(m.transparent && m.opacity < 0.9) && m.blending !== T.AdditiveBlending) solids.push(o); o.children.forEach(walk); })(S.scene);
    const out = {}; window.lastProp = !!info.cam && ![].concat(sub ?? []).some(n => S.chars[n]); for (const [n, c] of Object.entries(S.chars)) {
      if (!c.group.visible || !c.head) continue; const h = c.headPos(V()), R = (c.headR ?? 0.14) * c.scale, H = (c.headH ?? 0.25) * c.scale / 2, d = h.distanceTo(p), q = h.clone().project(cam), body = cast(c, solids, p); if (q.z > 1) { out[n] = { on: 0, ...body }; continue; }
      const ry = R / (d * Math.tan(cam.fov * Math.PI / 360)), rx = ry / cam.aspect, fy = ry * H / R, x = (q.x + 1) / 2, y = (1 - q.y) / 2, inX = Math.min(1, x + rx / 2) - Math.max(0, x - rx / 2), inY = Math.min(1, y + ry / 2) - Math.max(0, y - ry / 2);
      const on = Math.max(0, inX / rx) * Math.max(0, inY / ry), dir = c.head.getWorldDirection(V()), face = dir.dot(p.clone().sub(h).normalize());
      let open = 1; if (on > 0.25 && face > 0) {               // 5 rays to the face surface: what part of it can the camera see?
        const right = V().setFromMatrixColumn(c.head.matrixWorld, 0).normalize(), up = V().setFromMatrixColumn(c.head.matrixWorld, 1).normalize(); let hit = 0, tot = 0;
        for (const [a, e] of [[0, 0.1], [-0.45, 0.25], [0.45, 0.25], [0, -0.4], [0, 0.45]]) { const lb = c._lb, t = lb ? V().set((lb.min.x + lb.max.x) / 2 + (lb.max.x - lb.min.x) * a * 0.5, (lb.min.y + lb.max.y) / 2 + (lb.max.y - lb.min.y) * e * 0.5, lb.max.z + 0.004).applyMatrix4(c.head.matrixWorld) : h.clone().addScaledVector(dir, R * 1.12).addScaledVector(right, R * a).addScaledVector(up, R * e), v = t.clone().sub(p), L = v.length(); ray.set(p, v.divideScalar(L)); ray.near = 0.02; ray.far = L - 0.02; tot++; if (ray.intersectObjects(solids, false).length) hit++; }
        open = 1 - hit / tot; }
      out[n] = { on: +on.toFixed(2), face: +face.toFixed(2), open: +open.toFixed(2), x: +x.toFixed(3), y: +y.toFixed(3), rx: +(rx / 2).toFixed(3), ry: +(fy / 2).toFixed(3), ...body }; }
    window.lastSub = [].concat(sub ?? []).filter(x => typeof x === 'string'); return out; };
  // The real outline of every face on screen, for any cast (blocky sister heads, Squint's lens on a stick, the clay family with big hair):
  // fr = the face part's outline as seen by the camera [left, top, right, bottom], 0..1 from the top left (may run past 0..1 = cut by the frame edge), null = behind the lens
  // tp = the torso's middle, ft = the feet [x, y] (null = behind the lens).  Face part: 'Lens' (Squint), else 'HeadMesh' (no hair or puff), else the whole head.
  const _b = new T.Box3(), _m = new T.Box3(), corner = V(), pt = o => { const v = o.getWorldPosition(V()).project(S.camera); return v.z > 1 ? null : [+((v.x + 1) / 2).toFixed(3), +((1 - v.y) / 2).toFixed(3)]; };
  const _inv = new T.Matrix4(), _mm = new T.Matrix4();
  function cast(c, solids, p) {          // the face part's box in the head's own space (so a turned head does not inflate it); its middle plane (4 corners) as seen by the camera
    const part = c.group.getObjectByName('Lens') ?? c.head.getObjectByName('HeadMesh') ?? c.head; _b.makeEmpty(); _inv.copy(c.head.matrixWorld).invert();
    part.traverseVisible(o => { if (!o.isMesh || !o.geometry || o.name === 'FaceDecal') return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); _m.copy(o.geometry.boundingBox).applyMatrix4(_mm.multiplyMatrices(_inv, o.matrixWorld)); _b.union(_m); });
    c._lb = _b.isEmpty() ? null : _b.clone(); let fr = null;
    if (c._lb) { let x0 = 9, y0 = 9, x1 = -9, y1 = -9, back = false; for (let i = 0; i < 4; i++) { corner.set(i & 1 ? _b.max.x : _b.min.x, i & 2 ? _b.max.y : _b.min.y, (_b.max.z + _b.min.z) / 2).applyMatrix4(c.head.matrixWorld).project(S.camera); if (corner.z > 1) back = true; const x = (corner.x + 1) / 2, y = (1 - corner.y) / 2; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      if (!back) fr = [x0, y0, x1, y1].map(v => +v.toFixed(3)); }
    let tv = 0; if (c.torso) { const w = c.torso.getWorldPosition(V()), v = w.clone().sub(p), L = v.length(); ray.set(p, v.divideScalar(L)); ray.near = 0.02; ray.far = L; const x = ray.intersectObjects(solids, false)[0]; tv = !x || (() => { for (let a = x.object; a; a = a.parent) if (a === c.group) return true; return false; })() ? 1 : 0; }      // tv 1 = the camera sees the torso (not behind a bed, a dog or a wall)
    return { fr, tp: c.torso ? pt(c.torso) : null, ft: pt(c.group), tv }; }
  window.wall = f => {                                    // share of a 6x10 grid of rays whose first hit is a character other than the subject, closer than 1 m to the lens
    const sub = new Set([].concat(BT.pose(f).cam?.seg?.subject ?? []).filter(n => typeof n === 'string')); S.scene.updateMatrixWorld(true); if (!sub.size) return null;
    const meshes = []; for (const [n, c] of Object.entries(S.chars)) if (c.group.visible) c.group.traverse(o => { if (o.isMesh && o.visible && o.name !== 'FaceDecal') { o.userData._who = n; meshes.push(o); } });
    let n = 0, hit = 0, who = {}; for (let i = 0; i < 6; i++) for (let j = 0; j < 10; j++) { n++; ray.setFromCamera(new T.Vector2(-1 + (i + 0.5) / 3, -1 + (j + 0.5) / 5), S.camera); ray.near = 0.01; ray.far = 1.0; const h = ray.intersectObjects(meshes, false)[0]; if (h && !sub.has(h.object.userData._who)) { hit++; who[h.object.userData._who] = 1; } }
    return { share: +(hit / n).toFixed(2), who: Object.keys(who) }; };
  const segs = new Map(); window.tops = f => {                                      // light version for every frame: where is the top of each head? [x, y of the top, y of the middle], 0..1 from the top left
    const info = BT.pose(f), sg = info.cam?.seg; if (sg && !segs.has(sg)) segs.set(sg, segs.size); S.scene.updateMatrixWorld(true); const cam = S.camera, out = { _cut: sg ? 's' + segs.get(sg) : 'h' + info.shot?.i };      // _cut names the piece of film between two cuts
    for (const [n, c] of Object.entries(S.chars)) { if (!c.group.visible || !c.head) continue; const h = c.headPos(V()), up = V().setFromMatrixColumn(c.head.matrixWorld, 1).normalize(), t = h.clone().addScaledVector(up, (c.headH ?? 0.25) * c.scale / 2).project(cam), q = h.project(cam); if (q.z > 1 || t.z > 1) continue; out[n] = [+((q.x + 1) / 2).toFixed(4), +((1 - t.y) / 2).toFixed(4), +((1 - q.y) / 2).toFixed(4)]; }
    return out; };
});
const F = {}, PROP = {}, WALL = {}, SUB = {}; for (const f of [...want].sort((a, z) => a - z)) [F[f], PROP[f], WALL[f], SUB[f]] = await page.evaluate(f2 => [facts(f2), window.lastProp, wall(f2), window.lastSub], f);
const TOPS = await page.evaluate(n => { const o = []; for (let f = 0; f < n; f++) o.push(tops(f)); return o; }, tl.frames);
await b.close(); await server.close();
const readable = (q, o = 0.4) => q && q.on >= 0.5 && q.face > 0.15 && q.open >= o, faces = (f, o) => Object.entries(F[f] ?? {}).filter(([, q]) => readable(q, o)).map(([n]) => n), flags = [], add = (level, kind, f, text) => flags.push({ level, kind, f, t: +(f / fps).toFixed(2), text });
const lines = (tl.voices ?? []).map(v => ({ ...v, a: Math.round(v.start * fps), z: Math.round((v.start + v.dur) * fps), who: script.lines.find(l => l.id === v.line)?.as ?? script.lines.find(l => l.id === v.line)?.speaker }));
// first frame
{ const f = Object.entries(F[0]).filter(([, q]) => q.on >= 0.5), ok = faces(0, 0.7); if (!ok.length) add(f.length ? 'FAIL' : 'WARN', 'FIRST', 0, f.length ? `frame 1: no readable face (${f.map(([n, q]) => `${n} ${q.face < 0.15 ? 'turned away' : `${Math.round((1 - q.open) * 100)} % covered`}`).join(', ')})` : 'frame 1: no character in the picture (fine if an animal or a prop is the hook)'); else if (Math.max(...ok.map(n => F[0][n].ry)) < 0.045) add('WARN', 'FIRST', 0, `frame 1: the biggest face is only ${Math.round(Math.max(...ok.map(n => F[0][n].ry)) * 200)} % of the height`); }
// stretches without a face while a line is spoken
// a character is there but turned away or covered = FAIL (we look at the back of a head); nobody there = WARN (a prop or an animal may be the point of the shot)
{ const list = Object.keys(F).map(Number), talk = f => lines.find(l => f >= l.a && f <= l.z), state = f => faces(f).length || !talk(f) ? '' : Object.values(F[f]).some(q => q.on >= 0.5 && q.ry > 0.05) ? 'back' : 'empty'; let s = null, st = '';
  const close = e => { if (st && e - s >= (st === 'back' ? 0.8 : 2) * fps && !(st === 'back' && PROP[s] && e - s < 2 * fps)) { const l = talk(s), who = Object.entries(F[s]).filter(([, q]) => q.on >= 0.5).map(([n]) => n).join(', '); add(st === 'back' ? 'FAIL' : 'WARN', 'NO FACE', s, `${(s / fps).toFixed(1)}-${(e / fps).toFixed(1)} s: ${st === 'back' ? `only the back or a covered face of ${who}` : 'no character in the picture'} while ${l.who} says ${l.line}`); } };
  for (const f of list) { const n = state(f); if (n !== st) { close(f); s = f; st = n; } } close(list.at(-1)); }
// the narrator (most of the lines) may stay off screen; in a dialogue the voice needs a picture, above all in the first line
const count = {}; for (const l of lines) count[l.who] = (count[l.who] ?? 0) + 1; const narrator = script.narrator ?? Object.keys(count).find(n => count[n] > 0.6 * lines.length);
for (const [i, l] of lines.entries()) { if (l.who === narrator) continue; const fs2 = Object.keys(F).map(Number).filter(f => f >= l.a && f <= l.z), seen = fs2.filter(f => F[f][l.who]?.on >= 0.5); if (fs2.length && fs2.every(f => F[f][l.who]) && !seen.length) add('WARN', 'SPEAKER', l.a, `${l.line}: ${l.who} is on the set but never in the picture while speaking`); }
for (const w of words) { const n = [...w.text].length, size = n > 9 ? 136 * 9.5 / n : 136, hw = n * size * 0.31 / 1080 + 0.02, hh = (size * 0.4 + 14) / 1920;
  for (const [who, q] of Object.entries(F[w.f])) { if (!readable(q)) continue; const ox = Math.min(0.5 + hw, q.x + q.rx) - Math.max(0.5 - hw, q.x - q.rx), chin = q.y + q.ry, k = (chin - (0.68 - hh)) / (2 * q.ry);      // k = share of the face, from the chin up, that the word reaches over
    if (ox > 0.05 && k > 0.12 && q.ry > 0.03 && q.y - q.ry < 0.68 + hh) add(k > 0.35 ? 'FAIL' : 'WARN', 'CAPTION', w.f, `"${w.text}" covers the lower ${Math.min(100, Math.round(k * 100))} % of ${who}'s face`); } }
// a head top that leaves the picture for a moment and comes back in the same shot reads as a glitch (found on the seat prank draft: a hop plus the acting's stretch and overshoot, two frames)
{ const shotOf = f => TOPS[f]?._cut, inside = q => q && q[0] > 0 && q[0] < 1 && q[2] > 0 && q[2] < 1;
  for (const n of new Set(TOPS.flatMap(o => Object.keys(o)).filter(k => k !== '_cut'))) for (let f = 1; f < TOPS.length; f++) {
    const was = TOPS[f - 1][n], q = TOPS[f][n]; if (!(inside(was) && was[1] >= 0.002 && inside(q) && q[1] < 0.002)) continue;      // a run starts where the top reaches the edge
    let e = f, worst = q[1]; while (e + 1 < TOPS.length && inside(TOPS[e + 1][n]) && TOPS[e + 1][n][1] < 0.002) worst = Math.min(worst, TOPS[++e][n][1]);
    const back = TOPS[e + 1]?.[n]; if (worst < -0.004 && e - f + 1 <= 8 && inside(back) && shotOf(f - 1) === shotOf(e + 1)) add('WARN', 'HEAD OUT', f, `the top of ${n}'s head leaves the picture for ${e - f + 1} frame${e > f ? 's' : ''} (by ${(-worst * 100).toFixed(1)} % of the height) and comes back: lower the pose's lift or its reaction, or frame a little looser`);
    f = e; } }
{ const list = Object.keys(WALL).map(Number).sort((a, z) => a - z); let s0 = null;
  const close = e => { if (s0 != null && e - s0 >= 0.5 * fps) add('FAIL', 'WALL', s0, `${(s0 / fps).toFixed(1)}-${(e / fps).toFixed(1)} s: ${WALL[s0].who.join(', ')} close to the lens covers ${Math.round(WALL[s0].share * 100)} % of the picture: move the camera to the other side, frame tighter on the subject, or step that body out of the way`); s0 = null; };
  for (const f of list) { const w = WALL[f]; if (w && w.share >= 0.25) { if (s0 == null) s0 = f; } else close(f); } close(list.at(-1)); }
const cast = { subjects: SUB, props: PROP, cuts: Object.fromEntries(Object.keys(F).map(f => [f, TOPS[f]?._cut])), lines: lines.map(({ a, z, who }) => ({ a, z, who })), fps }; flags.push(...castFlags({ frames: F, ...cast }));
flags.sort((a, z) => a.f - z.f); fs.writeFileSync(`${dir}/scene.json`, JSON.stringify({ flags, frames: F, cast, ...(args.includes('--tops') ? { tops: TOPS } : {}) }));
const bad = flags.filter(x => x.level === 'FAIL').length; for (const x of flags) console.log(`${x.level} ${x.kind.padEnd(8)} ${String(x.t).padStart(6)} s  f${x.f}  ${x.text}`);
console.log(`SCENE CHECK ${bad ? 'FAILED' : 'PASSED'} (${bad} fail, ${flags.length - bad} to look at)`); process.exit(bad ? 1 : 0);
