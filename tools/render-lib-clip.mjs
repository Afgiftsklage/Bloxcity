// Renders an animated library view (a view with frame(stage, t)) to an MP4 through the episode pipeline.
//   node tools/render-lib-clip.mjs town_life [fps=24] [seconds] [out.mp4]
import fs from 'node:fs'; import { spawn } from 'node:child_process'; import { createRequire } from 'node:module';
import { createServer } from 'vite';
const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const { VIEWS } = await import('../web/src/lib-views.js');
const id = process.argv[2], fps = +(process.argv[3] ?? 24), secs = +(process.argv[4] ?? VIEWS[id].duration ?? 6), out = process.argv[5] ?? `web/public/models/lib/thumbs/${id}.mp4`;
const server = await createServer({ configFile: 'web/vite.config.js', server: { port: 5175, strictPort: false }, logLevel: 'error' }); await server.listen();
const exe = process.env.CHROME_PATH || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
let failed = null; page.on('pageerror', e => { console.error('PAGE ERROR', e.message); failed = e; });
await page.goto(`http://localhost:${server.config.server.port}/lib.html?view=${id}`);
for (let i = 0; i < 480 && !failed && !(await page.evaluate(() => !!window.BT?.ready)); i++) await page.waitForTimeout(500);
if (!failed) {
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-vf', process.env.CLIP_SCALE ?? 'scale=720:1280', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const n = Math.round(secs * fps), t0 = Date.now(), from = +(process.env.CLIP_FROM ?? 0);
  for (let i = Math.round(from * fps); i < n && !failed; i++) { const d = await page.evaluate(t => BT.frame(t), i / fps); ff.stdin.write(Buffer.from(d.split(',')[1], 'base64')); if (i % 24 === 0) console.log('frame', i, '/', n, Math.round((Date.now() - t0) / 1000), 's'); }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); console.log('wrote', out);
}
await browser.close(); await server.close(); process.exit(failed ? 1 : 0);
