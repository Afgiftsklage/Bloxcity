// tools/qa.mjs (the gate): a failed check makes it NOT READY with exit 1, a flag accepted in qa-accept.json (with a reason) is let through,
// and an accept entry without a reason is ignored.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { run, copyEpisode } from './helpers.mjs';
async function gate(accept) {
  const c = copyEpisode('seat', 'qa' + (accept ? Object.keys(accept[0] ?? {}).length : 'x')); try {
    const f = `${c.dir}/audio/mix.wav`; await run('ffmpeg', ['-v', 'error', '-y', '-i', f, '-af', 'volume=-1.5dB', '-c:a', 'pcm_s16le', f + '.t.wav']); fs.renameSync(f + '.t.wav', f);
    if (accept) fs.writeFileSync(`${c.dir}/qa-accept.json`, JSON.stringify({ mix: accept })); else fs.rmSync(`${c.dir}/qa-accept.json`, { force: true });
    return await run(process.execPath, ['tools/qa.mjs', c.name, '--pre', '--only', 'timing,words,mix']);
  } finally { c.done(); }
}
test('a too-quiet mix stops the gate', async () => { const r = await gate(null); assert.equal(r.code, 1); assert.match(r.out, /NOT READY: mix failed/); assert.match(r.out, /^FAIL\s+mix/m); });
test('the same flag accepted with a reason passes (partial run)', async () => { const r = await gate([{ match: 'LOUD', why: 'test: looked at and fine' }]); assert.equal(r.code, 0, r.out.slice(-600)); assert.match(r.out, /nothing failed, but this was a partial run/); assert.match(r.out, /1 accepted/); });
test('an accept entry without a reason does not count', async () => { const r = await gate([{ match: 'LOUD' }]); assert.equal(r.code, 1, r.out.slice(-600)); });
