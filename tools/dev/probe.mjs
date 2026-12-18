import fs from 'node:fs'; import { createRequire } from 'node:module'; import { createServer } from 'vite';
const require = createRequire(process.cwd()+'/package.json'); const { chromium } = require('playwright');
const ep = process.argv[2], code = fs.readFileSync(process.argv[3],'utf8');
const server = await createServer({ configFile: 'web/vite.config.js', server: { port: 5201, strictPort: false }, logLevel: 'error' }); await server.listen();
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await b.newPage({ viewport: { width: 1080, height: 1920 } }); page.on('pageerror', e => console.error('PAGE ERROR', e.message)); page.on('console', m => console.log('console:', m.text()));
await page.goto(`http://localhost:${server.config.server.port}/?ep=${ep}`); await page.waitForFunction(() => window.BT?.ready, null, { timeout: 120000 });
const r = await page.evaluate(code); if (typeof r === 'string' && r.startsWith('data:')) fs.writeFileSync(process.argv[4], Buffer.from(r.split(',')[1], 'base64')); else console.log(typeof r === 'string' ? r : JSON.stringify(r, null, 0));
await b.close(); await server.close(); process.exit(0);
