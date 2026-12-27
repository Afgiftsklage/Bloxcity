// Renders caption-free PNG frames (1080x1920 @ 30 fps) from the Three.js scene with headless Chromium.
//   node tools/render-frames.mjs ep01                 full render -> episodes/ep01/frames/f_00000.png …
//   node tools/render-frames.mjs ep01 --contact       one still per shot + framing lint -> episodes/ep01/contact_sheet.jpg
//   node tools/render-frames.mjs ep01 --overlaps      hand / prop overlap check on every 2nd frame (--step N), no rendering
//   options: --workers 3   --shots 4,7,12 (only these shots)   --from 0 --to 300   --force   --frame 123 (single test frame -> test.png)
//   --lint: the framing lint of --contact on 5 frames per shot, without drawing anything (episodes/<ep>/lint.json)
//   --stale: after an edit, re-render only what changed: frames made by older shots/engine code are probed (every 8th frame) and only shots that differ are redrawn.
//            A probe counts as unchanged when no pixel channel is off by more than 2 of 255 (--stale-tol N; --stale-tol 0 = byte-exact, the old rule)
//   --draft: quick look, half size, no AO / depth of field, every 2nd frame -> episodes/<ep>/frames_draft/*.jpg (see `npm run draft`)
//   --blur 8 / --film / --nohit: switch engine/vfx.js motion blur (sub-renders per frame), film finish, impact frames + hit-stop for this render (--blur 0 --film 0 = force off)
//   --speed 1 / --speed 0: force engine/speed.js render speed 2 on or off for this render (default: on for episodes made after 27 Dec 2026)
//   --wide: the 16:9 version (1920x1080, Mads 2026-12-18) -> episodes/<ep>/frames_wide/, contact_sheet_wide.jpg, contact_wide/
//   PC jobs: --status <file.json> writes progress every ~2 min (job, stage, frames done/total, started, ETA, note) for the owner to watch.
//            Pause: create a file named STOP in the episode folder (or next to the status file); workers finish their frame and exit.
//            Resume: delete STOP and run the same command again (finished frames are skipped).
import fs from 'node:fs'; import path from 'node:path';
import sharp from 'sharp'; import { launchChromium, startVite } from './lib/browser.mjs'; import { renderSignature, readStamps, writeStamps, framePath, pngOk, ranges } from './lib/signature.mjs';
const args = process.argv.slice(2), ep = args.find(a => !a.startsWith('--') && !/^[\d,]+$/.test(a)) || 'ep01';
const opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true); };
const dir = `episodes/${ep}`, workers = +opt('workers', 3), wide = !!opt('wide'), W = wide ? 1920 : 1080, H = wide ? 1080 : 1920, sfx = wide ? '_wide' : '';
const draft = !!opt('draft'), { server, port } = await startVite(5173);
const vfxArgs = (opt('blur') !== undefined ? `&blur=${opt('blur') === true ? 8 : opt('blur')}` : '') + (opt('film') !== undefined ? `&film=${opt('film') === true ? 1 : opt('film')}` : '') + (opt('nohit') ? '&nohit' : '') + (opt('speed') !== undefined ? `&speed=${opt('speed') === true ? 1 : opt('speed')}` : '');   // A/B of engine/vfx.js without editing the episode
const url = `http://localhost:${port}/?ep=${ep}${draft ? '&draft' : ''}${wide ? '&wide' + (typeof opt('wide') === 'string' ? '=' + opt('wide') : '') : ''}${vfxArgs}`;
const browsers = [];
async function openPage() {            // one browser process per worker: software GL is single-process, so this is what scales across cores
  const browser = await launchChromium(); browsers.push(browser);
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  page.on('pageerror', e => console.error('PAGE ERROR', e.message)); page.on('console', m => { if (m.type() === 'error') console.error('console:', m.text()); });
  await page.goto(url); await page.waitForFunction(() => window.BT?.ready, null, { timeout: 300000 });
  return page;
}
const save = (file, dataUrl) => { fs.writeFileSync(file + '.tmp', Buffer.from(dataUrl.split(',')[1], 'base64')); fs.renameSync(file + '.tmp', file); };      // whole file or no file
const first = await openPage(); const tl = await first.evaluate(() => ({ frames: BT.frames, fps: BT.fps, shots: BT.timeline.shots }));

