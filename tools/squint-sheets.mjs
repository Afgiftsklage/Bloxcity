// Character sheet panels for the Inspector Squint look test (plain background, same clay and lights as the shot).
//   node tools/squint-sheets.mjs <out dir>        then  python3 tools/squint-compose.py <out dir> <deliver dir>
import fs from 'node:fs'; import { createRequire } from 'node:module'; import { createServer } from 'vite';
const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const out = process.argv[2], only = process.argv[3]; fs.mkdirSync(out, { recursive: true });
const server = await createServer({ configFile: 'web/vite.config.js', server: { port: 5220, strictPort: false }, logLevel: 'error' }); await server.listen();
const b = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const REST = { swell: 1.12, look: [0, 0.05], lid: 34, lidTilt: -6, low: 56, brow: { tilt: 0.1 }, mouth: { w: 0.046, curve: 0.18 } }, BIG = { swell: 1.72, look: [0, 0], lid: 62, low: 74, pupil: 1.12, mouth: { w: 0.022, curve: -0.15, thick: 0.0046 } }, SMUG = { ...REST, look: [-0.4, 0.05], lid: 14, brow: { tilt: 0.2, y: 0.087 }, mouth: { w: 0.058, curve: 0.42, skew: 0.4, thick: 0.0046 } };
const LOOK = { ...REST, look: [0, 0] }, M = { look: [0.1, 0], lid: 40, mouth: { w: 0.03, curve: 0 } };
const jobs = [];
for (const [n, yaw] of [['front', 0], ['three', 38], ['side', 90]]) { jobs.push([`squint_${n}`, 'lens', { who: 'squint', yaw, face: REST }]); jobs.push([`memo_${n}`, 'lens', { who: 'memo', yaw, face: M }]); }
for (const who of ['squint', 'memo']) for (const yaw of [0, 38]) jobs.push([`${who}_black${yaw}`, 'lens', { who, yaw, face: who === 'squint' ? REST : M, black: true }]);
jobs.push(['squint_eye1', 'lens', { who: 'squint', yaw: 0, face: LOOK, close: true }], ['squint_eye2', 'lens', { who: 'squint', yaw: 0, face: BIG, close: true }]);
for (const l of ['lens', 'rim']) for (const [n, f] of [['rest', REST], ['smug', SMUG], ['swell', BIG]]) jobs.push([`layout_${l}_${n}`, l, { who: 'squint', yaw: n === 'smug' ? -28 : 0, face: f, close: true }]);
for (const layout of ['lens', 'rim']) {
  const page = await b.newPage({ viewport: { width: 1080, height: 1920 } }); page.on('pageerror', e => { console.error('PAGE ERROR', e.message); process.exit(1); });
  await page.goto(`http://localhost:${server.config.server.port}/?ep=squint_look&samples=16&layout=${layout}`); await page.waitForFunction(() => window.BT?.ready, null, { timeout: 120000 });
  for (const [name, l, j] of jobs) { if (l !== layout || (only && !name.includes(only))) continue;
    const d = await page.evaluate(j => {
      const s = BT.stage, THREE = s.THREE, T = s.squintTable;
      SQ.hook = () => {
        for (const o of s.lib.sq.children) o.visible = false; s.spoon.visible = false; s.room.traverse(o => { if (o.isMesh) o.visible = false; });
        const c = s[j.who], o = s[j.who === 'squint' ? 'memo' : 'squint']; o.group.visible = false; c.reset(); c.auto = { idle: 0, blink: false }; c.at(T[0], T[2], j.yaw, T[1]);
        c.pose(j.who === 'squint' ? { armL: [4, 16, 0], armR: [4, 16, 0], elbows: 16 } : { armL: [4, 20, 0], armR: [4, 20, 0], elbows: 14 });
        s.face[j.who].set(j.face); if (s.face.memo.smear) s.face.memo.smear.visible = false;
        const cy = j.close ? T[1] + 0.363 : T[1] + (j.who === "squint" ? 0.232 : 0.215), D = j.close ? 1.45 : 2.3; s.camera.position.set(T[0], cy + (j.close ? 0 : 0.10), T[2] + D); s.camera.fov = j.close ? 16 : 19; s.camera.lookAt(T[0], cy, T[2]); s.camera.updateProjectionMatrix(); s.camera.updateMatrixWorld(true); s.soft.focus = D; s.soft.lens = 0.002;
        s.scene.background = new THREE.Color(j.black ? '#ffffff' : '#7fa09d'); s.scene.overrideMaterial = j.black ? new THREE.MeshBasicMaterial({ color: '#000', side: THREE.DoubleSide }) : null; s.bloom.enabled = !j.black; s.fx.bloom = !j.black; s.grade.uniforms.vignette.value = 0;
      };
      return BT.png(0);
    }, j); fs.writeFileSync(`${out}/${name}.png`, Buffer.from(d.split(',')[1], 'base64')); console.log(name); }
  await page.close();
}
await b.close(); await server.close(); process.exit(0);
