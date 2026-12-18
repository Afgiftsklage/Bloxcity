// Renders caption-free PNG frames (1080x1920 @ 30 fps) from the Three.js scene with headless Chromium.
//   node tools/render-frames.mjs ep01                 full render -> episodes/ep01/frames/f_00000.png …
//   node tools/render-frames.mjs ep01 --contact       one still per shot + framing lint -> episodes/ep01/contact_sheet.jpg
//   node tools/render-frames.mjs ep01 --overlaps      hand / prop overlap check on every 2nd frame (--step N), no rendering
//   options: --workers 3   --shots 4,7,12 (only these shots)   --from 0 --to 300   --force   --frame 123 (single test frame -> test.png)
//   --wide: the 16:9 version (1920x1080, Mads 2026-12-18) -> episodes/<ep>/frames_wide/, contact_sheet_wide.jpg, contact_wide/
//   PC jobs: --status <file.json> writes progress every ~2 min (job, stage, frames done/total, started, ETA, note) for the owner to watch.
//            Pause: create a file named STOP in the episode folder (or next to the status file); workers finish their frame and exit.
//            Resume: delete STOP and run the same command again (finished frames are skipped).
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
import { createServer } from 'vite';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const args = process.argv.slice(2), ep = args.find(a => !a.startsWith('--') && !/^[\d,]+$/.test(a)) || 'ep01';
const opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true); };
const dir = `episodes/${ep}`, workers = +opt('workers', 3), wide = !!opt('wide'), W = wide ? 1920 : 1080, H = wide ? 1080 : 1920, sfx = wide ? '_wide' : '';
const server = await createServer({ configFile: 'web/vite.config.js', server: { port: 5173, strictPort: false }, logLevel: 'error' });
await server.listen(); const url = `http://localhost:${server.config.server.port}/?ep=${ep}${wide ? '&wide' + (typeof opt('wide') === 'string' ? '=' + opt('wide') : '') : ''}`;
const exe = process.env.CHROME_PATH || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);   // pre-installed Chromium when the bundled one is missing
const launch = () => chromium.launch({ executablePath: exe, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--disable-gpu-vsync', '--disable-frame-rate-limit'] });
const browsers = [];
async function openPage() {            // one browser process per worker: software GL is single-process, so this is what scales across cores
  const browser = await launch(); browsers.push(browser);
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  page.on('pageerror', e => console.error('PAGE ERROR', e.message)); page.on('console', m => { if (m.type() === 'error') console.error('console:', m.text()); });
  await page.goto(url); await page.waitForFunction(() => window.BT?.ready, null, { timeout: 90000 });
  return page;
}
const save = (file, dataUrl) => fs.writeFileSync(file, Buffer.from(dataUrl.split(',')[1], 'base64'));
const first = await openPage(); const tl = await first.evaluate(() => ({ frames: BT.frames, fps: BT.fps, shots: BT.timeline.shots }));

if (opt('frame') !== undefined) {
  const t0 = Date.now(); save(opt('out', 'test.png'), await first.evaluate(f => BT.png(f), +opt('frame'))); console.log('frame', opt('frame'), 'rendered in', Date.now() - t0, 'ms');
} else if (opt('contact')) {
  const sharp = (await import('sharp')).default; fs.mkdirSync(`${dir}/contact${sfx}`, { recursive: true });
  const only = typeof opt('shots') === 'string' ? opt('shots').split(',').map(Number) : null, report = [], at = +opt('at', 0.5);
  for (const s of tl.shots) {
    const f = Math.min(tl.frames - 1, Math.floor((s.start + (s.end - s.start) * at) * tl.fps)), file = `${dir}/contact${sfx}/shot_${String(s.i).padStart(2, '0')}.jpg`;
    const issues = [...new Set((await Promise.all([0.1, 0.5, 0.9].map(a => first.evaluate(f2 => BT.lint(f2), Math.floor((s.start + (s.end - s.start) * a) * tl.fps))))).flat())];
    if (!only || only.includes(s.i)) save(file, await first.evaluate(f2 => BT.jpg(f2, 0.92), f));
    report.push({ shot: s.i, beat: s.beat, frame: f, issues }); console.log(`shot ${String(s.i).padStart(2)} ${s.beat.padEnd(10)} frame ${String(f).padStart(4)}  ${issues.length ? 'ISSUES: ' + issues.join('; ') : 'ok'}`);
  }
  fs.writeFileSync(`${dir}/contact${sfx}/report.json`, JSON.stringify(report, null, 1));
  const cols = wide ? 4 : 7, tw = wide ? 480 : 270, th = wide ? 270 : 480, rows = Math.ceil(tl.shots.length / cols);
  const tiles = await Promise.all(tl.shots.map(async (s, k) => {
    const bad = report[k].issues.length > 0, label = `<svg width="${tw}" height="${th}"><rect x="0" y="0" width="${tw}" height="30" fill="${bad ? '#c0392b' : '#000'}" fill-opacity="0.75"/><text x="8" y="21" font-family="DejaVu Sans, sans-serif" font-size="16" font-weight="bold" fill="#fff">${s.i} · ${s.beat} · ${(s.end - s.start).toFixed(1)}s</text></svg>`;
    return { input: await sharp(`${dir}/contact${sfx}/shot_${String(s.i).padStart(2, '0')}.jpg`).resize(tw, th).composite([{ input: Buffer.from(label) }]).jpeg().toBuffer(), left: (k % cols) * (tw + 6) + 6, top: Math.floor(k / cols) * (th + 6) + 6 };
  }));
  await sharp({ create: { width: cols * (tw + 6) + 6, height: rows * (th + 6) + 6, channels: 3, background: '#15151a' } }).composite(tiles).jpeg({ quality: 88 })
    .toFile(`${dir}/contact_sheet${sfx}.jpg`);
  console.log('wrote', `${dir}/contact_sheet${sfx}.jpg`, ' shots with issues:', report.filter(r => r.issues.length).length);
} else if (opt('overlaps')) {
  const step = +opt('step', 2), byShot = new Map();
  for (let f = 0; f < tl.frames; f += step) {
    const issues = await first.evaluate(f2 => BT.overlapCheck(f2), f); if (!issues.length) continue;
    const t = (f + 0.5) / tl.fps, s = tl.shots.find(x => t < x.end) || tl.shots.at(-1);
    const e = byShot.get(s.i) || { shot: s.i, beat: s.beat, frames: [], issues: new Set() }; e.frames.push(f); issues.forEach(i => e.issues.add(i)); byShot.set(s.i, e);
  }
  const report = [...byShot.values()].map(e => ({ ...e, issues: [...e.issues].slice(0, 6).concat(e.issues.size > 6 ? [`(+${e.issues.size - 6} more in overlaps.json)`] : []), all: [...e.issues] }));
  for (const e of report) console.log(`shot ${String(e.shot).padStart(2)} ${e.beat.padEnd(10)} frames ${e.frames[0]}-${e.frames.at(-1)} (${e.frames.length})  ${e.issues.join('; ')}`);
  fs.writeFileSync(`${dir}/overlaps.json`, JSON.stringify(report, null, 1));
  console.log(report.length ? `OVERLAPS in ${report.length} shots: check them with --frame N, fix the pose or the prop offset` : 'OVERLAP CHECK PASSED (no hand or prop inside another body part)');
} else {
  fs.mkdirSync(`${dir}/frames${sfx}`, { recursive: true });
  let list = [...Array(tl.frames).keys()];
  if (typeof opt('shots') === 'string') { const ids = opt('shots').split(',').map(Number); list = list.filter(f => { const t = (f + 0.5) / tl.fps, s = tl.shots.find(x => t < x.end) || tl.shots.at(-1); return ids.includes(s.i); }); }
  list = list.filter(f => f >= +opt('from', 0) && f <= +opt('to', 1e9));
  const file = f => `${dir}/frames${sfx}/f_${String(f).padStart(5, '0')}.png`;
  const wanted = list.length;
  if (!opt('force')) list = list.filter(f => !fs.existsSync(file(f)));
  console.log(`rendering ${list.length} frames with ${workers} workers`);
  const statusFile = typeof opt('status') === 'string' ? opt('status') : null, total = wanted, already = wanted - list.length;
  const stopFiles = [`${dir}/STOP`, ...(statusFile ? [path.join(path.dirname(statusFile), 'STOP')] : [])], stopped = () => stopFiles.some(f => fs.existsSync(f));
  const started = new Date().toISOString(); let lastStatus = 0;
  const status = (stage, note = '') => { if (!statusFile) return; const el = (Date.now() - t0) / 1000, left = list.length - done;
    fs.mkdirSync(path.dirname(path.resolve(statusFile)), { recursive: true });
    fs.writeFileSync(statusFile, JSON.stringify({ job: `bloxcity ${ep} frames${sfx}`, stage, done: already + done, total, percent: Math.round((already + done) / total * 100),
      started, updated: new Date().toISOString(), eta: done ? new Date(Date.now() + left * el / done * 1000).toISOString() : null, note }, null, 1)); lastStatus = Date.now(); };
  const pages = [first, ...await Promise.all(Array.from({ length: workers - 1 }, openPage))]; let done = 0, next = 0; const t0 = Date.now();
  status('rendering', `${list.length} frames to go, ${workers} workers`);
  await Promise.all(pages.map(async page => {
    while (next < list.length && !stopped()) { const f = list[next++]; save(file(f), await page.evaluate(f2 => BT.png(f2), f)); done++;
      if (Date.now() - lastStatus > 120000) status('rendering');
      if (done % 30 === 0 || done === 5) { const el = (Date.now() - t0) / 1000; console.log(`${done}/${list.length}  ${(el / done).toFixed(2)} s/frame  eta ${((list.length - done) * el / done / 60).toFixed(1)} min`); } }
  }));
  if (stopped()) { status('paused', 'STOP file found: delete it and run the same command to resume'); console.log(`paused by STOP after ${done} frames: delete STOP and run the same command to resume`); }
  else { status('done'); console.log('done in', ((Date.now() - t0) / 60000).toFixed(1), 'min'); }
}
await Promise.all(browsers.map(b => b.close())); await server.close(); process.exit(0);
