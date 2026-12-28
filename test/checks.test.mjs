// The qa gate's file checks (mix, words, timing) keep giving the same verdicts on every episode in the repo,
// and still catch a broken file. A change to a check tool that flips a verdict fails here.
//   UPDATE_BASELINE=1 npm test     rewrite test/check-baseline.json after a deliberate change (say why in the PR)
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path';
import { ROOT, DELIVERED, run, copyEpisode, failKinds } from './helpers.mjs';
const BASE = path.join(ROOT, 'test/check-baseline.json'), CHECKS = { mix: ep => ['tools/check-mix.mjs', ep], words: ep => ['tools/check-files.mjs', ep, 'words'], timing: ep => ['tools/check-files.mjs', ep, 'timing'] };
const episodes = fs.readdirSync(path.join(ROOT, 'episodes')).filter(e => !e.startsWith('_') && fs.existsSync(path.join(ROOT, 'episodes', e, 'timeline.json')) && fs.existsSync(path.join(ROOT, 'episodes', e, 'audio/mix.wav'))).sort();
async function verdicts(ep) { const o = {}; for (const [k, a] of Object.entries(CHECKS)) { const r = await run(process.execPath, a(ep)); o[k] = { code: r.code, fails: failKinds(r.out) }; } return o; }
async function pool(list, n, fn) { const out = {}, q = [...list]; await Promise.all(Array.from({ length: n }, async () => { while (q.length) { const e = q.shift(); out[e] = await fn(e); } })); return out; }

test('delivered episodes pass mix, words and timing', async () => {
  for (const ep of DELIVERED) { const v = await verdicts(ep); for (const [k, r] of Object.entries(v)) assert.equal(r.code, 0, `${ep} ${k}: ${r.fails.join(' / ')}`); }
});
test('every episode gets the same mix / words / timing verdict as in test/check-baseline.json', { timeout: 900000 }, async () => {
  const now = await pool(episodes, 4, verdicts);
  if (process.env.UPDATE_BASELINE || !fs.existsSync(BASE)) { fs.writeFileSync(BASE, JSON.stringify(now, null, 1) + '\n'); return; }
  const base = JSON.parse(fs.readFileSync(BASE)), diff = [];
  for (const ep of new Set([...Object.keys(base), ...Object.keys(now)])) for (const k of Object.keys(CHECKS)) {
    const a = base[ep]?.[k], b = now[ep]?.[k]; if (!a || !b) { if (a && fs.existsSync(path.join(ROOT, 'episodes', ep))) diff.push(`${ep} ${k}: no longer checked`); continue; }
    if (a.code !== b.code || JSON.stringify(a.fails) !== JSON.stringify(b.fails)) diff.push(`${ep} ${k}: exit ${a.code} -> ${b.code}${JSON.stringify(a.fails) !== JSON.stringify(b.fails) ? `, fails ${JSON.stringify(a.fails)} -> ${JSON.stringify(b.fails)}` : ''}`);
  }
  assert.deepEqual(diff, [], 'a check now judges an episode differently. If that is meant, run UPDATE_BASELINE=1 npm test and say why in the PR.');
});

// ---- broken copies of a delivered episode must fail
async function brokenCopy(tag, ep, breakIt, check, want) {
  const c = copyEpisode(ep, tag); try { await breakIt(c.dir); const r = await run(process.execPath, CHECKS[check](c.name)); assert.notEqual(r.code, 0, `${check} passed a broken copy (${tag}):\n${r.out.slice(-600)}`); assert.match(r.out, want); }
  finally { c.done(); }
}
const ff = (args) => run('ffmpeg', ['-v', 'error', '-y', ...args]);
test('mix check fails a mix that is 3 dB too loud', () => brokenCopy('loud', 'seat', async d => { await ff(['-i', `${d}/audio/mix.wav`, '-af', 'volume=3dB', '-c:a', 'pcm_s16le', `${d}/audio/m2.wav`]); fs.renameSync(`${d}/audio/m2.wav`, `${d}/audio/mix.wav`); }, 'mix', /FAIL (LOUD|PEAK)/));
test('mix check fails a mix with 0.5 s of dead silence', () => brokenCopy('dead', 'squint_p1', async d => { await ff(['-i', `${d}/audio/mix.wav`, '-af', "volume=enable='between(t,20,20.5)':volume=0", '-c:a', 'pcm_s16le', `${d}/audio/m2.wav`]); fs.renameSync(`${d}/audio/m2.wav`, `${d}/audio/mix.wav`); }, 'mix', /FAIL DEAD/));
test('mix check fails words drowned by a loud bed', () => brokenCopy('bed', 'three', async d => { await ff(['-i', `${d}/audio/bed.wav`, '-af', 'volume=24dB', '-c:a', 'pcm_s16le', `${d}/audio/b2.wav`]); fs.renameSync(`${d}/audio/b2.wav`, `${d}/audio/bed.wav`); }, 'mix', /FAIL WORD/));
test('mix check fails a stale mix (timeline changed after the mix)', () => brokenCopy('stale', 'seat', d => { const f = `${d}/timeline.json`, tl = JSON.parse(fs.readFileSync(f)); tl.voices[2].start += 0.4; fs.writeFileSync(f, JSON.stringify(tl)); }, 'mix', /FAIL STALE/));
test('words check fails a caption that says the wrong word', () => brokenCopy('words', 'squint_p1', d => { const f = `${d}/timeline.json`, tl = JSON.parse(fs.readFileSync(f)); tl.captions[5].text = 'banana'; tl.captions[6].text = 'elephant'; fs.writeFileSync(f, JSON.stringify(tl)); }, 'words', /^FAIL/m));
test('an untouched copy passes the timing check (the copy itself is sound)', async () => { const c = copyEpisode('seat', 'tcopy'); try { const r = await run(process.execPath, CHECKS.timing(c.name)); assert.equal(r.code, 0, r.out.slice(-600)); } finally { c.done(); } });
test('timing check fails a timeline older than the script', () => brokenCopy('timing', 'seat', d => { const f = `${d}/timeline.json`, tl = JSON.parse(fs.readFileSync(f)); tl.duration += 1.5; fs.writeFileSync(f, JSON.stringify(tl)); }, 'timing', /out of date/));
