// Tests the finished soundtrack from the files on disk and fails loudly (exit 1). What it tests and why:
//   LEVEL   every line's clip at about -17 dB                          WORD    every spoken word >= 6 dB above music + effects + ambience
//   PHONE   the same words after a phone speaker's 300 Hz cut          LOUD    -14 LUFS +-0.7 integrated (script.json sound.lufs)
//   PEAK    true peak at or below -1 dBTP                              DEAD    no stretch of 0.2 s or more without any sound (a dead speaker reads as "ended")
//   START   sound in the first 0.2 s and a clearly audible first second STEPS   nobody walks on screen in silence
//   CUE     every effect written in shots.js was really made           STALE   the mix belongs to this timeline and these voices
// usage: node tools/check-mix.mjs ep01      A mix from before the master chain (no audio/events.json) gets the old tests only, with a note.
import fs from 'node:fs'; import { SR, decode, rms, gatedRms, db } from './lib/wav.mjs';
import { biquad, kWeight, lufs, truePeak } from './lib/dsp.mjs'; import { mixSignature } from './lib/mix-signature.mjs';
const ep = process.argv[2] || 'ep01', dir = `episodes/${ep}`, tl = JSON.parse(fs.readFileSync(`${dir}/timeline.json`)), J = `${dir}/audio/events.json`;
const EV = tl.master && fs.existsSync(J) ? JSON.parse(fs.readFileSync(J)) : null, N = Math.ceil(tl.duration * SR), st = f => ['c0', 'c1'].map(c => decode(`${dir}/audio/${f}`, `pan=mono|c0=${c}`));
let bad = 0; const fail = m => { bad++; console.log('FAIL ' + m); }, note = m => console.log('note ' + m);
const GAIN = Object.fromEntries((fs.existsSync(`${dir}/script.json`) ? JSON.parse(fs.readFileSync(`${dir}/script.json`)).lines || [] : []).map(l => [l.id, l.gain_db ?? 0]));   // a line made louder on purpose (script.json gain_db, process-voices) is checked against its own target
let voice = new Float32Array(N); const [bedL, bedR] = st('bed.wav'), mix = st('mix.wav');
for (const v of tl.voices) { const x = decode(`${dir}/${v.file}`), o = Math.round(v.start * SR), lv = db(gatedRms(x)); if (!EV) for (let i = 0; i < x.length && i + o < N; i++) voice[i + o] += x[i];
  const want = -17 + (GAIN[v.line] ?? 0); if (Math.abs(lv - want) > 1 && Math.abs(lv + 17) > 1) /* older episodes used gain_db to make up a peaky take that still lands at -17, so -17 also passes */ fail(`LEVEL ${v.line}: ${lv.toFixed(1)} dB (want ${want} ±1)`); }
if (EV && tl.voices.length) voice = decode(`${dir}/audio/voice.wav`);
const wordTest = (v, l, r, min, tag) => { let worst = { m: Infinity }, low = 0;
  for (const w of tl.captions) { const a = Math.round(w.startMs / 1000 * SR), b = Math.min(N, Math.round(Math.max(w.endMs, w.startMs + 120) / 1000 * SR)), m = db(rms(v, a, b)) - db(Math.max(rms(l, a, b), rms(r, a, b)));
    if (EV && (db(rms(voice, a, b)) < -38 || db(rms(v, a, b)) < -42)) { if (tag === 'WORD') note(`caption "${w.text}" @${(w.startMs / 1000).toFixed(2)}s is timed over silence in the voice clip: check its word timing`); continue; }
    if (m < worst.m) worst = { m, w }; if (m < min) { low++; fail(`${tag} "${w.text}" @${(w.startMs / 1000).toFixed(2)}s only ${m.toFixed(1)} dB above the bed (want ${min})`); } } return worst; };
