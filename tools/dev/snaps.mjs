// Finds one-frame snaps: node tools/dev/snaps.mjs <ep> [from] [to]      (about 20 s for 40 s of film, draws nothing)
// Runs inside `npm run qa` (check 'snaps', warn level: never blocks), after `npm run make -- <ep> --draft` and in `npm run quick` (27 Dec 2026).
// Measures heads, hands and bodies of every character, and named props on the stage, on every frame, and lists each jump inside a shot that the frame before did not lead into.
// Why (Squint pilot 1, 22 Dec 2026): props that switched 0.01-0.03 s before a cut showed one frame early, and heads flipped sides when a target passed behind them. framecheck only hints at these.
import { launchChromium, startVite } from '../lib/browser.mjs';
const [ep, a = '0', z = '1e9'] = process.argv.slice(2); if (!ep) { console.error('usage: node tools/dev/snaps.mjs <ep> [from] [to]'); process.exit(1); }
const { server, port } = await startVite(5300 + (process.pid % 300)), b = await launchChromium(), page = await b.newPage({ viewport: { width: 360, height: 640 } });
page.on('pageerror', e => console.error('PAGE ERROR', e.message));
await page.goto(`http://localhost:${port}/?ep=${ep}&draft`); await page.waitForFunction(() => window.BT?.ready, null, { timeout: 60000 });
const n = await page.evaluate(() => { const s = BT.stage; s.renderer.setSize(90, 160, false); s.composer.setSize(90, 160); s.composer.render = () => {}; s.renderer.render = () => {}; return BT.frames; });
const from = +a, to = Math.min(+z, n - 1), rows = [];
for (let f = from; f <= to; f++) rows.push(await page.evaluate(f => {
  BT.renderFrame(f); const s = BT.stage, o = {};
  const put = (name, x) => { if (!x?.isObject3D) return; let v = true; for (let p = x; p; p = p.parent) if (!p.visible) v = false; x.updateWorldMatrix(true, false); const e = x.matrixWorld.elements, l = Math.hypot(e[8], e[9], e[10]) || 1; o[name] = v ? [e[12], e[13], e[14], e[8] / l, e[9] / l, e[10] / l] : null; };
  for (const [k, c] of Object.entries(s.chars)) { put(k, c.group); put(k + '.head', c.head); put(k + '.handL', c.handL); put(k + '.handR', c.handR); }
  const own = new Set(Object.values(s.chars).map(c => c.group)); for (const [k, x] of Object.entries(s)) if (x?.isObject3D && !x.isScene && !x.isCamera && !x.isLight && !own.has(x) && x.parent) put(k, x);
  put('cam', s.camera); return o; }, f));
const dist = (x, y) => Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]), turn = (x, y) => Math.acos(Math.max(-1, Math.min(1, x[3] * y[3] + x[4] * y[4] + x[5] * y[5]))) * 180 / Math.PI; let found = 0;
for (let i = 1; i < rows.length; i++) {
  const p = rows[i - 1], q = rows[i], pp = rows[i - 2], out = []; if (dist(p.cam, q.cam) > 0.12 || turn(p.cam, q.cam) > 6) continue;          // a cut
  for (const k in q) { if (k === 'cam' || (!p[k] && !q[k])) continue; if (!p[k] || !q[k]) { out.push(`${k} ${q[k] ? 'appears' : 'disappears'}`); continue; }
    const m = dist(p[k], q[k]), g = turn(p[k], q[k]), m0 = pp?.[k] ? dist(pp[k], p[k]) : 0, g0 = pp?.[k] ? turn(pp[k], p[k]) : 0;
    if ((m > 0.07 && m > 2.2 * m0) || (g > 28 && g > 2.2 * g0)) out.push(`${k} ${(m * 100).toFixed(0)} cm ${g.toFixed(0)} deg (frame before: ${(m0 * 100).toFixed(0)} cm ${g0.toFixed(0)} deg)`); }
  if (out.length) { found++; console.log(`WARN frame ${from + i} (${((from + i) / 30).toFixed(2)} s)  ${out.join(' | ')}`); } }          // WARN + "x.xx s": qa puts the moment on its flags sheet
console.log(found ? `${found} frame(s) to look at (off-screen ones and first steps of a walk are fine)` : 'NO SNAPS'); await b.close(); server.close?.(); process.exit(0);
