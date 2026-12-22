// Where does the time of one frame go?  node tools/dev/profile-frame.mjs dec18 60,400,900 [--query "nofast"]
// Prints ms per part (scene update, each post pass, read-back, PNG, transfer). Every pass is flushed with a 1 px read, so the parts add up.
import { launchChromium, startVite } from '../lib/browser.mjs';
const [ep, list] = process.argv.slice(2), qi = process.argv.indexOf('--query'), query = qi > 0 ? '&' + process.argv[qi + 1] : '';
const { server, port } = await startVite();
const b = await launchChromium(), page = await b.newPage({ viewport: { width: 1080, height: 1920 } }); page.on('pageerror', e => console.error('PAGE ERROR', e.message));
await page.goto(`http://localhost:${port}/?ep=${ep}${query}`); await page.waitForFunction(() => window.BT?.ready, null, { timeout: 180000 });
const rows = await page.evaluate(async frames => {
  const s = BT.stage, r = s.renderer, gl = r.getContext(), px = new Uint8Array(4), flush = () => { r.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); };
  let cur = {}; const add = (k, t) => cur[k] = (cur[k] || 0) + t;
  s.composer.passes.forEach((p, i) => { const f = p.render.bind(p); p.render = (...a) => { flush(); const t = performance.now(); f(...a); flush(); add(`${i} ${p.constructor.name}`, performance.now() - t); }; });
  const sm = r.shadowMap, smr = sm.render.bind(sm); sm.render = (...a) => { const t = performance.now(); smr(...a); add('(shadow submit, inside passes)', performance.now() - t); };
  const cr = s.render.bind(s); s.render = (...a) => { flush(); const t = performance.now(); cr(...a); flush(); add('= stage.render total', performance.now() - t); };
  const out = []; for (const f of frames) BT.png(f);      // warm up: shaders compile the first time a set of lamps is seen
 
  for (const f of frames) { cur = {}; const t0 = performance.now(); BT.renderFrame(f); const t1 = performance.now(); add('= renderFrame total', t1 - t0); add('pose + smoothing (JS)', t1 - t0 - cur['= stage.render total']);
    const c = document.getElementById('c'); let t = performance.now(); const png = c.toDataURL('image/png'); add('toDataURL png', performance.now() - t); add('png MB', png.length * .75 / 1e6);
    t = performance.now(); const buf = new Uint8Array(1080 * 1920 * 4); r.setRenderTarget(null); gl.readPixels(0, 0, 1080, 1920, gl.RGBA, gl.UNSIGNED_BYTE, buf); add('readPixels raw', performance.now() - t); out.push(cur); }
  return out;
}, list.split(',').map(Number));
let t = Date.now(); const d = await page.evaluate(() => document.getElementById('c').toDataURL('image/png')); const whole = Date.now() - t; t = Date.now(); Buffer.from(d.split(',')[1], 'base64'); const dec = Date.now() - t;
const keys = [...new Set(rows.flatMap(Object.keys))]; const avg = k => rows.reduce((a, r) => a + (r[k] || 0), 0) / rows.length;
console.log(`${ep} frames ${list}${query}`); for (const k of keys) console.log(k.padEnd(34), avg(k).toFixed(1).padStart(8)); console.log('png + transfer to node (ms)'.padEnd(34), String(whole).padStart(8), ' base64 decode', dec);
await b.close(); await server.close(); process.exit(0);
