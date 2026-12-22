// Three file checks used by the qa gate:  node tools/check-files.mjs <ep> timing | words | frames [--wide] | upload [--video file.mp4]
import fs from 'node:fs'; import { spawnSync } from 'node:child_process'; import { probe } from './lib/media.mjs'; import { renderSignature, readStamps, framePath, pngOk, ranges } from './lib/signature.mjs';
const [ep, what, ...rest] = process.argv.slice(2), dir = `episodes/${ep}`, tlf = `${dir}/timeline.json`; let bad = 0, warn = 0;
const fail = m => { bad++; console.log('FAIL ' + m); }, note = m => { warn++; console.log('WARN ' + m); }, end = m => { console.log(m); process.exit(bad ? 1 : 0); }, tl = JSON.parse(fs.readFileSync(tlf)), clean = s => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
if (what === 'timing') {                             // run retime in place, compare, put the old file back
  const keep = fs.readFileSync(tlf), st = fs.statSync(tlf); let r, now; try { r = spawnSync('node', ['tools/retime.mjs', ep], { encoding: 'utf8' }); now = JSON.parse(fs.readFileSync(tlf)); } finally { fs.writeFileSync(tlf, keep); fs.utimesSync(tlf, st.atime, st.mtime); }
  if (r.status) fail(`retime stopped: ${r.stderr.trim().split('\n').at(-1)}`); else for (const k of Object.keys(now)) if (JSON.stringify(now[k]) !== JSON.stringify(tl[k])) fail(`timeline.json "${k}" is out of date (npm run retime -- ${ep}, then audio and frames)`);
  for (const l of new Set(r.stdout.split('\n').map(x => x.trim().replace(/^(WARN|FAIL):? /, '$1 ')))) if (/FAIL/.test(l)) fail(l.replace(/^FAIL /, '')); else if (/^WARN|needs [\d.]+ s to read/.test(l.trim())) note(l.replace(/^WARN /, ''));
  end(bad ? 'timing: fix the above' : `timing up to date, ${tl.shots.length} shots, ${tl.duration.toFixed(1)} s`);
}
if (what === 'words') {
  const script = JSON.parse(fs.readFileSync(`${dir}/script.json`)), C = tl.captions; let n = 0;
  for (const v of tl.voices) { const l = script.lines.find(x => x.id === v.line), want = (l?.caption ?? l?.tts ?? '').replace(/\[[^\]]*\]/g, ' ').split(/\s+/).map(clean).filter(Boolean), a = v.start * 1000 - 30, z = (v.start + v.dur) * 1000, got = C.filter(c => c.line ? c.line === v.line : (c.startMs + c.endMs) / 2 >= a && c.startMs < z + 200); n += got.length;
    const g = got.map(c => clean(c.text)).filter(Boolean).join(''); if (want.join('') !== g) (Math.abs(want.join('').length - g.length) > 2 ? fail : note)(`${v.start.toFixed(1)} s ${v.line}: captions "${got.map(c => c.text).join(' ')}", script "${l?.caption ?? l?.tts}"`);
    const lastW = got.at(-1); if (lastW && lastW.startMs > z) fail(`${(lastW.startMs / 1000).toFixed(1)} s ${v.line}: "${lastW.text}" starts after the voice clip has ended`); }
  for (let i = 1; i < C.length; i++) if (C[i].startMs < C[i - 1].startMs + 30) note(`${(C[i].startMs / 1000).toFixed(1)} s "${C[i - 1].text}" and "${C[i].text}" start together: one of them is never seen`);
  const first = C[0]?.startMs / 1000; if (first > 1) note(`0 s the first word appears at ${first.toFixed(2)} s`);
  end(`${C.length} caption words on ${tl.voices.length} lines${bad ? ': fix words.json' : ' match the script'}`);
}
if (what === 'frames') {
  const wide = rest.includes('--wide'), d = `${dir}/frames${wide ? '_wide' : ''}`, all = [...Array(tl.frames).keys()], miss = all.filter(f => !pngOk(framePath(d, f))), sig = renderSignature(ep), st = readStamps(d), old = all.filter(f => !miss.includes(f) && st[f] !== sig), run = `npm run frames -- ${ep}${wide ? ' --wide' : ''}`;
  if (miss.length) fail(`${miss.length} of ${tl.frames} frames missing or half written (${ranges(miss).slice(0, 160)}): ${run}`);
  if (old.length) fail(`${old.length} frames come from older shots, timing or engine code (${ranges(old).slice(0, 160)}): ${run} --stale`);
  const extra = fs.existsSync(d) ? fs.readdirSync(d).filter(f => /^f_\d+\.png$/.test(f) && +f.slice(2, 7) >= tl.frames).length : 0; if (extra) note(`${extra} frames past the end are left over from a longer version (harmless)`);
  end(`${tl.frames - miss.length - old.length} of ${tl.frames} frames complete and current`);
}
if (what === 'upload') {
  const i = rest.indexOf('--video'), f = i < 0 ? `${dir}/out/${ep}.mp4` : rest[i + 1], p = probe(f), { v, a } = p, wide = p.w > p.h, mb = p.size / 1e6, kb = +v.bit_rate / 1000;
  if (`${p.w}x${p.h}` !== (wide ? '1920x1080' : '1080x1920')) fail(`picture ${p.w}x${p.h}`); if (Math.abs(p.fps - 30) > 0.01) fail(`${p.fps} fps`); if (v.codec_name !== 'h264' || v.pix_fmt !== 'yuv420p') fail(`video ${v.codec_name} ${v.pix_fmt} (want h264 yuv420p)`);
  if (p.frames !== tl.frames) fail(`MP4 has ${p.frames} frames, the timeline ${tl.frames}`); if (!a) fail('no sound'); else { if (a.codec_name !== 'aac' || +a.sample_rate !== 48000 || a.channels !== 2) fail(`audio ${a.codec_name} ${a.sample_rate} Hz ${a.channels} ch (want AAC 48 kHz stereo)`); if (Math.abs(+a.duration - +v.duration) > 0.15) fail(`sound is ${(+a.duration - +v.duration).toFixed(2)} s longer than the picture`); }
  if (kb < 5000) note(`video only ${(kb / 1000).toFixed(1)} Mb/s (YouTube suggests 8 for 1080p30)`); if (kb > 25000) fail(`video ${(kb / 1000).toFixed(1)} Mb/s, Instagram takes 25 at most`); if (mb > 300) fail(`${mb.toFixed(0)} MB, Instagram takes 300 at most`);
  if ([v.color_space, v.color_transfer, v.color_primaries].some(x => x !== 'bt709')) note(`colour tags incomplete (${v.color_space}/${v.color_transfer ?? '-'}/${v.color_primaries ?? '-'}): rendered before December 22, or re-encoded without tags`);
  const fd = fs.openSync(f, 'r'), order = []; for (let pos = 0, h = Buffer.alloc(16); fs.readSync(fd, h, 0, 16, pos) >= 8;) { let s = h.readUInt32BE(0); order.push(h.toString('latin1', 4, 8)); if (s === 1) s = Number(h.readBigUInt64BE(8)); if (!s) break; pos += s; } fs.closeSync(fd);
  if (order.indexOf('moov') > order.indexOf('mdat')) fail('the index is at the end of the file (no fast start): ffmpeg -i in.mp4 -c copy -movflags +faststart out.mp4');
  if (f.startsWith(dir)) for (const g of [tlf, `${dir}/audio/mix.wav`, `${dir}/words.json`]) if (fs.existsSync(g) && fs.statSync(g).mtimeMs > fs.statSync(f).mtimeMs + 1000) note(`${g.split('/').pop()} was written after this MP4: re-render the video if it changed`);
  end(`${p.duration.toFixed(1)} s, ${(kb / 1000).toFixed(1)} Mb/s, ${mb.toFixed(0)} MB`);
}
