// The present with no name (blender/library/giftbox.py): loader + puppet helper for lib/char_giftbox.glb and lib/prop_giftbox.glb.
//   const kit = await loadGifts(THREE);                       // once, in setup()
//   const g = new Gift(stage, THREE, kit.monster, { tint: '#1E7A4C' });     // or kit.plain for an ordinary present
//   every frame (after stage.reset()):  g.place(x, z, facingDeg, scale).open(55).eyes(1).tongueTo(point, 1, t).tag('LILY', 1)
// Everything is restored by stage.reset() (the nodes are registered in stage.rest); materials and the tag text are set every frame by the calls.
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const sat = x => Math.max(0, Math.min(1, x)), rad = d => d * Math.PI / 180;

export async function loadGifts(THREE) {
  const gl = new GLTFLoader(), [m, p] = await Promise.all([gl.loadAsync('/models/lib/char_giftbox.glb'), gl.loadAsync('/models/lib/prop_giftbox.glb')]);
  return { monster: m.scene, plain: p.scene };
}

export class Gift {
  constructor(stage, THREE, src, { tint = '#1E7A4C', ribbon = '#C8102E', name = 'gift' } = {}) {
    this.T = THREE; this.stage = stage; this.name = name;
    const g = this.group = src.clone(true); g.name = 'gift_' + name; this.n = {};
    const own = {};                                              // this box's own copies of the materials it changes
    g.traverse(o => {
      if (o.name) this.n[o.name.replace(/_\d+$/, '')] ??= o;
      if (o.isMesh) {
        o.castShadow = !/Eye|Tongue|TagString/.test(o.name) && !/Eye|Tongue/.test(o.parent?.name || ''); o.receiveShadow = true;
        const mn = o.material.name;
        if (['gift_paper', 'gift_ribbon', 'gift_eye', 'gift_tongue'].includes(mn)) o.material = own[mn] ??= o.material.clone();
      }
    });
    this.mats = own; own.gift_paper?.color.set(tint); own.gift_ribbon?.color.set(ribbon); if (own.gift_tongue) own.gift_tongue.color.set(ribbon);
    this.monster = !!this.n.GiftTongueRoot;
    // name tag: a canvas on each face of the card
    const mk = target => { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 320; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.184, 0.115), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 })); m.name = 'GiftTagLabel'; target.add(m); return { cv, tex, key: null, mesh: m, xs: [] }; };
    this.front = mk(this.n.GiftTagFront); this.back = mk(this.n.GiftTagBack); this.tag('', 1); this._draw(this.back, 'back');
    stage.scene.add(g); g.visible = false; g.position.set(0, -60, 0); if (this.n.GiftTongueRoot) this.n.GiftTongueRoot.visible = false;
    g.traverse(o => stage.rest.set(o, { p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone(), v: o.visible }));
    if (this.monster) this.light = stage.addLight('point', { color: '#ff3b1f', distance: 2.2, parent: this.n.GiftBody, pos: [0, 0.3, 0] });
    this.open(0).eyes(0);
  }
  // on the ground at (x, z), front facing `facing` degrees (0 = toward +z), uniform scale, y = height of the floor under it
  place(x, z, facing = 0, scale = 1, y = 0) { const g = this.group; g.visible = true; g.position.set(x, y, z); g.rotation.set(0, rad(facing), 0); g.scale.setScalar(scale); this.scale = scale; return this; }
  hide() { this.group.visible = false; return this; }
  // lid angle in degrees (0 shut, 25 a peek, 60 a roar).  The teeth slide out as it opens.
  open(deg, teeth = 1) {
    this.n.GiftLidPivot.rotation.x = -rad(deg); this.lid = deg;
    if (this.monster) { const k = Math.max(0.01, sat(deg / 16) * teeth); this.n.GiftTeethLower.scale.set(1, k, 1); this.n.GiftTeethUpper.scale.set(1, k, 1); this.n.GiftTeethLower.visible = this.n.GiftTeethUpper.visible = k > 0.02; }
    return this;
  }
  // glow 0..1 (0 = eyes shut and dark), blink 0..1, hungry red light inside 0..1
  eyes(glow = 1, blink = 0, hunger = glow) {
    if (!this.monster) return this;
    for (const s of ['L', 'R']) { const e = this.n['GiftEye' + s]; e.visible = glow > 0.02; e.scale.set(1, Math.max(0.08, 1 - blink), 1); }
    this.mats.gift_eye.emissiveIntensity = 0.6 + 2.6 * glow; this.light.intensity = 0.9 * hunger; this.light.visible = hunger > 0.02;
    return this;
  }
  // squash and stretch (1 = rest; 0.8 = flattened, 1.15 = stretched) and a hop height in metres
  squash(s = 1, hop = 0) { const b = this.n.GiftBody, l = this.n.GiftLidPivot, w = 1 + (1 - s) * 0.5; b.scale.set(w, s, w); l.scale.set(w, 1, w); l.position.y = l.position.y * s; this.group.position.y += hop; return this; }
  // tongue: reaches a world point (THREE.Vector3 or [x,y,z]) by going UP out of the mouth and over the rim; ext 0..1 = how far along that path the tip is
  // (so pulling ext back to 0 drags whatever it holds over the rim and down into the box); slack 0..1 = how much it waves.  this.tip = world position of its end.
  tongueTo(target, ext = 1, t = 0, slack = 0.25) {
    if (!this.monster) return this; const T = this.T, r = this.n.GiftTongueRoot;
    if (!target || ext <= 0.01) { r.visible = false; return this; }
    r.visible = true; this.group.updateWorldMatrix(true, true); r.quaternion.identity();
    const body = r.parent, tw = Array.isArray(target) ? new T.Vector3(...target) : target.clone(), tl = body.worldToLocal(tw), R = r.position.clone();
    const h = new T.Vector3(tl.x, 0, tl.z); if (h.lengthSq() < 1e-6) h.set(0, 0, 1); h.normalize();
    const M = new T.Vector3(h.x * 0.17, Math.max(0.6, Math.min(tl.y + 0.1, 0.9)), h.z * 0.17), pts = [R, new T.Vector3(h.x * 0.05, 0.42, h.z * 0.05), M, tl];      // floor of the box, throat, over the rim, the victim
    const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + pts[i].distanceTo(pts[i - 1]));
    const at = d => { let i = 1; while (i < pts.length - 1 && d > L[i]) i++; return pts[i - 1].clone().lerp(pts[i], sat((d - L[i - 1]) / (L[i] - L[i - 1]))); };
    const tot = L.at(-1) * sat(ext), X = new T.Vector3().crossVectors(new T.Vector3(0, 1, 0), h).normalize(), P = [];
    for (let k = 0; k <= 12; k++) { const p = at(tot * k / 12); p.y += slack * 0.1 * Math.sin(t * 9 - k * 0.8) * Math.sin(Math.PI * k / 12); P.push(p); }
    let qPrev = new T.Quaternion(); const m = new T.Matrix4();
    for (let i = 0; i < 12; i++) {
      const sg = this.n['GiftTongue' + i], d = P[i + 1].clone().sub(P[i]), len = Math.max(0.004, d.length()); d.normalize();
      const Z0 = new T.Vector3().crossVectors(X, d).normalize(), X0 = new T.Vector3().crossVectors(d, Z0).normalize(), a = 0.95 + 0.45 * Math.sin(i * 0.7 + t * 3);      // twisted like a ribbon, so it never turns edge-on to the camera
      const Xa = X0.clone().multiplyScalar(Math.cos(a)).addScaledVector(Z0, Math.sin(a)), Z = new T.Vector3().crossVectors(Xa, d).normalize(), q = new T.Quaternion().setFromRotationMatrix(m.makeBasis(Xa, d, Z));
      sg.quaternion.copy(qPrev.clone().invert().multiply(q)); qPrev = q;
      if (i === 0) sg.position.copy(R).sub(r.position); else sg.position.set(0, this._len, 0);
      for (const nm of ['GiftTongueSeg' + i, 'GiftTongueLine' + i]) { const o = this.n[nm]; if (o) { o.scale.y = len / 0.11; o.scale.z = 2.2; o.position.y = len / 2; } }
      this._len = len;
    }
    for (const nm of ['GiftTongueTipL', 'GiftTongueTipR']) if (this.n[nm]) this.n[nm].position.y = this._len + 0.04;
    this.tip = body.localToWorld(P[12].clone());
    return this;
  }
  // name tag: text on the "TO:" line (written = 0..1 how much of it has been written), flip 0..1 turns the card over (0 = the back faces out), swing in degrees
  tag(text = '', written = 1, flip = 1, swing = 0) {
    const key = text + '|' + Math.round(written * 40); if (this.front.key !== key) { this.front.key = key; this._draw(this.front, 'front', text, written); }
    const p = this.n.GiftTagPivot; p.rotation.set(0, Math.PI * (1 - flip), rad(swing));
    return this;
  }
  // world position of the pen tip while the name is being written (call after tag())
  penPoint(written = 1) {
    const xs = this.front.xs, n = xs.length; if (!n) return this.front.mesh.localToWorld(new this.T.Vector3(-0.05, -0.02, 0.004));
    const a = Math.min(n - 0.001, Math.max(0, written * n)), i = Math.floor(a), f = a - i, px = xs[i][0] + (f - 0.5) * xs[i][1], py = 212 + Math.sin(f * 9.4 + i) * 34;
    this.group.updateWorldMatrix(true, true); return this.front.mesh.localToWorld(new this.T.Vector3((px / 512 - 0.5) * 0.184, (0.5 - py / 320) * 0.115, 0.004));
  }
  _draw(face, side, text = '', written = 1) {
    const c = face.cv.getContext('2d'), W = 512, H = 320; c.fillStyle = '#F7EBCF'; c.fillRect(0, 0, W, H);
    c.strokeStyle = '#C8102E'; c.lineWidth = 10; c.strokeRect(14, 14, W - 28, H - 28);
    if (side === 'front') {
      c.fillStyle = '#7A1420'; c.font = 'bold 96px "DejaVu Sans", sans-serif'; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText('TO:', 40, 150);
      c.strokeStyle = '#7A1420'; c.lineWidth = 6; c.beginPath(); c.moveTo(40, 268); c.lineTo(W - 40, 268); c.stroke();
      // a kid's handwriting: every letter a little off, drawn one after another
      const n = text.length, shown = written * n; let x = 60, fs = 118;
      c.fillStyle = '#1B2A6B'; c.font = `bold ${fs}px "DejaVu Sans", sans-serif`;
      const full = [...text].reduce((a, ch) => a + c.measureText(ch).width + 10, 0); if (full > W - 110) { fs = Math.floor(fs * (W - 110) / full); c.font = `bold ${fs}px "DejaVu Sans", sans-serif`; }
      const k10 = fs / 118; face.xs = [];
      for (let i = 0; i < n; i++) {
        const k = sat(shown - i), ch = text[i], w = c.measureText(ch).width, h = Math.sin(i * 12.9 + n) * 0.5; face.xs.push([x + w / 2, w]);
        if (k > 0) { c.save(); c.translate(x + w / 2, 252 + h * 10); c.rotate(h * 0.16 - 0.05); c.transform(1, 0, -0.18, 1, 0, 0);
          c.beginPath(); c.rect(-w / 2 - 6, -110, (w + 12) * k, 140); c.clip(); c.fillText(ch, -w / 2, 0); c.restore(); }
        x += w + 10 * k10;
      }
    } else { c.fillStyle = '#C8102E'; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(96 + i * 80, 160 + (i % 2 ? 50 : -50), 16, 0, 7); c.fill(); } }
    face.tex.needsUpdate = true;
  }
}
