// The gate between a finished video and the audience. Runs every check in tools/qa.config.mjs, prints one table and writes the review pictures.
//   npm run qa -- dec18                      everything, on episodes/dec18/out/dec18.mp4
//   npm run qa -- dec18 --pre                before the full render: only what needs no frames or MP4 (about 2 min)
//   npm run qa -- dec18 --video x.mp4        judge another MP4 of this episode;   --ref best.mp4  compare camera motion with the best Short;   --wide  the 16:9 version
//   --only mix,scene   --skip motion         (a partial run never prints "OK TO SHIP")
// Writes episodes/<ep>/qa/: review.jpg (the whole video as phone-size pictures with captions), first.jpg (frame 1, full size), flags.jpg (every flagged moment), report.json, logs.
// Exit code 0 only when nothing failed. A flag that was looked at and is fine goes into episodes/<ep>/qa-accept.json, with the reason:
//   { "overlaps": [{ "match": "shot 1 ", "why": "elbow, 3 frames, not visible" }] }       ("match" = part of the flag's text)
import fs from 'node:fs'; import { spawn } from 'node:child_process'; import checks from './qa.config.mjs'; import { probe, source, sheet } from './lib/media.mjs';
const args = process.argv.slice(2), opt = k => { const i = args.indexOf('--' + k); return i < 0 ? undefined : args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true; }, list = k => typeof opt(k) === 'string' ? opt(k).split(',') : null;
const ep = args.find((a, i) => !a.startsWith('--') && !/^--(video|ref|only|skip|jobs)$/.test(args[i - 1] ?? '')); if (!ep || !fs.existsSync(`episodes/${ep}`)) { console.error('usage: npm run qa -- <episode> [--pre] [--video x.mp4] [--ref best.mp4]'); process.exit(2); }
const dir = `episodes/${ep}`, wide = !!opt('wide'), pre = !!opt('pre'), sfx = wide ? '_wide' : '', video = opt('video') ?? `${dir}/out/${ep}${sfx}.mp4`, out = `${dir}/qa${sfx}`; fs.mkdirSync(out, { recursive: true });
const c = { ep, dir, video, out, wide, ref: typeof opt('ref') === 'string' ? opt('ref') : null }, has = { script: true, voices: JSON.parse(fs.readFileSync(`${dir}/timeline.json`)).voices?.length > 0, frames: fs.existsSync(`${dir}/frames${sfx}/f_00000.png`), video: fs.existsSync(video) };
const accept = fs.existsSync(`${dir}/qa-accept.json`) ? JSON.parse(fs.readFileSync(`${dir}/qa-accept.json`)) : {}, only = list('only'), skip = list('skip') ?? [], t0 = Date.now(), fps = 30;
const run = cmd => new Promise(res => { const p = spawn(cmd[0], cmd.slice(1), { stdio: ['ignore', 'pipe', 'pipe'] }); let o = '', e = ''; p.stdout.on('data', d => o += d); p.stderr.on('data', d => e += d); p.on('error', x => res({ code: 127, text: String(x.message) })); p.on('close', code => res({ code, text: code && !o.trim() ? e : o, err: e })); });
const std = (text, code) => { const flags = text.split('\n').filter(l => /^(FAIL|WARN)\b/.test(l.trim())).map(l => ({ level: l.trim().slice(0, 4), text: l.trim().slice(5) })); return { status: code ? 'FAIL' : flags.length ? 'WARN' : 'PASS', note: text.trim().split('\n').at(-1) ?? '', flags }; };
async function one(k) {
  if (only && !only.includes(k.name) || skip.includes(k.name)) return { status: 'OFF', note: 'left out on request', flags: [] };
  const need = k.needs ?? 'script'; if (need === 'frames' && opt('video') && !String(video).startsWith(dir)) return { status: 'SKIP', note: 'judging an MP4 from somewhere else', flags: [] };
  if (!has[need]) return need === 'voices' ? { status: 'SKIP', note: 'no voices in this video', flags: [] } : pre ? { status: 'LATER', note: `needs the ${need}`, flags: [] } : { status: 'FAIL', note: `no ${need === 'video' ? video : 'rendered frames'}`, flags: [] };
  if (pre && (need === 'frames' || need === 'video')) return { status: 'LATER', note: `needs the ${need}`, flags: [] };
  const s = Date.now(), r = await run(k.cmd(c)); fs.writeFileSync(`${out}/${k.name}.log`, r.text + (r.err ? '\n--- stderr\n' + r.err : '')); let v; try { v = (k.read ?? std)(r.text, r.code, c); } catch (e) { v = { status: 'FAIL', note: `could not read the result: ${e.message}`, flags: [] }; }
  for (const f of v.flags) { const a = (accept[k.name] ?? []).find(a => a.match && a.why && f.text.includes(a.match)); if (a) { f.level = 'OK'; f.why = a.why; } }
  const ok = v.flags.filter(f => f.level === 'OK').length; if (ok && v.status !== 'PASS' && v.flags.length) v.status = v.flags.some(f => f.level === 'FAIL') ? 'FAIL' : v.flags.some(f => f.level === 'WARN') ? 'WARN' : 'PASS';
  if (ok) v.note += ` (${ok} accepted)`; if (k.level === 'warn' && v.status === 'FAIL') v.status = 'WARN'; return { ...v, secs: (Date.now() - s) / 1000 };
}
const todo = checks.filter(k => !k.file || fs.existsSync(k.file)), res = []; console.log(`qa ${ep}${pre ? ' (before the render)' : ''}: ${todo.length} checks`);
for (const k of todo) { process.stdout.write(`  ${k.name} … `); const r = await one(k); res.push({ name: k.name, what: k.what, ...r }); console.log(r.status + (r.secs ? ` ${r.secs.toFixed(0)} s` : '')); }
// review pictures
const when = f => f.frame ?? (f.t !== undefined ? Math.round(f.t * fps) : (m => m ? Math.round(+m[1] * fps) : null)(f.text.match(/(\d+(?:\.\d+)?)(?:-[\d.]+)? s\b/)));
if (has.video && !pre) {
  const p = probe(video), S = source(video), every = +(opt('every') ?? (p.duration <= 60 ? 1 : p.duration <= 120 ? 2 : 3)), tw = wide ? 480 : 270, th = wide ? 270 : 480, tiles = []; for (let t = 0; t < p.duration; t += every) { const f = Math.min(S.last, Math.round(t * p.fps)); tiles.push({ img: await S.frame(f), text: `${t.toFixed(1)} s` }); } tiles.push({ img: await S.frame(S.last), text: `last frame ${p.duration.toFixed(1)} s` });
  await sheet(tiles, `${out}/review.jpg`, { cols: wide ? 5 : 10, w: tw, h: th }); const sharp = (await import('sharp')).default; await sharp(await S.frame(0)).jpeg({ quality: 92 }).toFile(`${out}/first.jpg`);
  const fl = res.flatMap(r => r.flags.filter(f => f.level !== 'OK').map(f => ({ ...f, name: r.name, f: when(f) }))).filter(f => f.f !== null && f.f <= S.last), pick = []; for (const f of [...fl.filter(f => f.level === 'FAIL'), ...fl.filter(f => f.level !== 'FAIL')]) { const g = pick.find(g => Math.abs(g.f - f.f) < 8); if (g) g.names.add(f.name); else if (pick.length < 40) pick.push({ ...f, names: new Set([f.name]) }); } pick.sort((a, b) => a.f - b.f);
  fs.rmSync(`${out}/flags.jpg`, { force: true }); if (pick.length) await sheet(await Promise.all(pick.map(async f => ({ img: await S.frame(f.f), text: `${(f.f / fps).toFixed(1)}s ${[...f.names].join(', ')}`, bad: f.level === 'FAIL' }))), `${out}/flags.jpg`, { cols: wide ? 5 : 8, w: tw, h: th });
}
const pad = Math.max(...res.map(r => r.name.length)), bad = res.filter(r => r.status === 'FAIL'), partial = !!only || skip.length > 0 || pre; console.log('');
for (const r of res) { console.log(`${r.status.padEnd(5)} ${r.name.padEnd(pad)}  ${String(r.note).slice(0, 110)}`); for (const f of r.flags.filter(f => f.level === 'FAIL').slice(0, 6)) console.log(`${' '.repeat(pad + 8)}x ${f.text.trim().slice(0, 150)}`); const w = r.flags.filter(f => f.level === 'WARN').length; if (w) console.log(`${' '.repeat(pad + 8)}${w} to look at: ${out}/${r.name}.log`); }
fs.writeFileSync(`${out}/report.json`, JSON.stringify({ ep, video: has.video ? video : null, at: new Date().toISOString(), pre, result: bad.length ? 'FAIL' : partial ? 'PARTIAL' : 'PASS', checks: res }, null, 1));
if (has.video && !pre) console.log(`\nlook at: ${out}/review.jpg, ${out}/first.jpg${fs.existsSync(`${out}/flags.jpg`) ? `, ${out}/flags.jpg` : ''}`);
console.log(`\n${bad.length ? `NOT READY: ${bad.map(r => r.name).join(', ')} failed` : partial ? 'nothing failed, but this was a partial run' : 'QA PASSED: OK TO SHIP once the review pictures look right'}  (${((Date.now() - t0) / 1000).toFixed(0)} s)`); process.exit(bad.length ? 1 : 0);
