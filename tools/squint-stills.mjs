// Review stills of the Inspector Squint look test, as full-resolution PNG:
//   node tools/squint-stills.mjs <out dir> 0,75,150 [--samples 6] [--layout lens|rim] [--ep squint_look]
import fs from 'node:fs'; import { createRequire } from 'node:module'; import { createServer } from 'vite';
const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const [out, list] = process.argv.slice(2), opt = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; }; fs.mkdirSync(out, { recursive: true });
const server = await createServer({ configFile: 'web/vite.config.js', server: { port: 5210, strictPort: false }, logLevel: 'error' }); await server.listen();
const b = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await b.newPage({ viewport: { width: 1080, height: 1920 } }); page.on('pageerror', e => { console.error('PAGE ERROR', e.message); process.exit(1); }); page.on('console', m => { if (m.type() === 'error') console.error('console:', m.text().slice(0, 1500)); });
await page.goto(`http://localhost:${server.config.server.port}/?ep=${opt('ep', 'squint_look')}&samples=${opt('samples', 16)}&layout=${opt('layout', 'lens')}`); await page.waitForFunction(() => window.BT?.ready, null, { timeout: 120000 });
for (const f of list.split(',').map(Number)) { const t0 = Date.now(), d = await page.evaluate(f2 => BT.png(f2), f); fs.writeFileSync(`${out}/f${String(f).padStart(4, '0')}.png`, Buffer.from(d.split(',')[1], 'base64')); console.log('frame', f, Date.now() - t0, 'ms'); }
await b.close(); await server.close(); process.exit(0);
