// INSPECTOR SQUINT: Pebble, the family cat (22 Dec 2026, first used in episodes/squint_blink).  Built from clay in code, in metres, no glb.
//   setup(s)        { s.cat = new Cat(s, { at: [x, 0, z], face: deg }); }
//   beforeRender(s) { s.cat.update({ at, face, sit, stand, lie, head: [yaw, pitch, tilt], blink, look, tail, purr, rub, ears, t }); }
// Poses are blends of three key shapes (sit, stand, lie); there is no walk cycle: Pebble changes place on a cut.
// What makes her read as a cat at phone size: a pear-shaped sitting body, a white bib and paws, big ears, a tail that wraps the paws,
// and real lids, so the slow blink (half-shut, hold, open) is a shape everybody knows.  Nothing on her is red (the show's rule).
import * as THREE from 'three';
import { clay } from './engine/clay.js';
import { Sheet, Lid, irisTexture } from './squint-cast.js';
import { CLAY2_M } from './squint2.js';

const V = THREE.Vector3, rad = d => d * Math.PI / 180, mix = (a, b, k) => a + (b - a) * k, sat = x => Math.min(1, Math.max(0, x));
const mix3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k)), blend = (P, w) => { const o = P.sit.map(() => 0); for (const n of ['sit', 'stand', 'lie']) P[n].forEach((v, i) => { o[i] += v * w[n]; }); return o; };
const mat = (name, color, rough = 0.9, o = {}) => clay(Object.assign(new THREE.MeshStandardMaterial({ color, roughness: rough }), { name }), { ...CLAY2_M, ...o });
export const CAT_COLOURS = { fur: '#76848f', dark: '#5f6c77', white: '#ece4d4', ear: '#d6c7b6', nose: '#4a4650', iris: ['#e6e39a', '#c9cf6c', '#a3b252', '#6f8a3e', '#3d5528'] };

// a soft tube along a curve: radius r(t), squashed by sx sideways; ends capped round
class Tube extends Sheet {
  constructor(parent, m, name, nu = 24, nv = 40) { super(nu, nv, m, parent, name); }
  along(P, r, { sx = 1, cap = 0.12, up = new V(0, 1, 0) } = {}) {
    const C = new THREE.CatmullRomCurve3(P.map(p => new V(...p)), false, 'centripetal'), N = 40, rows = [];
    for (let j = 0; j <= N; j++) { const t = j / N, p = C.getPoint(t), d = C.getTangent(t), side = new V().crossVectors(d, up); if (side.lengthSq() < 1e-6) side.set(1, 0, 0); side.normalize(); const n = new V().crossVectors(side, d).normalize(); rows.push([p, side, n, d]); }
    this.update((u, v) => { const j = Math.round(v * N), [p, side, n, d] = rows[j], a = -u * Math.PI * 2, e = Math.min(v, 1 - v), k = e < cap ? Math.sqrt(Math.max(0, 1 - ((cap - e) / cap) ** 2)) : 1, rr = r(v) * k, push = e < cap ? (v < 0.5 ? -1 : 1) * (cap - e) / cap * r(v) * 0.6 : 0;
      return [p.x + (side.x * Math.cos(a) * sx + n.x * Math.sin(a)) * rr + d.x * push, p.y + (side.y * Math.cos(a) * sx + n.y * Math.sin(a)) * rr + d.y * push, p.z + (side.z * Math.cos(a) * sx + n.z * Math.sin(a)) * rr + d.z * push]; });
  }
}
const ball = (parent, m, name, r, seg = 28) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.75)), m); o.name = name; o.castShadow = o.receiveShadow = true; parent.add(o); return o; };

