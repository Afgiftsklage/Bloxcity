// Library viewer: renders a library set or prop through the real episode pipeline (Stage + QUALITY) as one still.
//   /lib.html?view=gate            one view from lib-views.js
//   node tools/render-lib.mjs gate kitchen ...   -> web/public/models/lib/thumbs/<view>.jpg
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Stage } from './engine/stage.js';
import { VIEWS } from './lib-views.js';

const params = new URLSearchParams(location.search), id = params.get('view') || 'gate';
const view = VIEWS[id];
const canvas = document.getElementById('c');
const stage = await new Stage().init(canvas, view.chars ?? {}, view.set ?? {});
stage.reset();
const gl = new GLTFLoader();
stage.lib = {};
for (const p of view.props ?? []) {
  const g = (await gl.loadAsync('/models/' + p.file)).scene;
  g.position.set(...(p.pos ?? [0, 0, 0])); g.rotation.y = (p.rotY ?? 0) * Math.PI / 180; if (p.scale) g.scale.setScalar(p.scale);
  g.traverse(o => { if (o.isMesh) { o.castShadow = !(p.noCast ?? /Stub|Glow|Sky|Fog|Card/).test(o.name); o.receiveShadow = true; } if (o.name) stage.lib[o.name] = o; });
  stage.scene.add(g);
}
// cut a doorway into one of the set's walls: { wall: 'Wall_Front', x: 0.7, w: 1.15, h: 2.12 }
for (const cut of view.cuts ?? []) { cutWall(stage.obj(cut.wall), cut); if (cut.skirting) splitX(stage.obj(cut.skirting), cut.x, cut.w); }
view.setup?.(stage, THREE); await stage.townLook?.ready;
for (const c of Object.values(stage.chars)) c.finish(view.t ?? 1.3, 0);
const cam = stage.camera; if (typeof view.cam === 'function') view.cam = Object.assign(view.cam, view.cam(0)); cam.position.set(...view.cam.pos); cam.lookAt(new THREE.Vector3(...view.cam.look)); if (view.cam.fov) { cam.fov = view.cam.fov; cam.updateProjectionMatrix(); }
const focus = view.cam.focus ? new THREE.Vector3(...view.cam.focus) : new THREE.Vector3(...view.cam.look);
const tick = (t, f) => stage.townLook?.tick({ t, shot: { i: 0 }, focus: f, samples: cb => { const q = { t, cam: cam.position.clone(), focus: f.clone(), chars: Object.values(stage.chars).filter(c => c.group.visible).map(c => { const h = c.headPos(new THREE.Vector3()); return { x: h.x, y: h.y, z: h.z, inView: h.distanceTo(cam.position) < 9 }; }) }; cb(q); return [q]; } });      // the town's background life
const render = () => { tick(view.t ?? 1.3, focus); stage.render(focus.distanceTo(cam.position), focus); };
render();
// animated views (view.frame(stage, t, THREE)): BT.frame(t) poses everything for time t and returns the frame
const frame = (t, q = 0.85) => {
  stage.reset(); view.frame(stage, t, THREE);
  for (const c of Object.values(stage.chars)) c.finish(t, 0);
  const cs = typeof view.cam === 'function' ? view.cam(t) : view.cam; cam.position.set(...cs.pos); cam.lookAt(new THREE.Vector3(...cs.look)); if (cs.fov) { cam.fov = cs.fov; cam.updateProjectionMatrix(); }
  tick(t, new THREE.Vector3(...(cs.focus ?? cs.look))); stage.render(new THREE.Vector3(...(cs.focus ?? cs.look)).distanceTo(cam.position), new THREE.Vector3(...(cs.focus ?? cs.look)));
  return canvas.toDataURL('image/jpeg', q);
};
window.BT = { ready: true, stage, render, frame: view.frame ? frame : null, jpg: (q = 0.9) => { render(); return canvas.toDataURL('image/jpeg', q); } };

function cutWall(mesh, { x = 0, w = 1.15, h = 2.12, axis = 'x' }) {
  // replaces a box wall mesh with an extruded copy that has a rectangular hole; same material and texture scale
  mesh.geometry.computeBoundingBox(); const bb = mesh.geometry.boundingBox, size = bb.getSize(new THREE.Vector3());
  const along = axis === 'x' ? size.x : size.z, thick = axis === 'x' ? size.z : size.y > 0 ? size.x : size.x;
  const s = new THREE.Shape(); s.moveTo(-along / 2, -size.y / 2); s.lineTo(along / 2, -size.y / 2); s.lineTo(along / 2, size.y / 2); s.lineTo(-along / 2, size.y / 2);
  const hole = new THREE.Path(), y0 = -size.y / 2; hole.moveTo(x - w / 2, y0); hole.lineTo(x - w / 2, y0 + h); hole.lineTo(x + w / 2, y0 + h); hole.lineTo(x + w / 2, y0);
  s.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false }); geo.translate(0, 0, -thick / 2);
  const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 2 + 0.37, uv.getY(i) / 2 + 0.21);
  if (axis !== 'x') geo.rotateY(Math.PI / 2);
  const m = new THREE.Mesh(geo, mesh.material); m.position.copy(mesh.position); m.quaternion.copy(mesh.quaternion); m.receiveShadow = true; m.name = mesh.name;
  mesh.parent.add(m); mesh.visible = false;
}

function splitX(mesh, x, w) {   // skirting board: keep the parts left and right of the doorway
  mesh.geometry.computeBoundingBox(); const bb = mesh.geometry.boundingBox, L = bb.max.x - bb.min.x, x0 = mesh.position.x - L / 2, x1 = mesh.position.x + L / 2;
  for (const [a, b] of [[x0, x - w / 2], [x + w / 2, x1]]) { if (b - a < 0.02) continue; const m = mesh.clone(); m.scale.x = (b - a) / L; m.position.x = (a + b) / 2; mesh.parent.add(m); }
  mesh.visible = false;
}
