// Full-resolution review stills of chosen frames (no captions): node tools/stills.mjs ep07 <out dir> 5,30,120
import fs from 'node:fs'; import { createRequire } from 'node:module'; import { createServer } from 'vite';
const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const [ep, out, list] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const server = await createServer({ configFile: 'web/vite.config.js', server: { port: 5199, strictPort: false }, logLevel: 'error' }); await server.listen();
const b = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await b.newPage({ viewport: { width: 1080, height: 1920 } }); page.on('pageerror', e => console.error('PAGE ERROR', e.message));
await page.goto(`http://localhost:${server.config.server.port}/?ep=${ep}`); await page.waitForFunction(() => window.BT?.ready, null, { timeout: 90000 });
for (const f of list.split(',').map(Number)) { const d = await page.evaluate(f2 => BT.jpg(f2, 0.9), f); fs.writeFileSync(`${out}/f${String(f).padStart(4, '0')}.jpg`, Buffer.from(d.split(',')[1], 'base64')); }
await b.close(); await server.close(); process.exit(0);
