// GAG KIT (27 Dec 2026): physical comedy as reusable staged actions, called from script.json, so a Short with props and gags needs no hand-staged code.
// tools/autostage.mjs reads script.json "stage.gags" and writes `const G = makeGags([...])` into the episode's shots.js; this file does the rest at render time.
//
//   "stage": { "gags": [
//     { "prop": "table",  "do": "place",  "at": 0, "pos": [0, 0, -0.6] },                                  // furniture and dressing: from frame 1
//     { "prop": "mug",    "do": "place",  "pos": [0.5, 0.62, -1.6] },
//     { "prop": "mug",    "do": "push",   "line": "L01", "dir": [1, 0, 0], "fall": 0 },                     // nudged over the edge, tumbles, lands
//     { "prop": "fries",  "do": "hold",   "line": "L02", "who": "mom", "hand": "R" },                       // in a hand (the arm reaches for it)
//     { "prop": "cake",   "do": "slide",  "line": "L10", "to": [0.2, 0.62, -1.6] },                         // along a surface
//     { "prop": "cake",   "do": "throw",  "line": "L10", "at": "+1.2", "to": { "on": "dottie", "hand": "R" } },   // an arc
//     { "prop": "bag",    "do": "drop",   "line": "L09", "to": { "on": "squint", "head": true } },           // falls straight down, squash on landing
//     { "prop": "coffee", "do": "squirt", "line": "L09", "from": { "prop": "mug", "up": 0.04 }, "dir": [0.9, 0.5, 0.2] },
//     { "prop": "balloon","do": "pop",    "line": "L01", "at": "+13", "dur": 5, "pos": { "on": "bean", "head": true, "side": 0.16 } },   // grows for dur, then bursts
//     { "prop": "fry",    "kind": "giantfry", "do": "reel", "line": "L07", "path": [[..],[..],..], "by": 0.6 },  // a long thing (rope, taped fries) slides along itself toward its start
//     { "prop": "cake",   "do": "follow", "line": "L10", "path": "fry", "up": 0.03 },                        // rides the far end of a reeled path
//     { "do": "pratfall", "line": "L05", "who": "bean" },                                                    // falls flat on his back (stays down; "dur" 0 = no get-up)
//     { "do": "reach",    "line": "L06", "who": "mom", "to": { "prop": "fry" } },                            // an arm toward a point or a prop
//     { "do": "paw",      "line": "L01", "who": "pebble", "to": { "prop": "bag" } },                         // the Squint cat's front paw pushes
//     { "prop": "pencils","do": "reveal", "line": "L03", "pos": { "prop": "mug", "up": 0.05 } },             // pops into place (scale overshoot)
//     { "prop": "x",      "do": "hide",   "line": "L05" },
//     { "prop": "thermometer", "do": "level", "line": "L09", "to": 1, "drip": true }                    // the thermometer's red column (0..1) and cocoa drip
//   ] }
// Every gag: "until" (a when.js time: dur = until - start, e.g. a balloon that bursts on a word), "line" (its time base = the line's beat start), "at" (when.js time 'b:l03+0.4' | 'e:l03' | seconds; "+0.4" = after the line's start), "dur" (s).
// Positions: [x, y, z] | { on: who, hand: 'R'|'L' | head: true | fwd, up, side } | { prop: id, up, fwd, side } | { path: id } (its far end now).
// A prop is an id; its look is a preset (PRESETS below) named by "kind" (default: the id without trailing digits), "lib:cat" = a library GLB the episode loads.
// One prop's gags run in time order; each starts where the previous one left it. Deterministic in t (render workers draw frames out of order).
import * as THREE from 'three';

