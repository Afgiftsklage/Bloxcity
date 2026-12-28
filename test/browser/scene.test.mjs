// Every pre-render check of the qa gate (tools/qa.config.mjs: scene, framing, overlaps, shots, graphics, snaps), run on the delivered
// episodes exactly as the gate runs and reads it, must give the same status and the same flags as in test/browser/baseline.json.
// Catches a check tool or a gate reader that changes its mind, and an engine change that moves a head or a hand into a flag.
// Needs Chromium (CI installs it; in the cloud it is at /opt/pw-browsers).   npm run test:browser      UPDATE_BASELINE=1 rewrites the baseline
// The squint_p1 scene check takes ~13 min on 4 cores, so it only runs with FULL=1.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { ROOT, DELIVERED, run } from '../helpers.mjs';
import checks from '../../tools/qa.config.mjs';
const BASE = path.join(ROOT, 'test/browser/baseline.json'), base = fs.existsSync(BASE) ? JSON.parse(fs.readFileSync(BASE)) : {}, SLOW = process.env.FULL ? [] : ['squint_p1 scene'];
const FILE_CHECKS = ['timing', 'words', 'mix'];      // covered by test/checks.test.mjs and test/edges.test.mjs
// the gate's default reader (tools/qa.mjs `std`): exit code 0 = PASS, flags = lines that start with FAIL or WARN
const std = (text, code) => { const flags = text.split('\n').filter(l => /^(FAIL|WARN)\b/.test(l.trim())).map(l => ({ level: l.trim().slice(0, 4), text: l.trim().slice(5) })); return { status: code ? 'FAIL' : flags.length ? 'WARN' : 'PASS', flags }; };
const norm = t => String(t).replace(/\s+/g, ' ').trim().slice(0, 200);
for (const ep of DELIVERED) for (const k of checks.filter(k => (k.needs ?? 'script') === 'script' && !FILE_CHECKS.includes(k.name) && (!k.file || fs.existsSync(path.join(ROOT, k.file))))) {
  const key = `${ep} ${k.name}`;
  test(`${ep}: the gate's ${k.name} check gives the same verdict as before`, { timeout: 1200000, skip: SLOW.includes(key) && 'slow: FULL=1 npm run test:browser' }, async () => {
    const out = fs.mkdtempSync(path.join(os.tmpdir(), 'gate-')), c = { ep, dir: `episodes/${ep}`, video: null, out, wide: false, ref: null }, [cmd, ...args] = k.cmd(c);
    const r = await run(cmd === 'node' ? process.execPath : cmd, args, { timeout: 1200000 }); let v; try { v = (k.read ?? std)(r.out, r.code, c); } finally { fs.rmSync(out, { recursive: true, force: true }); }
    const now = { status: k.level === 'warn' && v.status === 'FAIL' ? 'WARN' : v.status, flags: v.flags.map(f => `${f.level} ${norm(f.text)}`) };
    if (process.env.UPDATE_BASELINE) { const b = fs.existsSync(BASE) ? JSON.parse(fs.readFileSync(BASE)) : {}; b[key] = now; fs.writeFileSync(BASE, JSON.stringify(Object.fromEntries(Object.entries(b).sort()), null, 1) + '\n'); return; }
    assert.ok(base[key], `no baseline for ${key}: UPDATE_BASELINE=1 npm run test:browser`);
    assert.deepEqual(now, base[key], `${key} changed verdict (exit ${r.code}). If meant: UPDATE_BASELINE=1 npm run test:browser, and say why in the PR.\n${r.out.split('\n').slice(-12).join('\n')}`);
  });
}
