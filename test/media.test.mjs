// The checks that judge the finished MP4 and the frames folder (qa: upload, frames, picture), on small made-up files built for a copy of
// the episode "three" (551 frames). Each rule is tested on a file just past its limit (must FAIL) and, where it has a number, just inside.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { run, copyEpisode } from './helpers.mjs';
import { renderSignature, writeStamps } from '../tools/lib/signature.mjs';
const N = 551, DUR = N / 30, c = copyEpisode('three', 'media'), D = path.join(c.dir, 'out'); fs.mkdirSync(D, { recursive: true });
test.after(() => c.done());
const ff = async a => { const r = await run('ffmpeg', ['-v', 'error', '-nostdin', '-y', ...a]); assert.equal(r.code, 0, r.err); };
const SRC = ['-f', 'lavfi', '-i', `testsrc2=s=1080x1920:r=30:d=${DUR}`], X264 = ['-c:v', 'libx264', '-preset', 'ultrafast', '-bf', '0', '-g', '30', '-pix_fmt', 'yuv420p', '-b:v', '8M', '-maxrate', '8M', '-bufsize', '16M', '-colorspace', 'bt709', '-color_trc', 'bt709', '-color_primaries', 'bt709'];
const AUD = (sec, ch = 'stereo') => ['-f', 'lavfi', '-i', `sine=f=440:r=48000:d=${sec}`, '-af', `aformat=channel_layouts=${ch}`];
let base; const video = () => base ??= (async () => { const v = path.join(D, 'video_only.mp4'); await ff([...SRC, ...X264, '-an', v]); return v; })();
async function mp4(name, { audio = DUR, ch = 'stereo', faststart = true, vf, frames, enc } = {}) {
  const out = path.join(D, name + '.mp4'), v = vf || enc ? null : await video();
  const vin = v ? ['-i', v] : SRC, vcodec = v ? ['-c:v', 'copy'] : [...X264, ...(enc ?? []), ...(vf ? ['-vf', vf] : [])];
  await ff([...vin, ...AUD(audio, ch), '-map', '0:v', '-map', '1:a', ...vcodec, ...(frames ? ['-frames:v', String(frames)] : []), '-c:a', 'aac', '-ar', '48000', '-b:a', '128k', ...(faststart ? ['-movflags', '+faststart'] : []), out]); return out;
}
const upload = async f => run(process.execPath, ['tools/check-files.mjs', c.name, 'upload', '--video', f]);
const passes = async (f, rule) => { const r = await upload(f); assert.doesNotMatch(r.out, rule, r.out); return r; }, fails = async (f, rule) => { const r = await upload(f); assert.equal(r.code, 1, r.out); assert.match(r.out, rule); };

test('upload: a correct file passes', { timeout: 300000 }, async () => { const r = await upload(await mp4('good')); assert.equal(r.code, 0, r.out); });
test('upload: sound 0.2 s longer than the picture fails, 0.1 s passes', { timeout: 300000 }, async () => { await fails(await mp4('a_long', { audio: DUR + 0.2 }), /^FAIL sound/m); await passes(await mp4('a_ok', { audio: DUR + 0.1 }), /^FAIL sound/m); });
test('upload: sound 0.2 s shorter fails', { timeout: 300000 }, async () => fails(await mp4('a_short', { audio: DUR - 0.2 }), /^FAIL sound/m));
test('upload: mono sound fails', { timeout: 300000 }, async () => fails(await mp4('mono', { ch: 'mono' }), /^FAIL audio/m));
test('upload: no fast start fails', { timeout: 300000 }, async () => fails(await mp4('slow', { faststart: false }), /^FAIL the index is at the end/m));
test('upload: one frame missing fails', { timeout: 300000 }, async () => fails(await mp4('short', { frames: N - 1, audio: (N - 1) / 30 }), /^FAIL MP4 has 550 frames/m));
test('upload: 1080x1916 fails', { timeout: 300000 }, async () => fails(await mp4('size', { vf: 'scale=1080:1916' }), /^FAIL picture 1080x1916/m));
test('upload: 25 fps fails', { timeout: 300000 }, async () => fails(await mp4('fps', { vf: 'fps=25' }), /^FAIL 25 fps/m));
const cbr = mb => ['-b:v', `${mb}M`, '-minrate', `${mb}M`, '-maxrate', `${mb}M`, '-bufsize', `${mb}M`, '-x264-params', 'nal-hrd=cbr'];
test('upload: video at 27.5 Mb/s fails (Instagram takes 25), 23.5 Mb/s passes', { timeout: 300000 }, async () => {
  await fails(await mp4('br27', { vf: 'noise=alls=60:allf=t', enc: cbr(27) }), /^FAIL video 2\d\.\d Mb\/s/m); await passes(await mp4('br23', { vf: 'noise=alls=60:allf=t', enc: cbr(23) }), /^FAIL video/m);
});
test('upload: 4:4:4 colour fails', { timeout: 300000 }, async () => fails(await mp4('yuv444', { enc: ['-pix_fmt', 'yuv444p'] }), /^FAIL video h264 yuv444p/m));

