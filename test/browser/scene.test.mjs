// The checks that measure the 3D scene in the browser (no picture rendered): scene, shot lint, graphics.
// On the delivered episodes they must keep giving the verdicts in test/browser/baseline.json (squint_p1 has one FAIL that its qa-accept.json accepts).
// Needs Chromium (CI installs it; in the cloud it is at /opt/pw-browsers). Run with: npm run test:browser   (UPDATE_BASELINE=1 rewrites the baseline)
// The squint_p1 scene check takes ~13 min on 4 cores, so it only runs with FULL=1.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { ROOT, DELIVERED, run, failKinds } from '../helpers.mjs';
const BASE = path.join(ROOT, 'test/browser/baseline.json'), base = fs.existsSync(BASE) ? JSON.parse(fs.readFileSync(BASE)) : {}, SLOW = process.env.FULL ? [] : ['squint_p1 scene'];
const TOOLS = { scene: 'tools/check-scene.mjs', shots: 'tools/shotlint.mjs', graphics: 'tools/check-graphics.mjs' };
for (const ep of DELIVERED) for (const [name, tool] of Object.entries(TOOLS)) {
  const key = `${ep} ${name}`;
  test(`${ep}: the ${name} check gives the same verdict as before`, { timeout: 1200000, skip: SLOW.includes(key) && 'slow: FULL=1 npm run test:browser' }, async () => {
    const r = await run(process.execPath, [tool, ep], { timeout: 1200000 }), now = { code: r.code, fails: failKinds(r.out) };
    if (process.env.UPDATE_BASELINE) { const b = fs.existsSync(BASE) ? JSON.parse(fs.readFileSync(BASE)) : {}; b[key] = now; fs.writeFileSync(BASE, JSON.stringify(b, null, 1) + '\n'); return; }
    assert.ok(base[key], `no baseline for ${key}: UPDATE_BASELINE=1 npm run test:browser`);
    assert.deepEqual(now, base[key], `${key} changed verdict:\n${r.out.split('\n').filter(l => /FAIL|Error/.test(l)).slice(0, 12).join('\n')}`);
  });
}
