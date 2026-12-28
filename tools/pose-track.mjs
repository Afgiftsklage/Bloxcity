// Pose track: where the camera is, its full orientation (aim and roll), its lens, and every visible head, on every frame of delivered episodes,
// compared with test/pose/<ep>.json. Draws nothing (about a minute per episode), so it sees every camera move, re-timing and
// blocking change, including ones the few golden frames miss.
//   node tools/pose-track.mjs                compare (exit 1 on a change; prints the first frames that moved)
//   node tools/pose-track.mjs --update       rewrite the references (only for a deliberate change: say why in the PR)
//   node tools/pose-track.mjs --only seat
import fs from 'node:fs'; import path from 'node:path'; import { launchChromium, startVite } from './lib/browser.mjs';
const ROOT = path.resolve(import.meta.dirname, '..'); process.chdir(ROOT);
const args = process.argv.slice(2), opt = k => { const i = args.indexOf('--' + k); return i < 0 ? undefined : args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true; };
const EPS = (opt('only') ? String(opt('only')).split(',') : ['seat', 'three', 'squint_p1']), STEP = 1, update = !!opt('update');
const TOL = { pos: 0.002, dir: 0.0005, fov: 0.01, head: 0.003 };       // metres, unit-vector components, degrees, metres
const { server, port } = await startVite(5197), browser = await launchChromium(); let bad = 0;
try {
  for (const ep of EPS) {
    const t0 = Date.now(), page = await browser.newPage({ viewport: { width: 1080, height: 1920 } }); const errs = []; page.on('pageerror', e => errs.push(e.message));
    await page.goto(`http://localhost:${port}/?ep=${ep}`); await page.waitForFunction(() => window.BT?.ready, null, { timeout: 600000 });
    const track = await page.evaluate(step => {
      const S = BT.stage, T = S.THREE, r = x => Math.round(x * 1e4) / 1e4, out = [];
      for (let f = 0; f < BT.frames; f += step) {
        BT.pose(f); S.scene.updateMatrixWorld(true); const c = S.camera, p = c.getWorldPosition(new T.Vector3()), d = c.getWorldDirection(new T.Vector3()), u = new T.Vector3(0, 1, 0).applyQuaternion(c.getWorldQuaternion(new T.Quaternion())), heads = {};
        for (const [n, ch] of Object.entries(S.chars)) if (ch.group.visible) { const h = ch.headPos(new T.Vector3()); heads[n] = [r(h.x), r(h.y), r(h.z)]; }
        out.push({ f, cam: [r(p.x), r(p.y), r(p.z)], dir: [r(d.x), r(d.y), r(d.z)], up: [r(u.x), r(u.y), r(u.z)], fov: r(c.fov), zoom: r(c.zoom ?? 1), off: c.view?.enabled ? [r(c.view.offsetX), r(c.view.offsetY)] : 0, heads });
      }
      return out;
    }, STEP);
    const file = `test/pose/${ep}.json`;
    if (errs.length) { bad++; console.log(`FAIL ${ep}: page errors: ${errs.slice(0, 3).join(' | ')}`); }
    if (update) { fs.writeFileSync(file, '[\n' + track.map(x => JSON.stringify(x)).join(',\n') + '\n]\n'); console.log(`${ep}: wrote ${track.length} poses`); await page.close(); continue; }
    if (!fs.existsSync(file)) { bad++; console.log(`FAIL ${ep}: no reference ${file} (node tools/pose-track.mjs --update)`); await page.close(); continue; }
    const ref = JSON.parse(fs.readFileSync(file)), moved = [], far = (a, b, t) => a.some((v, i) => Math.abs(v - b[i]) > t);
    if (ref.length !== track.length) moved.push(`length ${ref.length} -> ${track.length} poses`);
    for (let i = 0; i < Math.min(ref.length, track.length); i++) {
      const a = ref[i], b = track[i], why = [];
      if (far(a.cam, b.cam, TOL.pos)) why.push(`camera ${a.cam} -> ${b.cam}`); if (far(a.dir, b.dir, TOL.dir)) why.push(`aim ${a.dir} -> ${b.dir}`); if (far(a.up ?? [0, 1, 0], b.up, TOL.dir)) why.push(`roll (up ${a.up} -> ${b.up})`); if (Math.abs((a.zoom ?? 1) - b.zoom) > 1e-3 || JSON.stringify(a.off ?? 0) !== JSON.stringify(b.off)) why.push(`zoom/offset ${a.zoom}/${a.off} -> ${b.zoom}/${b.off}`); if (Math.abs(a.fov - b.fov) > TOL.fov) why.push(`lens ${a.fov} -> ${b.fov}`);
      for (const n of new Set([...Object.keys(a.heads), ...Object.keys(b.heads)])) { if (!a.heads[n] || !b.heads[n]) why.push(`${n} ${a.heads[n] ? 'gone' : 'appears'}`); else if (far(a.heads[n], b.heads[n], TOL.head)) why.push(`${n} head ${a.heads[n]} -> ${b.heads[n]}`); }
      if (why.length) moved.push(`frame ${a.f} (${(a.f / 30).toFixed(2)} s): ${why.join('; ')}`);
    }
    if (moved.length) { bad++; console.log(`FAIL ${ep}: ${moved.length} of ${track.length} poses changed`); for (const m of moved.slice(0, 8)) console.log('   ' + m); }
    else console.log(`ok   ${ep}: ${track.length} poses unchanged (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
    await page.close();
  }
} finally { await browser.close(); await server.close(); }
console.log(update ? 'pose references written to test/pose/' : bad ? 'POSES CHANGED: camera or blocking moved. If meant: node tools/pose-track.mjs --update, and say why in the PR.' : 'POSES MATCH');
process.exit(bad ? 1 : 0);
