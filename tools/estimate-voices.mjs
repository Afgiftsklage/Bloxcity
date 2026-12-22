// Stage an episode before any voice exists: writes ESTIMATED voices.json and words.json from the captions in script.json, so retime, camera, mouths and captions all work.
//   node tools/estimate-voices.mjs squint_p1 [--rate 1.0]        (1.0 = brisk: about 0.17 s per syllable; a line's `est` in script.json sets its length by hand)
// No sound is made and no credits are spent.  When the real takes are in voices_raw/, `npm run voices` and `npm run words` overwrite both files and `npm run retime` fits everything again.
// It refuses to touch an episode that already has real takes.
import fs from 'node:fs';
const [ep] = process.argv.slice(2), i = process.argv.indexOf('--rate'), rate = i < 0 ? 1 : +process.argv[i + 1], dir = `episodes/${ep}`, script = JSON.parse(fs.readFileSync(`${dir}/script.json`));
if (['voices_raw', 'voices'].some(d => fs.existsSync(`${dir}/${d}`) && fs.readdirSync(`${dir}/${d}`).some(f => /\.(mp3|wav)$/.test(f)))) { console.error(`${ep} has real voice takes: run npm run voices -- ${ep}`); process.exit(1); }
const syll = w => { const s = w.toLowerCase().replace(/[^a-z]/g, '').replace(/(?<=[^aeiou])e$/, ''); return Math.max(1, (s.match(/[aeiouy]+/g) ?? []).length); }, voices = {}, words = {};
for (const l of script.lines) {
  const ws = []; let t = 0.06;
  for (const text of l.caption.trim().split(/\s+/)) { const caps = /[A-Z]{2,}/.test(text), d = (0.055 + 0.150 * syll(text) + (caps ? 0.10 : 0) + (/[.?!]$/.test(text) ? 0.08 : 0)) / rate; ws.push({ text, start: t, end: t + d }); t += d + (/[.?!]$/.test(text) ? 0.24 : /,$/.test(text) ? 0.12 : 0.02) / rate; }
  const k = l.est ? (l.est - 0.06) / (ws.at(-1).end - 0.06) : 1; for (const w of ws) { w.start = +(0.06 + (w.start - 0.06) * k).toFixed(3); w.end = +(0.06 + (w.end - 0.06) * k).toFixed(3); }
  const dur = +(ws.at(-1).end + 0.05).toFixed(2), env = Array.from({ length: Math.round(dur * script.fps) }, (_, f) => { const s = (f + 0.5) / script.fps, w = ws.find(x => s >= x.start && s <= x.end); if (!w) return 0.02; const u = (s - w.start) / (w.end - w.start), n = syll(w.text); return +(0.12 + 0.55 * Math.abs(Math.sin(Math.PI * u * n)) * (/[A-Z]{2,}/.test(w.text) ? 1.25 : 0.85)).toFixed(2); });
  voices[l.id] = { speaker: l.speaker, as: l.speaker, dur, estimated: true, env }; words[l.id] = ws; console.log(l.id, l.speaker.padEnd(7), dur.toFixed(2), l.caption);
}
fs.writeFileSync(`${dir}/voices.json`, JSON.stringify(voices)); fs.writeFileSync(`${dir}/words.json`, JSON.stringify(words)); console.log(`total ${Object.values(voices).reduce((a, v) => a + v.dur, 0).toFixed(1)} s of speech (ESTIMATED)`);
