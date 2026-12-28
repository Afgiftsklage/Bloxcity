// Camera, aim, lens and every head on every frame of the delivered episodes match test/pose/ (tools/pose-track.mjs). Draws nothing, ~40 s.
import test from 'node:test'; import assert from 'node:assert/strict'; import { run } from '../helpers.mjs';
test('camera and blocking of seat, three and squint_p1 are unchanged', { timeout: 900000 }, async () => { const r = await run(process.execPath, ['tools/pose-track.mjs'], { timeout: 900000 }); assert.equal(r.code, 0, r.out.slice(-1500)); });
