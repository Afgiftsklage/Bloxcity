// INSPECTOR SQUINT: Wren's bedroom at dusk as a ready set (pilot 2, 23 Dec 2026).  Built by blender/library/squint_bedroom.py.
//   export const props = BEDROOM.props, set = BEDROOM.set;
//   setup(s)            { dressBedroom(s, { looks: { wren: 'wren3', mom: 'mom4' }, squint: { point: true } }); }   s.thing(name) finds a prop
//   base(s, c)          { bedroomLight(s, { at }); }
//   beforeRender(s, i)  { bedroomDraw(s, i, { draft }); }
// MAP (side-on, camera looks along -z): bed along the back wall (headboard LEFT, gap under it), lamp far left, window over the bed, doorway far RIGHT.
// RULE OF THE SHOW: only the evidence is red (here: the candy wrappers, material 'wrapper').
import * as THREE from 'three';
import { clayify } from './engine/clay.js';
import { dressFamily, duskSky } from './squint-kitchen.js';

export const BEDROOM = {
  props: [{ name: 'sq', file: 'lib/prop_squint2.glb' }, { name: 'bed', file: 'lib/prop_squint_bedroom.glb' }],
  set: { model: 'lib/set_squint_bedroom.glb', noCast: /^(Wall_|Skirting|BedroomWin_|WinFrame|BedLampShade|Hall(Back|Side|Floor)|Floor|UnderBed|Rug)/, bounds: { x: [-2.4, 2.4], y: [0.05, 2.6], z: [-2.0, 4.2] } },
  bed: { x0: -1.15, x1: 0.75, front: -1.13, top: 0.46, gap: 0.24 }, door: [1.62, -2.10], lamp: [-1.55, 1.0, -1.80],
};

export function dressBedroom(s, { looks = {}, squint = {} } = {}) {
  { const C = s.THREE.ShaderChunk; C.shadowmap_pars_fragment = C.shadowmap_pars_fragment.replace('i < 8; i++', 'i < 16; i++').replace('(float(i) + 0.5) / 8.0', '(float(i) + 0.5) / 16.0'); }
  const o = s.thing = n => s.lib.bed.getObjectByName(n) ?? s.lib.sq.getObjectByName(n) ?? s.scene.getObjectByName(n);
  dressFamily(s, { looks, squint });
  for (const c of s.lib.sq.children.flatMap(c => c.children.length && !c.isMesh && c.name === 'Scene' ? c.children : [c])) c.visible = false;          // Squint's kitchen props are not in this room
  const CL = { tile: 0.24, dents: 0.0050, prints: 0.00055, colour: 0.15 };
  for (const r of [s.lib.bed, s.room]) clayify(r, { all: CL });
  if (s.squint) for (const n of ['LeftSole', 'RightSole']) { const m = s.squint.group.getObjectByName(n); if (m) m.material = s.squint.group.getObjectByName('LeftShoe').material; }          // no jam on his shoes in this room
  { const g = o('JarGlass2').material; Object.assign(g, { transparent: true, opacity: 0.10, depthWrite: false, roughness: 0.12 }); g.color.set('#a7bab3'); o('JarGlass2').castShadow = false; }
  for (const n of ['BedLampShade']) { const m = s.obj(n); if (m) { m.castShadow = false; m.material.emissiveIntensity = 1.2; } }
  const sky = s.mats.nightsky; if (sky) { sky.emissive.set('#fff'); sky.emissiveMap = duskSky(); sky.emissiveIntensity = 0.85; sky.needsUpdate = true;
    const w = s.obj('BedroomWin_Sky'), P = w.geometry.attributes.position, uv = w.geometry.attributes.uv; w.geometry.computeBoundingBox(); const b = w.geometry.boundingBox; for (let i = 0; i < P.count; i++) uv.setXY(i, (P.getX(i) - b.min.x) / (b.max.x - b.min.x), (P.getY(i) - b.min.y) / (b.max.y - b.min.y)); uv.needsUpdate = true; }
  const add = (l, p, t) => { l.position.set(...p); s.scene.add(l); if (l.target && t) { l.target.position.set(...t); s.scene.add(l.target); } return l; };
  s.lampL = add(new THREE.PointLight('#ffc274', 1, 3.2, 2), [-1.55, 0.95, -1.75]); s.lampL.castShadow = true; s.lampL.shadow.mapSize.set(1024, 1024); s.lampL.shadow.bias = -0.002;
  s.hallL = add(new THREE.PointLight('#ffca86', 1, 3.0, 2), [1.62, 1.6, -3.0]); s.fillL = add(new THREE.PointLight('#8fc3cf', 1, 5, 2), [1.7, 1.1, 1.6]); s.winL = add(new THREE.PointLight('#7fa9c9', 1, 3.0, 2), [-0.16, 1.35, -1.75]);
  s.key.shadow.mapSize.set(2048, 2048); s.key.shadow.radius = -0.020; s.look2 = { hero: 0.75, behind: 1.0 };
  s.gtao.updateGtaoMaterial({ radius: 0.16, thickness: 0.35, scale: 1.15, samples: 20 }); s.gtao.updatePdMaterial({ radius: 11, samples: 16, rings: 2 }); s.gtao.blendIntensity = 0.9;
}
export function bedroomLight(s, { at = [0, 0.5, -0.8], from = [-2.1, 1.9, 2.2], key = 48, angle = 0.44, hemi = 0.16 } = {}) {
  s.renderer.toneMappingExposure = 1.0; s.scene.environmentIntensity = 0.10; s.practical.intensity = 0; s.ceiling.intensity = 0; s.scene.background.set('#0d1a24');
  s.hemi.intensity = hemi; s.hemi.color.set('#6a9dbd'); s.hemi.groundColor.set('#3a3830');
  s.key.color.set('#ffe6c8'); s.key.intensity = key; s.key.angle = angle; s.key.penumbra = 1; s.key.position.set(at[0] + from[0], at[1] + from[1], at[2] + from[2]); s.key.target.position.set(...at);
  s.rim.color.set('#6fb2d6'); s.rim.intensity = 0.6; s.lampL.intensity = 2.2; s.hallL.intensity = 0.8; s.fillL.intensity = 0.8; s.winL.intensity = 0.5;
}
export function bedroomDraw(s, info) {
  s.look2fx.before(info.focusDist); for (const g of s.look2fx.gobos.values()) g.traverse(o => { if (/Gobo/.test(o.name) && o.isMesh) o.material.colorWrite = o.material.depthWrite = false; });
  s.sq?.drawBehind(); const g = s.grade.uniforms; g.contrast.value = 0.42; g.saturation.value = 1.04;
}