// key shapes, in the cat's own frame (+z = where she faces, y up, 0 = the floor under her middle).  Numbers are metres at size 1.
const SPINE = {          // rear, belly, chest, neck   [x,y,z] each
  sit: [[0, 0.070, -0.075], [0, 0.120, -0.040], [0, 0.175, 0.010], [0, 0.222, 0.036]],
  stand: [[0, 0.165, -0.125], [0, 0.158, -0.040], [0, 0.170, 0.050], [0, 0.205, 0.100]],
  lie: [[0, 0.062, -0.165], [0, 0.072, -0.055], [0, 0.074, 0.050], [0, 0.090, 0.110]],
};
const HEAD = { sit: [0, 0.275, 0.060], stand: [0, 0.262, 0.160], lie: [0, 0.120, 0.170] };
const LEGS = {          // per side (x is mirrored): front shoulder, front paw; hind hip, hind knee, hind paw
  sit: [[0.030, 0.165, 0.025], [0.028, 0.013, 0.070], [0.052, 0.085, -0.050], [0.060, 0.060, 0.020], [0.055, 0.013, 0.045]],
  stand: [[0.034, 0.150, 0.075], [0.034, 0.013, 0.085], [0.040, 0.150, -0.140], [0.044, 0.085, -0.105], [0.040, 0.013, -0.140]],
  lie: [[0.040, 0.060, 0.090], [0.034, 0.016, 0.175], [0.055, 0.060, -0.150], [0.060, 0.035, -0.090], [0.050, 0.016, -0.040]],
};
const TAIL = {
  sit: [[0, 0.030, -0.125], [0.050, 0.016, -0.120], [0.095, 0.014, -0.040], [0.085, 0.014, 0.050], [0.035, 0.016, 0.095]],
  stand: [[0, 0.180, -0.200], [0, 0.260, -0.240], [0, 0.340, -0.230], [0.015, 0.395, -0.190], [0.040, 0.405, -0.150]],
  lie: [[0, 0.060, -0.215], [0.040, 0.040, -0.270], [0.110, 0.030, -0.250], [0.140, 0.028, -0.170], [0.130, 0.030, -0.090]],
};

