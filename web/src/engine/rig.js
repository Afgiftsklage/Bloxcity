// Blocky character with a pivot rig:  Root > Torso > Head / LeftArm / RightArm / LeftLeg / RightLeg
import * as THREE from 'three';
import { Face } from './face.js';
import { rad, wobble, hash } from './util.js';

export const DIM = { LEG_H: 0.30, TORSO_H: 0.30, HEAD_R: 0.145, HEAD_H: 0.25 };   // keep in sync with blender/build_assets.py

export class Character {
  constructor(name, gltf, { scale = 1, skin = '#F7C59A', head = null, leg = null, height = null, bend = false } = {}) {
    this.name = name; this.scale = scale;
    this.leg = leg ?? DIM.LEG_H * scale; this.height = height ?? (DIM.LEG_H + DIM.TORSO_H + DIM.HEAD_H) * scale;      // hip height and standing height in metres (town-life.js)
    this.headH = head ? head.h : DIM.HEAD_H; this.headR = head ? Math.max(head.w, head.h) * 0.62 : 0.16;      // head = { type:'box', w, h, d } for block-style characters
    this.group = new THREE.Group(); this.group.name = 'char_' + name; this.group.add(gltf.scene); this.group.scale.setScalar(scale);
    const g = n => gltf.scene.getObjectByName(n);
    this.root = g('Root'); this.torso = g('Torso'); this.head = g('Head');
    this.armL = g('LeftArm'); this.armR = g('RightArm'); this.legL = g('LeftLeg'); this.legR = g('RightLeg');
    this.bend = bend && this.splitLimbs(g);      // dec12: elbows + knees (opt-in per character: { bend: true })
    this.rest = new Map(); gltf.scene.traverse(o => { this.rest.set(o, { p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone() }); if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    this.face = head ? new Face(skin, { type: 'box', w: head.w * 0.96, d: head.d, y0: 0.012, height: head.h * 0.64 }) : new Face(skin, DIM.HEAD_R, 0.022, 0.16);
    this.head.add(this.face.mesh);
    this.held = {}; this.seed = hash(name.length * 7.3 + name.charCodeAt(0));
    this.reset();
  }
  // Split each one-piece arm/leg at its middle into upper + lower part with a pivot (elbow/knee) and a joint ball; the hand/shoe ride the lower part.
  // Re-uses the limb's own geometry and material, so the look is unchanged when the joint is straight.
  splitLimbs(g) {
    const ball = (r, mat) => new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12), mat);
    const split = (pivot, meshName, endName, side, kind) => {
      const m = g(meshName), end = g(endName); if (!pivot || !m || !end) return null;
      m.geometry.computeBoundingBox(); const bb = m.geometry.boundingBox;
      const top = m.position.y + bb.max.y * m.scale.y, bot = m.position.y + bb.min.y * m.scale.y, mid = (top + bot) / 2, half = (top - bot) / 2;
      const r = Math.min(bb.max.x - bb.min.x, bb.max.z - bb.min.z) * 0.5 * m.scale.x;
      const joint = new THREE.Group(); joint.name = side + kind; joint.position.set(m.position.x, mid, m.position.z); pivot.add(joint);
      const k = 0.56;                                                    // each half a little longer than half, so the parts overlap at the joint
      m.scale.y *= k; m.position.y = top - half * k;
      const low = m.clone(); low.name = meshName + 'Lower'; low.position.set(0, -half * k + (half * k - half * k), 0); low.position.y = (bot + half * k) - mid; joint.add(low);
      const jb = ball(r * 1.0, m.material); jb.name = side + kind + 'Ball'; joint.add(jb);
      end.position.y -= mid; end.position.x -= m.position.x; end.position.z -= m.position.z; joint.add(end);
      return joint;
    };
    this.elbowL = split(this.armL, 'LeftArmMesh', 'LeftHand', 'Left', 'Elbow'); this.elbowR = split(this.armR, 'RightArmMesh', 'RightHand', 'Right', 'Elbow');
    this.kneeL = split(this.legL, 'LeftLegMesh', 'LeftShoe', 'Left', 'Knee'); this.kneeR = split(this.legR, 'RightLegMesh', 'RightShoe', 'Right', 'Knee');
    return !!(this.elbowL && this.elbowR);
  }
  reset() {
    for (const [o, r] of this.rest) { o.position.copy(r.p); o.quaternion.copy(r.q); o.scale.copy(r.s); }
    this.group.visible = true; this.group.position.set(0, 0, 0); this.group.rotation.set(0, 0, 0); this.group.scale.setScalar(this.scale);
    this.faceState = {}; this.auto = { idle: 1, blink: true, talk: 1 }; this.jset = {};
    for (const k in this.held) this.held[k].visible = false;
    return this;
  }
  hide() { this.group.visible = false; return this; }
  // position on the floor (x, z), facing angle in degrees (0 = toward camera/+z, 90 = toward +x), optional height
  at(x, z, facing = 0, y = 0) { this.group.position.set(x, y, z); this.group.rotation.y = rad(facing); return this; }
  // Pose in degrees. arms: [forward, out, twist]  legs: forward  head: [up, left, tilt]  torso: [lean fwd, twist left, lean side]
  pose(p = {}) {
    const E = (o, x, y, z) => { if (o) o.rotation.set(rad(x), rad(y), rad(z), 'YXZ'); };
    if (p.torso) E(this.torso, p.torso[0] || 0, p.torso[1] || 0, -(p.torso[2] || 0));
    if (p.head) E(this.head, -(p.head[0] || 0), p.head[1] || 0, -(p.head[2] || 0));
    if (p.armL) E(this.armL, -(p.armL[0] || 0), p.armL[2] || 0, p.armL[1] || 0);
    if (p.armR) E(this.armR, -(p.armR[0] || 0), -(p.armR[2] || 0), -(p.armR[1] || 0));
    if (p.arms) { this.pose({ armL: p.arms, armR: p.arms }); }
    if (this.bend) {                                // elbows: degrees of forward flex (0 = straight); knees: degrees of backward flex
      const J = (j, k, x) => { if (j && x != null) { j.rotation.set(rad(x), 0, 0); this.jset[k] = true; } };
      J(this.elbowL, 'eL', p.elbowL != null ? -p.elbowL : p.elbows != null ? -p.elbows : null); J(this.elbowR, 'eR', p.elbowR != null ? -p.elbowR : p.elbows != null ? -p.elbows : null);
      J(this.kneeL, 'kL', p.kneeL); J(this.kneeR, 'kR', p.kneeR);
    }
    if (p.legL != null) E(this.legL, -p.legL, 0, 0);
    if (p.legR != null) E(this.legR, -p.legR, 0, 0);
    if (p.lift) this.group.position.y += p.lift;
    if (p.squash) { const s = p.squash; this.group.scale.set(this.scale * (1 + (1 - s) * 0.5), this.scale * s, this.scale * (1 + (1 - s) * 0.5)); }
    if (p.auto) Object.assign(this.auto, p.auto);
    return this;
  }
  sit() { return this.pose({ legL: 88, legR: 88 }); }
  expr(st) { Object.assign(this.faceState, st); return this; }
  hold(key, obj, on = true, hand = 'R') {   // attach a prop to a hand (right by default); on a bendy rig it rides the forearm (origin = elbow)
    if (!this.held[key] && obj) { this.held[key] = obj; (this.bend ? (hand === 'L' ? this.elbowL : this.elbowR) : (hand === 'L' ? this.armL : this.armR)).add(obj); }
    if (this.held[key]) this.held[key].visible = on; return this;
  }
  headPos(target = new THREE.Vector3()) { this.group.updateWorldMatrix(true, true); return this.head.localToWorld(target.set(0, this.headH * 0.5, 0)); }
  facing() { return this.group.rotation.y; }
  // temporal smoothing (main.js runActSmooth): the joints a shot animates, and how much each lags behind (head leads, arms follow through)
  joints() {
    if (!this._joints) this._joints = [[this.group, 'body'], [this.torso, 'body'], [this.head, 'head'], [this.armL, 'arm'], [this.armR, 'arm'], [this.legL, 'leg'], [this.legR, 'leg'],
      [this.elbowL, 'arm'], [this.elbowR, 'arm'], [this.kneeL, 'leg'], [this.kneeR, 'leg']].filter(j => j[0]);
    return this._joints;
  }
  snapshot() { return { vis: this.group.visible, pos: this.group.position.clone(), q: this.joints().map(([o]) => o.quaternion.clone()) }; }
  // automatic secondary motion: breathing, blinking, talk-bob + lip sync from the voice envelope
  finish(t, level = 0) {
    const a = this.auto, s = this.seed * 10;
    if (a.idle) {
      this.torso.rotation.z += Math.sin(t * 1.7 + s) * 0.012 * a.idle; this.torso.position.y += Math.sin(t * 2.3 + s) * 0.004 * a.idle;
      this.head.rotation.y += wobble(t * 0.9, s) * 0.035 * a.idle; this.head.rotation.x += wobble(t * 0.7, s + 3) * 0.02 * a.idle;
    }
    if (level > 0.05 && a.talk) {
      this.head.rotation.x += -level * 0.07 * a.talk + Math.sin(t * 11 + s) * 0.018 * level * a.talk;
      this.head.rotation.z += Math.sin(t * 6.3 + s) * 0.03 * level * a.talk; this.torso.rotation.x += -level * 0.02 * a.talk;
    }
    if (this.bend) {                                // relaxed arms are never dead straight: a soft elbow unless the shot posed it
      const sway = Math.sin(t * 1.3 + s) * 3 * (a.idle || 0);
      if (!this.jset.eL) this.elbowL.rotation.set(rad(-(14 + sway)), 0, 0);
      if (!this.jset.eR) this.elbowR.rotation.set(rad(-(14 - sway)), 0, 0);
      // weight shift (Mads 2026-12-10: "stiff, make them bend more naturally"): slow hip sway onto one leg, the other knee softens
      const w = Math.sin(t * 0.8 + s) * (a.idle || 0);
      this.torso.rotation.z += w * 0.025;
      if (!this.jset.kL && this.kneeL) this.kneeL.rotation.x = rad(3 + 6 * Math.max(0, w));
      if (!this.jset.kR && this.kneeR) this.kneeR.rotation.x = rad(3 + 6 * Math.max(0, -w));
      // talking hands: the elbows pump a little with the voice
      if (level > 0.05 && a.talk) { const g = rad(level * 9 * a.talk); this.elbowL.rotation.x -= g * (0.5 + 0.5 * Math.sin(t * 5.1 + s)); this.elbowR.rotation.x -= g * (0.5 + 0.5 * Math.sin(t * 4.3 + s + 1)); }
    }
    const period = 2.6 + this.seed * 1.4, ph = (t + this.seed * 5) % period;
    const st = { ...this.faceState };
    if (a.blink && ph < 0.1 && !['closed', 'happy', 'wince', 'shock', 'wide'].includes(st.eyes)) st.blink = true;
    if (level > 0.05 && st.open == null) {
      // lip-sync: openness from the voice envelope, sharpened so the mouth closes between syllables; shape (round <-> wide) changes each syllable
      st.open = Math.pow(level, 0.8);
      const syl = Math.floor(t * 7 + this.seed * 3); st.vis = ((syl * 7919 + 13) % 11) / 10;
    }
    if (st.mouth === 'chew' && st.open == null) {   // chewing: ~2.6 jaw cycles a second, head bobs along
      const ph = (t * 2.6 + this.seed) % 1; st.open = 0.5 + 0.5 * Math.sin(ph * 2 * Math.PI); st.vis = Math.floor(t * 2.6) % 2 ? 0.25 : 0.75;
      this.head.rotation.x += Math.sin(ph * 2 * Math.PI) * 0.035;
    }
    this.face.set(st);
  }
}