const V = THREE.Vector3, sat = x => Math.min(1, Math.max(0, x)), mix = (a, b, k) => a + (b - a) * k, sm = x => { x = sat(x); return x * x * (3 - 2 * x); };
const easeOut = x => 1 - (1 - sat(x)) ** 2, easeIn = x => sat(x) ** 2, DEG = Math.PI / 180;
const hash = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ---------------------------------------------------------------- the props (procedural, origin at the bottom middle, metres at the kids' toy scale)
const M = (color, o = {}) => new THREE.MeshStandardMaterial({ name: 'clay_gag', color, roughness: 0.7, ...o });
const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m; };
function label(text, w = 0.07, h = 0.035, bg = '#fff', fg = '#c02424') {
  if (!globalThis.document) return new THREE.Group();
  const c = document.createElement('canvas'); c.width = 256; c.height = Math.round(256 * h / w); const x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); x.fillStyle = fg; x.font = `bold ${Math.round(c.height * 0.62)}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(text, c.width / 2, c.height / 2 + 2, c.width * 0.92); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ name: 'gag_label', map: t, roughness: 0.6 }));
}
const fryStick = (len = 0.08, mat = M('#f2c14e'), w = 0.012) => mesh(new THREE.BoxGeometry(w, w, len), mat);
export const PRESETS = {
  table: ({ w = 1.0, d = 0.55, h = 0.44, color = '#9a6a43' }) => { const g = new THREE.Group(), m = M(color, { roughness: 0.55 }); g.add(mesh(new THREE.BoxGeometry(w, 0.04, d), m, 0, h - 0.02, 0));
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(mesh(new THREE.BoxGeometry(0.04, h - 0.04, 0.04), m, sx * (w / 2 - 0.05), (h - 0.04) / 2, sz * (d / 2 - 0.05))); g.userData.top = h; return g; },
  counter: ({ w = 1.2, d = 0.5, h = 0.62, color = '#e9e2d4', top = '#7b8a92' }) => { const g = new THREE.Group(); g.add(mesh(new THREE.BoxGeometry(w, h - 0.03, d), M(color), 0, (h - 0.03) / 2, 0)); g.add(mesh(new THREE.BoxGeometry(w + 0.03, 0.03, d + 0.03), M(top, { roughness: 0.4 }), 0, h - 0.015, 0)); g.userData.top = h; return g; },
  plate: () => { const g = new THREE.Group(); g.add(mesh(new THREE.CylinderGeometry(0.1, 0.085, 0.014, 32), M('#f4f1ea', { roughness: 0.35 }), 0, 0.007, 0)); return g; },
  fries: ({ n = 9 }) => { const g = PRESETS.plate({}), m = M('#f2c14e'); for (let i = 0; i < n; i++) { const f = fryStick(0.07 + 0.03 * hash(i), m); f.position.set((hash(i + 3) - 0.5) * 0.1, 0.02 + 0.008 * (i % 3), (hash(i + 7) - 0.5) * 0.08); f.rotation.set(0, hash(i + 11) * 3, 0.1); g.add(f); } return g; },
  fry: ({ len = 0.16 }) => { const g = new THREE.Group(); const f = fryStick(len, M('#f2c14e'), 0.022); f.rotation.x = Math.PI / 2; f.position.y = len / 2; g.add(f); return g; },          // a hand prop: big enough to read in a fist at phone size
  cake: ({ whole = false }) => { const g = PRESETS.plate({}); const sponge = M('#e8b86b'), icing = M('#f48fb1', { roughness: 0.5 });
    if (whole) { g.add(mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.06, 32), sponge, 0, 0.044, 0)); g.add(mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.014, 32), icing, 0, 0.08, 0)); g.add(mesh(new THREE.SphereGeometry(0.012, 12, 8), M('#d62828'), 0, 0.094, 0)); }
    else { const geo = new THREE.CylinderGeometry(0.08, 0.08, 0.06, 16, 1, false, 0, Math.PI / 3); g.add(mesh(geo, sponge, -0.03, 0.044, -0.02)); const top = new THREE.CylinderGeometry(0.082, 0.082, 0.014, 16, 1, false, 0, Math.PI / 3); g.add(mesh(top, icing, -0.03, 0.08, -0.02)); g.add(mesh(new THREE.SphereGeometry(0.011, 12, 8), M('#d62828'), 0.0, 0.094, 0.01)); }
    return g; },
  mug: ({ color = '#3f7cc4', text = null }) => { const g = new THREE.Group(), m = M(color, { roughness: 0.35 }); const body = new THREE.CylinderGeometry(0.04, 0.036, 0.09, 28, 1, true); g.add(mesh(body, new THREE.MeshStandardMaterial({ name: 'clay_gag', color, roughness: 0.35, side: THREE.DoubleSide }), 0, 0.045, 0));
    g.add(mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.008, 28), m, 0, 0.004, 0)); const h = mesh(new THREE.TorusGeometry(0.022, 0.0065, 10, 20), m, 0.045, 0.048, 0); h.rotation.z = Math.PI / 2; h.rotation.y = Math.PI / 2; g.add(h);
    if (text) { const l = label(text, 0.05, 0.022, '#fff', '#222'); l.position.set(0, 0.05, 0.0405); g.add(l); } return g; },
  mughalf: ({ color = '#3f7cc4' }) => { const g = new THREE.Group(); g.add(mesh(new THREE.CylinderGeometry(0.04, 0.036, 0.09, 16, 1, true, 0, Math.PI), new THREE.MeshStandardMaterial({ name: 'clay_gag', color, roughness: 0.35, side: THREE.DoubleSide }), 0, 0.045, 0)); return g; },
  pencils: () => { const g = new THREE.Group(); ['#e63946', '#2a9d8f', '#f4a261', '#457b9d', '#8ac926'].forEach((c, i) => { const p = mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.12, 6), M(c), (i - 2) * 0.012, 0.06, ((i % 2) - 0.5) * 0.012); p.rotation.z = (i - 2) * 0.12; g.add(p); const tip = mesh(new THREE.ConeGeometry(0.005, 0.014, 6), M('#f1d7a6'), 0, 0.067, 0); p.add(tip); }); return g; },
  balloon: ({ color = '#e63946' }) => { const g = new THREE.Group(); const b = mesh(new THREE.SphereGeometry(0.1, 28, 20), M(color, { roughness: 0.25, metalness: 0.05 }), 0, 0.12, 0); b.scale.set(1, 1.18, 1); g.add(b); g.add(mesh(new THREE.ConeGeometry(0.012, 0.02, 10), M(color), 0, 0.012, 0)); return g; },
  feather: () => { const g = new THREE.Group(); const vane = mesh(new THREE.SphereGeometry(0.05, 16, 10), M('#f7f3e8', { roughness: 0.9 }), 0, 0.075, 0); vane.scale.set(0.35, 1.6, 0.08); g.add(vane); g.add(mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.18, 6), M('#ddd2b8'), 0, 0.075, 0.004)); return g; },
  remote: () => { const g = new THREE.Group(); g.add(mesh(new THREE.BoxGeometry(0.04, 0.015, 0.14), M('#23262b', { roughness: 0.4 }), 0, 0.0075, 0)); g.add(mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.004, 10), M('#e63946'), 0, 0.017, 0.045)); return g; },
  bowl: ({ scoop = '#fff1d0' }) => { const g = new THREE.Group(); g.add(mesh(new THREE.SphereGeometry(0.07, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshStandardMaterial({ name: 'clay_gag', color: '#7fb3d5', side: THREE.DoubleSide, roughness: 0.35 }), 0, 0.07, 0));
    g.children[0].rotation.x = 0; g.add(mesh(new THREE.SphereGeometry(0.045, 18, 12), M(scoop, { roughness: 0.8 }), 0, 0.075, 0)); g.add(mesh(new THREE.SphereGeometry(0.035, 18, 12), M('#f4a3b4', { roughness: 0.8 }), 0.03, 0.1, 0.01)); return g; },
  bag: ({ text = 'EVIDENCE' }) => { const g = new THREE.Group(); g.add(mesh(new THREE.BoxGeometry(0.13, 0.15, 0.05), M('#c4352b', { roughness: 0.75 }), 0, 0.075, 0)); const l = label(text, 0.11, 0.03, '#fff', '#c4352b'); l.position.set(0, 0.085, 0.0255); g.add(l); return g; },
  sock: () => { const g = new THREE.Group(), m = M('#9b5de5'); const a = mesh(new THREE.CapsuleGeometry(0.02, 0.07, 6, 12), m, 0, 0.055, 0); g.add(a); const f = mesh(new THREE.CapsuleGeometry(0.02, 0.04, 6, 12), m, 0, 0.02, 0.025); f.rotation.x = Math.PI / 2; g.add(f); return g; },
  badge: () => { const g = new THREE.Group(); const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.022 : 0.05, a = i / 10 * Math.PI * 2 + Math.PI / 2; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    const m = mesh(new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false }), M('#f2c14e', { metalness: 0.6, roughness: 0.3 }), 0, 0.05, 0); g.add(m); return g; },
  jar: () => { const g = new THREE.Group(); g.add(mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.13, 24), new THREE.MeshStandardMaterial({ name: 'gag_glass', color: '#cfe8f2', roughness: 0.1, transparent: true, opacity: 0.45 }), 0, 0.065, 0));
    g.add(mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.02, 24), M('#c0392b'), 0, 0.14, 0)); for (let i = 0; i < 5; i++) g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.008, 16), M('#b07a43'), 0, 0.012 + i * 0.018, 0)); return g; },
  fruitbowl: () => { const g = PRESETS.bowl({ scoop: '#e63946' }); g.children.slice(1).forEach(o => g.remove(o)); [['#e63946', 0.02, 0], ['#f4a261', -0.025, 0.01], ['#8ac926', 0, -0.025], ['#ffd60a', 0.0, 0.025]].forEach(([c, x, z], i) => g.add(mesh(new THREE.SphereGeometry(0.03, 14, 10), M(c), x, 0.08 + (i % 2) * 0.01, z))); return g; },
  cushion: () => { const g = new THREE.Group(); const c = mesh(new THREE.SphereGeometry(0.09, 24, 14), M('#ff6fa5', { roughness: 0.5 }), 0, 0.022, 0); c.scale.set(1, 0.25, 1); g.add(c); g.add(mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.04, 10), M('#ff6fa5'), 0, 0.02, 0.1)).rotation.x = Math.PI / 2; return g; },
  box: ({ w = 0.2, h = 0.2, d = 0.2, color = '#c8a26b' }) => { const g = new THREE.Group(); g.add(mesh(new THREE.BoxGeometry(w, h, d), M(color), 0, h / 2, 0)); return g; },
  ball: ({ r = 0.06, color = '#e63946' }) => { const g = new THREE.Group(); g.add(mesh(new THREE.SphereGeometry(r, 20, 14), M(color, { roughness: 0.4 }), 0, r, 0)); return g; },
  bell: ({ color = '#e0b13a' }) => { const g = new THREE.Group(), m = M(color, { roughness: 0.3, metalness: 0.6 }); g.add(mesh(new THREE.CylinderGeometry(0.02, 0.05, 0.06, 24, 1, true), new THREE.MeshStandardMaterial({ name: 'clay_gag', color, roughness: 0.3, metalness: 0.6, side: THREE.DoubleSide }), 0, 0.03, 0));
    g.add(mesh(new THREE.SphereGeometry(0.02, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), m, 0, 0.06, 0)); g.add(mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.07, 10), M('#7a4a2a'), 0, 0.105, 0)); g.add(mesh(new THREE.SphereGeometry(0.009, 10, 8), M('#444'), 0, 0.006, 0)); return g; },      // a hand bell, handle up
  broom: () => { const g = new THREE.Group(); g.add(mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.9, 10), M('#a8743f'), 0, 0.55, 0)); const h = mesh(new THREE.BoxGeometry(0.2, 0.12, 0.04), M('#d9b65a', { roughness: 0.95 }), 0, 0.06, 0); g.add(h);
    g.add(mesh(new THREE.BoxGeometry(0.21, 0.025, 0.045), M('#c0392b'), 0, 0.12, 0)); return g; },
  bucket: ({ color = '#3a86ff' }) => { const g = new THREE.Group(); g.add(mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.16, 24, 1, true), new THREE.MeshStandardMaterial({ name: 'clay_gag', color, roughness: 0.45, side: THREE.DoubleSide }), 0, 0.08, 0));
    g.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.008, 24), M(color), 0, 0.004, 0)); const h = mesh(new THREE.TorusGeometry(0.088, 0.004, 6, 24, Math.PI), M('#888', { metalness: 0.5 }), 0, 0.16, 0); g.add(h); return g; },
  duster: () => { const g = new THREE.Group(); g.add(mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.2, 8), M('#5a3a22'), 0, 0.1, 0));
    ['#f15bb5', '#fee440', '#00bbf9', '#9b5de5', '#f15bb5', '#00f5d4'].forEach((c, i) => { const f = mesh(new THREE.SphereGeometry(0.03, 10, 8), M(c, { roughness: 0.95 }), Math.cos(i) * 0.02, 0.23 + (i % 3) * 0.02, Math.sin(i) * 0.02); f.scale.set(0.7, 1.5, 0.7); g.add(f); }); return g; },
  tray: ({ color = '#c9ccd1' }) => { const g = new THREE.Group(), m = M(color, { roughness: 0.3, metalness: 0.4 }); g.add(mesh(new THREE.BoxGeometry(0.34, 0.012, 0.22), m, 0, 0.006, 0));
    for (const [x, z, w, d] of [[0, 0.11, 0.34, 0.01], [0, -0.11, 0.34, 0.01], [0.17, 0, 0.01, 0.22], [-0.17, 0, 0.01, 0.22]]) g.add(mesh(new THREE.BoxGeometry(w, 0.03, d), m, x, 0.015, z)); g.userData.top = 0.012; return g; },
  pizzabox: ({ text = 'PIZZA', open = 0 }) => { const g = new THREE.Group(), m = M('#d8b47c', { roughness: 0.9 }); g.add(mesh(new THREE.BoxGeometry(0.3, 0.035, 0.3), m, 0, 0.0175, 0));
    const lid = new THREE.Group(); lid.position.set(0, 0.035, -0.15); lid.rotation.x = -open * 1.9; const top = mesh(new THREE.BoxGeometry(0.3, 0.006, 0.3), m, 0, 0.003, 0.15); lid.add(top);
    const l = label(text, 0.2, 0.06, '#d8b47c', '#c0392b'); l.rotation.x = -Math.PI / 2; l.position.set(0, 0.007, 0.15); lid.add(l); g.add(lid); g.userData.top = 0.041; return g; },
  // the fake-sick episode (sick1-5): a big cartoon thermometer whose red column is driven by "level" gags (0 = empty, 1 = PING at the top; "drip": true shows a brown cocoa drip on the tip)
  thermometer: ({ len = 0.3 }) => { const g = new THREE.Group(), glass = M('#f4f7fa', { roughness: 0.25 }), red = M('#e02020', { roughness: 0.4 });
    g.add(mesh(new THREE.CapsuleGeometry(0.016, len, 6, 16), glass, 0, len / 2 + 0.03, 0)); g.add(mesh(new THREE.SphereGeometry(0.026, 18, 12), red, 0, 0.026, 0));
    for (let i = 1; i < 6; i++) g.add(mesh(new THREE.BoxGeometry(0.012, 0.003, 0.003), M('#333'), 0.014, 0.05 + i * len / 6.5, 0.012));
    const col = mesh(new THREE.BoxGeometry(0.011, 1, 0.011), red); col.geometry.translate(0, 0.5, 0); col.position.set(0, 0.04, 0.009); col.scale.y = len * 0.3; col.name = 'ThermoColumn'; g.add(col);
    const drip = mesh(new THREE.SphereGeometry(0.014, 12, 10), M('#6b3d1f', { roughness: 0.2 }), 0, len + 0.05, 0.01); drip.scale.set(1, 1.5, 1); drip.visible = false; drip.name = 'ThermoDrip'; g.add(drip);
    g.userData.column = { mesh: col, max: len * 0.95 }; g.userData.drip = drip; return g; },
  // New Year props (the newyear Short, 28 Dec 2026): a big popcorn bowl (empty: true = only crumbs), a floor pillow, a party hat, and a TV whose screen counts down
  popcorn: ({ empty = false, color = '#e8574a' }) => { const g = new THREE.Group(), bowl = mesh(new THREE.CylinderGeometry(0.11, 0.075, 0.09, 28, 1, true), new THREE.MeshStandardMaterial({ name: 'clay_gag', color, side: THREE.DoubleSide, roughness: 0.45 }), 0, 0.045, 0);
    g.add(bowl); g.add(mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.01, 24), M(color), 0, 0.005, 0)); [0, 1, 2, 3].forEach(i => { const b = mesh(new THREE.TorusGeometry(0.11 - 0.0001, 0.006, 6, 28), M('#ffffff'), 0, 0.015 + i * 0.022, 0); b.rotation.x = Math.PI / 2; b.scale.setScalar(1 - (3 - i) * 0.11); g.add(b); });
    const pm = M('#fff3c4', { roughness: 0.9 }), n = empty ? 5 : 70; for (let i = 0; i < n; i++) { const a = hash(i) * 6.283, r = (empty ? 0.05 : 0.095) * Math.sqrt(hash(i + 5)), y = empty ? 0.02 : 0.075 + 0.05 * (1 - r / 0.095) * hash(i + 9);
      const k = mesh(new THREE.IcosahedronGeometry(0.013 + 0.005 * hash(i + 2), 0), pm, Math.cos(a) * r, y, Math.sin(a) * r); k.rotation.set(hash(i + 3) * 3, hash(i + 4) * 3, 0); g.add(k); } return g; },
  pillow: ({ color = '#5b8def' }) => { const g = new THREE.Group(), c = mesh(new THREE.SphereGeometry(0.2, 24, 14), M(color, { roughness: 0.9 }), 0, 0.07, 0); c.scale.set(1, 0.38, 0.85); g.add(c); return g; },
  partyhat: ({ color = '#ffcf3f' }) => { const g = new THREE.Group(); g.add(mesh(new THREE.ConeGeometry(0.06, 0.17, 20), M(color, { roughness: 0.5 }), 0, 0.085, 0)); g.add(mesh(new THREE.SphereGeometry(0.02, 10, 8), M('#ff5b45'), 0, 0.175, 0)); return g; },
  tv: ({ w = 0.78, h = 0.46 }) => { const g = new THREE.Group(); g.add(mesh(new THREE.BoxGeometry(w + 0.05, h + 0.05, 0.05), M('#1d1f24', { roughness: 0.4 }), 0, h / 2 + 0.03, 0));
    if (!globalThis.document) return g; const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ name: 'gag_screen', map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.8, roughness: 0.4 })); scr.position.set(0, h / 2 + 0.03, 0.026); g.add(scr);
    g.userData.tv = { c, tex, shown: null }; return g; },
  // a blanket over a lying body (place it on the sofa over a "lie" gag; the face stays out at one end)
  blanket: ({ w = 0.62, h = 0.2, d = 0.3, color = '#8fb8de' }) => { const g = new THREE.Group(), b = mesh(new THREE.CapsuleGeometry(d / 2, w - d, 8, 20), M(color, { roughness: 0.95 }), 0, h / 2, 0); b.rotation.z = Math.PI / 2; b.scale.set(h / d, 1, 1); g.add(b); return g; },
  // a hand-held cookie, upright so the face reads; ~2x real size (the almost Short, 28 Dec 2026)
  cookie: ({ r = 0.045 }) => { const g = new THREE.Group(); const c = mesh(new THREE.CylinderGeometry(r, r, 0.012, 24), M('#c98a4b', { roughness: 0.8 }), 0, r, 0); c.rotation.x = Math.PI / 2; g.add(c);
    [[-0.015, 0.012], [0.017, 0.02], [0.002, -0.016], [-0.02, -0.012], [0.02, -0.008]].forEach(([x, y]) => g.add(mesh(new THREE.SphereGeometry(0.0065, 8, 6), M('#4a2c17'), x, r + y, 0.006))); return g; },
  slice: () => { const g = new THREE.Group(); const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(-0.07, 0.17); s.quadraticCurveTo(0, 0.19, 0.07, 0.17); s.lineTo(0, 0);      // a held pizza slice, tip down, ~2x real size so it reads in a fist
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false }); g.add(mesh(geo, M('#f6c453', { roughness: 0.7 }), 0, 0, -0.006));
    const crust = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.15, 10), M('#c98a3d'), 0, 0.177, 0); crust.rotation.z = Math.PI / 2; g.add(crust);
    [[-0.02, 0.1], [0.025, 0.12], [0, 0.06]].forEach(([x, y]) => g.add(mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.004, 14), M('#c0392b'), x, y, 0.008).rotateX(Math.PI / 2))); return g; },
  phone: () => { const g = new THREE.Group(); g.add(mesh(new THREE.BoxGeometry(0.05, 0.1, 0.008), M('#1d1f24', { roughness: 0.3 }), 0, 0.05, 0)); g.add(mesh(new THREE.PlaneGeometry(0.044, 0.088), new THREE.MeshStandardMaterial({ name: 'gag_screen', color: '#000', emissive: '#6ec6ff', emissiveIntensity: 0.8 }), 0, 0.05, 0.0042)); return g; },
};
// a long thing that slides along itself (giant taped fry, rope, scarf): rebuilt every frame from its path
const PATHS = { giantfry: { r: 0.008, color: '#f2c14e', sides: 4 }, rope: { r: 0.008, color: '#c8a26b', sides: 8 }, tape: { r: 0.004, color: '#d8d8d8', sides: 4 } };
// how long each action takes when the script gives no dur (s)
const DUR = { move: 0.6, lie: 0, place: 0, reveal: 0.3, hide: 0, hold: null, throw: 0.6, slide: 1.0, drop: 0.5, push: 1.1, pop: 3.0, squirt: 1.6, reel: 2.0, follow: null, pratfall: 0, reach: null, paw: 1.0, shake: 1.0, spin: 0.6, grow: 1.0, level: 0.35, count: 0 };
export const GAG_ACTIONS = Object.keys(DUR);
const kindOf = g => g.kind ?? String(g.prop ?? '').replace(/[_\d]+$/, '');

// ---------------------------------------------------------------- makeGags
// opts: { draft, clay: fn(group) for the Squint clay look, holdUp: { name: metres } }
export function makeGags(list = [], opts = {}) {
  const props = {}, chars = list.filter(g => !g.prop), byProp = {};
  for (const g of list) if (g.prop) (byProp[g.prop] ??= []).push(g);
  let when = null, T = null;      // resolved on the first base() call (ctx.tm = when.js for this timeline)
  const tOf = g => { const base = g.line ? when(`b:${g.line.toLowerCase()}`) : 0; if (g.at == null) return base; if (typeof g.at === 'number') return g.line ? base + g.at : g.at; if (/^[+-]/.test(g.at)) return base + +g.at; return when(g.at); };
  const durOf = (g, next) => { if (g.dur != null) return g.dur; if (g.until) return Math.max(0.1, when(g.until) - g.t); const d = DUR[g.do]; if (d != null) return d; if (next) return Math.max(0.1, next.t - g.t); return g.line ? Math.max(0.3, when(`e:${g.line.toLowerCase()}`) + 0.3 - g.t) : 1; };
  function resolveTimes() {
    for (const gs of Object.values(byProp)) { for (const g of gs) g.t = tOf(g); gs.sort((a, b) => a.t - b.t); gs.forEach((g, i) => { g.d = durOf(g, gs[i + 1]); }); }
    for (const g of chars) { g.t = tOf(g); g.d = durOf(g, null); }
  }
  function setup(s) {
    for (const [id, gs] of Object.entries(byProp)) {
      const g0 = gs.find(g => g.kind || g.size || g.color || g.text) ?? gs[0], kind = kindOf(g0);
      let obj;
      if (gs.every(g => g.do === 'squirt')) obj = new THREE.Group();                 // a stream has no body of its own
      else if (PATHS[kind]) { const P = { ...PATHS[kind], ...g0 }, m = M(P.color); obj = mesh(new THREE.BufferGeometry(), m); obj.userData.path = { pts: (gs.find(g => g.path && Array.isArray(g.path))?.path ?? [[0, 0.5, 0], [0.5, 0.5, 0]]).map(p => new V(...p)), r: P.r, sides: P.sides, color: P.color, band: P.band, bandColor: P.bandColor }; obj.frustumCulled = false; }
      else if (kind.startsWith('lib:')) { const src = s.lib?.[kind.slice(4)]; obj = src ? src.clone(true) : PRESETS.box({}); if (src) src.visible = false; if (g0.scale) obj.scale.setScalar(g0.scale); }
      else { const make = PRESETS[kind]; if (!make) throw new Error(`gags: no preset "${kind}" for prop "${id}" (have ${Object.keys(PRESETS).join(', ')}, ${Object.keys(PATHS).join(', ')}, lib:<name>)`); obj = make(g0); }
      obj.name = 'Gag_' + id; obj.visible = false; if (g0.size) obj.scale.multiplyScalar(g0.size); obj.userData.baseScale = obj.scale.clone();
      opts.clay?.(obj); s.scene.add(obj); props[id] = obj;
    }
    // shared particles: shards, drops, crumbs (one instanced mesh, matrices written per frame)
    const N = 260; parts = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshStandardMaterial({ name: 'clay_gag_drops', roughness: 0.3 }), N); parts.count = 0; parts.frustumCulled = false; parts.castShadow = false;
    parts.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3); s.scene.add(parts);
    puddle = mesh(new THREE.CircleGeometry(1, 28), M('#5b3a1e', { roughness: 0.15 })); puddle.rotation.x = -Math.PI / 2; puddle.visible = false; puddle.castShadow = false; s.scene.add(puddle);
  }
  let parts = null, puddle = null, pn = 0; const tmpM = new THREE.Matrix4(), tmpC = new THREE.Color(), Qd = new THREE.Quaternion();
  const dot = (p, r, color) => { if (!parts || pn >= parts.instanceMatrix.count) return; tmpM.compose(p, Qd, new V(r, r, r)); parts.setMatrixAt(pn, tmpM); parts.setColorAt(pn, tmpC.set(color)); pn++; };

  // ---- where things are, now
  const charHold = (s, who, hand = 'R') => {
    const c = s.chars?.[who];
    if (!c) { if (who === 'pebble' && s.cat) return s.cat.headWorld().add(new V(0, -0.12, 0.06)); return new V(0, 0.5, 0); }
    if (who === 'squint') { const g = c.group, f = new V(0, 0, 1).applyQuaternion(g.quaternion); return new V(g.position.x + f.x * 0.1, g.position.y + 0.62, g.position.z + f.z * 0.1); }
    const h = c.group.getObjectByName(hand === 'L' ? 'LeftHand' : 'RightHand'); if (h) { c.group.updateWorldMatrix(true, true); return h.getWorldPosition(new V()); }
    return c.group.position.clone().add(new V(0, 0.4 * c.scale, 0));
  };
  const bodyPoint = (s, who, { fwd = 0.22, up = null, side = 0 } = {}) => {
    const c = s.chars?.[who]; if (!c) { if (who === 'pebble' && s.cat) return s.cat.group.position.clone().add(new V(0, up ?? 0.2, 0)); if (who === 'moss' && s.moss) return s.moss.position.clone().add(new V(0, up ?? 0.45, 0)); return new V(0, up ?? 0.5, 0); }
    const g = c.group, q = g.quaternion, f = new V(0, 0, 1).applyQuaternion(q), r = new V(-1, 0, 0).applyQuaternion(q);
    return g.position.clone().addScaledVector(f, fwd).addScaledVector(r, side).add(new V(0, up ?? (c.height ?? 0.85 * c.scale) * 0.5, 0));
  };
  const headTop = (s, who) => { const c = s.chars?.[who]; if (!c) return bodyPoint(s, who, { fwd: 0, up: 0.5 }); if (who === 'squint') return c.group.position.clone().add(new V(0, 0.82, 0)); c.group.updateWorldMatrix(true, true); return c.head.localToWorld(new V(0, c.headH ?? 0.25, 0)); };
  function where(s, p, t, depth = 0) {
    if (p == null) return null;
    if (Array.isArray(p)) return new V(...p);
    const off = new V(p.side ?? 0, p.up ?? 0, p.fwd ?? 0);
    if (p.prop) { const st = stateOf(s, p.prop, t, depth + 1); return st ? st.pos.clone().add(off) : new V(); }
    if (p.path) { const o = props[p.path]; return o?.userData.end ? o.userData.end.clone().add(off) : new V(); }
    if (p.on) { if (p.hand) return charHold(s, p.on, p.hand).add(off); if (p.head) return headTop(s, p.on).add(new V(p.side ?? 0, p.up ?? 0, p.fwd ?? 0)); return bodyPoint(s, p.on, p); }
    return new V(p.x ?? 0, p.y ?? 0, p.z ?? 0);
  }
  // a prop's state at time t: { pos, rot (Euler), scale, vis, extra }
  function stateOf(s, id, t, depth = 0) {
    const gs = byProp[id]; if (!gs || depth > 6) return null;
    let st = { pos: new V(), rot: new THREE.Euler(), scale: 1, vis: false, k: null };
    for (let i = 0; i < gs.length; i++) {
      const g = gs[i]; if (g.t > t && i > 0) break;
      const u = g.d > 0 ? sat((t - g.t) / g.d) : 1, lt = t - g.t, prev = st, from = prev.pos.clone(), before = g.t > t;
      if (before) { st = { ...prev, vis: false }; if (g.do === 'place' && (g.at == null || g.at === 0) && !g.line) st = { ...st, vis: true, pos: where(s, g.pos, t, depth) }; break; }
      const P = (x) => where(s, x, g.t + Math.min(lt, g.d || 0), depth);
      switch (g.do) {
        case 'place': st = { pos: where(s, g.pos ?? g.to, t, depth), rot: new THREE.Euler(0, (g.face ?? 0) * DEG, 0), scale: 1, vis: true }; break;
        case 'reveal': { const k = easeOut(u); st = { pos: where(s, g.pos ?? g.to, t, depth) ?? from, rot: new THREE.Euler(0, (g.face ?? 0) * DEG, 0), scale: k < 1 ? k * (1 + 0.25 * Math.sin(k * Math.PI)) : 1, vis: true }; break; }
        case 'hide': st = { ...prev, vis: false }; break;
        case 'hold': { const end = g.d ? g.t + g.d : Infinity; if (t > end) { st = { ...prev, vis: g.keep !== false, pos: charHold(s, g.who, g.hand), held: false }; break; }
          const hc = s.chars?.[g.who], hp = charHold(s, g.who, g.hand).add(new V(0, g.up ?? (hc ? 0.03 * (hc.scale ?? 1) : 0), 0)), k = sm(lt / 0.25), c = s.chars?.[g.who]; st = { pos: from.lerp(hp, prev.vis ? k : 1), rot: new THREE.Euler(0, c ? c.group.rotation.y + (g.face ?? 0) * DEG : 0, (g.tilt ?? 0) * DEG), scale: 1, vis: true, held: g };
          if (g.shake) st.pos.x += Math.sin(lt * 23) * 0.02 * g.shake; break; }
        case 'throw': { const to = P(g.to), h = g.h ?? 0.25, p = from.clone().lerp(to, u); p.y += 4 * h * u * (1 - u); st = { pos: p, rot: new THREE.Euler(u * (g.spin ?? 2) * Math.PI * 2 * (u < 1 ? 1 : 0), prev.rot.y, 0), scale: 1, vis: true }; if (u >= 1 && g.to?.hand) st.pos = to; break; }
        case 'slide': { const to = P(g.to), k = g.ease === 'in' ? easeIn(u) : sm(u); st = { pos: from.clone().lerp(to, k), rot: new THREE.Euler(0, prev.rot.y, Math.sin(lt * 18) * 0.04 * (u < 1 ? 1 : 0)), scale: 1, vis: true }; break; }
        case 'drop': { const to = P(g.to) ?? new V(from.x, 0, from.z), top = g.from ? where(s, g.from, t, depth) : to.clone().add(new V(0, g.h ?? 0.6, 0)), k = easeIn(u), p = top.clone().lerp(to, k), land = lt - g.d;
          const sq = land > 0 ? 1 - 0.3 * Math.exp(-land * 9) * Math.cos(land * 30) : 1; st = { pos: p, rot: new THREE.Euler(0, prev.rot.y, (1 - u) * 0.6), scale: sq, sy: true, vis: true, landed: land > 0 }; break; }
        case 'push': { const dir = new V(...(g.dir ?? [1, 0, 0])).normalize(), nudge = g.nudge ?? 0.14, a = 0.55, fallY = g.fall ?? 0, onto = g.onto ? where(s, g.onto, t, depth) : null;
          const edge = (g.from ? where(s, g.from, t, depth) : from).clone().addScaledVector(dir, nudge), land = onto ?? edge.clone().addScaledVector(dir, g.out ?? 0.18).setY(fallY);
          if (u < a) { const k = sm(u / a) * 0.85 + 0.15 * (u / a); st = { pos: (g.from ? where(s, g.from, t, depth) : from).clone().addScaledVector(dir, nudge * k), rot: new THREE.Euler(0, prev.rot.y, 0), scale: 1, vis: true }; }
          else { const v = (u - a) / (1 - a), p = edge.clone().lerp(land, v); p.y = mix(edge.y, land.y, easeIn(v)) + 0.05 * Math.sin(v * Math.PI); const axis = new V(dir.z, 0, -dir.x); st = { pos: p, rot: new THREE.Euler(axis.x * v * 2.6, prev.rot.y, axis.z * v * 2.6), scale: 1, vis: true, landed: u >= 1 }; }
          break; }
        case 'pop': { const at = where(s, g.pos ?? g.to, t, depth) ?? from, burst = g.d; if (lt < burst) { const k = mix(g.from ?? 0.25, g.big ?? 1.6, sm(lt / burst) * 0.7 + 0.3 * (lt / burst)); st = { pos: at, rot: new THREE.Euler(0, 0, Math.sin(lt * 3) * 0.08), scale: k * (1 + 0.02 * Math.sin(lt * 40)), vis: true }; }
          else { st = { pos: at, rot: prev.rot, scale: 0, vis: false, burst: lt - burst, color: g.color ?? '#e63946', size: g.big ?? 1.6 }; } break; }
        case 'reel': case 'follow': case 'squirt': st = { ...prev, vis: g.do === 'squirt' ? prev.vis : true, pos: g.do === 'follow' ? (() => { const o = props[g.path]; return o?.userData.end ? o.userData.end.clone().add(new V(g.side ?? 0, g.up ?? 0, g.fwd ?? 0)) : from; })() : prev.pos }; break;
        case 'shake': st = { ...prev, rot: new THREE.Euler(prev.rot.x, prev.rot.y, Math.sin(lt * 28) * 0.18 * (1 - u)) }; break;
        case 'spin': st = { ...prev, rot: new THREE.Euler(prev.rot.x, prev.rot.y + sm(u) * Math.PI * 2 * (g.turns ?? 1), prev.rot.z) }; break;
        case 'grow': st = { ...prev, scale: mix(prev.scale || 1, g.to ?? 2, sm(u)) }; break;
        case 'bite': { const hc = s.chars?.[g.who], bit = u > 0.5 ? (g.left ?? 0.6) : 1; st = { ...prev, pos: hc ? charHold(s, g.who, g.hand).add(new V(0, g.up ?? 0.03 * (hc.scale ?? 1), 0)) : prev.pos, scale: (prev.scale || 1) * bit, vis: true, held: true, bite: lt - g.d * 0.5 }; break; }   // the hand brings it to the mouth, a chunk goes (crumbs), back down
        default: break;
      }
    }
    return st;
  }
  // ---- the path props (reel): their points slide toward the start by `by` (0..1 of the length) over the action
  function drawPath(s, id, t) {
    const o = props[id], P = o.userData.path, gs = byProp[id]; let shift = 0;
    for (const g of gs) if (g.do === 'reel' && t >= g.t) shift += (g.by ?? 0.6) * sm((t - g.t) / g.d);
    const curve = new THREE.CatmullRomCurve3(P.pts, false, 'centripetal'), len = 1 - Math.min(0.98, shift), n = 90, pts = [];
    for (let i = 0; i <= n; i++) { const v = i / n * len; pts.push(curve.getPointAt(Math.min(1, v + 0))); }
    // the far part follows the track toward the start: sample the curve from 0..len, so the far end moves along it, and wobble a little while it moves
    const moving = gs.some(g => g.do === 'reel' && t >= g.t && t <= g.t + g.d);
    if (moving) pts.forEach((p, i) => { p.y += Math.sin(i * 0.7 + t * 30) * 0.003; });
    o.userData.end = pts.at(-1).clone();
    o.geometry.dispose(); const geo = o.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, P.r, P.sides, false);
    // tape bands every `band` metres, fixed to the thing itself: they travel toward the start while it is reeled in, so the pull reads on screen
    if (P.band !== 0) { const L = curve.getLength(), band = P.band ?? 0.09, ring = P.sides + 1, col = new Float32Array(geo.attributes.position.count * 3), a = new THREE.Color(P.color), b = new THREE.Color(P.bandColor ?? '#f4f4f0');
      for (let i = 0; i <= n; i++) { const sArc = (i / n * len + shift) * L, on = (sArc % band) < band * 0.18, c = on ? b : a; for (let j = 0; j < ring; j++) col.set([c.r, c.g, c.b], (i * ring + j) * 3); }
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); if (!o.material.vertexColors) { o.material.vertexColors = true; o.material.color.set('#ffffff'); o.material.needsUpdate = true; } }
    o.userData.start = pts[0].clone();
  }
  // ---- particles of a moment: burst shards, squirt drops, landing puffs
  function particles(s, t) {
    pn = 0; puddle.visible = false;
    for (const [id, gs] of Object.entries(byProp)) for (const g of gs) {
      if (g.do === 'pop') { const lt = t - g.t - g.d; if (lt < 0 || lt > 0.7) continue; const c = where(s, g.pos ?? g.to, t).add(new V(0, 0.12 * (g.big ?? 1.6), 0));
        for (let i = 0; i < 28; i++) { const a = hash(i) * Math.PI * 2, e = (hash(i + 50) - 0.3) * 1.6, v = 1.6 + hash(i + 9) * 1.4, d = new V(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)); dot(c.clone().addScaledVector(d, v * lt).add(new V(0, -2.5 * lt * lt, 0)), 0.012 * (1 - lt / 0.7) + 0.004, g.color ?? '#e63946'); } }
      if (g.do === 'squirt') { const end = g.t + g.d + (g.tail ?? 0); if (t < g.t || t > end + 0.6) continue; const from = where(s, g.from, t), dir = new V(...(g.dir ?? [1, 0.4, 0])).normalize(), sp = g.speed ?? 1.6, life = g.life ?? 0.7, rate = g.rate ?? 40;
        const on = t <= end; let landX = null;
        for (let i = 0; i < 40; i++) { const born = Math.floor((t - g.t) * rate) / rate - i / rate; if (born < -1e-6 || g.t + born > end) continue; const age = t - g.t - born; if (age < 0 || age > life) continue;   // born: seconds after the stream starts
          const p = from.clone().addScaledVector(dir, sp * age).add(new V(0, -4.9 * age * age, 0)); const floor = g.floor ?? 0; if (p.y < floor) { p.y = floor + 0.004; landX = p; } dot(p, (g.drop ?? 0.018) * (0.8 + 0.4 * hash(Math.round(born * rate))), g.color ?? '#6b4423'); }
        if (g.puddle !== false) { const k = sat((t - g.t - 0.4) / Math.max(0.5, end - g.t)); if (k > 0) { const lp = from.clone().addScaledVector(dir, sp * life * 0.8); lp.y = (g.floor ?? 0) + 0.003; puddle.position.copy(lp); puddle.scale.setScalar(0.04 + 0.16 * k); puddle.visible = true; puddle.material.color.set(g.color ?? '#5b3a1e'); } }
        if (!on && t > end + life) continue; }
      if (g.do === 'bite') { const lt = t - g.t - g.d * 0.5; if (lt < 0 || lt > 0.6) continue; const c = stateOf(s, id, t)?.pos; if (!c) continue;       // crumbs off the bitten end
        for (let i = 0; i < 14; i++) { const a = hash(i + 3) * Math.PI * 2, v = 0.35 + 0.4 * hash(i + 21); dot(c.clone().add(new V(Math.cos(a) * v * lt, 0.12 + 0.6 * lt * hash(i + 7) - 2.6 * lt * lt, Math.sin(a) * v * lt * 0.6 + 0.04)), 0.009 * (1 - lt / 0.6) + 0.003, g.color ?? '#e0a83a'); } }
      if ((g.do === 'drop' || g.do === 'push') && g.puff !== false) { const lt = t - g.t - g.d; if (lt < 0 || lt > 0.5) continue; const st = stateOf(s, id, t); const c = st.pos;
        for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, r = 0.05 + lt * 0.5; dot(c.clone().add(new V(Math.cos(a) * r, 0.02 + lt * 0.15 * hash(i), Math.sin(a) * r)), 0.022 * (1 - lt / 0.5) + 0.004, '#efe7da'); } }
    }
    parts.count = pn; parts.instanceMatrix.needsUpdate = true; if (parts.instanceColor) parts.instanceColor.needsUpdate = true;
  }
  // ---- bodies: reach for a held prop or a point, fall over, the cat's paw
  const tq = new THREE.Quaternion();
  function aimArm(s, who, side, target, k = 1) {
    const c = s.chars?.[who]; if (!c || k <= 0.01) return;
    if (c.dim && opts.grab) { const J = ['arm', 'elbow', 'hand'].map(x => c[x + side]).filter(Boolean), old = J.map(o => o.quaternion.clone()); opts.grab(c, side, target.toArray(), { hand: 'grip' }); if (k < 1) J.forEach((o, i) => o.quaternion.copy(old[i].slerp(o.quaternion.clone(), k))); return; }
    if (who === 'squint') { const q = c; const a = q['arm' + side]; if (a) a.quaternion.slerp(tq.setFromEuler(new THREE.Euler(-80 * DEG, 0, (side === 'R' ? -8 : 8) * DEG)), k); return; }
    const arm = c['arm' + side]; if (!arm) return; c.group.updateWorldMatrix(true, true);
    const sh = arm.getWorldPosition(new V()), d = target.clone().sub(sh), inv = c.group.getWorldQuaternion(new THREE.Quaternion()).invert(); d.applyQuaternion(inv);
    const fwd = Math.atan2(d.z, -d.y) / DEG, out = Math.atan2((side === 'R' ? -1 : 1) * d.x, Math.hypot(d.y, d.z)) / DEG, P = { ['arm' + side]: [mix(c.last['arm' + side]?.[0] ?? 0, Math.max(-30, Math.min(170, fwd)), k), mix(c.last['arm' + side]?.[1] ?? 0, Math.max(-20, Math.min(80, out)), k), 0], ['elbow' + side]: mix(14, 8, k) };
    c.pose(P);
  }
  function bodies(s, t) {
    // reel with a puller: hand over hand on the start of the path
    for (const [id, gs] of Object.entries(byProp)) for (const g of gs) if (g.do === 'reel' && g.who && t >= g.t - 0.2 && t <= g.t + g.d + 0.3) {
      const o = props[id], st0 = o?.userData.path?.pts[0]; if (!st0) continue; const k = sm((t - g.t + 0.2) / 0.2) * (1 - sm((t - g.t - g.d) / 0.3)), ph = (t - g.t) * (g.rate ?? 2.2) * Math.PI;
      for (const [side, off] of [['R', 0], ['L', Math.PI]]) { const u = 0.5 + 0.5 * Math.sin(ph + off), p = st0.clone().lerp(o.userData.path.pts[1], 0.15 + 0.6 * u); aimArm(s, g.who, side, p, k); }
    }
    // held props pull the holder's arm to them (the prop rides the hand afterwards, so pose first)
    for (const [id, gs] of Object.entries(byProp)) for (const g of gs) if (g.do === 'hold' && t >= g.t - 0.25 && t <= (g.d ? g.t + g.d : Infinity) + 0.25) {
      const k = sm((t - g.t + 0.25) / 0.25) * (g.d ? 1 - sm((t - g.t - g.d) / 0.25) : 1); const c = s.chars?.[g.who]; if (!c) continue;
      aimArm(s, g.who, g.hand ?? 'R', bodyPoint(s, g.who, { fwd: (g.high ? 0.42 : 0.3) * (c.scale ?? 1), up: (c.height ?? 0.85 * (c.scale ?? 1)) * (g.high ? 0.66 : 0.5) }), k);          // high: held up in front of the face, clear of the head
      if (g.both) aimArm(s, g.who, (g.hand ?? 'R') === 'R' ? 'L' : 'R', bodyPoint(s, g.who, { fwd: 0.3 * (c.scale ?? 1), up: (c.height ?? 0.85) * 0.5 }), k);
    }
    for (const [id, gs] of Object.entries(byProp)) for (const g of gs) if (g.do === 'bite' && t >= g.t - 0.3 && t <= g.t + g.d + 0.4) {     // bite: the arm lifts the prop to the mouth and lowers it again
      const c = s.chars?.[g.who]; if (!c) continue; const lt = t - g.t, up = sm((lt + 0.3) / 0.35), down = sm((lt - g.d * 0.6) / 0.4), k = up * (1 - down * 0.7), h = c.height ?? 0.85 * (c.scale ?? 1);
      c.group.rotation.y *= 1 - 0.85 * up * (1 - down); c.group.updateWorldMatrix(true, true);          // turns to us for the bite, so the face reads
      aimArm(s, g.who, g.hand ?? 'R', bodyPoint(s, g.who, { fwd: mix(0.3, 0.13, k) * (c.scale ?? 1), up: h * mix(0.5, 0.74, k) }), 1);
    }
    for (const g of chars) {
      if (t < g.t - 0.3) continue; const lt = t - g.t, c = s.chars?.[g.who];
      if (g.do === 'reach' && (!g.d || lt <= g.d + 0.3)) { const k = sm((lt + 0.3) / 0.3) * (g.d ? 1 - sm((lt - g.d) / 0.3) : 1); aimArm(s, g.who, g.hand ?? 'R', where(s, g.to, t), k); }
      if (g.do === 'pratfall' && c && lt >= 0) { const up = g.d > 0 ? sm((lt - g.d) / 0.5) : 0, k = easeIn(Math.min(1, lt / 0.35)) * (1 - up), bounce = lt > 0.35 ? Math.exp(-(lt - 0.35) * 8) * Math.sin((lt - 0.35) * 26) * 0.06 : 0;
        if (c.dim) { c.group.rotation.x = -k * 1.35 + bounce; c.group.position.y += k * 0.06; }
        else { c.pose({ torso: [-20 * k, 0, 0], legL: 70 * k, legR: 86 * k, kneeL: 10, kneeR: 20, armL: [130 * k, 40 * k, 0], armR: [130 * k, 40 * k, 0] }); c.group.rotation.x = -k * 1.25 + bounce; c.group.position.y += k * 0.08 * c.scale; }
        c.group.updateWorldMatrix(true, true); }
      if (g.do === 'move' && c && lt >= 0 && lt <= g.d) {      // carried or knocked from one spot to another (autostage puts the new spot on the track at the end, so the camera follows)
        const a = new V(...g.from), b = new V(...g.to), k = g.fall ? easeIn(lt / g.d) : sm(lt / g.d), p = a.lerp(b, k); p.y += (g.h ?? 0.15) * Math.sin(Math.PI * lt / g.d) * (g.fall ? 0.4 : 1);
        c.group.position.copy(p); if (g.fall) c.group.rotation.x = -k * 0.6; c.group.updateWorldMatrix(true, true); }
      if (g.do === 'lie' && c && lt >= 0 && (!g.d || lt <= g.d)) {      // lying on her side facing us (the couch, the floor), head toward +x (or -x with "head": -1)
        const p = where(s, g.pos, t), dirx = g.head ?? 1; c.pose({ armL: [55, 0, 0], armR: [55, 0, 0], elbowL: 40, elbowR: 40, legL: 4, legR: -2, kneeL: 6, kneeR: 4, torso: [0, 0, 0], head: [0, 0, 0] });
        c.group.position.set(p.x, p.y + 0.11 * (c.scale ?? 1), p.z); c.group.rotation.set(-0.3, 0, -dirx * (Math.PI / 2 - 0.32) + Math.sin(t * 1.6) * 0.004); c.group.updateWorldMatrix(true, true); }
      if (g.do === 'paw' && s.cat && lt <= g.d + 0.4) { const k = Math.sin(Math.PI * sat(lt / (g.d + 0.2))) ** 0.7, paw = s.cat.paws?.[1]; if (!paw) continue; const tgt = where(s, g.to, t); paw.parent.updateWorldMatrix(true, false);
        const rest = paw.position.clone(), goal = paw.parent.worldToLocal(tgt.clone()); paw.position.lerpVectors(rest, goal, 0.8 * k); paw.scale.set(1.15, 0.75, 1.4); s.cat.legs?.[0]?.mesh && (s.cat.legs[0].mesh.visible = k < 0.3); }
    }
  }
  function afterActing(s, t) {
    if (!when) return;
    bodies(s, t);
    for (const [id, o] of Object.entries(props).sort((a, b) => !!b[1].userData.path - !!a[1].userData.path)) {
      if (o.userData.path) { const st = stateOf(s, id, t); o.visible = !!st?.vis || byProp[id].some(g => g.do === 'place' && t >= (g.t ?? 0)); if (o.visible) drawPath(s, id, t); continue; }
      const st = stateOf(s, id, t); if (!st) continue; o.visible = st.vis; if (!st.vis) continue;
      if (o.userData.tv) { const tv = o.userData.tv, cg = byProp[id].find(g => g.do === 'count'), n = cg ? Math.ceil(cg.t - t - 1e-6) : null, hny = n != null && n <= 0, show = n == null ? '' : hny ? (Math.floor((t - cg.t) * 2.5) % 2 ? 'HNY1' : 'HNY0') : String(Math.min(n, cg.from ?? 99));
        if (show !== tv.shown) { tv.shown = show; const x = tv.c.getContext('2d'), W = tv.c.width, H = tv.c.height; x.fillStyle = hny ? (show === 'HNY1' ? '#3a1d6e' : '#1b2a6b') : '#10233f'; x.fillRect(0, 0, W, H); x.textAlign = 'center'; x.textBaseline = 'middle';
          if (hny) { x.fillStyle = show === 'HNY1' ? '#ffcf3f' : '#ffffff'; x.font = `bold ${Math.round(H * 0.25)}px sans-serif`; x.fillText('HAPPY', W / 2, H * 0.3, W * 0.9); x.fillText('NEW YEAR!', W / 2, H * 0.68, W * 0.92); }
          else if (show) { x.fillStyle = '#ffffff'; x.font = `bold ${Math.round(H * 0.72)}px sans-serif`; x.fillText(show, W / 2, H * 0.54); }
          tv.tex.needsUpdate = true; } }
      if (o.userData.column) { let lv = 0.3, drip = false; for (const g of byProp[id]) if (g.do === 'level' && t >= g.t) { lv = mix(lv, g.to ?? 1, g.to > lv ? easeOut((t - g.t) / g.d) : sm((t - g.t) / g.d)); if (g.drip != null) drip = g.drip; }
        o.userData.column.mesh.scale.y = Math.max(0.01, lv) * o.userData.column.max; o.userData.drip.visible = drip; }
      o.position.copy(st.pos); o.rotation.copy(st.rot); const b = o.userData.baseScale; if (st.sy) o.scale.set(b.x * (2 - st.scale), b.y * st.scale, b.z * (2 - st.scale)); else o.scale.set(b.x * st.scale, b.y * st.scale, b.z * st.scale);
    }
    particles(s, t);
  }
  function base(s, c) { if (!when) { when = c.tm; resolveTimes(); } T = c.T; }
  return { setup, base, afterActing, list, props };
}
