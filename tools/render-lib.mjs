// Renders library thumbnails / smoke tests through the episode pipeline (web/lib.html).
//   node tools/render-lib.mjs gate kitchen   -> web/public/models/lib/thumbs/<view>.jpg  (no names = all views)
import fs from 'node:fs'; import { createRequire } from 'node:module';
import { createServer } from 'vite';
const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const { VIEWS } = await import('../web/src/lib-views.js');
const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(VIEWS);
const server = await createServer({ configFile: 'web/vite.config.js', server: { port: 5174, strictPort: false }, logLevel: 'error' });
await server.listen(); const base = `http://localhost:${server.config.server.port}/lib.html`;
const exe = process.env.CHROME_PATH || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
fs.mkdirSync('web/public/models/lib/thumbs', { recursive: true });
for (const id of ids) {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  let failed = null; page.on('pageerror', e => { console.error('PAGE ERROR', id, e.message); failed = e; }); page.on('console', m => { if (m.type() === 'error') console.error('console:', m.text()); });
  const t0 = Date.now(); await page.goto(`${base}?view=${id}`); for (let i = 0; i < 480 && !failed && !(await page.evaluate(() => !!window.BT?.ready)); i++) await page.waitForTimeout(500);
  if (failed) { await page.close(); continue; }
  const d = await page.evaluate(() => BT.jpg(0.9)); fs.writeFileSync(`web/public/models/lib/thumbs/${id}.jpg`, Buffer.from(d.split(',')[1], 'base64'));
  console.log(id, 'rendered in', Date.now() - t0, 'ms'); await page.close();
}
await browser.close(); await server.close();
