// EP06 — "When your sister steals your cookies EVERY night"  (EP01 format: toy characters, the cozy room at night, ~58 s)
// Format chosen from the channel's YouTube data (Windsor.ai, 2026-11-29): see episodes/ep06/publish.md.
// Pure data + pose functions (no three.js imports) so the same file drives the renderer and tools/retime.mjs.
// Each beat: { id, line | dur, shots:[camera setups], act(stage, ctx), sfx:[{at,name,gain}], music }
//   ctx: t (s since beat start), u (0..1), dur, T (episode time), w('word') -> beat-local time of that word, level(name) -> voice loudness 0..1
// Stage space: x right, y up, z toward the viewer. Room is 4.8 x 4.8 m.  Facing 0 = toward +z, 90 = toward +x.
import { seg, smooth, easeOut, easeInOut, backOut, lerp, sat, rad } from '../../web/src/engine/util.js';

export const characters = {
  bean:   { scale: 1.0,  skin: '#F7C59A' },
  dottie: { scale: 1.12, skin: '#F2B890' },
  mom:    { scale: 1.65, skin: '#EDB48C' },
};

// ---- blocking marks
const BS = [-1.78, -1.72], BH = 35, BY = 0.49 - 0.30 + 0.02;   // Bean sitting up in bed (same mark as EP04)
const HK = [0.13, -0.17];                                       // Bean at the coffee table (south edge), hook + trap
const PLATE = [0.12, 0.425, -0.53];                             // cookie plate near the table's south edge (top surface y 0.42)
const BOTTLE = [0.33, 0.426, -0.47];                            // hot sauce standing on the table, by Bean's right hand
const DT = [0.12, -0.1];                                        // Dottie at the plate
const RC = [0.3, -0.66], RX = 0.84, RZ = 0.64;                   // the HOT-HOT-HOT lap around the coffee table (clears the couch)
const ring = th => [RC[0] + RX * Math.sin(th), RC[1] + RZ * Math.cos(th)];
const thOf = p => Math.atan2((p[0] - RC[0]) / RX, (p[1] - RC[1]) / RZ);
const DT2 = ring(thOf([-0.42, -0.32]));                          // Dottie after the run, on the lap, between table and bed
const DOOR = [-1.8, 1.05];
const CLOCK = [-0.92, 0.57, -2.0];
const faceTo = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]) * 180 / Math.PI;
const DH2 = faceTo(DT2, BS);                                    // Dottie facing Bean's bed
const MH = 150;                                                 // Mom in the doorway, facing the kids
const mix2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const sin = Math.sin, cos = Math.cos, PI = Math.PI;
const tremble = (c, amp = 1) => sin(c.T * 38) * 1.6 * amp;

// ---- motion helpers (EP06 review: nothing faster than it can be read; see tools/motion-check.mjs)
// keyframes: kf(t, [[t0, v0], [t1, v1, ease?], …]) -> number or array, eased between keys (smoothstep unless a key names its own ease)
const kf = (t, keys) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) {
    const [t0, a] = keys[i - 1], [t1, b, e = smooth] = keys[i], u = e((t - t0) / (t1 - t0));
    return Array.isArray(a) ? a.map((x, j) => lerp(x, b[j], u)) : lerp(a, b, u);
  }
  return keys.at(-1)[1];
};
// shortest-way blend between two headings (degrees)
const angLerp = (a, b, t) => a + ((((b - a) % 360) + 540) % 360 - 180) * t;
// a path walked at a trapezoid speed profile (speed up for `acc` s, cruise, slow down) -> distance d, speed v, cruise speed vmax
const travel = (t, t0, t1, D, acc = 0.45) => {
  const T = t1 - t0, a = Math.min(acc, T / 2), vmax = D / (T - a), x = Math.max(0, Math.min(T, t - t0));
  if (x < a) return { d: 0.5 * vmax * x * x / a, v: vmax * x / a, vmax };
  if (x > T - a) { const y = T - x; return { d: D - 0.5 * vmax * y * y / a, v: vmax * y / a, vmax }; }
  return { d: vmax * a / 2 + vmax * (x - a), v: vmax, vmax };
};
const path = pts => { const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return { pts, L, len: L.at(-1) }; };
const at = (P, d) => { d = Math.max(0, Math.min(P.len, d)); let i = 1; while (i < P.L.length - 1 && P.L[i] < d) i++; return mix2(P.pts[i - 1], P.pts[i], (d - P.L[i - 1]) / ((P.L[i] - P.L[i - 1]) || 1)); };
const heading = (P, d, look = 0.14) => faceTo(at(P, d - look), at(P, d + look));
// footsteps follow the distance travelled (no sliding feet): stride = metres per step, swing = leg angle, amt fades the cycle in and out
const gait = (d, stride, swing, amt = 1) => { const ph = d / stride * PI; return { legL: sin(ph) * swing * amt, legR: -sin(ph) * swing * amt, bob: Math.abs(sin(ph)) * amt, sway: sin(ph) * amt }; };
// turn a held prop in world space: facing of the character + a tilt about its sideways axis (90 = the prop's top faces the way the character faces)
function orient(s, obj, ch, tilt) {
  const Q = obj.quaternion.constructor, E = obj.rotation.constructor;
  ch.group.updateWorldMatrix(true, true);
  obj.quaternion.copy(obj.parent.getWorldQuaternion(new Q()).invert().multiply(new Q().setFromEuler(new E(rad(tilt), ch.group.rotation.y, 0, 'YXZ'))));
  obj.updateWorldMatrix(true, true);
}
const ENTER = path([[-2.2, 1.08], [-1.98, 1.04]]);                                    // door beat, after the cut: from the threshold into the room
const SNEAK = path([[-1.98, 1.04], [-1.6, 0.86], [-1.0, 0.56], [-0.5, 0.26], [-0.12, 0.02], DT]);
const RUN = (() => { const a = thOf(DT), b = thOf(DT2) - 2 * PI, pts = [DT]; for (let i = 0; i <= 64; i++) pts.push(ring(lerp(a, b, i / 64))); return path(pts); })();   // clockwise, a bit more than one lap

