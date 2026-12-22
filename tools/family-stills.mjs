// Stills of the Inspector Squint family (episodes/squint_family), one PNG per job:
//   node tools/family-stills.mjs <out dir> <job file .mjs> [name filter] [--samples 16]
// A job file exports jobs = [{ name, cast: 'wren,squint', wide?: true, size?: [w, h], hook: (s, FAM, info) => { ... } }].  Hooks run in the page, after acting, before the picture.
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url'; import { createRequire } from 'node:module'; import { createServer } from 'vite';
const require = createRequire(import.meta.url), { chromium } = require('playwright'), [out, file, only] = process.argv.slice(2).filter(a => !a.startsWith('--') && !/^\d+$/.test(a)), si = process.argv.indexOf('--samples'), samples = si < 0 ? 16 : +process.argv[si + 1];
fs.mkdirSync(out, { recursive: true }); const { jobs, shared } = await import(pathToFileURL(path.resolve(file)).href);
const server = await createServer({ configFile: 'web/vite.config.js', server: { port: 5260, strictPort: false, hmr: false, watch: null }, logLevel: 'error' }); await server.listen();
const b = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let page = null, key = ''; for (const j of jobs) { if (only && !new RegExp(only).test(j.name)) continue; const k = j.cast + (j.wide ? 'W' : '');
  if (k !== key) { await page?.close(); key = k; page = await b.newPage({ viewport: { width: 1080, height: 1920 } }); page.on('pageerror', e => { console.error('PAGE ERROR', e.message); process.exit(1); }); page.on('console', m => { if (m.type() === 'error') console.error('console:', m.text().slice(0, 900)); });
    await page.goto(`http://localhost:${server.config.server.port}/?ep=squint_family&cast=${j.cast}&samples=${samples}${j.wide ? '&wide' : ''}`); await page.waitForFunction(() => window.BT?.ready, null, { timeout: 180000 }); await page.evaluate(shared); await page.evaluate(() => { BT.png(0); }); }
  const t0 = Date.now(), d = await page.evaluate(({ h, f }) => { FAM.hook = h ? new Function('return ' + h)() : null; return BT.png(f); }, { h: j.hook?.toString(), f: j.frame ?? 0 }); fs.writeFileSync(`${out}/${j.name}.png`, Buffer.from(d.split(',')[1], 'base64')); console.log(j.name, Date.now() - t0, 'ms'); }
await b.close(); await server.close(); process.exit(0);
