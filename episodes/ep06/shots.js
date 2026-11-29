// EP06 — "When your sister steals your cookies EVERY night"  (EP01 format: toy characters, the cozy room at night, ~55 s)
// Format chosen from the channel's YouTube data (Windsor.ai, 2026-11-29): see episodes/ep06/publish.md.
// Pure data + pose functions (no three.js imports) so the same file drives the renderer and tools/retime.mjs.
// Each beat: { id, line | dur, shots:[camera setups], act(stage, ctx), sfx:[{at,name,gain}], music }
//   ctx: t (s since beat start), u (0..1), dur, T (episode time), w('word') -> beat-local time of that word, level(name) -> voice loudness 0..1
// Stage space: x right, y up, z toward the viewer. Room is 4.8 x 4.8 m.  Facing 0 = toward +z, 90 = toward +x.
import { seg, smooth, easeOut, easeInOut, backOut, lerp, sat } from '../../web/src/engine/util.js';

export const characters = {
  bean:   { scale: 1.0,  skin: '#F7C59A' },
  dottie: { scale: 1.12, skin: '#F2B890' },
  mom:    { scale: 1.65, skin: '#EDB48C' },
};

// ---- blocking marks
const BS = [-1.78, -1.72], BH = 35, BY = 0.49 - 0.30 + 0.02;   // Bean sitting up in bed (same mark as EP04)
const HK = [0.13, -0.17];                                       // Bean at the coffee table (south edge), hook + trap
const PLATE = [0.12, 0.425, -0.53];                             // cookie plate near the table's south edge (top surface y 0.42)
const DT = [0.12, -0.1];                                        // Dottie at the plate
const DT2 = [-0.55, -0.25];                                     // Dottie after the run, between table and bed
const DOOR = [-1.8, 1.05], DOORWAY = [-2.0, 1.05];
const CLOCK = [-0.92, 0.57, -2.0];
const faceTo = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]) * 180 / Math.PI;
const DH2 = faceTo(DT2, BS);                                    // Dottie facing Bean's bed
const MH = 150;                                                 // Mom in the doorway, facing the kids
const mix2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const along = (pts, u) => {          // position + heading along a polyline
  const L = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])), tot = L.reduce((a, b) => a + b, 0);
  let d = sat(u) * tot, i = 0; while (i < L.length - 1 && d > L[i]) d -= L[i++];
  return { p: mix2(pts[i], pts[i + 1], L[i] ? d / L[i] : 0), h: faceTo(pts[i], pts[i + 1]) };
};
const SNEAK = [DOORWAY, [-1.35, 0.72], [-0.55, 0.3], DT];
const RC = [0.3, -0.72], RX = 0.84, RZ = 0.74;                   // the HOT-HOT-HOT lap around the coffee table
const ring = th => [RC[0] + RX * Math.sin(th), RC[1] + RZ * Math.cos(th)];
const sin = Math.sin, cos = Math.cos, PI = Math.PI;
const tremble = (c, amp = 1) => sin(c.T * 38) * 1.6 * amp;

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
  // hot-sauce bottle: red body, cream label, green cap; the inner group can be turned upside down to pour
  const hold = s.bottleG = s.prim('group', [], { pos: [0, -0.3, 0.04] });
  const b = s.bottle = s.prim('group', [], { parent: hold });
  s.prim('cyl', [0.023, 0.025, 0.1], { color: '#d01d14', rough: 0.25, parent: b });
  s.prim('cyl', [0.0255, 0.0265, 0.042], { color: '#f6e7c6', rough: 0.6, parent: b, pos: [0, -0.005, 0] });
  s.prim('cyl', [0.009, 0.016, 0.03], { color: '#d01d14', rough: 0.25, parent: b, pos: [0, 0.064, 0] });
  s.prim('cyl', [0.011, 0.011, 0.02], { color: '#2f8a34', rough: 0.4, parent: b, pos: [0, 0.088, 0] });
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
    const d = (0.13 + ph * 0.32) * sc;
    p.position.set(h.x + dx * d, h.y - 0.06 * sc + ph * 0.05 * sc, h.z + dz * d);
    p.scale.setScalar((0.018 + ph * 0.05) * sc * amt * (1 - ph * 0.5));
  });
  s.fire[n].light.intensity = 2.4 * amt; s.fire[n].light.position.set(h.x + dx * 0.25 * sc, h.y - 0.04, h.z + dz * 0.25 * sc);
}