// ---- shared camera setups
const beanCU = (yaw = -12, dist = 0.92, pitch = 3) => ({ on: 'bean', dist, yaw, pitch });
const dotCU = (yaw = 0, dist = 0.85, pitch = 3) => ({ on: 'dottie', dist, yaw, pitch });
const overPlate = { pos: [0.1, 0.98, -1.34], look: [0.13, 0.62, -0.25], fov: 40, focus: 'bean' };     // north of the table, looking back over the plate
const plateCU = { pos: [0.38, 0.8, -0.95], look: [0.12, 0.52, -0.45], fov: 40, focus: PLATE };
const momLow = { pos: [-1.0, 0.55, -0.55], look: [-1.8, 1.12, 1.03], fov: 40, dolly: [0.06, 0, 0.1], focus: 'mom' };

// ---- props built in code (setup runs once)
export function setup(s) {
  const cookie = (parent, pos, rot = [0, 0, 0], scale = 1) => {
    const g = s.prim('group', [], { parent, pos, rot });
    g.scale.setScalar(scale); s.rest.get(g).s.copy(g.scale);
    s.prim('cyl', [0.045, 0.045, 0.014], { color: '#c98a4b', rough: 0.85, parent: g });
    for (let i = 0; i < 6; i++) { const a = i * 2.4 + 0.3, r = i ? 0.026 : 0.004;
      s.prim('sphere', [0.0065], { color: '#3a2214', rough: 0.6, parent: g, pos: [cos(a) * r, 0.007, sin(a) * r], cast: false }); }
    const sauce = s.prim('cyl', [0.036, 0.032, 0.004], { color: '#d3221a', emissive: '#5a0400', ei: 0.4, rough: 0.18, parent: g, pos: [0.004, 0.009, -0.003], cast: false, visible: false });
    return { g, sauce };
  };
  s.ck = {};
  s.prim('cyl', [0.135, 0.115, 0.012], { color: '#f4f1ea', rough: 0.3, pos: [PLATE[0], PLATE[1], PLATE[2]] });
  s.ck.plate = [cookie(s.scene, [PLATE[0], PLATE[1] + 0.014, PLATE[2]], [0, 0.4, 0])];
  [0, 1, 2, 3].forEach(k => { const a = k * 1.2566 + 0.5; s.ck.plate.push(cookie(s.scene, [PLATE[0] + cos(a) * 0.078, PLATE[1] + 0.013, PLATE[2] + sin(a) * 0.078], [0.05, a, 0.03])); });
  for (let i = 0; i < 6; i++) { const a = 4 * 1.2566 + 0.5 + (i - 2.5) * 0.18; s.prim('box', [0.009, 0.006, 0.009], { color: '#a8703c', rough: 0.9, pos: [PLATE[0] + cos(a) * (0.07 + (i % 2) * 0.02), PLATE[1] + 0.009, PLATE[2] + sin(a) * (0.07 + (i % 3) * 0.012)], rot: [0, i, 0], cast: false }); }
  // crumb trail from the table to the door (Mom already came by) + the half cookie she dropped
  for (let i = 0; i < 16; i++) { const u = i / 15, x = lerp(-0.05, -1.62, u) + sin(i * 2.1) * 0.05, z = lerp(-0.32, 0.86, u) + cos(i * 1.7) * 0.05;
    s.prim('box', [0.024, 0.012, 0.02], { color: '#a8703c', rough: 0.9, pos: [x, 0.006, z], rot: [0, i * 0.9, 0], cast: false }); }
  s.ck.floor = cookie(s.scene, [-1.5, 0.009, 0.74], [0, 1.1, 0], 0.9); s.ck.floor.sauce.visible = true; s.rest.get(s.ck.floor.sauce).v = true;
  // hand-held cookies (on the end of the arm)
  const inHand = () => { const c = cookie(s.prim('group', [], { pos: [0, -0.31, 0.075] }), [0, 0, 0], [PI / 2, 0, 0], 1.25); return c; };
  s.ck.bean = inHand(); s.ck.dottie = inHand(); s.ck.mom = inHand();
  s.ck.dottie.sauce.visible = s.ck.mom.sauce.visible = true; s.rest.get(s.ck.dottie.sauce).v = s.rest.get(s.ck.mom.sauce).v = true;
  s.ck.mom.g.parent.scale.setScalar(0.72); s.rest.get(s.ck.mom.g.parent).s.setScalar(0.72);       // Mom is 1.65x: keep the cookie cookie-sized
  // hot-sauce bottle: red body, cream label, green cap. One stands on the table, one lives in Bean's hand (its inner group is oriented in world space to pour)
  const bottle = parent => { const b = s.prim('group', [], { parent });
    s.prim('cyl', [0.023, 0.025, 0.1], { color: '#d01d14', rough: 0.25, parent: b, pos: [0, 0.05, 0] });
    s.prim('cyl', [0.0255, 0.0265, 0.042], { color: '#f6e7c6', rough: 0.6, parent: b, pos: [0, 0.045, 0] });
    s.prim('cyl', [0.009, 0.016, 0.03], { color: '#d01d14', rough: 0.25, parent: b, pos: [0, 0.114, 0] });
    s.prim('cyl', [0.011, 0.011, 0.02], { color: '#2f8a34', rough: 0.4, parent: b, pos: [0, 0.138, 0] });
    return b; };
  s.bottleTable = bottle(s.scene); s.bottleTable.position.set(...BOTTLE); s.rest.get(s.bottleTable).p.copy(s.bottleTable.position);
  const hold = s.bottleG = s.prim('group', [], { pos: [0, -0.3, 0.035] });
  s.bottle = s.prim('group', [], { parent: hold }); const inner = bottle(s.bottle); inner.position.y = -0.06; s.rest.get(inner).p.copy(inner.position);   // gripped around the label
  s.drips = [0, 1, 2].map(() => s.prim('sphere', [0.007], { color: '#d3221a', emissive: '#5a0400', ei: 0.4, rough: 0.2, visible: false, cast: false }));
  // steam (white puffs above a hot head) and fire puffs (from Dottie's / Mom's mouth)
  s.steam = {}; s.fire = {};
  for (const n of ['dottie', 'mom']) {
    s.steam[n] = [0, 1, 2, 3, 4, 5].map(() => s.prim('sphere', [1], { color: '#ffffff', emissive: '#ffffff', ei: 0.35, rough: 1, visible: false, cast: false }));
    s.fire[n] = [0, 1, 2, 3, 4].map(i => s.prim('sphere', [1], { color: i % 2 ? '#ffd23a' : '#ff6a12', emissive: i % 2 ? '#ffc21a' : '#ff5a00', ei: 3.2, rough: 1, visible: false, cast: false }));
    s.fire[n].light = s.addLight('point', { color: '#ff8a2a', distance: 2.2 });
  }
}

