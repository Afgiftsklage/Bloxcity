// Script -> checked MP4 in one command. Runs the steps in the right order, skips what is already up to date, and carries on where it stopped after a crash.
//   npm run make -- dec18                 everything: voices, timing, sound, mix check, checks before the render, frames, video, qa
//   npm run make -- dec18 --draft         stop after the quick version (out/<ep>_draft.mp4) to judge it before the long render
//   --to retime     stop after that step        --force audio,video   run these again        --workers 3        --wide   also the 16:9 version (frames and video)
//   --keep-going    go on to the render although the checks before it failed (the qa at the end still fails)       --dry   only say what would run
// It never makes voices or word timings (they cost credits or hand work): it stops and says what is missing. A finished MP4 is never overwritten (render-video keeps it as .prev-<date>).
// Two episodes can run side by side; a second make of the same episode is refused.
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto'; import { spawn } from 'node:child_process'; import { renderSignature, framePath, pngOk, readStamps } from './lib/signature.mjs';
const args = process.argv.slice(2), opt = k => { const i = args.indexOf('--' + k); return i < 0 ? undefined : args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true; }, ep = args.find((a, i) => !a.startsWith('--') && !/^--(to|force|workers)$/.test(args[i - 1] ?? ''));
if (!ep || !fs.existsSync(`episodes/${ep}/script.json`)) { console.error('usage: npm run make -- <episode> [--draft] [--to step] [--force step,step] [--workers 3] [--wide]'); process.exit(2); }
const dir = `episodes/${ep}`, J = `${dir}/make.json`, lock = `${dir}/make.lock`, S = fs.existsSync(J) ? JSON.parse(fs.readFileSync(J)) : {}, force = String(opt('force') ?? '').split(','), workers = String(opt('workers') ?? 3), dry = !!opt('dry'), wide = !!opt('wide'), draft = !!opt('draft');
if (fs.existsSync(lock)) { const pid = +fs.readFileSync(lock); let alive = false; try { process.kill(pid, 0); alive = pid !== process.pid; } catch {} if (alive) { console.error(`${ep} is already being made (process ${pid})`); process.exit(2); } }
if (!dry) { fs.writeFileSync(lock, String(process.pid)); process.on('exit', () => fs.rmSync(lock, { force: true })); for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(130)); }
const files = l => l.flatMap(f => !fs.existsSync(f) ? [] : fs.statSync(f).isDirectory() ? files(fs.readdirSync(f).sort().map(x => path.join(f, x))) : [f]), hash = l => { const h = createHash('sha1'); for (const f of files(l)) h.update(f).update(fs.readFileSync(f)); return h.digest('hex').slice(0, 10); };
const tl = () => JSON.parse(fs.readFileSync(`${dir}/timeline.json`)), script = JSON.parse(fs.readFileSync(`${dir}/script.json`)), voiced = script.lines?.length > 0, E = f => `${dir}/${f}`, stop = m => { console.error('\nSTOP: ' + m); process.exit(1); };
if (voiced) { const miss = script.lines.filter(l => !fs.existsSync(E(`voices_raw/${l.id}.mp3`)) && !fs.existsSync(E(`voices/${l.id}.wav`))).map(l => l.id); if (miss.length) stop(`no voice take for ${miss.join(', ')}: make them with ElevenLabs into ${E('voices_raw/')} first (npm run preflight -- ${ep} before that)`); }
const frameState = w => { const d = E(`frames${w ? '_wide' : ''}`), t = tl(), sig = renderSignature(ep), st = readStamps(d); let n = 0; for (let f = 0; f < t.frames; f++) if (st[f] === sig && pngOk(framePath(d, f))) n++; return { left: t.frames - n, total: t.frames }; };
const node = (...a) => ['node', ...a], video = w => ({ name: w ? 'video-wide' : 'video', in: () => [E('timeline.json'), E('audio'), E('voices'), E(`frames${w ? '_wide' : ''}/stamps.json`), 'remotion/src', 'tools/render-video.mjs'], out: [E(`out/${ep}${w ? '_wide' : ''}.mp4`)], cmd: node('tools/render-video.mjs', ep, ...(w ? ['--wide'] : [])), guess: () => tl().frames * 0.45 });
const frames = w => ({ name: w ? 'frames-wide' : 'frames', done: () => frameState(w).left === 0, out: [], cmd: node('tools/render-frames.mjs', ep, '--stale', '--workers', workers, ...(w ? ['--wide'] : [])), guess: () => frameState(w).left * (S.secPerFrame ?? 1), after: s => { if (s.left > 20) S.secPerFrame = +(s.secs / s.left).toFixed(2); }, before: () => ({ left: frameState(w).left }) });
const steps = [
  ...(voiced ? [{ name: 'voices', adopt: true, in: () => [E('voices_raw'), E('script.json'), 'tools/process-voices.mjs'], out: [E('voices.json')], cmd: node('tools/process-voices.mjs', ep), guess: () => 5 },
    { name: 'words', done: () => fs.existsSync(E('words.json')), out: [], cmd: null, missing: `no ${E('words.json')}: python3 tools/align-words.py ${ep} (or tools/words-from-scribe.py), then check the first words and shouts by hand`, guess: () => 0 }] : []),
  { name: 'retime', in: () => [E('shots.js'), E('script.json'), E('voices.json'), E('words.json'), 'tools/retime.mjs', 'web/src/engine/cam.js', 'web/src/engine/tracks.js', 'web/src/engine/when.js'], out: [E('timeline.json')], cmd: node('tools/retime.mjs', ep), guess: () => 1 },
  { name: 'audio', in: () => [E('shots.js'), E('script.json'), E('voices.json'), E('words.json'), E('voices'), E('audio/music_src.mp3'), 'tools/synth-audio.mjs', 'tools/retime.mjs', 'web/src/engine/cam.js'], out: [E('audio/mix.wav'), E('audio/bed.wav')], dirtyAfter: 'retime', cmd: node('tools/synth-audio.mjs', ep), guess: () => 6 },
  { name: 'precheck', always: true, soft: true, out: [], cmd: node('tools/qa.mjs', ep, '--pre'), guess: () => 40 },
  ...(draft ? [{ name: 'draft', always: true, out: [], cmd: node('tools/draft.mjs', ep, '--workers', workers), guess: () => tl().frames / 2 * 0.3 }] : [frames(false), video(false), ...(wide ? [frames(true), video(true)] : []),
    { name: 'qa', always: true, out: [], cmd: node('tools/qa.mjs', ep), guess: () => 120 }, ...(wide ? [{ name: 'qa-wide', always: true, out: [], cmd: node('tools/qa.mjs', ep, '--wide'), guess: () => 120 }] : [])]),
];
const fmt = s => s < 90 ? `${Math.round(s)} s` : s < 5400 ? `${Math.round(s / 60)} min` : `${(s / 3600).toFixed(1)} h`, saveState = () => dry || fs.writeFileSync(J, JSON.stringify(S, null, 1)), run = cmd => new Promise(r => { const p = spawn(cmd[0], cmd.slice(1), { stdio: 'inherit' }); p.on('close', c => r(c ?? 1)); }), t0 = Date.now(), ran = new Set(), rows = [];
if (typeof opt('to') === 'string' && !steps.some(s => s.name === opt('to'))) stop(`unknown step "${opt('to')}": ${steps.map(s => s.name).join(', ')}`);
for (const [i, s] of steps.entries()) {
  const key = s.in ? hash(s.in()) : null, have = s.out.every(f => fs.existsSync(f)), rec = S[s.name];
  let why = force.includes(s.name) ? 'forced' : s.always ? 'every time' : s.done ? (s.done() ? '' : 'not finished') : !have ? 'not made yet' : ran.has(s.dirtyAfter) ? `${s.dirtyAfter} ran` : rec === key ? '' : rec === undefined && s.adopt ? '' : rec === undefined ? 'first time here' : 'its input changed';
  if (s.adopt && have && rec === undefined && !why) { S[s.name] = key; saveState(); }
  if (!why) { console.log(`= ${s.name}: up to date`); rows.push([s.name, 'up to date', 0]); if (opt('to') === s.name) break; continue; }
  if (!s.cmd) stop(s.missing);
  let left = 0; try { for (const x of steps.slice(i)) if (x === s || x.always || !x.done || !x.done()) left += S.took?.[x.name] && !/^frames/.test(x.name) ? S.took[x.name] : x.guess(); } catch {}
  console.log(`\n▶ ${s.name} (${why})   about ${fmt(left)} to go, done around ${new Date(Date.now() + left * 1000).toTimeString().slice(0, 5)}`); if (dry) { ran.add(s.name); if (opt('to') === s.name) break; continue; }
  const b = s.before?.() ?? {}, a = Date.now(), code = await run(s.cmd), secs = (Date.now() - a) / 1000; ran.add(s.name); rows.push([s.name, code ? 'FAILED' : 'ok', secs]);
  if (code && !(s.soft && (opt('keep-going') || draft))) { saveState(); console.error(`\nSTOP at ${s.name}: fix the lines above and run the same command again${s.soft ? ' (a flag that is fine goes into qa-accept.json; --keep-going renders anyway)' : /^qa/.test(s.name) ? '. The MP4 is made, but it is not ready to post' : ''}.`); process.exit(1); }
  if (s.done && !s.done()) { saveState(); console.log(`\n${s.name} is not finished (paused?): run the same command to go on`); process.exit(1); }
  s.after?.({ ...b, secs }); if (!code) { (S.took ??= {})[s.name] = Math.round(secs); if (s.in) S[s.name] = hash(s.in()); } saveState(); if (opt('to') === s.name) break;
}
console.log('\n' + rows.map(r => `${r[0].padEnd(12)} ${r[1].padEnd(11)} ${r[2] ? fmt(r[2]) : ''}`).join('\n') + `\ntotal ${fmt((Date.now() - t0) / 1000)}${dry ? ' (dry run)' : ''}`); process.exit(0);