// state that depends on how far the story is (pure function of the beat index, so frames can render in any order)
const ORDER = ['hook', 'spicy', 'hide', 'clock', 'door', 'sneak', 'chomp', 'warm', 'hot', 'gotcha', 'asked', 'crumbs', 'already', 'lights', 'mom', 'she', 'he', 'make', 'outro'];
const I = Object.fromEntries(ORDER.map((id, i) => [id, i]));
export function base(s, c) {
  const i = I[c.id];
  s.obj('Cake').visible = false;
  s.setClock(i > I.clock || (i === I.clock && c.t > 0.72) ? '3:00' : '2:59');
  s.setDoor(i < I.door ? 0 : i === I.door ? easeOut(seg(c.t, 0.25, 0.9)) : i === I.sneak ? 1 : i < I.crumbs ? 0.3 : i === I.crumbs ? lerp(0.3, 0.75, easeInOut(seg(c.t, 0.35, 1.3))) : i < I.lights ? 0.75 : 1);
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
  // 1 ─ HOOK: "My sister steals my cookies… EVERY. SINGLE. NIGHT."  (cookie held up, plate behind him)
  { id: 'hook', line: 'L01', music: 'sneak',
    shots: [{ on: 'bean', dist: 0.98, yaw: -8, pitch: 3 }, { on: 'bean', dist: 0.66, yaw: 16, pitch: -1, up: -0.05 }, { on: 'bean', dist: 1.35, yaw: 34, pitch: 11 }],
    sfx: [{ at: 'w:every', name: 'thud', gain: 0.45 }, { at: 'w:single', name: 'thud', gain: 0.5 }, { at: 'w:night', name: 'thud', gain: 0.7 }],
    act(s, c) {
      const up = easeOut(seg(c.t, 0.05, 0.4)), ev = c.w('every'), k = seg(c.t, ev - 0.15, ev + 0.1);
      const nod = ['every', 'single', 'night'].reduce((a, w) => a + Math.max(0, 1 - Math.abs(c.t - c.w(w) - 0.08) / 0.16), 0);
      s.bean.at(HK[0], HK[1], 0).hold('cookie', s.ck.bean.g.parent, true)
        .pose({ armR: [lerp(10, 96, up) + sin(c.t * 7) * 4, lerp(12, 10, up), 0], armL: [lerp(0, 22, k), lerp(10, 24, k), 0], head: [-6 * nod, sin(c.t * 1.8) * 6 * (1 - k), 4 + 4 * k], torso: [4 * nod, 0, 0] })
        .expr({ eyes: k > 0.5 ? 'half' : 'open', brows: k > 0.5 ? 'angry' : 'worried', mouth: k > 0.5 ? 'frown' : 'whisper', look: [0, 0] });
    } },
  // 2 ─ the trap: cookie back on the plate, hot sauce on everything
  { id: 'spicy', line: 'L02',
    shots: [overPlate, plateCU, { ...overPlate, pos: [0.2, 0.9, -1.22], fov: 37 }],
    sfx: [{ at: 0.1, name: 'whoosh', gain: 0.3 }, { at: 'w:extra', name: 'squeak', gain: 0.5 }, { at: 'w:spicy', name: 'sting', gain: 0.45 }],
    act(s, c) {
      const turn = easeInOut(seg(c.t, 0.0, 0.35)), place = sin(seg(c.t, 0.25, 0.85) * PI), placed = c.t > 0.6, ex = c.w('extra'), sp = c.w('spicy');
      const grab = easeOut(seg(c.t, 0.85, 1.15)), shake = c.t > ex - 0.2 ? sin((c.t - ex) * 26) * 10 : 0;
      s.ck.plate[0].g.visible = placed;
      const b = s.bean.at(HK[0], HK[1], lerp(0, 180, turn)).hold('cookie', s.ck.bean.g.parent, !placed).hold('bottle', s.bottleG, c.t > 0.85)
        .pose({ armR: [c.t < 0.85 ? lerp(20, 62, place) : lerp(20, 74, grab) + shake, 6, 0], armL: [lerp(0, 18, grab), 12, 0], torso: [lerp(0, 16, Math.max(place, grab)), 0, 0], head: [-18 * grab, 0, 0] })
        .expr(c.t > sp ? { eyes: 'happy', brows: 'raised', mouth: 'grin', blush: 0.3 } : { eyes: 'half', brows: 'angry', mouth: 'smirk', look: [0, 0.3] });
      // turn the bottle upside down over the plate while he shakes it
      s.bottle.rotation.x = lerp(0, 2.55, easeInOut(seg(c.t, ex - 0.45, ex - 0.1)));
      const pour = c.t > ex - 0.1 && c.t < ex + 1.2;
      s.ck.plate.forEach((k, j) => { k.sauce.visible = c.t > ex + 0.15 + j * 0.12; });
      s.chars.bean.group.updateWorldMatrix(true, true);
      const tip = s.bottle.localToWorld(new (s.bottle.position.constructor)(0, 0.1, 0));
      s.drips.forEach((d, j) => { const ph = (c.T * 2.6 + j / 3) % 1; d.visible = pour; d.position.set(tip.x, lerp(tip.y, PLATE[1] + 0.02, ph), tip.z); });
      void b;
    } },
  // 3 ─ "Shh… she's coming."  (back in bed, finger on the lips, lies down)
  { id: 'hide', line: 'L03',
    shots: [{ on: 'bean', dist: 1.0, yaw: -8, pitch: 6 }, { pos: [-1.45, 1.75, -1.25], look: [-1.98, 0.58, -2.0], fov: 38, focus: 'bean' }],
    sfx: [{ at: 'w:coming', name: 'slide', gain: 0.4 }],
    act(s, c) {
      const sh = c.w('shh'), co = c.w('coming'), down = easeInOut(seg(c.t, co + 0.1, co + 0.75)), finger = 1 - seg(c.t, co, co + 0.2);
      beanBed(s, -74 * down, { armR: [lerp(30, 150, finger * seg(c.t, sh - 0.2, sh + 0.05)), -24 * finger, 0], armL: [lerp(20, 30, down), -18, 0], head: [lerp(0, 10, down), 0, 0], auto: { idle: 0.4 } })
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
  // 5 ─ the door creaks open: a small silhouette rubbing her hands
  { id: 'door', dur: 1.6, focus: [-2.0, 0.9, 1.05], music: 'stop',
    shots: [{ pos: [-1.65, 1.0, -0.25], look: [-2.25, 0.9, 1.15], fov: 50, dolly: [0, 0, 0.1] }],
    sfx: [{ at: 0.25, name: 'creak' }],
    act(s, c) {
      bed(s).expr({ eyes: 'closed', mouth: 'smirk' });
      if (c.t > 0.55) {
        s.dottie.group.visible = true; const rub = sin(c.t * 22) * 8 * seg(c.t, 0.8, 1.0);
        s.dottie.at(-2.62, 1.16, 95).pose({ torso: [14, 0, 0], armL: [70 + rub, -22, 0], armR: [70 - rub, -22, 0], head: [6, -10, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'grin' });
      }
    } },
  // 6 ─ "Cookie, cookie… come to Dottie…"  (tiptoe to the table; Bean peeks)
  { id: 'sneak', line: 'L04', music: 'sneak',
    shots: [{ pos: [-0.45, 0.22, 0.05], look: [-1.55, 0.2, 0.72], fov: 44, focus: [-1.5, 0.2, 0.7] }, { on: 'bean', dist: 0.72, yaw: 28, pitch: 30, focus: 'bean' }, { on: 'dottie', dist: 0.95, yaw: -10, pitch: 6, track: true }],
    sfx: [0.2, 0.62, 1.04, 1.46, 1.88, 2.3, 2.72].map((at, i) => ({ at, name: 'plink', note: i % 5, gain: 0.5 })),
    act(s, c) {
      bed(s).expr({ eyes: c.u > 0.3 && c.u < 0.75 ? 'squint' : 'closed', brows: c.u > 0.3 && c.u < 0.75 ? 'skeptic' : 'neutral', mouth: 'smirk', look: [0.7, 0] });
      const u = easeInOut(seg(c.t, 0.05, c.dur - 0.1)), step = c.t * 2.4 * PI, mv = u > 0 && u < 1 ? 1 : 0, { p, h } = along(SNEAK, u);
      s.dottie.group.visible = true;
      s.dottie.at(p[0], p[1], lerp(h, 180, seg(u, 0.85, 1)))
        .pose({ torso: [16, 0, sin(step) * 4], legL: sin(step) * 38 * mv, legR: -sin(step) * 38 * mv, lift: Math.abs(sin(step)) * 0.03 * mv + 0.012,
          armL: [64 + sin(c.t * 5) * 10, 22, 0], armR: [64 - sin(c.t * 5) * 10, 22, 0], head: [6, sin(c.t * 3) * 14, 0] })
        .expr({ eyes: 'happy', brows: 'raised', mouth: 'smile' });
    } },
  // 7 ─ she grabs the middle cookie… CHOMP
  { id: 'chomp', dur: 1.5, focus: 'dottie',
    shots: [{ ...dotCU(14, 0.85, 4), dolly: [0, 0, 0.05] }],
    sfx: [{ at: 0.5, name: 'pop', gain: 0.4 }, { at: 0.95, name: 'chomp' }, { at: 1.22, name: 'chomp', gain: 0.7 }],
    act(s, c) {
      bed(s).expr({ eyes: 'squint', brows: 'skeptic', mouth: 'smirk', look: [0.7, 0] });
      const r = sin(seg(c.t, 0.1, 0.9) * PI * 0.5), got = c.t > 0.45, mouth = easeInOut(seg(c.t, 0.5, 0.9)), chew = c.t > 0.95 ? Math.abs(sin((c.t - 0.95) * 16)) : 0;
      s.ck.plate[0].g.visible = !got;
      s.dottie.group.visible = true;
      s.dottie.at(DT[0], DT[1], 180).hold('cookie', s.ck.dottie.g.parent, got, 'L')
        .pose({ torso: [lerp(6, 26, got ? 1 - mouth : r), 0, 0], armL: [got ? lerp(64, 128, mouth) : lerp(20, 64, r), got ? lerp(4, -26, mouth) : 4, 0], armR: [10, 12, 0], head: [lerp(-14, 6, mouth), 0, 0] })
        .expr(c.t > 0.95 ? { eyes: 'happy', brows: 'raised', mouth: chew > 0.5 ? 'o' : 'smile', blush: 0.4 } : { eyes: 'wide', brows: 'raised', mouth: 'grin', look: [0, 0.6] });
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
        .pose({ torso: [4, 0, c.t > wm ? tremble(c, 0.3 * heat) : 0], armL: [lerp(118, 96, seg(c.t, wt, wt + 0.3)), -20, 0], armR: [10, 12, 0], head: [c.t > wt ? -10 : 4, 0, c.t > wt ? 8 : 0] })
        .expr(c.t < wt ? { eyes: 'happy', brows: 'raised', mouth: 'smile', blush: 0.4 } : c.t < wm ? { eyes: 'open', brows: 'neutral', mouth: 'flat', look: [0, 0.6] } : { eyes: 'wide', brows: 'worried', mouth: 'wobble', sweat: true, heat });
      steam(s, 'dottie', heat * seg(c.t, wm + 0.3, c.dur), c);
    } },
  // 9 ─ "HOT! HOT! HOOOT!"  (fire puffs, a lap around the coffee table)
  { id: 'hot', line: 'L06', music: 'comedy',
    shots: [{ pos: [-1.0, 1.45, 1.0], look: 'dottie', track: true, fov: 50, focus: 'dottie', dolly: [0, 0, 0] }, beanCU(-10, 0.9, 4), { pos: [-0.75, 1.05, 0.95], look: 'dottie', track: true, fov: 44, focus: 'dottie', dolly: [0, 0, 0] }],
    sfx: [{ at: 0.02, name: 'boing', gain: 0.6 }, { at: 'w:hot', name: 'whoosh', gain: 0.7 }, { at: 1.0, name: 'whoosh', gain: 0.6 }, { at: 1.9, name: 'whoosh', gain: 0.6 }],
    act(s, c) {
      const laugh = sin(c.t * 18);
      beanBed(s, 6 + laugh * 3, { armL: [40, 30, 0], armR: [40, 30, 0], head: [10 + laugh * 4, 24, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'grin', blush: 0.5 });
      const run = easeInOut(seg(c.t, 0.15, c.dur - 0.05)), th0 = Math.atan2((DT[0] - RC[0]) / RX, (DT[1] - RC[1]) / RZ), th1 = Math.atan2((DT2[0] - RC[0]) / RX, (DT2[1] - RC[1]) / RZ) - 2 * PI;
      const th = lerp(th0, th1, run), p = ring(th), q = ring(th - 0.06), step = c.t * 13, end = seg(run, 0.86, 1);
      const pos = mix2(p, DT2, easeInOut(end)), flail = sin(c.t * 30) * 28;
      s.dottie.group.visible = true;
      s.dottie.at(pos[0], pos[1], run < 0.02 ? 180 : lerp(faceTo(p, q), DH2, end), 0).hold('cookie', s.ck.dottie.g.parent, true, 'L')
        .pose({ legL: sin(step) * 50 * (1 - end), legR: -sin(step) * 50 * (1 - end), armL: [150 + flail, 18, 0], armR: [150 - flail, 18, 0], torso: [10, 0, 0], head: [12, 0, 0], lift: Math.abs(sin(step)) * 0.05, auto: { blink: false } })
        .expr({ eyes: 'shock', brows: 'worried', mouth: 'scream', sweat: true, heat: 1 });
      steam(s, 'dottie', 1, c);
      fire(s, 'dottie', sat(c.level('dottie') * 1.6 - 0.2), c);
    } },
  // 10 ─ "GOTCHA! That's for stealing my cookies!"
  { id: 'gotcha', line: 'L07',
    shots: [beanCU(-14, 0.95, 3), dotCU(-12, 0.88, 3), beanCU(4, 0.72, 2)],
    sfx: [{ at: 'w:gotcha', name: 'boing', gain: 0.6 }, { at: 'w:cookies', name: 'pop', gain: 0.4 }],
    act(s, c) {
      const g = c.w('gotcha'), pt = easeOut(seg(c.t, g - 0.1, g + 0.15)), laugh = c.t < g ? sin(c.t * 18) : 0;
      beanBed(s, lerp(6, 10, pt) + laugh * 3, { armL: [lerp(40, 20, pt), 24, 0], armR: [lerp(40, 92, pt), lerp(30, -4, pt), 0], head: [laugh * 5, lerp(24, 6, pt), 4], lift: 0.03 * sin(seg(c.t, g - 0.1, g + 0.2) * PI) })
        .expr({ eyes: c.t < g ? 'happy' : 'open', brows: 'raised', mouth: 'grin', blush: 0.5, look: [0.3, 0] });
      const pant = Math.abs(sin(c.t * 9));
      dottieStand(s, { torso: [12 + pant * 6, 0, 0], armL: [36, 16, 0], armR: [20, 30, 0], head: [-4, 0, 0] }).expr({ eyes: 'wince', brows: 'worried', mouth: 'o', sweat: true, heat: 0.85 });
      steam(s, 'dottie', 0.85, c);
    } },
  // 11 ─ "I wasn't stealing! Mom asked me to bring her one!"
  { id: 'asked', line: 'L08',
    shots: [dotCU(-8, 0.85, 3), beanCU(-12, 0.9, 3), dotCU(-24, 0.7, 2)],
    sfx: [{ at: 'w:mom', name: 'plink', note: 3, gain: 0.5 }],
    act(s, c) {
      const m = c.w('mom'), th = easeOut(seg(c.t, m - 0.2, m + 0.1)) * (1 - seg(c.t, c.dur - 0.5, c.dur - 0.2)), on = c.w('one'), up = easeOut(seg(c.t, on - 0.3, on));
      dottieStand(s, { torso: [-4, lerp(0, -18, th), 0], armR: [lerp(30, 60, th), lerp(14, -50, th), 0], armL: [lerp(40, 92, up), lerp(10, -14, up), 0], head: [6, lerp(0, -30, th), c.t < m ? -6 : 6] })
        .expr({ eyes: c.t < m ? 'angry' : 'open', brows: c.t < m ? 'angry' : 'raised', mouth: 'frown', heat: lerp(0.8, 0.6, c.u) });
      steam(s, 'dottie', 0.6, c);
      const k = seg(c.t, m, m + 0.4);
      beanBed(s, 8, { armL: [20, 24, 0], armR: [lerp(92, 20, seg(c.t, 0, 0.4)), 10, 0], head: [0, 6, 0] }).expr(k > 0.5 ? { eyes: 'wide', brows: 'worried', mouth: 'flat', look: [0.3, 0] } : { eyes: 'open', brows: 'raised', mouth: 'smirk', look: [0.3, 0] });
    } },
  // 12 ─ insert: a crumb trail to the door… which slowly creaks wider
  { id: 'crumbs', dur: 1.5, music: 'stop',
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
      const turn = easeInOut(seg(c.t, 0.1, 0.6));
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
      beanBed(s, 6, { armL: [24, 20, 0], armR: [24, 20, 0], head: [2, on ? -40 : -40, 0], auto: { blink: !on } }).expr({ eyes: on ? 'shock' : 'wide', brows: 'worried', mouth: 'flat', look: [-0.6, 0] });
      dottieStand(s, { head: [4, -70, 0], torso: [0, -20, 0], auto: { blink: !on } }).expr({ eyes: on ? 'shock' : 'wide', brows: 'worried', mouth: 'flat', look: [-0.6, 0], heat: 0.45 });
      if (on) { s.setDoor(1); momAtDoor(s, c); steam(s, 'mom', 1, c); }
      steam(s, 'dottie', 0.35, c);
    } },
  // 15 ─ "Who… made… the SPICY cookies?"  (hoarse; a puff of fire on SPICY)
  { id: 'mom', line: 'L10',
    shots: [momLow, { on: 'mom', dist: 1.2, yaw: -10, pitch: -4 }],
    sfx: [{ at: 'w:spicy', name: 'boom' }],
    act(s, c) {
      const sp = c.w('spicy'), k = seg(c.t, sp - 0.05, sp + 0.15);
      momAtDoor(s, c, { torso: [8 * k, 0, 0], head: [-6 - 6 * k, 0, 4] }).expr({ eyes: k > 0.5 ? 'wide' : 'half', brows: 'angry', mouth: 'frown' });
      steam(s, 'mom', 1, c);
      fire(s, 'mom', sat(seg(c.t, sp, sp + 0.1) * (1 - seg(c.t, sp + 0.6, sp + 0.9))), c);
      beanBed(s, 6, { armL: [24, 20, 0], armR: [24, 20, 0], head: [2, -40, 0], side: tremble(c, 0.4), auto: { blink: false } }).expr({ eyes: 'shock', brows: 'worried', mouth: 'wobble', look: [-0.6, 0], sweat: true });
      dottieStand(s, { head: [4, -70, 0], torso: [0, -20, tremble(c, 0.4)], auto: { blink: false } }).expr({ eyes: 'shock', brows: 'worried', mouth: 'wobble', look: [-0.6, 0], sweat: true, heat: 0.4 });
    } },
  // 16 ─ "SHE did!"
  { id: 'she', line: 'L11', music: 'panic',
    shots: [{ ...beanCU(-6, 0.85, 3), shake: 0.5 }],
    sfx: [{ at: 0.02, name: 'thud' }],
    act(s, c) {
      const pt = easeOut(seg(c.t, 0, 0.15));
      beanBed(s, 10, { armR: [lerp(24, 96, pt), lerp(20, 4, pt), 0], armL: [24, 20, 0], head: [2, 6, 0], lift: 0.04 * sin(seg(c.t, 0, 0.2) * PI) }).expr({ eyes: 'wide', brows: 'worried', mouth: 'scream', look: [0.4, 0] });
      dottieStand(s, { head: [4, -70, 0], torso: [0, -20, 0] }).expr({ eyes: 'shock', brows: 'worried', mouth: 'o', heat: 0.4 });
      steam(s, 'dottie', 0.35, c);
    } },
  // 17 ─ "HE did!"
  { id: 'he', line: 'L12',
    shots: [{ ...dotCU(-10, 0.8, 3), shake: 0.5 }],
    sfx: [{ at: 0.02, name: 'thud' }],
    act(s, c) {
      const pt = easeOut(seg(c.t, 0, 0.15));
      dottieStand(s, { armR: [lerp(10, 94, pt), lerp(10, 2, pt), 0], head: [4, 0, 0], lift: 0.04 * sin(seg(c.t, 0, 0.2) * PI) }).expr({ eyes: 'angry', brows: 'angry', mouth: 'scream', heat: 0.4 });
      steam(s, 'dottie', 0.35, c);
      beanBed(s, 10, { armR: [96, 4, 0], armL: [24, 20, 0], head: [2, 6, 0] }).expr({ eyes: 'wide', brows: 'worried', mouth: 'o', look: [0.4, 0] });
    } },
  // 18 ─ Mom takes a bite… "…Make more."
  { id: 'make', line: 'L13', pad: [0.75, 0.3], focus: 'mom',
    shots: [{ on: 'mom', dist: 1.15, yaw: -6, pitch: -3 }, { on: 'mom', dist: 1.08, yaw: 12, pitch: -3, up: -0.1 }],
    sfx: [{ at: 0.2, name: 'chomp' }, { at: 0.45, name: 'chomp', gain: 0.7 }, { at: 'w:more', name: 'sparkle', gain: 0.6 }],
    act(s, c) {
      const bite = sin(seg(c.t, 0.0, 0.5) * PI), chew = c.t > 0.2 && c.t < 0.75 ? Math.abs(sin((c.t - 0.2) * 16)) : 0, mr = c.w('more');
      momAtDoor(s, c, { armR: [lerp(64, 120, bite), lerp(-10, -30, bite), 0], head: [-4 + 6 * bite, 0, c.t > mr ? 10 : 4] })
        .expr(c.t < 0.75 ? { eyes: 'closed', brows: 'raised', mouth: chew > 0.5 ? 'o' : 'flat', heat: 1 } : { eyes: 'half', brows: 'raised', mouth: 'smirk', heat: lerp(1, 0.55, seg(c.t, 0.75, c.dur)) });
      steam(s, 'mom', lerp(1, 0.5, c.u), c);
      beanBed(s, 8, { armR: [lerp(96, 20, seg(c.t, 0, 0.3)), 8, 0], armL: [24, 20, 0], head: [2, -40, 0] }).expr({ eyes: 'wide', brows: 'raised', mouth: 'o', look: [-0.6, 0] });
      dottieStand(s, { armR: [lerp(94, 10, seg(c.t, 0, 0.3)), 10, 0], head: [4, -70, 0], torso: [0, -20, 0] }).expr({ eyes: 'wide', brows: 'raised', mouth: 'o', look: [-0.6, 0], heat: 0.35 });
      steam(s, 'dottie', 0.3, c);
    } },
  // 19 ─ button: the kids look at each other… and grin (another batch tonight)
  { id: 'outro', dur: 2.1, music: 'button', cuts: 2,
    shots: [dotCU(-8, 0.82, 3), beanCU(-8, 0.86, 3)],
    sfx: [{ at: 0.75, name: 'kaching', gain: 0.7 }],
    act(s, c) {
      const look = easeInOut(seg(c.t, 0.1, 0.45)), grin = c.t > 0.7, hop = grin ? Math.abs(sin((c.t - 0.7) * 12)) * 0.03 * (1 - seg(c.t, 1.3, 1.6)) : 0;
      beanBed(s, 6, { armL: [24, 20, 0], armR: [grin ? 150 : 24, grin ? 30 : 20, 0], head: [2, lerp(-40, 6, look), 0], lift: hop }).expr({ eyes: grin ? 'happy' : 'open', brows: 'raised', mouth: grin ? 'grin' : 'flat', look: [0.4 * look, 0], blush: 0.4 });
      dottieStand(s, { armR: [grin ? 150 : 10, grin ? 30 : 10, 0], head: [4, lerp(-70, 0, look), 0], torso: [0, lerp(-20, 0, look), 0], lift: hop }).expr({ eyes: grin ? 'happy' : 'open', brows: 'raised', mouth: grin ? 'grin' : 'flat', heat: 0.3 });
      steam(s, 'dottie', 0.25, c);
    } },
];
