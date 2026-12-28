// tools/lib/cast-framing.mjs (NECK / TINY / HIDDEN in the scene check) on made-up frames, right at each limit.
import test from 'node:test'; import assert from 'node:assert/strict'; import { castFlags, inside, LIMITS } from '../tools/lib/cast-framing.mjs';
const seq = (n, q) => Object.fromEntries(Array.from({ length: n }, (_, f) => [f, { a: typeof q === 'function' ? q(f) : q }]));
const kinds = r => r.map(x => `${x.level} ${x.kind}`);
test('limits are the documented ones', () => assert.deepEqual(LIMITS, { neckFace: 0.35, neckRun: 0.4, neckBody: 0.10, tiny: 0.05, tinyHard: 0.03, tinyRun: 1.0, hidRun: 0.6, hidWarn: 0.4 }));
test('inside(): share of the face box inside the picture', () => { assert.equal(inside([0.2, 0.2, 0.4, 0.4]), 1); assert.ok(Math.abs(inside([-0.1, 0, 0.1, 0.2]) - 0.5) < 1e-9); assert.equal(inside([1.1, 0, 1.3, 0.2]), 0); assert.equal(inside(null), 0); });
// head cut off by the top of the frame: 1/3 of the face inside (< 0.35), torso well inside, the headless one talks
const neck = { tp: [0.5, 0.6], tv: 1, fr: [0.4, -0.1, 0.6, 0.05], on: 1, face: 1, open: 1 }, talkA = [{ a: 0, z: 999, who: 'a' }];
// (12 frames measure 0.39999 s in floating point, so the first flagged run is 13 frames: pinned as it behaves on 27 Dec 2026)
test('NECK: 13 frames (0.4 s) of a talking headless body fail, 12 do not', () => {
  assert.deepEqual(kinds(castFlags({ frames: seq(13, neck), lines: talkA })), ['FAIL NECK']);
  assert.deepEqual(kinds(castFlags({ frames: seq(12, neck), lines: talkA })), []);
});
test('NECK: 40 % of the face inside is not a cut-off head; a passer-by next to a readable face is only a WARN', () => {
  assert.deepEqual(kinds(castFlags({ frames: seq(20, { ...neck, fr: [0.4, -0.09, 0.6, 0.06] }), lines: talkA })), []);
  const F = Object.fromEntries(Array.from({ length: 20 }, (_, f) => [f, { a: neck, b: { tp: [0.3, 0.6], tv: 1, fr: [0.2, 0.3, 0.3, 0.4], on: 1, face: 1, open: 1 } }]));
  assert.deepEqual(kinds(castFlags({ frames: F, lines: [{ a: 0, z: 999, who: 'b' }] })), ['WARN NECK']);
});
const subjA = n => Object.fromEntries(Array.from({ length: n }, (_, f) => [f, ['a']])), tiny = h => ({ fr: [0.45, 0.3, 0.55, 0.3 + h], on: 1, face: 1, open: 1, tp: [0.5, 0.5], tv: 1 });
test('TINY: subject face under 5 % of the height for 1 s warns, under 3 % while talking fails, 29 frames are fine', () => {
  assert.deepEqual(kinds(castFlags({ frames: seq(30, tiny(0.045)), subjects: subjA(30) })), ['WARN TINY']);
  assert.deepEqual(kinds(castFlags({ frames: seq(30, tiny(0.029)), subjects: subjA(30), lines: talkA })), ['FAIL TINY']);
  assert.deepEqual(kinds(castFlags({ frames: seq(30, tiny(0.031)), subjects: subjA(30), lines: talkA })), ['WARN TINY']);
  assert.deepEqual(kinds(castFlags({ frames: seq(29, tiny(0.045)), subjects: subjA(29) })), []);
  assert.deepEqual(kinds(castFlags({ frames: seq(30, tiny(0.051)), subjects: subjA(30) })), []);
});
const hidden = { fr: [0.4, 0.3, 0.6, 0.5], on: 1, face: 0.1, open: 1, tp: [0.5, 0.6], tv: 1 };
test('HIDDEN: a talking subject turned away 18 frames (0.6 s) fails, 17 and 13 warn, 12 pass', () => {
  assert.deepEqual(kinds(castFlags({ frames: seq(18, hidden), subjects: subjA(18), lines: talkA })), ['FAIL HIDDEN']);
  assert.deepEqual(kinds(castFlags({ frames: seq(17, hidden), subjects: subjA(17), lines: talkA })), ['WARN HIDDEN']);
  assert.deepEqual(kinds(castFlags({ frames: seq(13, hidden), subjects: subjA(13), lines: talkA })), ['WARN HIDDEN']);
  assert.deepEqual(kinds(castFlags({ frames: seq(12, hidden), subjects: subjA(12), lines: talkA })), []);
  assert.deepEqual(kinds(castFlags({ frames: seq(18, { ...hidden, open: 0.39, face: 1 }), subjects: subjA(18), lines: talkA })), ['FAIL HIDDEN']);
  assert.deepEqual(kinds(castFlags({ frames: seq(18, { ...hidden, open: 0.4, face: 1 }), subjects: subjA(18), lines: talkA })), []);
});
test('a camera cut splits a run', () => {
  const cuts = Object.fromEntries(Array.from({ length: 18 }, (_, f) => [f, f < 9 ? 1 : 2]));
  assert.deepEqual(kinds(castFlags({ frames: seq(18, hidden), subjects: subjA(18), lines: talkA, cuts })), []);
});
