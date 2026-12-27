// tools/framecheck.py (the qa "motion" check) on small made-up videos: a clean moving picture has no events, and a one-frame pop,
// a doubled frame and a stuck picture are each found at the right moment.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { run } from './helpers.mjs';
const D = fs.mkdtempSync(path.join(os.tmpdir(), 'framecheck-')), ff = a => run('ffmpeg', ['-v', 'error', '-y', ...a]), enc = ['-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '12'];
const clean = path.join(D, 'clean.mp4'); let made;
const make = () => made ??= ff(['-f', 'lavfi', '-i', 'testsrc2=s=540x960:r=30:d=3.2', ...enc, clean]);
async function events(name, vf, complex) {
  await make(); const v = path.join(D, `${name}.mp4`), out = path.join(D, `out_${name}`);
  if (vf) await ff(['-i', clean, ...(complex ? ['-filter_complex', vf] : ['-vf', vf]), ...enc, v]);
  const r = await run('python3', ['-I', 'tools/framecheck.py', vf ? v : clean, out]); assert.equal(r.code, 0, r.out + r.err);
  return JSON.parse(fs.readFileSync(path.join(out, 'flags.json'))).events;
}
const at = (ev, kind, t) => ev.some(e => e.kinds[kind] && Math.abs(e.start - t) < 0.12);
test.after(() => fs.rmSync(D, { recursive: true, force: true }));
test('clean moving picture: no events', async () => assert.deepEqual(await events('clean'), []));
test('a prop that blinks red for one frame is BROKEN at 1.5 s', async () => { const ev = await events('pop', "drawbox=x=200:y=400:w=110:h=110:color=red:t=fill:enable='eq(n,45)'"); assert.ok(at(ev, 'BROKEN', 1.5), JSON.stringify(ev)); });
test('a doubled frame is a FREEZE at 1.5 s', async () => { const ev = await events('freeze', '[0:v]split[a][b];[a][b]freezeframes=first=45:last=45:replace=44', true); assert.ok(at(ev, 'FREEZE', 1.47), JSON.stringify(ev)); });
test('a picture stuck for 0.7 s is a HOLD', async () => { const ev = await events('hold', '[0:v]split[a][b];[a][b]freezeframes=first=40:last=60:replace=39', true); assert.ok(ev.some(e => e.kinds.HOLD), JSON.stringify(ev)); });