if (tl.captions.length && tl.voices.length) {
  const w = wordTest(voice, bedL, bedR, 6, 'WORD'); console.log(`${tl.captions.length} words | worst margin ${w.m.toFixed(1)} dB ("${w.w?.text}")`);
  if (EV) { const hp = x => biquad(biquad(x, 'hp', 300), 'hp', 300), p = wordTest(hp(voice), hp(bedL), hp(bedR), 5, 'PHONE'); console.log(`on a phone speaker (nothing below 300 Hz) | worst margin ${p.m.toFixed(1)} dB ("${p.w?.text}")`); }
}
const bedDb = db(Math.max(rms(bedL, 0, N), rms(bedR, 0, N)));
if (!EV) {
  const peak = db(mix[0].reduce((m, v) => Math.max(m, Math.abs(v)), 0));
  if (!tl.voices.length) { if (bedDb < -20 || bedDb > -12) fail(`BED LEVEL ${bedDb.toFixed(1)} dB rms (a voice-free video wants -20 … -12)`); if (peak > -0.1) fail(`PEAK ${peak.toFixed(1)} dBFS (want below -0.1)`); }
  console.log(`old mix (before the master chain): only the old tests ran. Rebuild with: npm run audio -- ${ep}`);
} else {
  const L = lufs(mix), tp = truePeak(mix), want = EV.lufs; console.log(`master ${L.toFixed(1)} LUFS, true peak ${tp.toFixed(1)} dBTP | bed ${bedDb.toFixed(1)} dB rms | ${EV.events.length} effects (${EV.events.filter(e => e.auto).length} automatic)`);
  if (EV.sig !== mixSignature(tl, dir)) fail(`STALE the mix was built from another timeline or other voices: npm run audio -- ${ep}`);
  if (Math.abs(mix[0].length - N) > SR * 0.05) fail(`STALE mix is ${(mix[0].length / SR).toFixed(2)} s, the episode ${tl.duration.toFixed(2)} s`);
  if (Math.abs(L - want) > 0.7) fail(`LOUD ${L.toFixed(1)} LUFS (want ${want} ±0.7)`);
  if (tp > -1) fail(`PEAK ${tp.toFixed(1)} dBTP (want -1 or lower, or phones and re-encoding distort it)`);
  const w = Math.round(SR * 0.05), e = []; for (let i = 0; i + w <= mix[0].length; i += w) e.push(db(Math.max(rms(mix[0], i, i + w), rms(mix[1], i, i + w))));
  for (let i = 0; i < e.length;) { if (e[i] >= -52) { i++; continue; } let j = i; while (j < e.length && e[j] < -52) j++; const mid = (i + j) * 0.025, meant = (EV.places ?? []).some(p => p.kind === 'none' && mid >= p.start && mid <= p.end); if (j - i >= 4 && !meant) fail(`DEAD ${((j - i) * 0.05).toFixed(2)} s without sound at ${(i * 0.05).toFixed(2)} s (add ambience or let the music carry it)`); i = j; }
  const first = e.findIndex(v => v > -35) * 0.05, k = kWeight(mix[0]), sec = -0.691 + 10 * Math.log10(2 * rms(k, 0, SR) ** 2 + 1e-12);
  if (first < 0 || first > 0.2) fail(`START first audible sound at ${first < 0 ? 'never' : first.toFixed(2) + ' s'} (want within 0.2 s: open on a voice or an action sound)`);
  if (sec < want - 10) fail(`START first second at ${sec.toFixed(1)} LUFS (want ${want - 10} or louder)`); else if (sec < want - 5) note(`quiet first second: ${sec.toFixed(1)} LUFS against ${want} for the whole video`);
  for (const c of tl.cues) if (!EV.events.some(x => !x.auto && Math.abs(x.t - c.t) < 0.002 && x.name === (c.sfx || c.name))) fail(`CUE "${c.name}" at ${c.t.toFixed(2)} s made no sound (unknown effect name)`);
  for (const q of EV.walks ?? []) if (q.on && !q.riding && !EV.events.some(x => (!x.auto || x.auto === q.name) && /^(step|paw|splash|slip|squish|slide|whoosh)$/.test(x.name) && x.t >= q.start - 0.1 && x.t <= q.end + 0.15)) fail(`STEPS ${q.name} walks on screen ${q.start}-${q.end} s without a sound`);
  for (const b of tl.beats) if (!b.line && b.end - b.start > 0.8 && !EV.events.some(x => x.t >= b.start - 0.05 && x.t < b.end)) note(`beat "${b.id}" (${b.start.toFixed(1)} s) has no line and no effect: does something happen there?`);
}
console.log(bad ? `MIX CHECK FAILED (${bad})` : 'MIX CHECK PASSED'); process.exit(bad ? 1 : 0);
