// Pictures and numbers of the Inspector Squint lift test (episodes/squint_lift), FILM frame numbers (0-299):
//   node tools/squint-lift-stills.mjs <out dir> 0,75,150 [--ss 1.5] [--draft] [--js file.js]        PNGs; --draft = half size, no AO or lens blur (JPG)
//   node tools/squint-lift-stills.mjs <out dir> all [--ss 1.5] [--workers 3]                         the whole film, f_00000.png ..., finished frames are kept
//   node tools/squint-lift-stills.mjs <out dir> check                                                 prints, reach, feet and hand-in-body numbers (no drawing)
import fs from 'node:fs'; import { createRequire } from 'node:module'; import { createServer } from 'vite';
const require = createRequire(import.meta.url), { chromium } = require('playwright'), [out, list] = process.argv.slice(2), opt = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; }, PRE = 45, draft = process.argv.includes('--draft'); fs.mkdirSync(out, { recursive: true });
const server = await createServer({ configFile: 'web/vite.config.js', server: { port: 5310, strictPort: false, hmr: false, watch: null }, logLevel: 'error' }); await server.listen();
async function open() {
  const b = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } }); p.on('pageerror', e => { console.error('PAGE ERROR', e.message); process.exit(1); }); p.on('console', m => { if (m.type() === 'error' || /look2|track/.test(m.text())) console.error('console:', m.text().slice(0, 1800)); });
  await p.goto(`http://localhost:${server.config.server.port}/?ep=squint_lift&ss=${opt('ss', 1)}${draft ? '&draft' : ''}`); await p.waitForFunction(() => window.BT?.ready, null, { timeout: 180000 }); if (opt('js')) await p.evaluate(fs.readFileSync(opt('js'), 'utf8')); return p;
}
if (list === 'check') { const p = await open(); const r = await p.evaluate(fs.readFileSync(new URL('./lib/squint-lift-check.js', import.meta.url), 'utf8')); fs.writeFileSync(`${out}/check.json`, JSON.stringify(r, null, 1)); console.log(r.text); }
else { const todo = list === 'all' ? [...Array(300).keys()].filter(f => !fs.existsSync(`${out}/f_${String(f).padStart(5, '0')}.png`)) : list.split(',').map(Number); let next = 0, done = 0; const t0 = Date.now(), ext = draft ? 'jpg' : 'png';
  await Promise.all(Array.from({ length: Math.min(todo.length, +opt('workers', list === 'all' ? 3 : 1)) }, async () => { const p = await open(); while (next < todo.length) { const f = todo[next++], d = await p.evaluate(([f2, j]) => j ? BT.jpg(f2, 0.9) : BT.png(f2), [f + PRE, draft]), n = `${out}/f_${String(f).padStart(5, '0')}.${ext}`; fs.writeFileSync(n + '.tmp', Buffer.from(d.split(',')[1], 'base64')); fs.renameSync(n + '.tmp', n); if (++done % 20 === 0 || todo.length < 30) console.log(`${done}/${todo.length}  frame ${f}  ${((Date.now() - t0) / 1000 / done).toFixed(1)} s/frame`); } })); }
process.exit(0);
