// Every rule of the mix gate tested right at its limit: just past the limit must FAIL, just inside must not.
// (A red-team round showed a "0.2 s or more" rule turned into "more than 0.2 s" passed every far-off test.)
// Known levels of the delivered files, measured 27 Dec 2026 with the gate itself, are written here as numbers, so a meter that
// drifts cannot move its own goalposts: seat master -14.0 LUFS, true peak -1.5 dBTP; three's voice clips -17.0 dB, worst word 21.8 dB over the bed.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { run, copyEpisode } from './helpers.mjs';
import { SR, decode, writeWav } from '../tools/lib/wav.mjs';
const SEAT = { lufs: -14.0, tp: -1.5 }, THREE = { voice: -17.0, worstWord: 21.8 };
const stereo = f => [decode(f, 'pan=mono|c0=c0'), decode(f, 'pan=mono|c0=c1')];
const gain = async (f, dB) => { const t = f + '.tmp.wav'; const r = await run('ffmpeg', ['-v', 'error', '-y', '-i', f, '-af', `volume=${dB}dB`, '-c:a', 'pcm_f32le', t]); assert.equal(r.code, 0, r.err); fs.renameSync(t, f); };
const silence = (f, from, to) => { const ch = stereo(f); for (const x of ch) x.fill(0, Math.round(from * SR), Math.round(to * SR)); writeWav(f, ch); };
async function verdict(ep, tag, change) { const c = copyEpisode(ep, tag); try { await change(c.dir); const r = await run(process.execPath, ['tools/check-mix.mjs', c.name]); return r.out; } finally { c.done(); } }
function pair(name, ep, rule, over, under) {
  test(`${name}: just past the limit fails`, async () => { const o = await verdict(ep, `${rule}o`, over); assert.match(o, new RegExp(`^FAIL ${rule}\\b`, 'm'), o.slice(-500)); });
  test(`${name}: just inside the limit passes`, async () => { const o = await verdict(ep, `${rule}u`, under); assert.doesNotMatch(o, new RegExp(`^FAIL ${rule}\\b`, 'm'), o.slice(-500)); });
}
pair('DEAD (0.2 s or more of silence)', 'seat', 'DEAD', d => silence(`${d}/audio/mix.wav`, 10.0, 10.2), d => silence(`${d}/audio/mix.wav`, 10.0, 10.15));
pair('START (first sound within 0.2 s)', 'seat', 'START', d => silence(`${d}/audio/mix.wav`, 0, 0.3), d => silence(`${d}/audio/mix.wav`, 0, 0.12));
pair('LOUD (-14 LUFS ±0.7, too quiet)', 'seat', 'LOUD', d => gain(`${d}/audio/mix.wav`, -0.7 - 0.2 - (SEAT.lufs + 14)), d => gain(`${d}/audio/mix.wav`, -0.7 + 0.2 - (SEAT.lufs + 14)));
pair('PEAK (true peak at or below -1 dBTP)', 'seat', 'PEAK', d => gain(`${d}/audio/mix.wav`, -1 - SEAT.tp + 0.15), d => gain(`${d}/audio/mix.wav`, -1 - SEAT.tp - 0.15));
pair('LEVEL (every voice clip at -17 ±1 dB)', 'three', 'LEVEL', d => gain(`${d}/voices/L03.wav`, 1.2 - (THREE.voice + 17)), d => gain(`${d}/voices/L03.wav`, 0.8 - (THREE.voice + 17)));
pair('WORD (every word 6 dB over the bed)', 'three', 'WORD', d => gain(`${d}/audio/bed.wav`, THREE.worstWord - 6 + 0.3), d => gain(`${d}/audio/bed.wav`, THREE.worstWord - 6 - 0.3));