if (opt('frame') !== undefined) {
  const t0 = Date.now(); save(opt('out', 'test.png'), await first.evaluate(f => BT.png(f), +opt('frame'))); console.log('frame', opt('frame'), 'rendered in', Date.now() - t0, 'ms');
} else if (opt('lint')) {
  const report = []; for (const s of tl.shots) { const by = {}; for (const a of [0.05, 0.25, 0.5, 0.75, 0.95]) { const f = Math.min(tl.frames - 1, Math.floor((s.start + (s.end - s.start) * a) * tl.fps)); for (const i of await first.evaluate(f2 => BT.lint(f2), f)) (by[i] ||= []).push(f); }
    for (const [issue, frames] of Object.entries(by)) { report.push({ shot: s.i, beat: s.beat, issue, frames }); console.log(`shot ${String(s.i).padStart(2)} ${s.beat.padEnd(10)} ${issue}  (${frames.length} of 5 frames, first ${frames[0]})`); } }
  fs.writeFileSync(`${dir}/lint.json`, JSON.stringify(report, null, 1)); console.log(report.length ? `LINT: ${report.length} issue(s)` : 'LINT OK');
} else if (opt('contact')) {
  fs.mkdirSync(`${dir}/contact${sfx}`, { recursive: true });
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
  const fdir = `${dir}/frames${draft ? '_draft' : ''}${sfx}`; fs.mkdirSync(fdir, { recursive: true });
  let list = [...Array(tl.frames).keys()]; const shotAt = f => { const t = (f + 0.5) / tl.fps; return tl.shots.find(x => t < x.end) || tl.shots.at(-1); };
  if (typeof opt('shots') === 'string') { const ids = opt('shots').split(',').map(Number); list = list.filter(f => ids.includes(shotAt(f).i)); }
  list = list.filter(f => f >= +opt('from', 0) && f <= +opt('to', 1e9) && (!draft || f % 2 === 0));
  const file = f => draft ? framePath(fdir, f).replace(/png$/, 'jpg') : framePath(fdir, f), sig = renderSignature(ep), stamps = readStamps(fdir);
  // speed 2 episodes (engine/speed.js): pose the frame before first, so a frame never depends on which frame this worker happened to draw last
  const render = (page, f) => page.evaluate(([f2, d]) => { if (BT.speed && f2 > 0) BT.pose(f2 - 1); const u = d ? BT.jpg(f2, 0.85) : BT.png(f2); if (BT.stage.renderer.getContext().isContextLost()) throw new Error('WebGL context lost'); return u; }, [f, draft]);
  const wanted = list.length;
  if (draft) list = list.filter(f => opt('force') || stamps[f] !== sig || !fs.existsSync(file(f)));
  else if (!opt('force')) {
    const have = list.filter(f => pngOk(file(f))), old = have.filter(f => stamps[f] !== sig); list = list.filter(f => !have.includes(f));
    if (old.length && !opt('stale')) console.log(`NOTE: ${old.length} finished frames were made by older shots or engine code (${ranges(old).slice(0, 200)}). They are kept. Add --stale to redraw what changed.`);
    if (old.length && opt('stale')) {
      const byShot = new Map(); for (const f of old) { const i = shotAt(f).i; byShot.set(i, [...(byShot.get(i) ?? []), f]); }
      const raw = b => sharp(b).removeAlpha().raw().toBuffer(), redo = []; let same = 0;
      const tol = +opt('stale-tol', 2), same2 = (x, y) => { if (x.equals(y)) return true; if (!tol || x.length !== y.length) return false; for (let k = 0; k < x.length; k++) if (Math.abs(x[k] - y[k]) > tol) return false; return true; };   // off by at most `tol` of 255 anywhere = unchanged (invisible, below the encoder's own noise)
      for (const [i, fs2] of byShot) { let diff = null; for (const f of fs2.filter((_, k) => k % 8 === 0 || k === fs2.length - 1)) { const [x, y] = await Promise.all([raw(file(f)), raw(Buffer.from((await render(first, f)).split(',')[1], 'base64'))]); if (!same2(x, y)) { diff = f; break; } }
        if (diff === null) { for (const f of fs2) stamps[f] = sig; same++; } else { redo.push(i); list.push(...fs2); } }
      list.sort((a, b) => a - b); writeStamps(fdir, stamps); console.log(`--stale: ${same} shot(s) unchanged and kept, ${redo.length} redrawn${redo.length ? ' (shots ' + redo.join(', ') + ')' : ''}`);
    }
  }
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
    while (next < list.length && !stopped()) { const f = list[next++];
      for (let tries = 0; ; tries++) { try { save(file(f), await render(page, f)); break; }
        catch (e) { if (tries >= 2) throw new Error(`frame ${f} failed 3 times: ${e.message}`); console.error(`frame ${f}: ${String(e.message).split('\n')[0]}: new browser, trying again`); page = await openPage(); } }
      stamps[f] = sig; done++; if (done % 20 === 0) writeStamps(fdir, stamps);
      if (Date.now() - lastStatus > 120000) status('rendering');
      if (done % 30 === 0 || done === 5) { const el = (Date.now() - t0) / 1000; console.log(`${done}/${list.length}  ${(el / done).toFixed(2)} s/frame  eta ${((list.length - done) * el / done / 60).toFixed(1)} min`); } }
  }));
  writeStamps(fdir, stamps);
  if (stopped()) { status('paused', 'STOP file found: delete it and run the same command to resume'); console.log(`paused by STOP after ${done} frames: delete STOP and run the same command to resume`); }
  else { status('done'); console.log('done in', ((Date.now() - t0) / 60000).toFixed(1), 'min'); }
}
await Promise.all(browsers.map(b => b.close())); await server.close(); process.exit(0);
