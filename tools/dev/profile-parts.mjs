// Finer split of one frame's time than profile-frame.mjs: posing, the extra scene renders an episode makes in beforeRender (Squint's lens
// background, the kitchen's mirror floor), the shadow maps, the beauty pass and each post pass. Every part ends with a 1 px read-back (gl.finish does not wait in Chrome), so GPU work
// is billed to the part that queued it.
//   node tools/dev/profile-parts.mjs squint_p2 100,500,900 [--query "fast2=0"]
import { launchChromium, startVite } from '../lib/browser.mjs';
const [ep, list] = process.argv.slice(2), qi = process.argv.indexOf('--query'), query = qi > 0 ? '&' + process.argv[qi + 1] : '', ei = process.argv.indexOf('--eval'), pre = ei > 0 ? process.argv[ei + 1] : '';
const { server, port } = await startVite();
const b = await launchChromium(), page = await b.newPage({ viewport: { width: 1080, height: 1920 } }); page.on('pageerror', e => console.error('PAGE ERROR', e.message));
page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.error('console:', m.text()); });
await page.goto(`http://localhost:${port}/?ep=${ep}${query}`); await page.waitForFunction(() => window.BT?.ready, null, { timeout: 300000 });
if (pre) await page.evaluate(pre);      // --eval "js": change something in the page before measuring (BT.stage, BT.stage.THREE)
const rows = await page.evaluate(async frames => {
  const s = BT.stage, r = s.renderer, gl = r.getContext(), px = new Uint8Array(4);
  const fb = gl.createFramebuffer(), tex = gl.createTexture(); { const pt = gl.getParameter(gl.TEXTURE_BINDING_2D), pf = gl.getParameter(gl.FRAMEBUFFER_BINDING); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.bindTexture(gl.TEXTURE_2D, pt); gl.bindFramebuffer(gl.FRAMEBUFFER, pf); }
  const fin = () => { const pr = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fb); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, pr); };      // a 1 px read waits for all queued GPU work
  let cur = {}, depth = 0; const add = (k, t) => cur[k] = (cur[k] || 0) + t;
  const wrap = (obj, fn, key) => { if (!obj?.[fn]) return; const f = obj[fn].bind(obj); obj[fn] = (...a) => { if (depth) return f(...a); depth++; fin(); const t = performance.now(); try { return f(...a); } finally { fin(); add(key, performance.now() - t); depth--; } }; };
  s.composer.passes.forEach((p, i) => wrap(p, 'render', `pass ${i} ${p.constructor.name}`));
  const sm = r.shadowMap, smr = sm.render.bind(sm); sm.render = (...a) => { fin(); const t = performance.now(); smr(...a); fin(); add('  of which shadow maps', performance.now() - t); };
  wrap(s.sq, 'drawBehind', 'lens background (drawBehind)'); wrap(s.floor, 'draw', 'mirror floor (floor.draw)');
  const cr = s.render.bind(s); s.render = (...a) => { fin(); const t = performance.now(); cr(...a); fin(); add('= stage.render total', performance.now() - t); };
  const out = []; for (const f of frames) BT.png(f);
  for (const f of frames) { cur = {}; fin(); const t0 = performance.now(); BT.renderFrame(f); fin(); add('= renderFrame total', performance.now() - t0); out.push(cur); }
  return out;
}, list.split(',').map(Number));
const keys = [...new Set(rows.flatMap(Object.keys))]; const avg = k => rows.reduce((a, r) => a + (r[k] || 0), 0) / rows.length;
console.log(`${ep} frames ${list}${query}`); for (const k of keys) console.log(k.padEnd(34), avg(k).toFixed(0).padStart(8), '  per frame:', rows.map(r => (r[k] || 0).toFixed(0)).join(' '));
await b.close(); await server.close(); process.exit(0);