// helpers for the effects (call after the character is posed)
function steam(s, n, amt, c) {
  const ch = s.chars[n], h = ch.headPos(), sc = ch.scale;
  s.steam[n].forEach((p, i) => {
    const ph = (c.T * 0.85 + i / 6) % 1, side = i % 2 ? 1 : -1;
    p.visible = amt > 0.02;
    p.position.set(h.x + side * (0.1 + ph * 0.05) * sc, h.y + (0.06 + ph * 0.3) * sc, h.z + sin(i * 1.7) * 0.03);
    p.scale.setScalar((0.012 + ph * 0.035) * sc * amt * (1 - ph * 0.6));
  });
}
function fire(s, n, amt, c) {
  const ch = s.chars[n], h = ch.headPos(), sc = ch.scale, f = ch.facing() + (ch.head.rotation.y || 0);
  const dx = sin(f), dz = cos(f);
  s.fire[n].forEach((p, i) => {
    const ph = (c.T * 3.2 + i / 5) % 1;
    p.visible = amt > 0.05;
    const d = (0.15 + ph * 0.32) * sc;
    p.position.set(h.x + dx * d, h.y - 0.1 * sc + ph * 0.04 * sc, h.z + dz * d);
    p.scale.setScalar((0.018 + ph * 0.05) * sc * amt * (1 - ph * 0.5));
  });
  s.fire[n].light.intensity = 1.2 * amt; s.fire[n].light.position.set(h.x + dx * 0.25 * sc, h.y - 0.04, h.z + dz * 0.25 * sc);
}

// state that depends on how far the story is (pure function of the beat index, so frames can render in any order)
const ORDER = ['hook', 'spicy', 'hide', 'clock', 'door', 'sneak', 'chomp', 'warm', 'hot', 'gotcha', 'asked', 'crumbs', 'already', 'lights', 'mom', 'she', 'he', 'make', 'outro'];
const I = Object.fromEntries(ORDER.map((id, i) => [id, i]));
export function base(s, c) {
  const i = I[c.id];
  s.obj('Cake').visible = false;
  s.setClock(i > I.clock || (i === I.clock && c.t > 0.72) ? '3:00' : '2:59');
  // door: opens for Dottie, swings slowly back to ajar while she sneaks, creaks wide open in the crumbs insert, stays open for Mom
  s.setDoor(i < I.door ? 0 : i === I.door ? easeOut(seg(c.t, 0.25, 1.0)) : i === I.sneak ? kf(c.t, [[0.6, 1], [3.6, 0.3]]) : i < I.crumbs ? 0.3 : i === I.crumbs ? kf(c.t, [[0.35, 0.3], [1.45, 1]]) : 1);
  if (i > I.lights) s.setLights(1);
  const sauced = i > I.spicy;
  s.ck.plate.forEach(k => { k.sauce.visible = sauced; });
  s.ck.plate[0].g.visible = i > I.spicy && i < I.chomp;
  s.dottie.hide(); s.mom.hide();
  if (i >= I.gotcha) dottieStand(s);
  if (i > I.lights) { momAtDoor(s, c); steam(s, 'mom', 0.9, c); }
}

// Bean in bed. lean: 0 = sitting up, -74 = lying back with his head on the pillow
function beanBed(s, lean = 0, p = {}) {
  const b = s.bean.at(BS[0], BS[1], BH, BY).sit().pose({ torso: [lean, p.twist ?? 0, p.side ?? 0], head: p.head ?? [lean < -40 ? 8 : 0, 0, 0], armL: p.armL ?? [0, 14, 0], armR: p.armR ?? [0, 14, 0], lift: p.lift ?? 0 });
  if (p.auto) b.pose({ auto: p.auto });
  return b;
}
function dottieStand(s, p = {}) {
  s.dottie.group.visible = true;
  return s.dottie.at(DT2[0], DT2[1], p.h ?? DH2).hold('cookie', s.ck.dottie.g.parent, true, 'L').pose({ armL: [38, 8, 0], armR: [6, 10, 0], ...p });
}
function momAtDoor(s, c, p = {}) {
  s.mom.group.visible = true;
  return s.mom.at(DOOR[0], DOOR[1], MH).hold('cookie', s.ck.mom.g.parent, true).pose({ armL: [58, -40], armR: [64, -10], head: [-4, 0, 6], ...p })
    .expr({ eyes: 'open', brows: 'angry', mouth: 'flat', heat: 1 });
}
const bed = s => beanBed(s, -74, { armL: [30, -18, 0], head: [10, 0, 0] });

