// Full-resolution review stills of chosen frames (no captions): node tools/stills.mjs ep07 <out dir> 5,30,120
import fs from 'node:fs'; import { launchChromium, startVite } from './lib/browser.mjs';
const [ep, out, list] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const { server, port } = await startVite(5199), b = await launchChromium();
const page = await b.newPage({ viewport: { width: 1080, height: 1920 } }); page.on('pageerror', e => console.error('PAGE ERROR', e.message));
await page.goto(`http://localhost:${port}/?ep=${ep}`); await page.waitForFunction(() => window.BT?.ready, null, { timeout: 300000 });
for (const f of list.split(',').map(Number)) { const d = await page.evaluate(f2 => BT.jpg(f2, 0.9), f); fs.writeFileSync(`${out}/f${String(f).padStart(4, '0')}.jpg`, Buffer.from(d.split(',')[1], 'base64')); }
await b.close(); await server.close(); process.exit(0);
