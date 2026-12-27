// The checks `npm run qa -- <ep>` runs, in this order. To add one, append an entry; nothing else changes.
//   name   short, unique (used with --only / --skip and in qa-accept.json)
//   what   the defect it stops, in one line
//   cmd    (c) => [program, ...arguments]        c = { ep, dir, video, out, ref, wide }   (out = the qa folder of the episode)
//   needs  'script' (default) | 'voices' | 'frames' | 'video': the entry is shown as SKIP when that is missing. SKIP on frames/video counts as a failure unless --pre.
//   file   the tool's file: while it does not exist the entry is left out (checks from another branch can be registered before they are merged)
//   level  'fail' (default) or 'warn' (never blocks, still printed)
//   read   (text, code, c) => ({ status: 'PASS' | 'WARN' | 'FAIL', note, flags: [{ level, t, text }] })      default: exit code 0 = PASS, note = last line, flags = lines that
//          start with FAIL or WARN; a time such as "12.4 s" in such a line puts that frame on the review sheet
import fs from 'node:fs';
const last = t => t.trim().split('\n').at(-1) ?? '';
export default [
  { name: 'timing', what: 'timeline.json is older than the shots, the script or the voices', cmd: c => ['node', 'tools/check-files.mjs', c.ep, 'timing'] },
  { name: 'words', what: 'captions that miss a word, overlap or run past the voice', needs: 'voices', cmd: c => ['node', 'tools/check-files.mjs', c.ep, 'words'] },
  { name: 'mix', what: 'words drowned by music, wrong loudness', cmd: c => ['node', 'tools/check-mix.mjs', c.ep] },
  { name: 'scene', what: 'nobody to look at while someone talks, a caption over a face, a weak first frame, a head that pops out of the picture', cmd: c => ['node', 'tools/check-scene.mjs', c.ep] },
  { name: 'framing', what: 'camera in an object, head cut off, face blocked', cmd: c => ['node', 'tools/render-frames.mjs', c.ep, '--lint', ...(c.wide ? ['--wide'] : [])],
    read: (t, code) => { const l = t.split('\n').filter(x => /^shot /.test(x)), hard = x => +(x.match(/\((\d) of 5/)?.[1] ?? 0) >= 3 && !/camera (inside|touching) Town/.test(x); const f = l.map(x => ({ level: hard(x) ? 'FAIL' : 'WARN', text: x, frame: +(x.match(/first (\d+)/)?.[1] ?? 0) }));
      return { status: code || f.some(x => x.level === 'FAIL') ? 'FAIL' : f.length ? 'WARN' : 'PASS', note: code ? last(t) : `${f.filter(x => x.level === 'FAIL').length} in most of a shot, ${f.filter(x => x.level === 'WARN').length} brief`, flags: f }; } },
  { name: 'overlaps', what: 'a hand or prop inside a head or body', cmd: c => ['node', 'tools/render-frames.mjs', c.ep, '--overlaps', '--step', '3'],
    read: (t, code) => { const f = t.split('\n').filter(x => /^shot /.test(x)).map(x => { const n = +(x.match(/\((\d+)\)/)?.[1] ?? 0); return { level: n >= 4 ? 'FAIL' : 'WARN', text: x, frame: +(x.match(/frames (\d+)/)?.[1] ?? 0) }; });      // 4 samples of every 3rd frame = 0.4 s: long enough to see
      return { status: code || f.some(x => x.level === 'FAIL') ? 'FAIL' : f.length ? 'WARN' : 'PASS', note: code ? last(t) : f.length ? `${f.length} shot(s)` : 'clean', flags: f }; } },
  // checks other branches bring (left out until their file is here)
  { name: 'shots', what: 'shot rhythm and framing grammar', file: 'tools/shotlint.mjs', cmd: c => ['node', 'tools/shotlint.mjs', c.ep] },
  { name: 'graphics', what: 'text in the zones the apps cover, captions too short to read', file: 'tools/check-graphics.mjs', cmd: c => ['node', 'tools/check-graphics.mjs', c.ep] },
  { name: 'snaps', what: 'a head, hand or prop that jumps for one frame inside a shot (Squint pilot 1: props switched a frame before the cut)', file: 'tools/dev/snaps.mjs', level: 'warn', cmd: c => ['node', 'tools/dev/snaps.mjs', c.ep] },
  // after the render
  { name: 'frames', what: 'missing, half-written or outdated frames', needs: 'frames', cmd: c => ['node', 'tools/check-files.mjs', c.ep, 'frames', ...(c.wide ? ['--wide'] : [])] },
  { name: 'upload', what: 'MP4 settings the platforms would reject or re-encode badly; an MP4 older than its sound or timing', needs: 'video', cmd: c => ['node', 'tools/check-files.mjs', c.ep, 'upload', '--video', c.video] },
  { name: 'picture', what: 'black fragments, wrong frames, black or empty first frame in the MP4', needs: 'video', cmd: c => ['node', 'tools/check-picture.mjs', c.ep, '--video', c.video] },
  { name: 'motion', what: 'one-frame pops, frozen or doubled frames, a stuck picture', needs: 'video', cmd: c => ['python3', '-I', 'tools/framecheck.py', c.video, `${c.out}/framecheck`, ...(c.ref ? ['--ref', c.ref] : [])],
    read: (t, code, c) => { if (code) return { status: 'FAIL', note: last(t), flags: [] }; const r = JSON.parse(fs.readFileSync(`${c.out}/framecheck/flags.json`)), hard = k => k.HOLD || k.BLACK || k.FREEZE, f = r.events.map(e => ({ level: hard(e.kinds) ? 'FAIL' : 'WARN', t: e.start, text: `${e.start.toFixed(2)} s ${Object.entries(e.kinds).map(([k, n]) => `${k} x${n}`).join(' ')}${e.strip ? `  framecheck/${e.strip}` : ''}` }));
      if (r.ref?.ratio > 1.5) f.push({ level: 'WARN', text: `camera ${r.ref.ratio}x the reference: calm it down` }); return { status: f.some(x => x.level === 'FAIL') ? 'FAIL' : f.length ? 'WARN' : 'PASS', note: `${r.cuts} cuts, motion ${r.motion}, ${f.length} event(s)`, flags: f }; } },
];