export const beats = [
  // 1 ─ HOOK: "My sister steals my cookies… EVERY. SINGLE. NIGHT."  (the cookie is already up on frame 1; plate + hot sauce behind him)
  { id: 'hook', line: 'L01', music: 'sneak',
    shots: [{ on: 'bean', dist: 0.98, yaw: -8, pitch: 3 }, { on: 'bean', dist: 0.66, yaw: 16, pitch: -1, up: -0.05 }, { on: 'bean', dist: 1.35, yaw: 34, pitch: 11 }],
    sfx: [{ at: 'w:every', name: 'thud', gain: 0.45 }, { at: 'w:single', name: 'thud', gain: 0.5 }, { at: 'w:night', name: 'thud', gain: 0.7 }],
    act(s, c) {
      const ev = c.w('every'), k = smooth(seg(c.t, ev - 0.3, ev + 0.1));
      const nod = ['every', 'single', 'night'].reduce((a, w) => a + Math.max(0, 1 - Math.abs(c.t - c.w(w) - 0.1) / 0.22), 0);
      s.bean.at(HK[0], HK[1], 0).hold('cookie', s.ck.bean.g.parent, true)
        .pose({ armR: [kf(c.t, [[0, 84], [0.6, 96]]) + sin(c.t * 3) * 3, 10, 0], armL: [lerp(0, 22, k), lerp(10, 24, k), 0], head: [-6 * nod, sin(c.t * 1.8) * 6 * (1 - k), 4 + 4 * k], torso: [4 * nod, 0, 0] })
        .expr({ eyes: k > 0.5 ? 'half' : 'open', brows: k > 0.5 ? 'angry' : 'worried', mouth: k > 0.5 ? 'frown' : 'whisper', look: [0, 0] });
    } },
  // 2 ─ the trap: he turns to the table, puts the cookie back, picks up the hot sauce and drowns the plate
  { id: 'spicy', line: 'L02', pad: [0.1, 0.6],
    shots: [overPlate, plateCU, { ...overPlate, pos: [0.2, 0.9, -1.22], fov: 37 }],
    sfx: [{ at: 0.15, name: 'whoosh', gain: 0.25 }, { at: 1.25, name: 'pop', gain: 0.35 }, { at: 1.7, name: 'pop', gain: 0.3 }, { at: 'w:extra', name: 'squeak', gain: 0.5 }, { at: 'w:spicy', name: 'sting', gain: 0.45 }],
    act(s, c) {
      const ex = c.w('extra'), sp = c.w('spicy'), t = c.t, placed = t >= 1.25, grabbed = t >= 1.7;
      const face = kf(t, [[0, 0], [0.8, 180]]);
      const shake = sin((t - ex) * 18) * 6 * seg(t, ex - 0.05, ex + 0.1) * (1 - seg(t, sp + 0.2, sp + 0.35));
      const armR = kf(t, [[0, [84, 10, 0]], [0.8, [70, -14, 0]], [1.25, [56, -34, 0]], [1.4, [56, -34, 0]], [1.7, [58, 4, 0]], [2.1, [72, -40, 0]], [sp + 0.35, [72, -40, 0]], [sp + 0.85, [56, -6, 0]]]);
      s.ck.plate[0].g.visible = placed; s.bottleTable.visible = !grabbed;
      s.bean.at(HK[0], HK[1], face).hold('cookie', s.ck.bean.g.parent, !placed).hold('bottle', s.bottleG, grabbed)
        .pose({ armR: [armR[0] + shake, armR[1], 0], armL: kf(t, [[0.6, [0, 12, 0]], [1.2, [18, 14, 0]]]),
          torso: [kf(t, [[0, 0], [0.9, 10], [1.25, 16], [1.6, 12], [2.1, 16], [sp + 0.4, 16], [sp + 0.9, 6]]), 0, 0],
          head: kf(t, [[0, [0, 0, 0]], [0.9, [-14, 0, 0]], [sp - 0.15, [-16, 0, 0]], [sp + 0.25, [4, 0, 6]]]),
          legL: sin(rad(face) * 2) * 12, legR: -sin(rad(face) * 2) * 12 })
        .expr(t > sp ? { eyes: 'happy', brows: 'raised', mouth: 'grin', blush: 0.3 } : { eyes: 'half', brows: 'angry', mouth: 'smirk', look: [0, 0.3] });
      // the bottle tips over the plate in world space (cap down) while he shakes it, then comes back upright
      const tilt = kf(t, [[1.95, 0], [ex, 150], [sp + 0.3, 150], [sp + 0.75, 0]]);
      orient(s, s.bottle, s.bean, tilt);
      const tip = s.bottle.localToWorld(new (s.bottle.position.constructor)(0, 0.09, 0)), pour = t > ex - 0.05 && t < sp + 0.3;
      s.ck.plate.forEach((k, j) => { k.sauce.visible = t > ex + 0.15 + j * 0.15; });
      s.drips.forEach((d, j) => { const ph = (c.T * 2.6 + j / 3) % 1; d.visible = pour; d.position.set(tip.x, lerp(tip.y, PLATE[1] + 0.02, ph), tip.z); });
    } },
  // 3 ─ "Shh… she's coming."  (back in bed, finger on the lips, slowly lies down)
  { id: 'hide', line: 'L03', pad: [0.1, 0.55],
    shots: [{ on: 'bean', dist: 1.0, yaw: -8, pitch: 6 }, { pos: [-1.45, 1.75, -1.25], look: [-1.98, 0.58, -2.0], fov: 38, focus: 'bean' }],
    sfx: [{ at: 'w:coming', name: 'slide', gain: 0.4 }],
    act(s, c) {
      const co = c.w('coming'), down = kf(c.t, [[co + 0.15, 0], [c.dur - 0.05, 1]]);
      beanBed(s, -74 * down, { armR: kf(c.t, [[co + 0.05, [150, -24, 0]], [co + 0.65, [30, 14, 0]]]), armL: [lerp(20, 30, down), -18, 0], head: [lerp(0, 10, down), 0, 0], auto: { idle: 0.4 } })
        .expr(down > 0.6 ? { eyes: 'closed', brows: 'neutral', mouth: 'smirk' } : { eyes: 'half', brows: 'raised', mouth: 'whisper', look: [0.5, 0] });
    } },
  // 4 ─ the clock turns 3:00
  { id: 'clock', dur: 1.4, focus: CLOCK,
    shots: [{ pos: [-0.74, 0.68, -0.95], look: [-0.92, 0.58, -2.0], fov: 32, dolly: [-0.02, -0.01, -0.14] }],
    sfx: [{ at: 0.05, name: 'tick' }, { at: 0.4, name: 'tick' }, { at: 0.72, name: 'ding' }],
    act(s, c) {
      bed(s).expr({ eyes: 'closed', mouth: 'smirk' });
      const k = seg(c.t, 0.72, 0.95), pop = 1 + 0.16 * sin(k * PI); s.obj('ClockFace').scale.set(pop, pop, 1);
    } },
  // 5 ─ the door creaks open on an empty, glowing hallway… cut: she's in the doorway rubbing her hands, then tiptoes in
  { id: 'door', dur: 2.6, music: 'stop', cuts: 2,
    shots: [{ pos: [-0.95, 1.12, -0.5], look: [-2.2, 0.85, 1.02], fov: 46, dolly: [0.02, 0, 0.08], focus: [-2.3, 0.9, 1.05] }, { on: 'dottie', dist: 1.1, yaw: 30, pitch: 6, focus: 'dottie', track: true, dolly: [0, 0, 0] }],
    sfx: [{ at: 0.25, name: 'creak' }, { at: 1.32, name: 'sparkle', gain: 0.35 }, { at: 2.05, name: 'plink', note: 0, gain: 0.4 }, { at: 2.4, name: 'plink', note: 2, gain: 0.4 }],
    act(s, c) {
      bed(s).expr({ eyes: 'closed', mouth: 'smirk' });
      if (c.t < 1.3) return;                                    // first shot: nobody in the doorway yet (she comes through on the cut)
      const tr = travel(c.t, 1.85, 2.6, ENTER.len, 0.3), p = at(ENTER, tr.d), g = gait(tr.d, 0.22, 30, sat(tr.v / tr.vmax * 1.4));
      const rub = sin(c.t * 12) * 8 * (1 - seg(c.t, 1.65, 1.85)), walk = smooth(seg(c.t, 1.65, 2.0));
      s.dottie.group.visible = true;
      s.dottie.at(p[0], p[1], lerp(95, heading(ENTER, tr.d), walk))
        .pose({ torso: [lerp(12, 16, walk), 0, g.sway * 4], legL: g.legL, legR: g.legR, lift: g.bob * 0.025 + 0.01 * walk,
          armL: [lerp(70 + rub, 64, walk), lerp(-22, 22, walk), 0], armR: [lerp(70 - rub, 64, walk), lerp(-22, 22, walk), 0], head: [6, lerp(-12, 0, walk), 0] })
        .expr({ eyes: 'happy', brows: 'raised', mouth: 'grin' });
    } },
  // 6 ─ "Cookie, cookie… come to Dottie…"  (tiptoe to the table at a sneaking pace; Bean peeks)
  { id: 'sneak', line: 'L04', pad: [0.1, 1.1], music: 'sneak',
    shots: [{ pos: [-0.45, 0.22, 0.05], look: [-1.55, 0.2, 0.72], fov: 44, focus: [-1.5, 0.2, 0.7] }, { on: 'bean', dist: 0.72, yaw: 28, pitch: 30, focus: 'bean' }, { pos: [0.42, 0.98, -1.28], look: 'dottie', track: true, fov: 40, focus: 'dottie', dolly: [0, 0, 0] }],
    sfx: [0.2, 0.7, 1.2, 1.7, 2.2, 2.7, 3.2, 3.7].map((at, i) => ({ at, name: 'plink', note: i % 5, gain: 0.45 })),
    act(s, c) {
      bed(s).expr({ eyes: c.u > 0.3 && c.u < 0.75 ? 'squint' : 'closed', brows: c.u > 0.3 && c.u < 0.75 ? 'skeptic' : 'neutral', mouth: 'smirk', look: [0.7, 0] });
      const tr = travel(c.t, 0, c.dur - 0.25, SNEAK.len, 0.45), p = at(SNEAK, tr.d), g = gait(tr.d, 0.24, 30, sat(tr.v / tr.vmax * 1.4));
      s.dottie.group.visible = true;
      s.dottie.at(p[0], p[1], angLerp(heading(SNEAK, tr.d), 180, smooth(seg(tr.d, SNEAK.len - 0.4, SNEAK.len))))
        .pose({ torso: [16, 0, g.sway * 4], legL: g.legL, legR: g.legR, lift: g.bob * 0.03 + 0.012,
          armL: [64 + sin(c.t * 5) * 10, 22, 0], armR: [64 - sin(c.t * 5) * 10, 22, 0], head: [6, sin(c.t * 3) * 14, 0] })
        .expr({ eyes: 'happy', brows: 'raised', mouth: 'smile' });
    } },
  // 7 ─ she eyes the plate, reaches, takes the middle cookie, lifts it… CHOMP
  { id: 'chomp', dur: 2.4, focus: 'dottie',
    shots: [{ ...dotCU(14, 0.85, 4), dolly: [0, 0, 0.05] }],
    sfx: [{ at: 0.9, name: 'pop', gain: 0.4 }, { at: 1.6, name: 'chomp' }, { at: 1.9, name: 'chomp', gain: 0.7 }],
    act(s, c) {
      const t = c.t, got = t > 0.9, chew = t > 1.6 ? Math.abs(sin((t - 1.6) * 8)) : 0;
      bed(s).expr({ eyes: 'squint', brows: 'skeptic', mouth: 'smirk', look: [0.7, 0] });
      s.ck.plate[0].g.visible = !got;
      s.dottie.group.visible = true;
      s.dottie.at(DT[0], DT[1], 180).hold('cookie', s.ck.dottie.g.parent, got, 'L')
        .pose({ torso: [kf(t, [[0.3, 6], [0.85, 32], [1.0, 32], [1.55, 4]]), 0, 0],
          armL: kf(t, [[0.3, [20, 4, 0]], [0.85, [34, -36, 0]], [1.0, [34, -36, 0]], [1.5, [100, -30, 0]], [1.65, [100, -30, 0]], [2.05, [82, -26, 0]]]), armR: [10, 12, 0],
          head: kf(t, [[0, [-10, 0, 0]], [0.85, [-16, 0, 0]], [1.0, [-16, 0, 0]], [1.5, [2, 0, 0]]]) })
        .expr(t > 1.6 ? { eyes: 'happy', brows: 'raised', mouth: chew > 0.5 ? 'o' : 'smile', blush: 0.4 } : { eyes: 'wide', brows: 'raised', mouth: 'grin', look: [0, 0.6] });
      orient(s, s.ck.dottie.g, s.dottie, kf(t, [[0.9, 0], [1.5, 75]]));
    } },
  // 8 ─ "Mmm… wait. Why is it… warm?"  (her head starts to glow)
  { id: 'warm', line: 'L05', music: 'stop',
    shots: [dotCU(14, 0.85, 4), { on: 'bean', dist: 0.72, yaw: 28, pitch: 30, focus: 'bean' }, dotCU(-6, 0.66, 2)],
    sfx: [{ at: 'w:wait', name: 'pop', gain: 0.4 }, { at: 'w:warm', name: 'rumble', gain: 0.6 }],
    act(s, c) {
      const wt = c.w('wait'), wm = c.w('warm'), heat = 0.65 * easeInOut(seg(c.t, wm - 0.4, c.dur));
      bed(s).expr({ eyes: c.t > wm ? 'happy' : 'squint', brows: 'skeptic', mouth: c.t > wm ? 'grin' : 'smirk', look: [0.7, 0] });
      s.dottie.group.visible = true;
      s.dottie.at(DT[0], DT[1], 180).hold('cookie', s.ck.dottie.g.parent, true, 'L')
        .pose({ torso: [4, 0, c.t > wm ? tremble(c, 0.3 * heat) : 0], armL: kf(c.t, [[0, [82, -26, 0]], [wt, [82, -26, 0]], [wt + 0.45, [94, -22, 0]]]), armR: [10, 12, 0],
          head: kf(c.t, [[0, [2, 0, 0]], [wt, [2, 0, 0]], [wt + 0.4, [-10, 0, 8]]]) })
        .expr(c.t < wt ? { eyes: 'happy', brows: 'raised', mouth: 'smile', blush: 0.4 } : c.t < wm ? { eyes: 'open', brows: 'neutral', mouth: 'flat', look: [0, 0.6] } : { eyes: 'wide', brows: 'worried', mouth: 'wobble', sweat: true, heat });
      orient(s, s.ck.dottie.g, s.dottie, 75);
      steam(s, 'dottie', heat * seg(c.t, wm + 0.3, c.dur), c);
    } },
  // 9 ─ "HOT! HOT! HOOOT!"  (she jumps, then runs a lap around the coffee table at a panicked jog, puffing fire)
  { id: 'hot', line: 'L06', pad: [0.1, 1.6], music: 'comedy', allowFast: ['dottie.armL', 'dottie.armR', 'dottie.legL', 'dottie.legR'],
    shots: [{ pos: [-1.3, 1.45, -1.92], look: 'dottie', track: true, fov: 50, focus: 'dottie', dolly: [0, 0, 0] }, beanCU(-10, 0.9, 4), { pos: [-1.5, 1.2, -0.12], look: 'dottie', track: true, fov: 46, focus: 'dottie', dolly: [0, 0, 0] }],
    sfx: [{ at: 0.05, name: 'boing', gain: 0.6 }, { at: 0.6, name: 'whoosh', gain: 0.6 }, { at: 1.8, name: 'whoosh', gain: 0.5 }, { at: 3.0, name: 'whoosh', gain: 0.5 }, { at: 4.1, name: 'whoosh', gain: 0.4 }],
    act(s, c) {
      const laugh = sin(c.t * 18);
      beanBed(s, 6 + laugh * 3, { armL: [40, 30, 0], armR: [40, 30, 0], head: [10 + laugh * 4, 24, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'grin', blush: 0.5 });
      const tr = travel(c.t, 0.45, c.dur - 0.15, RUN.len, 0.5), p = at(RUN, tr.d), amt = sat(tr.v / tr.vmax * 1.3), g = gait(tr.d, 0.5, 46, amt);
      const up = smooth(seg(c.t, 0.05, 0.45)), flail = sin(c.t * 16) * 26 * up, jump = 0.1 * sin(seg(c.t, 0.05, 0.42) * PI);
      s.dottie.group.visible = true;
      s.dottie.at(p[0], p[1], angLerp(180, heading(RUN, tr.d), smooth(seg(tr.d, 0, 0.35)))).hold('cookie', s.ck.dottie.g.parent, true, 'L')
        .pose({ legL: g.legL, legR: g.legR, armL: [lerp(94, 150, up) + flail, lerp(-22, 18, up), 0], armR: [lerp(10, 150, up) - flail, lerp(12, 18, up), 0],
          torso: [10 + 6 * amt, 0, 0], head: [12, 0, 0], lift: jump + g.bob * 0.045, auto: { blink: false } })
        .expr({ eyes: 'shock', brows: 'worried', mouth: 'scream', sweat: true, heat: 1 });
      steam(s, 'dottie', 1, c);
      fire(s, 'dottie', Math.max(sat(c.level('dottie') * 1.6 - 0.2), 0.4 * seg(c.t, 0.3, 0.5) * (1 - seg(c.t, c.dur - 0.7, c.dur - 0.2))), c);
    } },
  // 10 ─ "GOTCHA! That's for stealing my cookies!"
  { id: 'gotcha', line: 'L07',
    shots: [beanCU(-14, 0.95, 3), dotCU(-12, 0.88, 3), beanCU(4, 0.72, 2)],
    sfx: [{ at: 'w:gotcha', name: 'boing', gain: 0.6 }, { at: 'w:cookies', name: 'pop', gain: 0.4 }],
    act(s, c) {
      const g = c.w('gotcha'), pt = kf(c.t, [[g - 0.2, 0], [g + 0.15, 1.08], [g + 0.32, 1]]), laugh = sin(c.t * 18) * (1 - sat(pt));
      beanBed(s, lerp(6, 10, pt) + laugh * 3, { armL: [lerp(40, 20, pt), 24, 0], armR: [lerp(40, 92, pt), lerp(30, -4, pt), 0], head: [laugh * 5, lerp(24, 6, pt), 4], lift: 0.03 * sin(seg(c.t, g - 0.2, g + 0.3) * PI) })
        .expr({ eyes: c.t < g ? 'happy' : 'open', brows: 'raised', mouth: 'grin', blush: 0.5, look: [0.3, 0] });
      const pant = Math.abs(sin(c.t * 6));
      dottieStand(s, { torso: [12 + pant * 6, 0, 0], armL: [36, 16, 0], armR: [20, 30, 0], head: [-4, 0, 0] }).expr({ eyes: 'wince', brows: 'worried', mouth: 'o', sweat: true, heat: 0.85 });
      steam(s, 'dottie', 0.85, c);
    } },
  // 11 ─ "I wasn't stealing! Mom asked me to bring her one!"
  { id: 'asked', line: 'L08',
    shots: [dotCU(-8, 0.85, 3), beanCU(-12, 0.9, 3), dotCU(-24, 0.8, 2)],
    sfx: [{ at: 'w:mom', name: 'plink', note: 3, gain: 0.5 }],
    act(s, c) {
      const m = c.w('mom'), on = c.w('one'), th = kf(c.t, [[m - 0.35, 0], [m + 0.05, 1], [c.dur - 0.65, 1], [c.dur - 0.2, 0]]), up = kf(c.t, [[on - 0.4, 0], [on, 1]]);
      dottieStand(s, { torso: [-4, lerp(0, -18, th), 0], armR: [lerp(30, 60, th), lerp(14, -50, th), 0], armL: [lerp(40, 92, up), lerp(10, -14, up), 0], head: [6, lerp(0, -30, th), lerp(-6, 6, smooth(seg(c.t, m - 0.2, m + 0.15)))] })
        .expr({ eyes: c.t < m ? 'angry' : 'open', brows: c.t < m ? 'angry' : 'raised', mouth: 'frown', heat: lerp(0.8, 0.6, c.u) });
      steam(s, 'dottie', 0.6, c);
      const k = seg(c.t, m, m + 0.4);
      beanBed(s, 8, { armL: [20, 24, 0], armR: [kf(c.t, [[0, 92], [0.5, 20]]), 10, 0], head: [0, 6, 0] }).expr(k > 0.5 ? { eyes: 'wide', brows: 'worried', mouth: 'flat', look: [0.3, 0] } : { eyes: 'open', brows: 'raised', mouth: 'smirk', look: [0.3, 0] });
    } },
  // 12 ─ insert: a crumb trail to the door… which slowly creaks wide open
  { id: 'crumbs', dur: 1.6, music: 'stop',
    shots: [{ pos: [-0.62, 0.13, 0.0], look: [-1.75, 0.22, 0.98], fov: 42, focus: [-1.3, 0.05, 0.6], dolly: [-0.1, 0.01, 0.09] }],
    sfx: [{ at: 0.35, name: 'creak', gain: 0.8 }, { at: 0.4, name: 'rumble', gain: 0.4 }],
    act(s, c) {
      bed(s); dottieStand(s);
    } },
  // 13 ─ "Wait… Mom ALREADY ate one?"
  { id: 'already', line: 'L09',
    shots: [beanCU(-20, 0.88, 3), dotCU(-62, 0.8, 3)],
    sfx: [{ at: 'w:already', name: 'sting', gain: 0.35 }],
    act(s, c) {
      const turn = easeInOut(seg(c.t, 0.1, 0.7));
      beanBed(s, 6, { armL: [24, 20, 0], armR: [24, 20, 0], side: tremble(c, 0.3), head: [2, lerp(6, -40, turn), 0] }).expr({ eyes: 'wide', brows: 'worried', mouth: 'wobble', look: [-0.6 * turn, 0], sweat: true });
      dottieStand(s, { head: [4, lerp(0, -70, turn), 0], torso: [0, lerp(0, -20, turn), 0] }).expr({ eyes: 'wide', brows: 'worried', mouth: 'flat', look: [-0.6 * turn, 0], sweat: true, heat: 0.5 });
      steam(s, 'dottie', 0.4, c);
    } },
  // 14 ─ click. Ceiling light on: Mom in the doorway, bright red, steaming
  { id: 'lights', dur: 1.3, focus: 'mom',
    shots: [{ pos: [-0.3, 1.25, -1.35], look: [-1.8, 1.0, 1.05], fov: 48, dolly: [0.04, 0, 0.08] }],
    sfx: [{ at: 0.3, name: 'click' }, { at: 0.34, name: 'sting', gain: 0.6 }],
    act(s, c) {
      const on = c.t >= 0.3; s.setLights(on ? 1 : 0);
      beanBed(s, 6, { armL: [24, 20, 0], armR: [24, 20, 0], head: [2, -40, 0], auto: { blink: !on } }).expr({ eyes: on ? 'shock' : 'wide', brows: 'worried', mouth: 'flat', look: [-0.6, 0] });
      dottieStand(s, { head: [4, -70, 0], torso: [0, -20, 0], auto: { blink: !on } }).expr({ eyes: on ? 'shock' : 'wide', brows: 'worried', mouth: 'flat', look: [-0.6, 0], heat: 0.45 });
      if (on) { momAtDoor(s, c); steam(s, 'mom', 1, c); }
      steam(s, 'dottie', 0.35, c);
    } },
  // 15 ─ "Who… made… the SPICY cookies?"  (hoarse; a puff of fire on SPICY)
  { id: 'mom', line: 'L10',
    shots: [momLow, { on: 'mom', dist: 1.2, yaw: -10, pitch: -4 }],
    sfx: [{ at: 'w:spicy', name: 'boom' }],
    act(s, c) {
      const sp = c.w('spicy'), k = smooth(seg(c.t, sp - 0.1, sp + 0.2));
      momAtDoor(s, c, { torso: [8 * k, 0, 0], head: [-6 - 6 * k, 0, 4] }).expr({ eyes: k > 0.5 ? 'wide' : 'half', brows: 'angry', mouth: 'frown' });
      steam(s, 'mom', 1, c);
      fire(s, 'mom', sat(seg(c.t, sp, sp + 0.1) * (1 - seg(c.t, sp + 0.6, sp + 0.9))), c);
      beanBed(s, 6, { armL: [24, 20, 0], armR: [24, 20, 0], head: [2, -40, 0], side: tremble(c, 0.4), auto: { blink: false } }).expr({ eyes: 'shock', brows: 'worried', mouth: 'wobble', look: [-0.6, 0], sweat: true });
      dottieStand(s, { head: [4, -70, 0], torso: [0, -20, tremble(c, 0.4)], auto: { blink: false } }).expr({ eyes: 'shock', brows: 'worried', mouth: 'wobble', look: [-0.6, 0], sweat: true, heat: 0.4 });
    } },
  // 16 ─ "SHE did!"  (a little wind-up, then the point)
  { id: 'she', line: 'L11', music: 'panic', allowFast: ['bean.armR'],
    shots: [{ ...beanCU(-6, 0.85, 3), shake: 0.5 }],
    sfx: [{ at: 0.1, name: 'thud' }],
    act(s, c) {
      const a = kf(c.t, [[0, [24, 20, 0]], [0.1, [14, 22, 0]], [0.42, [104, 4, 0]], [0.6, [96, 4, 0]]]);
      beanBed(s, kf(c.t, [[0.1, 6], [0.42, 10]]), { armR: a, armL: [24, 20, 0], head: kf(c.t, [[0, [2, -40, 0]], [0.4, [2, 6, 0]]]), lift: 0.04 * sin(seg(c.t, 0.1, 0.45) * PI) }).expr({ eyes: 'wide', brows: 'worried', mouth: 'scream', look: [0.4, 0] });
      dottieStand(s, { head: [4, -70, 0], torso: [0, -20, 0] }).expr({ eyes: 'shock', brows: 'worried', mouth: 'o', heat: 0.4 });
      steam(s, 'dottie', 0.35, c);
    } },
  // 17 ─ "HE did!"
  { id: 'he', line: 'L12', allowFast: ['dottie.armR'],
    shots: [{ ...dotCU(-10, 0.8, 3), shake: 0.5 }],
    sfx: [{ at: 0.1, name: 'thud' }],
    act(s, c) {
      const a = kf(c.t, [[0, [10, 10, 0]], [0.1, [2, 12, 0]], [0.42, [100, 2, 0]], [0.6, [94, 2, 0]]]);
      dottieStand(s, { armR: a, head: kf(c.t, [[0, [4, -70, 0]], [0.4, [4, 0, 0]]]), torso: kf(c.t, [[0, [0, -20, 0]], [0.4, [0, 0, 0]]]), lift: 0.04 * sin(seg(c.t, 0.1, 0.45) * PI) }).expr({ eyes: 'angry', brows: 'angry', mouth: 'scream', heat: 0.4 });
      steam(s, 'dottie', 0.35, c);
      beanBed(s, 10, { armR: [96, 4, 0], armL: [24, 20, 0], head: [2, 6, 0] }).expr({ eyes: 'wide', brows: 'worried', mouth: 'o', look: [0.4, 0] });
    } },
  // 18 ─ Mom slowly takes a bite, chews… "…Make more."
  { id: 'make', line: 'L13', pad: [1.15, 0.3], focus: 'mom',
    shots: [{ on: 'mom', dist: 1.15, yaw: -6, pitch: -3 }, { on: 'mom', dist: 1.08, yaw: 12, pitch: -3, up: -0.1 }],
    sfx: [{ at: 0.5, name: 'chomp' }, { at: 0.8, name: 'chomp', gain: 0.7 }, { at: 'w:more', name: 'sparkle', gain: 0.6 }],
    act(s, c) {
      const t = c.t, mr = c.w('more'), chew = t > 0.5 && t < 1.2 ? Math.abs(sin((t - 0.5) * 8)) : 0;
      momAtDoor(s, c, { armR: kf(t, [[0, [64, -10, 0]], [0.45, [100, -40, 0]], [0.85, [100, -40, 0]], [1.2, [80, -20, 0]]]),
        head: kf(t, [[0, [-4, 0, 4]], [0.45, [2, 0, 4]], [0.85, [2, 0, 4]], [1.2, [-4, 0, 4]], [mr - 0.1, [-4, 0, 4]], [mr + 0.25, [-4, 0, 10]]]) })
        .expr(t < 1.2 && t > 0.45 ? { eyes: 'closed', brows: 'raised', mouth: chew > 0.5 ? 'o' : 'flat', heat: 1 } : t <= 0.45 ? { eyes: 'half', brows: 'angry', mouth: 'flat', heat: 1 } : { eyes: 'half', brows: 'raised', mouth: 'smirk', heat: lerp(1, 0.55, seg(t, 1.2, c.dur)) });
      orient(s, s.ck.mom.g, s.mom, kf(t, [[0.1, 0], [0.45, 75], [1.0, 75], [1.4, 20]]));
      steam(s, 'mom', lerp(1, 0.5, c.u), c);
      beanBed(s, 8, { armR: [kf(t, [[0, 96], [0.5, 20]]), 8, 0], armL: [24, 20, 0], head: kf(t, [[0, [2, 6, 0]], [0.5, [2, -40, 0]]]) }).expr({ eyes: 'wide', brows: 'raised', mouth: 'o', look: [-0.6, 0] });
      dottieStand(s, { armR: [kf(t, [[0, 94], [0.5, 10]]), 10, 0], head: kf(t, [[0, [4, 0, 0]], [0.5, [4, -70, 0]]]), torso: kf(t, [[0, [0, 0, 0]], [0.5, [0, -20, 0]]]) }).expr({ eyes: 'wide', brows: 'raised', mouth: 'o', look: [-0.6, 0], heat: 0.35 });
      steam(s, 'dottie', 0.3, c);
    } },
  // 19 ─ button: the kids look at each other… and grin (another batch tonight)
  { id: 'outro', dur: 2.4, music: 'button', cuts: 2,
    shots: [dotCU(-8, 0.82, 3), beanCU(-8, 0.86, 3)],
    sfx: [{ at: 1.0, name: 'kaching', gain: 0.7 }],
    act(s, c) {
      const t = c.t, look = smooth(seg(t, 0.1, 0.6)), arm = smooth(seg(t, 0.85, 1.45)), grin = t > 0.9, hop = t > 1.1 ? Math.abs(sin((t - 1.1) * 9)) * 0.03 * (1 - seg(t, 1.9, 2.3)) : 0;
      beanBed(s, 6, { armL: [24, 20, 0], armR: [lerp(24, 132, arm), lerp(20, 30, arm), 0], head: [2, lerp(-40, 6, look), 0], lift: hop }).expr({ eyes: grin ? 'happy' : 'open', brows: 'raised', mouth: grin ? 'grin' : 'flat', look: [0.4 * look, 0], blush: 0.4 });
      dottieStand(s, { armR: [lerp(10, 132, arm), lerp(10, 30, arm), 0], head: [4, lerp(-70, 0, look), 0], torso: [0, lerp(-20, 0, look), 0], lift: hop }).expr({ eyes: grin ? 'happy' : 'open', brows: 'raised', mouth: grin ? 'grin' : 'flat', heat: 0.3 });
      steam(s, 'dottie', 0.25, c);
    } },
];
