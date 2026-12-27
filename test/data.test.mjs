// The data files every tool reads: they parse, and the delivered episodes have what the renderer and the gate need.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { ROOT, DELIVERED, runSync } from './helpers.mjs';
const tracked = runSync('git', ['ls-files', '*.json']).out.split('\n').filter(f => f && !f.startsWith('node_modules/'));
test('every tracked JSON file parses', () => {
  const bad = []; for (const f of tracked) { if (!fs.existsSync(path.join(ROOT, f))) continue; try { JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')); } catch (e) { bad.push(`${f}: ${e.message}`); } }
  assert.ok(tracked.length > 50); assert.deepEqual(bad, []);
});
for (const ep of DELIVERED) test(`${ep}: timeline, script and voices agree`, () => {
  const d = path.join(ROOT, 'episodes', ep), tl = JSON.parse(fs.readFileSync(`${d}/timeline.json`)), sc = JSON.parse(fs.readFileSync(`${d}/script.json`));
  assert.ok(tl.duration > 5 && tl.duration < 180, `duration ${tl.duration}`); assert.equal(tl.frames, Math.round(tl.duration * 30), 'frames = duration x 30 fps');
  assert.ok(tl.shots.length > 3); let t = 0; for (const s of tl.shots) { assert.ok(s.start >= t - 1e-6, `shot ${s.id ?? ''} starts before the one before it`); t = s.start; }
  for (const v of tl.voices) { assert.ok(fs.existsSync(path.join(d, v.file)), `missing ${v.file}`); assert.ok(sc.lines.some(l => l.id === v.line), `voice ${v.line} not in the script`); assert.ok(v.start + v.dur <= tl.duration + 0.05, `${v.line} runs past the end`); }
  for (const f of ['shots.js', 'audio/mix.wav', 'audio/bed.wav']) assert.ok(fs.existsSync(path.join(d, f)), `missing ${f}`);
});
