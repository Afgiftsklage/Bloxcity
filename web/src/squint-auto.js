// INSPECTOR SQUINT for the one-command line (27 Dec 2026). tools/autostage.mjs writes a shots.js that imports this when script.json is a Squint script
// (story.format "squint", or Squint in the cast). Everything an auto-staged Squint episode needs at render time, for both rooms:
//   export const characters = squintCast(['squint', 'wren', 'mom']), props = roomOf('bedroom').props, set = roomOf('bedroom').set;
//   const A = autoSquint({ room: 'bedroom', lines: [...], pets: {...}, draft });   export const setup = A.setup, base = A.base, afterActing = A.afterActing, beforeRender = A.beforeRender;
// What it does: dresses the room (clay look, dusk light, the family's looks, Squint's pointing finger), hides the room's story props that would stand on the
// marks, lights the middle of the group, drives Squint's lens face (mood per line, lips from the voice; acting.js gives him gaze and blinks) and leaves the
// family's faces and lips to acting.js (expr moods on the track keys). Simple gestures per line: point at whoever is addressed, hold up a prop.
// Pets: Moss (the monster under the bed, from the bedroom props) and Pebble (the cat) stand on a mark and look at whoever talks; they do not walk.
// Props, evidence and gags are still hand work: delete the AUTOSTAGED word in the episode's shots.js and add them there (setup / afterActing).
import * as THREE from 'three';
import { SQUINT2 } from './squint2.js';
import { FAMILY, grab, drape, soften } from './squint-family.js';
import { KITCHEN, kitchenLook, dressKitchen, kitchenLight, kitchenDraw } from './squint-kitchen.js';
import { BEDROOM, dressBedroom, bedroomLight, bedroomDraw } from './squint-bedroom.js';
import { Cat } from './squint-cat.js';
import { rad, blinks } from './engine/util.js';

