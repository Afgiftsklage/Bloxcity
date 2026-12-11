// Retime the shots to the real voice timings -> episodes/<ep>/timeline.json
// Every beat that has a line lasts exactly as long as its (processed) voice clip + padding; cuts land every 1–2 s, snapped to word starts.
// Voice-free episodes (no lines in script.json, no voices.json / words.json) are timed by each beat's `dur` alone.
// Text cards: a beat's `cards: [{ text, at, dur, style, … }]` become timeline.cards (see QUALITY.md "Text cards").
// usage: node tools/retime.mjs ep01
import fs from 'node:fs';
const ep = process.argv[2] || 'ep01', dir = `episodes/${ep}`;
const mod = await import(`../${dir}/shots.js`), { beats } = mod, SCENE = mod.scene?.camera ? mod.scene : null;   // one-scene episode: camera takes replace the per-beat cuts
const json = (f, d) => fs.existsSync(f) ? JSON.parse(fs.readFileSync(f)) : d;
const script = json(`${dir}/script.json`), voices = json(`${dir}/voices.json`, {}), words = json(`${dir}/words.json`, {});
const FPS = script.fps, K = 1 / (script.speed ?? 1);      // a 1.5x episode keeps the 1–2 s cut rhythm of the un-sped story: 0.67–1.33 s on screen
const PAD = [0.1 * K, 0.2 * K], MIN_SHOT = 1.0 * K, MAX_SHOT = 2.0 * K, TARGET = 1.5 * K;
const q = t => Math.round(t * FPS) / FPS;
const tl = { ep, title: script.title, hook: script.hook ?? null, series: script.series ?? null, fps: FPS, beats: [], shots: [], voices: [], cues: [], music: [], captions: [], cards: [], mouth: {} };
let t = 0, shotIndex = 0;
for (const b of beats) {
  const start = t; let dur, vo = 0, vdur = 0, bw = [], speaker = b.speaker;
  const lines = b.line ? [{ line: b.line, at: 0 }, ...(b.also || [])] : [];
  if (b.line) {
    const pad = b.pad || PAD; vo = pad[0]; vdur = voices[b.line].dur; dur = 0;
    for (const l of lines) {
      const v = voices[l.line], vs = q(start + pad[0] + l.at);
      tl.voices.push({ line: l.line, file: `voices/${l.line}.wav`, start: vs, dur: v.dur, speaker: v.speaker, as: v.as });
      dur = Math.max(dur, pad[0] + l.at + v.dur + pad[1]);
      for (const w of words[l.line]) tl.captions.push({ text: w.text, startMs: Math.round((vs + w.start) * 1000), endMs: Math.round((vs + w.end) * 1000), line: l.line });
      if (l.at === 0) bw = words[l.line].map(w => ({ text: w.text, start: +(vs - start + w.start).toFixed(3) }));
      v.env.forEach((e, i) => { const f = Math.round(vs * FPS) + i; (tl.mouth[v.as] ||= [])[f] = Math.max(tl.mouth[v.as][f] || 0, e); });
    }
    speaker ||= voices[b.line].as;
    if (b.min) dur = Math.max(dur, b.min);
  } else dur = b.dur;
  const end = q(start + dur); dur = end - start;
  tl.beats.push({ id: b.id, start, end, line: b.line, speaker, vo, vdur, words: bw });
  // cuts: every 1–2 s, cycle through the authored camera setups (a repeated setup punches in). One-scene episodes skip this: the camera timeline makes the shots.
  if (!SCENE || b.legacy) {                          // b.legacy (sp02): a beat of a one-scene episode that keeps its own per-beat shots (the reused Ep 1 recap)
  let n = Math.max(1, Math.min(Math.max(1, Math.floor(dur / MIN_SHOT)), Math.max(Math.ceil(dur / MAX_SHOT), Math.round(dur / TARGET))));
  if (b.cuts) n = b.cuts;
  const cuts = [0]; const wordStarts = bw.map(w => w.start);
  for (let i = 1; i < n; i++) {
    let c = dur * i / n; const prev = cuts[i - 1];
    const snap = wordStarts.filter(w => Math.abs(w - c) < 0.3 * K && w - prev >= MIN_SHOT && w - prev <= MAX_SHOT && (dur - w) / (n - i) >= MIN_SHOT && (dur - w) / (n - i) <= MAX_SHOT).sort((a, b2) => Math.abs(a - c) - Math.abs(b2 - c))[0];
    cuts.push(q(snap ?? c));
  }
  cuts.push(dur);
  if (b.cutAt) { const ca = x => { if (typeof x !== 'string') return q(x); const m = x.match(/^w:([a-z0-9]+)([+-][\d.]+)?$/i); const w = bw.find(w => w.text.toLowerCase().replace(/[^a-z0-9]/g, '') === m[1].toLowerCase()); return q((w ? w.start : 0) + (m[2] ? +m[2] : 0)); }; cuts.length = 0; cuts.push(0, ...b.cutAt.map(ca), dur); n = cuts.length - 1; }   // explicit beat-local cut times: seconds or 'w:word+0.1'   // explicit beat-local cut times (dec02)
  for (let i = 0; i < n; i++) {
    const setup = i % b.shots.length, rep = Math.floor(i / b.shots.length);
    tl.shots.push({ i: shotIndex++, beat: b.id, setup, rep, start: q(start + cuts[i]), end: q(start + cuts[i + 1]), ...(SCENE ? { legacy: true } : {}) });
  }
  }
  const at = a => { if (typeof a !== 'string') return a < 0 ? dur + a : a; const m = a.match(/^w:([a-z0-9]+)([+-][\d.]+)?$/i) || [0, a.slice(2)]; return (bw.find(w => w.text.toLowerCase().replace(/[^a-z0-9]/g, '') === m[1].toLowerCase())?.start ?? 0) + (m[2] ? +m[2] : 0); };   // 'w:word+0.25' (dec02c)
  for (const s of b.sfx || []) tl.cues.push({ ...s, t: +(start + at(s.at)).toFixed(3), beat: b.id });
  if (b.music) tl.music.push({ t: start, name: b.music });
  for (const c of b.cards || []) {                  // on-screen text: at = seconds into the beat | negative = before its end | 'w:word'; dur defaults to the rest of the beat
    const a = at(c.at ?? 0), { at: _a, dur: _d, ...rest } = c;
    tl.cards.push({ style: 'pop', ...rest, start: q(start + a), end: q(start + a + (c.dur ?? dur - a)), beat: b.id });
  }
  t = end;
}
tl.duration = t; tl.frames = Math.round(t * FPS);
let camReport = null;
if (SCENE) {                                         // shots = camera segs (a seg boundary is the only cut); then the camera rules
  const { makeWhen } = await import('../web/src/engine/when.js'), { compileTracks } = await import('../web/src/engine/tracks.js'), { compileCamera } = await import('../web/src/engine/cam.js');
  const when = makeWhen(tl), tracks = SCENE.tracks ? compileTracks(SCENE.tracks, when, { ...mod.characters, ...(mod.trackOnly ?? {}) }) : null;
  const cam = compileCamera(SCENE.camera, when, tracks, { duration: t });
  const legacy = tl.shots.filter(s => s.legacy), L0 = legacy.length;
  tl.shots = [...legacy, ...cam.segs.map((sg, i) => ({ i: L0 + i, beat: (tl.beats.find(b => sg.a + 1e-6 < b.end) || tl.beats.at(-1)).id, setup: 0, rep: 0, seg: i, place: sg.place, start: q(Math.max(0, sg.a)), end: q(Math.min(t, sg.b)) }))];
  tl.shots[0].start = 0; tl.shots.at(-1).end = t;
  if (L0 && Math.abs(legacy.at(-1).end - tl.shots[L0].start) > 1e-6) console.log(`FAIL: the first camera take starts at ${tl.shots[L0].start} s, the legacy shots end at ${legacy.at(-1).end} s`);
  camReport = cam.check({ fps: FPS, bounds: mod.set?.bounds ?? (mod.set?.model ? null : { x: [-2.33, 2.33], y: [0.08, 2.62], z: [-2.33, 2.33] }) });
  for (const w of tracks?.warnings ?? []) console.log('WARN track:', w);
}
if (tl.hook && (tl.hook.seconds === 'all' || tl.hook.seconds > t)) tl.hook.seconds = t;      // "seconds": "all" keeps the premise card up for the whole video
tl.cards.sort((a, b) => a.start - b.start);
for (const k in tl.mouth) tl.mouth[k] = Array.from({ length: tl.frames }, (_, i) => tl.mouth[k][i] || 0);
tl.captions.sort((a, b) => a.startMs - b.startMs);
tl.cues.sort((a, b) => a.t - b.t);
fs.writeFileSync(`${dir}/timeline.json`, JSON.stringify(tl));
console.log(`duration ${t.toFixed(2)}s  frames ${tl.frames}  beats ${tl.beats.length}  shots ${tl.shots.length}`);
const lens = tl.shots.map(s => s.end - s.start);
if (camReport) console.log(camReport);
else for (const s of tl.shots) { const d = s.end - s.start; console.log(String(s.i).padStart(2), s.beat.padEnd(10), `setup ${s.setup}${s.rep ? ' (punch-in x' + s.rep + ')' : ''}`.padEnd(22), `${s.start.toFixed(2)} → ${s.end.toFixed(2)}`, `${d.toFixed(2)}s`, d < MIN_SHOT - 0.01 || d > MAX_SHOT + 0.01 ? '  <-- outside the cut range' : ''); }
// text cards must stay up long enough to read: 0.45 s + 0.22 s per word (a pop word alone: 0.5 s)
for (const c of tl.cards) { const n = c.text.trim().split(/\s+/).length, need = c.style === 'pop' && n === 1 ? 0.5 : 0.45 + 0.22 * n, d = c.end - c.start;
  console.log('card', c.style.padEnd(7), `${c.start.toFixed(2)} → ${c.end.toFixed(2)}`, JSON.stringify(c.text), d < need - 0.01 ? `  <-- only ${d.toFixed(2)} s on screen, needs ${need.toFixed(2)} s to read` : ''); }
console.log(`shot length: min ${Math.min(...lens).toFixed(2)}  max ${Math.max(...lens).toFixed(2)}  avg ${(lens.reduce((a, b) => a + b) / lens.length).toFixed(2)}`);
