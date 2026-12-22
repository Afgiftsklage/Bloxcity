// Character sheet panels of Inspector Squint v2, and the v1 / v2 comparison (same clay light, plain background):
//   node tools/squint2-sheets.mjs <out dir> [only-names-containing]      then  python3 tools/squint2-finish.py sheets <out dir> <deliver dir>
import fs from 'node:fs'; import { createRequire } from 'node:module'; import { createServer } from 'vite';
const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const out = process.argv[2], only = process.argv[3]?.split(','); fs.mkdirSync(out, { recursive: true });
const server = await createServer({ configFile: 'web/vite.config.js', server: { port: 5220, strictPort: false }, logLevel: 'error' }); await server.listen();
const b = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const REST = {}, BIG = { swell: 1.85, lid: 66, lidTilt: 0, low: 74, pupil: 1.18, mouth: { w: 0.070, curve: -0.10 } }, SMUG = { lid: 2, look: [-0.45, 0.1], low: 38, brow: { tilt: 0.20, y: 0.118 }, mouth: { w: 0.104, curve: 0.16, skew: 0.55, tilt: 0.10 } };
const V1 = { swell: 1.12, look: [0, 0], lid: 34, lidTilt: -6, low: 56, brow: { tilt: 0.1 }, mouth: { w: 0.046, curve: 0.18 } }, V1B = { swell: 1.72, look: [0, 0], lid: 62, low: 74, pupil: 1.12, mouth: { w: 0.022, curve: -0.15, thick: 0.0046 } };
const jobs = []; for (const [n, yaw] of [['front', 0], ['three', -38], ['side', -90]]) { jobs.push([n, { yaw, face: REST }]); jobs.push(['black_' + n, { yaw, face: REST, black: true }]); }
jobs.push(['black_clear', { yaw: 0, face: REST, black: true, clear: true }]);
jobs.push(['eye_rest', { yaw: 0, face: REST, close: true }], ['eye_smug', { yaw: -25, face: SMUG, close: true }], ['eye_big', { yaw: 0, face: BIG, close: true }], ['eye_big38', { yaw: 32, face: BIG, close: true }]);
for (const [n, yaw, f, g] of [['a', -28, REST, V1], ['b', 0, BIG, V1B]]) for (const who of ['old', 'squint']) jobs.push([`cmp_${n}_${who}`, { who, yaw, face: who === 'old' ? g : f, close: n === 'b', cmp: true }]);
const page = await b.newPage({ viewport: { width: 1080, height: 1920 } }); page.on('pageerror', e => { console.error('PAGE ERROR', e.message); process.exit(1); }); page.on('console', m => { if (m.type() === 'error') console.error('console:', m.text().slice(0, 1500)); });
await page.goto(`http://localhost:${server.config.server.port}/?ep=squint_look2&v1`); await page.waitForFunction(() => window.BT?.ready, null, { timeout: 120000 });
for (const [name, j] of jobs) { if (only && !only.some(o => name.includes(o))) continue;
  const d = await page.evaluate(j => {
    const s = BT.stage, THREE = s.THREE; j.who ??= 'squint'; SQ.nofloor = true; SQ.old = true; for (const m of SQ.back ?? []) m.visible = true; SQ.back = [];
    SQ.hook = () => {
      s.lib.sq.visible = false; s.room.visible = false; for (const p of s.prints) p.m.visible = false; s.pend.intensity = s.pglow.intensity = s.hallL.intensity = 0; s.key.target.position.set(0, 0.28, 0);
      const c = s[j.who], o = s[j.who === 'squint' ? 'old' : 'squint']; o.group.visible = false; c.group.visible = true; c.reset(); c.auto = { idle: 0, blink: false }; c.at(0, 0, j.yaw, 0);
      c.pose({ armL: [4, 13, 0], armR: [4, 13, 0], elbows: 18, legL: 0, legR: 0, kneeL: 0, kneeR: 0 }); const v2 = j.who === 'squint', H = v2 ? 1.30 * 0.46 : 0.54 * 0.86;
      if (v2) { c.face.P = { lookX: 0, lookY: 0, shut: 0, brow: 0 }; s.sq.update(j.face); } else s.oldFace.set(j.face);
      c.group.updateMatrixWorld(true); const eye = c.group.getObjectByName('Lens').getWorldPosition(new THREE.Vector3()), k = H / 0.598, cy = j.close ? eye.y : H * 0.5, D = (j.close ? 1.35 : 2.05) * (j.cmp && !j.close ? k : j.close && !v2 ? 1.12 : 1);
      s.camera.position.set(0, cy + (j.close ? 0 : 0.08), D); s.camera.fov = j.close ? 18 : 21; s.camera.lookAt(0, cy, 0); s.camera.updateProjectionMatrix(); s.camera.updateMatrixWorld(true);
      s.scene.background = new THREE.Color(j.black ? '#ffffff' : '#5d8583'); s.scene.overrideMaterial = j.black ? new THREE.MeshBasicMaterial({ color: '#000', side: THREE.DoubleSide }) : null; s.fx.bloom = !j.black; s.fx.ao = !j.black; s.fx.dof = false;
      if (j.black) s.scene.traverse(m => { if (m.isMesh || m.isPoints || m.isLine) { let p = m; while (p && p !== c.group) p = p.parent; if (!p && m.visible) { m.visible = false; (SQ.back ??= []).push(m); } } });
      if (j.clear) for (const m of [s.sq.back, s.sq.mk, s.sq.front, s.sq.gl]) { m.visible = false; (SQ.back ??= []).push(m); }
    };
    return BT.png(60);
  }, j); fs.writeFileSync(`${out}/${name}.png`, Buffer.from(d.split(',')[1], 'base64')); console.log(name); }
await b.close(); await server.close(); process.exit(0);
