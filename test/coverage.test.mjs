// Which test guards each check of the qa gate. A check added to tools/qa.config.mjs without a test here is printed as a warning
// (never a failure: another thread's new check must not turn main red).
import test from 'node:test'; import assert from 'node:assert/strict'; import checks from '../tools/qa.config.mjs';
export const COVERED = {
  timing: 'checks + edges', words: 'checks', mix: 'checks + edges (every rule at its limit) + dsp',
  scene: 'browser/scene + cast-framing', framing: 'browser/scene', overlaps: 'browser/scene', shots: 'browser/scene', graphics: 'browser/scene', snaps: 'browser/scene',
  frames: 'media', upload: 'media (every rule at its limit)', picture: 'media', motion: 'framecheck',
};
test('every qa gate check has a test', t => { const missing = checks.map(k => k.name).filter(n => !COVERED[n]); if (missing.length) t.diagnostic(`WARNING qa checks with no test yet: ${missing.join(', ')} (add one and list it in test/coverage.test.mjs)`); assert.ok(checks.length >= 10); });
