// Render the same frames with two page settings, for a speed / picture A/B (lane 4, Dec 2026).
//   node tools/dev/ab-frames.mjs squint_p3 --frames mid|100,200,300 --a "speed=0" --b "speed=1" --out /tmp/ab_p3 [--workers 3]
// --frames mid = the middle frame of every shot. Writes <out>/a/f_NNNNN.png, <out>/b/..., and <out>/times.json (wall seconds per mode, frames, workers).
// --prepose 1 (default): every frame is drawn right after posing the frame before it, so episodes whose poses depend on the previous call (squint_p3's plate) compare fairly. --prepose auto = only when speed 2 is on, exactly as render-frames does (for timing).
// Each mode runs as a whole (all its workers at once, like render-frames), so the wall time per frame is what a real render would see.
import fs from 'node:fs'; import { launchChromium, startVite } from '../lib/browser.mjs';
const args = process.argv.slice(2), ep = args[0], opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args[i + 1]; };
const prepose = opt('prepose', '1'), out = opt('out', `/tmp/ab_${ep}`), workers = +opt('workers', 3), modes = { a: opt('a', 'speed=0'), b: opt('b', 'speed=1') };
const { server, port } = await startVite();
const times = { ep, workers, modes };
for (const [k, q] of Object.entries(modes)) {
  fs.mkdirSync(`${out}/${k}`, { recursive: true });
  const browsers = [], open = async () => { const b = await launchChromium(); browsers.push(b); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
    p.on('pageerror', e => console.error('PAGE ERROR', e.message)); await p.goto(`http://localhost:${port}/?ep=${ep}&${q}`); await p.waitForFunction(() => window.BT?.ready, null, { timeout: 300000 }); return p; };
  const pages = await Promise.all(Array.from({ length: workers }, open));
  const tl = await pages[0].evaluate(() => ({ frames: BT.frames, fps: BT.fps, shots: BT.timeline.shots.map(s => [s.start, s.end]) }));
  const spec = opt('frames', 'mid'), list = spec === 'mid' ? tl.shots.map(([a, b]) => Math.min(tl.frames - 1, Math.floor((a + b) / 2 * tl.fps))) : spec.includes('-') ? (([a, b]) => Array.from({ length: b - a + 1 }, (_, i) => a + i))(spec.split('-').map(Number)) : spec.split(',').map(Number);
  await Promise.all(pages.map(p => p.evaluate(() => BT.png(0))));          // warm up (shader compiles) before the clock starts
  let next = 0; const t0 = Date.now(), per = {};
  await Promise.all(pages.map(async p => { while (next < list.length) { const f = list[next++], t = Date.now(); const d = await p.evaluate(([x, pp]) => { if (pp === '1' || (pp === 'auto' && BT.speed)) BT.pose(Math.max(0, x - 1)); return BT.png(x); }, [f, prepose]); per[f] = (Date.now() - t) / 1000;
    fs.writeFileSync(`${out}/${k}/f_${String(f).padStart(5, '0')}.png`, Buffer.from(d.split(',')[1], 'base64')); } }));
  const wall = (Date.now() - t0) / 1000; times[k] = { wall, frames: list.length, perFrameWall: wall / list.length, perFrameSingle: per, list };
  console.log(`${k} (${q}): ${list.length} frames in ${wall.toFixed(0)} s = ${(wall / list.length).toFixed(2)} s/frame with ${workers} workers`);
  await Promise.all(browsers.map(b => b.close()));
}
fs.writeFileSync(`${out}/times.json`, JSON.stringify(times, null, 1));
await server.close(); process.exit(0);
