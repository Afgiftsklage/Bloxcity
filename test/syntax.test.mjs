// Every JavaScript and Python file in the pipeline at least parses (a half-merged PR or a stray bracket fails here in seconds, not in the middle of a 3-hour render).
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { ROOT, runSync } from './helpers.mjs';
const walk = (d, ok) => fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).flatMap(e => { const p = path.join(d, e.name); if (e.isDirectory()) return e.name === 'node_modules' ? [] : walk(p, ok); return ok(e.name) ? [p] : []; });
const tracked = new Set(runSync('git', ['ls-files']).out.split('\n'));
const js = ['tools', 'web/src', 'remotion', 'test'].flatMap(d => fs.existsSync(path.join(ROOT, d)) ? walk(d, n => /\.(m?js)$/.test(n)) : []).filter(f => tracked.size < 2 || tracked.has(f) || f.startsWith('test/'));
const shots = fs.readdirSync(path.join(ROOT, 'episodes')).map(e => `episodes/${e}/shots.js`).filter(f => tracked.has(f));
test('every tool, engine and shots.js file parses', () => {
  const bad = []; for (const f of [...js, ...shots]) { const r = runSync(process.execPath, ['--check', f]); if (r.code) bad.push(`${f}: ${r.err.trim().split('\n').slice(0, 4).join(' | ')}`); }
  assert.ok(js.length > 50, `found only ${js.length} js files`); assert.deepEqual(bad, []);
});
test('every Python tool compiles', () => {
  const py = walk('tools', n => n.endsWith('.py')), r = runSync('python3', ['-I', '-c', 'import sys\nbad=[]\nfor f in sys.argv[1:]:\n  try: compile(open(f, encoding="utf-8").read(), f, "exec")\n  except Exception as e: bad.append(f + ": " + str(e))\nprint("\\n".join(bad)); sys.exit(1 if bad else 0)', ...py]);
  assert.equal(r.code, 0, r.out + r.err);
});