export class Cat {
  constructor(s, { size = 1.15, at = [0, 0, 0], face = 0, name = 'Pebble' } = {}) {
    const C = CAT_COLOURS, g = this.group = new THREE.Group(); g.name = name; s.scene.add(g); this.size = size; this.s = s;
    const fur = this.fur = mat('clay_cat_fur', C.fur), white = mat('clay_cat_white', C.white), ear = mat('clay_cat_ear', C.ear, 0.85), nose = mat('clay_cat_nose', C.nose, 0.6, { colour: 0.05 });
    this.mats = [fur, white, ear, nose];
    this.body = new Tube(g, fur, 'CatBody', 30, 44); this.bib = new Tube(g, white, 'CatBib', 20, 20);
    this.legs = ['L', 'R'].flatMap(S => [new Tube(g, fur, 'CatFront' + S, 16, 24), new Tube(g, fur, 'CatHind' + S, 16, 24)]);
    this.thighs = ['L', 'R'].map(S => ball(g, fur, 'CatThigh' + S, 0.05));
    this.paws = ['FL', 'FR', 'HL', 'HR'].map(n => ball(g, white, 'CatPaw' + n, 0.019, 18));
    this.tail = new Tube(g, fur, 'CatTail', 14, 40); this.tipM = this.tail.mesh;
    // head
    const h = this.head = new THREE.Group(); h.name = 'CatHead'; g.add(h);
    const skull = ball(h, fur, 'CatSkull', 0.064); skull.scale.set(1.12, 0.92, 0.98);
    for (const m of [1, -1]) { const ck = ball(h, fur, 'CatCheek', 0.040); ck.position.set(m * 0.038, -0.022, 0.018); ck.scale.set(1.05, 0.85, 0.9); }
    const muz = []; for (const m of [1, -1]) { const b = ball(h, white, 'CatMuzzle', 0.021, 20); b.position.set(m * 0.014, -0.030, 0.056); b.scale.set(1, 0.82, 0.85); muz.push(b); }
    const chin = ball(h, white, 'CatChin', 0.016, 18); chin.position.set(0, -0.045, 0.048); chin.scale.set(1.1, 0.7, 0.9);
    const blaze = ball(h, white, 'CatBlaze', 0.020, 18); blaze.position.set(0, 0.0, 0.058); blaze.scale.set(0.55, 1.5, 0.35);
    const ns = ball(h, nose, 'CatNose', 0.0085, 16); ns.position.set(0, -0.017, 0.073); ns.scale.set(1.35, 0.8, 0.8);
    this.mouthL = new THREE.Mesh(new THREE.TorusGeometry(0.0085, 0.0018, 6, 16, Math.PI), nose); this.mouthL.rotation.set(0, 0, Math.PI); this.mouthL.position.set(-0.0085, -0.036, 0.071); h.add(this.mouthL);
    this.mouthR = this.mouthL.clone(); this.mouthR.position.x = 0.0085; h.add(this.mouthR);
    // whiskers: three thin cream rolls a side
    const wm = new THREE.MeshStandardMaterial({ color: '#efe8da', roughness: 0.7 });
    for (const m of [1, -1]) for (let i = 0; i < 3; i++) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.0009, 0.0006, 0.075, 5), wm); w.position.set(m * 0.05, -0.030 + i * 0.006, 0.055); w.rotation.set(0, 0, m * rad(78 + i * 9)); w.rotation.y = -m * rad(18); h.add(w); }
    // ears
    this.ears = [1, -1].map(m => { const e = new THREE.Group(); e.position.set(m * 0.038, 0.044, -0.004); e.rotation.set(rad(-8), 0, m * rad(-20)); h.add(e);
      const o = new THREE.Mesh(new THREE.ConeGeometry(0.030, 0.058, 4, 1), fur); o.scale.set(1, 1, 0.45); o.rotation.y = rad(45); o.position.y = 0.024; o.castShadow = true; e.add(o);
      const i = new THREE.Mesh(new THREE.ConeGeometry(0.019, 0.040, 4, 1), ear); i.scale.set(1, 1, 0.3); i.rotation.y = rad(45); i.position.set(0, 0.020, 0.008); e.add(i); return e; });
    // eyes with lids
    const iris = new THREE.MeshStandardMaterial({ map: irisTexture(C.iris), roughness: 0.25 }), pup = new THREE.MeshStandardMaterial({ color: '#0b0c0e', roughness: 0.2 });
    const lidM = mat('clay_cat_lid', C.fur, 0.9);
    this.eyes = [1, -1].map(m => { const e = new THREE.Group(); e.position.set(m * 0.027, 0.006, 0.048); e.rotation.set(0, m * rad(16), 0); h.add(e); const R = 0.0165;
      const b = new THREE.Mesh(new THREE.SphereGeometry(R, 24, 18), iris); b.rotation.x = -Math.PI / 2; e.add(b);
      const p = new THREE.Mesh(new THREE.SphereGeometry(R * 0.5, 16, 12), pup); p.scale.set(0.55, 1.15, 0.35); p.position.z = R * 0.84; e.add(p);
      const up = new Lid(lidM, e, 'CatLidUp', R, true, 0.10), lo = new Lid(lidM, e, 'CatLidLo', R, false, 0.08); return { g: e, ball: b, pupil: p, up, lo, m }; });
    g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    s.look2fx?.seen?.add(fur); this.update({ at, face });
  }
  // w = { sit, stand, lie } weights (sum 1); blink 0..1 (1 = the slow blink, eyes nearly shut); look [x, y] (-1..1) moves pupils; purr 0..1; rub 0..1; tail 0..1 sway
  update({ at = [0, 0, 0], face = 0, sit = 1, stand = 0, lie = 0, head = [0, 0, 0], blink = 0, open = 1, look = [0, 0], tail = 0.5, purr = 0, rub = 0, ears = [0, 0], t = 0, lift = 0 } = {}) {
    const g = this.group, k = this.size, sum = sit + stand + lie || 1, w = { sit: sit / sum, stand: stand / sum, lie: lie / sum };
    const br = Math.sin(t * 2.6) * 0.0025 * (1 - w.stand * 0.5), pr = purr * Math.sin(t * 160) * 0.0006, sway = Math.sin(t * 1.3) * 0.004;
    g.position.set(at[0], at[1] + lift, at[2]); g.rotation.set(0, rad(face), 0); g.scale.setScalar(k);
    const spine = blend({ sit: SPINE.sit.flat(), stand: SPINE.stand.flat(), lie: SPINE.lie.flat() }, w); const P = [0, 1, 2, 3].map(i => spine.slice(i * 3, i * 3 + 3));
    P[2][1] += br; P[3][1] += br * 1.4; P[2][0] += rub * 0.012; P[3][0] += rub * 0.02;
    const rad0 = [0.078, 0.074, 0.064, 0.042], rr = v => { const x = v * 3, i = Math.min(2, Math.floor(x)), f = x - i; return mix(rad0[i], rad0[i + 1], f * f * (3 - 2 * f)) * (1 + br * 3 + pr * 10); };
    this.body.along(P, rr, { sx: mix(1.05, 0.92, w.stand), cap: 0.16 });
    // the white bib: a short flattened tube down the front of the chest
    const front = (p, d) => [p[0], p[1], p[2] + d];
    this.bib.along([front(mix3(P[2], P[3], 0.75), 0.022), front(mix3(P[1], P[2], 0.55), mix(0.040, 0.020, w.stand))], v => 0.030 * (1 - 0.35 * v), { sx: 1.0, cap: 0.5 });
    this.bib.mesh.scale.z = 1;
    // legs and paws
    const L = blend({ sit: LEGS.sit.flat(), stand: LEGS.stand.flat(), lie: LEGS.lie.flat() }, w), J = i => L.slice(i * 3, i * 3 + 3);
    [1, -1].forEach((m, si) => {
      const mx = p => [p[0] * m, p[1], p[2]], step = 0;
      const sh = mx(J(0)), pf = mx(J(1)), hip = mx(J(2)), kn = mx(J(3)), ph = mx(J(4));
      this.legs[si * 2].along([sh, mix3(sh, pf, 0.5), pf], v => mix(0.024, 0.017, v), { cap: 0.2 });
      this.legs[si * 2 + 1].along([hip, kn, ph], v => mix(0.030, 0.017, v), { cap: 0.2 }); this.legs[si * 2 + 1].mesh.visible = w.sit < 0.6;
      this.paws[si].position.set(pf[0], 0.011 + step, pf[2] + 0.006); this.paws[si].scale.set(1, 0.6, 1.25);
      this.paws[2 + si].position.set(ph[0], 0.011, ph[2] + 0.006); this.paws[2 + si].scale.set(1, 0.6, 1.25);
      const th = this.thighs[si], tp = mix3(mix3(hip, kn, 0.4), [m * 0.058, 0.062, -0.040], w.sit); th.position.set(...tp); th.scale.set(mix(0.62, 0.45, w.stand), mix(0.95, 0.7, w.stand), mix(1.15, 0.9, w.stand)); th.visible = w.stand < 0.95;
    });
    // tail: blend of the key curves, plus a slow sway at the tip
    const T = blend({ sit: TAIL.sit.flat(), stand: TAIL.stand.flat(), lie: TAIL.lie.flat() }, w), TP = [0, 1, 2, 3, 4].map(i => T.slice(i * 3, i * 3 + 3));
    const sw = tail * (Math.sin(t * 2.1) * 0.02 + Math.sin(t * 3.7 + 1) * 0.008); TP[3][0] += sw * 0.6; TP[4][0] += sw * 1.4; TP[4][1] += Math.max(0, sw) * 0.4 * w.sit;
    this.tail.along(TP, v => mix(0.020, 0.012, v), { cap: 0.08 });
    // head
    const hp = blend({ sit: HEAD.sit, stand: HEAD.stand, lie: HEAD.lie }, w); hp[1] += br * 1.6; hp[0] += rub * 0.03;
    this.head.position.set(...hp); this.head.rotation.set(rad(head[1]) + rub * rad(6), rad(head[0]), rad(head[2]) + rub * rad(-14), 'YXZ');
    for (const [i, e] of this.ears.entries()) { const m = i ? -1 : 1, tw = ears[i] ?? 0; e.rotation.set(rad(-8 - 12 * tw), 0, m * rad(-20 - 14 * tw)); }
    // eyes: blink = 1 is the slow blink (lids meet a little below the middle); open > 1 = wide
    for (const e of this.eyes) {
      const up = mix(mix(62, 78, sat(open - 1)), -16, blink), lo = mix(52, -4, blink * 0.9);
      e.up.shape(up, e.m * -6, 0.10); e.lo.shape(lo, e.m * 4, 0.12);
      e.pupil.position.set(look[0] * 0.006, look[1] * 0.005, 0.0165 * 0.84); e.pupil.scale.set(mix(0.55, 0.85, sat(open - 1)), 1.15, 0.35);
    }
    // mouth: a soft "w" that lifts at the corners when she is content
    const smile = purr * 0.3; this.mouthL.rotation.z = Math.PI - smile; this.mouthR.rotation.z = Math.PI + smile;
    g.updateWorldMatrix(true, true);
  }
  headWorld() { return this.head.getWorldPosition(new V()); }
}