const V = THREE.Vector3, sat = x => Math.min(1, Math.max(0, x)), mix = (a, b, k) => a + (b - a) * k, mix3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k)), sm = (a, b, x) => { x = sat((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const pulse = (t, a, b, r = 0.14) => sm(a - r, a, t) * (1 - sm(b, b + r, t));
const E = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(rad(x), rad(y), rad(z), 'YXZ'));

// ---- the cast. Bo: the third Wren model at a six-year-old's size (as in pilot 3, until he has his own puppet)
export const BO = { model: 'lib/char_wren2_c', scale: 1.05, skin: '#C9A06A', leg: 0.398, height: 0.87, head: { type: 'box', w: 0.128, h: 0.165, d: 0.128 } };
const RIGS = { squint: SQUINT2, wren: FAMILY.wren3, mom: FAMILY.mom3, bo: BO };
export const LOOKS = { wren: 'wren3', mom: 'mom4', bo: 'wren2c' };
export const squintCast = names => Object.fromEntries(names.filter(n => RIGS[n]).map(n => [n, RIGS[n]]));
export const PETS = ['moss', 'pebble'];

// ---- the rooms (the bedroom's props file also carries Moss, so the kitchen loads it too when Moss is in the cast)
export function roomOf(room, { moss = false } = {}) {
  if (room === 'bedroom') return { props: BEDROOM.props, set: BEDROOM.set };
  return { props: moss ? [...KITCHEN.props, { name: 'bed', file: 'lib/prop_squint_bedroom.glb' }] : KITCHEN.props, set: KITCHEN.set };
}
export function squintLook() { if (globalThis.document) kitchenLook(); }          // once, at the top of the episode (both rooms use the kitchen's look settings)

// ---- Squint's lens face: [swell, lid, lidTilt, low, pupil, browY, browTilt, mouthW, smile]  (the numbers of pilot 2)
const SQ = {
  blank: [1.18, 34, 0, 62, 0.95, 0.120, 0, 0.094, -0.04], huge: [1.85, 70, 0, 76, 1.16, 0.190, -0.06, 0.084, -0.10], proud: [1.24, 22, -10, 56, 1.05, 0.130, -0.12, 0.120, 0.28],
  study: [1.50, 60, -2, 72, 0.95, 0.158, 0.06, 0.092, -0.12], keen: [1.45, 62, -4, 74, 0.92, 0.160, -0.10, 0.108, 0.10], stern: [1.30, 30, 8, 60, 0.95, 0.120, 0.14, 0.108, -0.20],
  alarm: [1.62, 74, 0, 80, 0.78, 0.176, -0.06, 0.096, -0.34], cross: [1.34, 34, 10, 64, 0.96, 0.124, 0.16, 0.112, -0.30],
};
// the moods autostage writes (from the tts tags) -> his preset while he talks, and while he listens to a line said in that mood
const SQ_TALK = { furious: 'stern', shock: 'huge', crying: 'alarm', joy: 'proud', smug: 'proud', cross: 'cross', scared: 'alarm', bored: 'blank', suspicious: 'study', happy: 'proud', grand: 'proud' };
const SQ_HEAR = { furious: 'alarm', shock: 'alarm', crying: 'study', joy: 'keen', smug: 'study', cross: 'blank', scared: 'keen', bored: 'blank', suspicious: 'keen', happy: 'keen' };

function speak(s, n, t) { const T = globalThis.BT?.timeline, a = T?.mouth?.[n]; if (!a) return 0; const f = t * T.fps - 0.5, i = Math.floor(f), g = j => a[Math.min(a.length - 1, Math.max(0, j))] ?? 0; return mix(g(i), g(i + 1), f - i) * 0.7 + 0.15 * (g(i - 1) + g(i + 2)); }

// cfg: { room, draft, lines: [{ id, who, to, mood, point, hold }], pets: { moss: [x, z, face, y], pebble: [x, z, face, y] }, holdAt(who) }
export function autoSquint(cfg) {
  const { room = 'kitchen', lines = [], pets = {}, draft = false } = cfg, bed = room === 'bedroom';
  const holdPoint = (ch, n) => { const g = ch.group, f = new V(0, 0, 1).applyQuaternion(g.quaternion), up = n === 'squint' ? 0.62 : n === 'mom' ? 1.18 : n === 'bo' ? 0.56 : 0.78, fwd = n === 'squint' ? 0.10 : 0.24;
    return new V(g.position.x + f.x * fwd, g.position.y + up, g.position.z + f.z * fwd); };
  function setup(s) {
    const cast = Object.keys(s.chars ?? {}), looks = Object.fromEntries(cast.filter(n => LOOKS[n]).map(n => [n, LOOKS[n]]));
    if (bed) dressBedroom(s, { looks, squint: { point: true } });
    else dressKitchen(s, { looks, squint: { point: true }, table: [-0.24, 0.25], put: { Toast: false, Bucket: false, Mop: false, PopBowl: false, JamJar: false, Knife: false, Boots: false } });
    if (s.bo) soften(s.bo, 18);
    if (s.squint) for (const n of ['LeftSole', 'RightSole']) { const m = s.squint.group.getObjectByName(n); if (m) m.material = s.squint.group.getObjectByName('LeftShoe').material; }          // clean soles: no jam unless the story puts it there
    if (draft && s.sq) s.sq.bg.setSize(135, 240);
    // the bedroom's story props (pilot 2's basket, suitcase, jar, wrappers, sock, Moss) stand where the cast stands: away unless a line holds one up
    if (s.lib.bed) { const keep = new Set(lines.map(l => l.hold).filter(x => typeof x === 'string'));
      for (const c of s.lib.bed.children.flatMap(c => c.children.length && !c.isMesh && c.name === 'Scene' ? c.children : [c])) if (!bed || /^(Basket|Towel|Suit|Jar|Moss|Sock|Wrapper)/.test(c.name)) c.visible = keep.has(c.name); }
    if (pets.moss && s.lib.bed) { const m = s.moss = s.lib.bed.getObjectByName('MossRoot'); if (m) { s.scene.attach(m); m.visible = true; m.traverse(o => { o.visible = true; }); const sock = s.lib.bed.getObjectByName('Sock'); if (sock) sock.visible = false; } }
    if (pets.pebble) s.cat = new Cat(s, { at: [pets.pebble[0], pets.pebble[3] ?? 0, pets.pebble[1]], face: pets.pebble[2] ?? 0 });          // [x, z, face, y]: y > 0 = on the counter (stage.petY)
    // held props: a name from the room's files, or a red clay evidence card (only the evidence is red)
    s.held = {};
    for (const l of lines) if (l.hold && !s.held[l.hold]) { let o = typeof l.hold === 'string' ? s.thing?.(l.hold) : null;
      if (!o) { o = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.012), new THREE.MeshStandardMaterial({ name: 'clay_evidence', color: '#c4352b', roughness: 0.8 })); o.castShadow = true; }
      s.scene.attach(o); o.visible = false; s.held[l.hold] = o; }
  }
  let M = null;
  function base(s, c) {
    if (!M) M = lines.map(l => ({ ...l, a: c.tm(`b:${l.id}`), e: c.tm(`e:${l.id}`) }));
    s.now = c.T; const ps = Object.values(s.chars).filter(ch => ch.group.visible).map(ch => ch.group.position), mid = ps.reduce((a, p) => [a[0] + p.x / ps.length, a[2] + p.z / ps.length], [0, 0]);
    if (bed) bedroomLight(s, { at: [mid[0], 0.6, mid[1]] }); else kitchenLight(s, { at: [mid[0], 0.55, mid[1]] });
  }
  const lineAt = t => { let k = -1; for (let i = 0; i < M.length; i++) if (M[i].a <= t + 0.05) k = i; return k; };
  const headOf = (s, n) => n === 'moss' && s.moss ? s.moss.localToWorld(new V(0, 0.45, 0.2)) : n === 'pebble' && s.cat ? s.cat.headWorld() : s.chars[n] ? (n === 'squint' ? s.squint.group.getObjectByName('GlassFront').getWorldPosition(new V()) : s.chars[n].head.getWorldPosition(new V())) : null;
  function afterActing(s, t) {
    if (!M) return; const k = lineAt(t), L = M[k] ?? null;
    for (const n of ['mom', 'wren', 'bo']) { const ch = s.chars[n]; if (!ch) continue; if (n === 'mom') soften(ch); drape(ch); ch.group.updateWorldMatrix(true, true); }
    // gestures: point at the one addressed (whole line), hold a prop up (the line, then put away)
    for (const l of M) {
      const ch = s.chars[l.who]; if (!ch) continue;
      const pk = l.point ? pulse(t, l.a + 0.1, l.e - 0.05, 0.18) : 0;
      if (pk > 0.01) { const tgt = headOf(s, l.to) ?? new V(0, 0.5, 2); if (l.who === 'squint') { const q = s.squint; q.armR.quaternion.slerp(E(-80, 0, -8), pk); q.elbowR.quaternion.slerp(E(-6, 0, 0), pk); }
        else { const J = ['arm', 'elbow', 'hand'].map(x => ch[x + 'R']), old = J.map(o => o.quaternion.clone()), from = ch.head.getWorldPosition(new V()), dir = tgt.clone().sub(from).normalize(), at = from.clone().addScaledVector(dir, 0.42 * ch.scale / 1.4).add(new V(0, -0.12 * ch.scale / 1.4, 0));
          grab(ch, 'R', at.toArray(), { hand: 'point' }); if (pk < 1) J.forEach((o, i) => o.quaternion.copy(old[i].slerp(o.quaternion.clone(), pk))); } }
      if (l.hold) { const o = s.held[l.hold], hk = pulse(t, l.a + 0.05, l.e + 0.35, 0.2); if (!o) continue;
        if (hk > 0.01) { const p = holdPoint(ch, l.who); o.visible = true; o.position.copy(p); o.quaternion.copy(ch.group.quaternion);
          if (l.who === 'squint') { const q = s.squint; q.armR.quaternion.slerp(E(-150, 0, -10), hk); q.armL.quaternion.slerp(E(-150, 0, 10), hk); }
          else { for (const side of ['R', 'L']) { const J = ['arm', 'elbow', 'hand'].map(x => ch[x + side]), old = J.map(o2 => o2.quaternion.clone()); grab(ch, side, [p.x + (side === 'R' ? -0.05 : 0.05), p.y, p.z], { hand: 'grip' }); if (hk < 1) J.forEach((o2, i) => o2.quaternion.copy(old[i].slerp(o2.quaternion.clone(), hk))); } }
          o.position.y -= 0.12 * (1 - hk); }
        else if (!M.some(m => m.hold === l.hold && pulse(t, m.a + 0.05, m.e + 0.35, 0.2) > 0.01)) o.visible = false; }
    }
    // Squint's lens face: his mood while he talks, a reaction to the line while he listens; lips from the voice (gaze and blinks come from acting.js)
    if (s.squint && s.sq) {
      const ks = [[0, M[0]?.who === 'squint' ? SQ_TALK[M[0].mood] ?? 'keen' : 'blank']]; for (const l of M) ks.push([l.a - 0.1, l.who === 'squint' ? SQ_TALK[l.mood] ?? 'proud' : SQ_HEAR[l.mood] ?? 'keen']);
      let v = SQ[ks[0][1]]; for (let i = 1; i < ks.length; i++) { const u = t - ks[i][0]; if (u > 0) v = mix3(v, SQ[ks[i][1]], sm(0, 0.22, u)); }
      const lv = speak(s, 'squint', t);
      // his pupil finds the one he talks to (or the one talking); the lens itself stays open to the camera (autostage gives him no head 'look')
      let look = [0, 0]; const who = L ? (L.who === 'squint' ? L.to : L.who) : null, tg = who ? headOf(s, who) : null;
      if (tg) { const G = s.squint.group, lens = G.getObjectByName('GlassFront').getWorldPosition(new V()), d = tg.sub(lens).applyQuaternion(G.getWorldQuaternion(new THREE.Quaternion()).invert());
        look = [Math.max(-0.85, Math.min(0.85, Math.atan2(d.x, d.z) * 180 / Math.PI / 30)), Math.max(-0.6, Math.min(0.85, Math.atan2(d.y, Math.hypot(d.x, d.z)) * 180 / Math.PI / 27))]; }
      s.sq.update({ swell: v[0], lid: v[1], lidTilt: v[2], low: v[3], pupil: v[4], look, gaze: 0.25, brow: { y: v[5] + 0.010 * lv, tilt: v[6], curve: -0.26, thick: 0.0182 }, mouth: { w: v[7] * (1 + 0.10 * Math.sin(t * 19) * lv), open: 0.006 + 0.046 * Math.min(1, lv * 1.4), smile: v[8] } });
    }
    // pets: on their mark, turned toward whoever talks
    const talker = L ? headOf(s, L.who) : null;
    if (s.moss && pets.moss) { const m = s.moss; m.position.set(pets.moss[0], pets.moss[3] ?? 0, pets.moss[1]); const yaw = talker ? Math.atan2(talker.x - m.position.x, talker.z - m.position.z) : rad(pets.moss[2] ?? 0); m.rotation.set(0, yaw, rad(4 * Math.sin(t * 1.7))); m.scale.set(1, 1 + 0.015 * Math.sin(t * 2.3), 1); }
    if (s.cat && pets.pebble) { const c = s.cat, p = pets.pebble, d = talker ? [talker.x - p[0], talker.z - p[1]] : null; c.update({ at: [p[0], p[3] ?? 0, p[1]], face: p[2] ?? 0, sit: 1, head: [d ? Math.max(-50, Math.min(50, Math.atan2(d[0], d[1]) * 180 / Math.PI - (p[2] ?? 0))) : 0, -8, 0], blink: blinks(t, 0.7, 3.1), tail: 0.3 + 0.2 * Math.sin(t * 1.3), t }); }
  }
  function beforeRender(s, info) { if (bed) bedroomDraw(s, info, { draft }); else kitchenDraw(s, info, { draft }); }
  return { setup, base, afterActing, beforeRender };
}
