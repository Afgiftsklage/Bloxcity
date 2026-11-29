// Motion check: finds animation that is too quick to read, without rendering a single pixel.
// Poses every frame (window.BT.pose), records each visible character's position, facing and joint rotations, then flags inside each shot:
//   FAST  a joint turning faster than --deg (default 360 °/s) for 3+ frames in a row (shakes, flails and laughs can be allowed per beat)
//   POP   a joint or the facing jumping more than --pop (default 14°) in a single frame
//   MOVE  a character travelling faster than --speed (default 1.6 m/s; walking kid ~0.6, running ~1.5)
//   WHIP  the camera turning faster than --cam (default 70 °/s)
// A beat can exempt intentional fast motion with  allowFast: ['dottie.armL', 'bean.*']  in shots.js.
// usage: node tools/motion-check.mjs ep06 [--deg 360] [--pop 14] [--speed 1.6] [--cam 70] [--json out.json]
import fs from 'node:fs'; import { createRequire } from 'node:module';
import { createServer } from 'vite';
const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const args = process.argv.slice(2), ep = args.find(a => !a.startsWith('--') && isNaN(+a)) || 'ep01';
const opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args[i + 1]; };
const DEG = +opt('deg', 360), POP = +opt('pop', 14), SPEED = +opt('speed', 1.6), CAM = +opt('cam', 70);
const { beats } = await import(`../episodes/${ep}/shots.js`); const allow = Object.fromEntries(beats.map(b => [b.id, b.allowFast || []]));
const server = await createServer({ configFile: 'web/vite.config.js', server: { port: 5174, strictPort: false }, logLevel: 'error' });
await server.listen();
const exe = process.env.CHROME_PATH || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 540, height: 960 } });
page.on('pageerror', e => console.error('PAGE ERROR', e.message));
await page.goto(`http://localhost:${server.config.server.port}/?ep=${ep}`); await page.waitForFunction(() => window.BT?.ready, null, { timeout: 90000 });
const rows = await page.evaluate(() => {
  const J = ['torso', 'head', 'armL', 'armR', 'legL', 'legR'], out = [], V = BT.stage.camera.position.constructor;
  for (let f = 0; f < BT.frames; f++) {
    const info = BT.pose(f), r = { f, shot: info.shot.i, beat: info.shot.beat, chars: {} };
    for (const [n, c] of Object.entries(BT.stage.chars)) {
      if (!c.group.visible) continue;
      const q = {}; for (const j of J) q[j] = c[j].quaternion.toArray();
      r.chars[n] = { p: c.group.position.toArray(), ry: c.group.rotation.y, q };
    }
    r.cam = BT.stage.camera.getWorldDirection(new V()).toArray();
    out.push(r);
  }
  return out;
});
await browser.close(); await server.close();
const fps = 30, deg = r => r * 180 / Math.PI;
const qang = (a, b) => { const d = Math.min(1, Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3])); return deg(2 * Math.acos(d)); };
const vang = (a, b) => deg(Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))));
const allowed = (beat, key) => allow[beat].some(a => a === key || (a.endsWith('.*') && key.startsWith(a.slice(0, -1))));
const issues = [], runs = {}, peaks = {};
for (let i = 1; i < rows.length; i++) {
  const a = rows[i - 1], b = rows[i]; if (a.shot !== b.shot) { for (const k in runs) delete runs[k]; continue; }
  const t = (b.f / fps).toFixed(2), add = (kind, key, val, unit) => issues.push({ kind, beat: b.beat, shot: b.shot, f: b.f, t, key, val: +val.toFixed(1), unit });
  const pk = (key, v) => { const k = b.beat + ' ' + key; peaks[k] = Math.max(peaks[k] || 0, v); };
  for (const [n, cb] of Object.entries(b.chars)) {
    const ca = a.chars[n]; if (!ca) continue;
    const sp = Math.hypot(cb.p[0] - ca.p[0], cb.p[2] - ca.p[2]) * fps; pk(n + '.move', sp);
    if (sp > SPEED && !allowed(b.beat, n + '.move')) add('MOVE', n, sp, 'm/s');
    let dry = deg(Math.abs(cb.ry - ca.ry)); if (dry > 180) dry = 360 - dry; pk(n + '.facing', dry * fps);
    if (dry > POP && !allowed(b.beat, n + '.facing')) add('POP', n + '.facing', dry, '° in 1 frame');
    else if (dry * fps > DEG * 1.5 && !allowed(b.beat, n + '.facing')) add('FAST', n + '.facing', dry * fps, '°/s');
    for (const j in cb.q) {
      const key = n + '.' + j, d = qang(ca.q[j], cb.q[j]), w = d * fps; pk(key, w);
      if (allowed(b.beat, key)) continue;
      if (d > POP) add('POP', key, d, '° in 1 frame');
      runs[key] = w > DEG ? (runs[key] || 0) + 1 : 0;
      if (runs[key] === 3) add('FAST', key, w, '°/s');
    }
  }
  const cw = vang(a.cam, b.cam) * fps; pk('camera', cw);
  if (cw > CAM && !allowed(b.beat, 'camera')) add('WHIP', 'camera', cw, '°/s');
}
// one line per (kind, beat, key): first time + worst value
const grouped = {};
for (const x of issues) { const k = `${x.kind} ${x.beat} ${x.key}`; const g = grouped[k] ||= { ...x, n: 0 }; g.n++; if (x.val > g.val) { g.val = x.val; } }
const list = Object.values(grouped).sort((a, b) => a.f - b.f);
for (const g of list) console.log(`${g.kind.padEnd(5)} ${g.beat.padEnd(10)} t=${g.t.padStart(6)}s  ${g.key.padEnd(16)} worst ${String(g.val).padStart(6)} ${g.unit}  (${g.n} frame${g.n > 1 ? 's' : ''})`);
console.log(`\n${list.length} findings  (FAST > ${DEG}°/s for 3+ frames, POP > ${POP}° in one frame, MOVE > ${SPEED} m/s, WHIP > ${CAM}°/s)`);
if (opt('json')) fs.writeFileSync(opt('json'), JSON.stringify({ issues: list, peaks }, null, 1));
process.exit(0);
