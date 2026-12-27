// The audio maths the mix gate trusts (loudness, true peak, filters), checked against numbers worked out by hand.
import test from 'node:test'; import assert from 'node:assert/strict';
import { SR, db, undb, rms, gatedRms } from '../tools/lib/wav.mjs'; import { lufs, truePeak, biquad, hash, rng, limit } from '../tools/lib/dsp.mjs';
const sine = (f, a, sec = 3, ph = 0) => Float32Array.from({ length: Math.round(SR * sec) }, (_, i) => a * Math.sin(2 * Math.PI * f * i / SR + ph));
const near = (x, want, tol, what) => assert.ok(Math.abs(x - want) <= tol, `${what}: ${x.toFixed(3)}, want ${want} ±${tol}`);
test('dB helpers', () => { near(db(1), 0, 1e-9, 'db(1)'); near(db(0.5), -6.0206, 1e-3, 'db(0.5)'); near(undb(-20), 0.1, 1e-9, 'undb(-20)'); near(db(0), -180, 1e-6, 'db(0) floor'); });
test('rms of a sine is amplitude / sqrt 2, gated rms ignores silence', () => {
  const x = sine(440, 0.5); near(rms(x), 0.5 / Math.SQRT2, 1e-3, 'rms');
  const y = new Float32Array(SR * 4); y.set(sine(440, 0.5, 1), SR); near(gatedRms(y), 0.5 / Math.SQRT2, 2e-3, 'gated');
});
test('EBU R128: a 1 kHz sine at -20 dBFS peak in both channels reads the textbook loudness', () => {
  // BS.1770 reference: 0 dBFS 997 Hz sine in one channel = -3.01 LKFS; in L and R = 0 LKFS (-0.691 offset + K-weighting gain at 1 kHz ~ +0.69 dB)
  const s = sine(997, 1, 5); near(lufs([s, s]), 0, 0.1, 'full-scale stereo sine');
  const q = sine(997, undb(-20), 5); near(lufs([q, q]), -20, 0.1, '-20 dBFS stereo sine');
  near(lufs([q, new Float32Array(q.length)]), -23.01, 0.1, 'one channel only');
});
test('loudness gate: silence around a tone does not lower integrated loudness much', () => {
  const q = sine(997, undb(-20), 4), y = new Float32Array(q.length * 3); y.set(q, q.length); near(lufs([y, y]), -20, 0.5, 'gated');
});
test('true peak sees an inter-sample peak a sample peak misses', () => {
  const x = sine(SR / 4, 1, 1, Math.PI / 4); const sp = Math.max(...x.slice(0, 1000).map(Math.abs)); near(sp, Math.SQRT1_2, 1e-3, 'sample peak');
  near(truePeak([x, x]), 0, 0.6, 'true peak (dB) of the same signal');
});
test('high-pass at 300 Hz removes 50 Hz and keeps 3 kHz', () => {
  const lo = biquad(sine(50, 0.5), 'hp', 300), hi = biquad(sine(3000, 0.5), 'hp', 300);
  assert.ok(db(rms(lo, SR)) < db(0.5 / Math.SQRT2) - 25, '50 Hz not cut'); near(db(rms(hi, SR)), db(0.5 / Math.SQRT2), 0.3, '3 kHz level');
});
test('limiter keeps the true peak under its ceiling', () => {
  const x = sine(220, 1.6, 1), out = [x, x.slice()]; limit(out, -1); assert.ok(truePeak(out) <= -0.9, `peak ${truePeak(out).toFixed(2)} dBTP`);
});
test('repeatable randomness', () => { assert.equal(hash('abc'), hash('abc')); assert.notEqual(hash('abc'), hash('abd')); const a = rng('x'), b = rng('x'); for (let i = 0; i < 5; i++) assert.equal(a.u(), b.u()); });