// frames folder: every frame present, whole, and stamped with the current render signature
const fdir = path.join(c.dir, 'frames'); let made;
const frames = () => made ??= (async () => { fs.mkdirSync(fdir, { recursive: true }); await ff([...SRC, '-vf', 'scale=108:192', '-start_number', '0', path.join(fdir, 'f_%05d.png')]); const sig = renderSignature(c.name); writeStamps(fdir, Object.fromEntries(Array.from({ length: N }, (_, f) => [f, sig]))); })();
const framesCheck = () => run(process.execPath, ['tools/check-files.mjs', c.name, 'frames']);
test('frames: complete and current passes; a missing frame, a half-written frame and a stale stamp each fail', { timeout: 300000 }, async () => {
  await frames(); let r = await framesCheck(); assert.equal(r.code, 0, r.out);
  const f7 = path.join(fdir, 'f_00007.png'), keep = fs.readFileSync(f7); fs.rmSync(f7); r = await framesCheck(); assert.match(r.out, /^FAIL 1 of 551 frames missing/m); fs.writeFileSync(f7, keep.subarray(0, keep.length - 20)); r = await framesCheck(); assert.match(r.out, /^FAIL 1 of 551 frames missing or half written/m); fs.writeFileSync(f7, keep);
  const st = JSON.parse(fs.readFileSync(path.join(fdir, 'stamps.json'))); st[100] = 'oldoldold0'; writeStamps(fdir, st); r = await framesCheck(); assert.match(r.out, /^FAIL 1 frames come from older/m); st[100] = renderSignature(c.name); writeStamps(fdir, st);
  r = await framesCheck(); assert.equal(r.code, 0, r.out);
});
// picture: the MP4 against its PNGs
const picture = f => run(process.execPath, ['tools/check-picture.mjs', c.name, '--video', f]);
test('picture: matching MP4 passes; black first frame, a black patch and a wrong frame each fail', { timeout: 300000 }, async () => {
  await frames(); let r = await picture(await mp4('good')); assert.equal(r.code, 0, r.out);
  r = await picture(await mp4('first_black', { vf: "drawbox=x=0:y=0:w=iw:h=ih:color=black:t=fill:enable='eq(n,0)'" })); assert.match(r.out, /^FAIL 0 s frame 1 is almost black/m);
  r = await picture(await mp4('patch', { vf: "drawbox=x=100:y=300:w=300:h=300:color=black:t=fill:enable='eq(n,200)'" })); assert.match(r.out, /^FAIL [\d.]+ s black fragments in 1 frame\(s\): 200/m);
  r = await picture(await mp4('wrong', { vf: "hflip,vflip" })); assert.match(r.out, /do not match their PNG/);
});
