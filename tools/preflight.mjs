// Preflight a script BEFORE spending voice credits: estimated length per line, hook and long-line flags, re-hook position.
//   node tools/preflight.mjs dec11            (npm run preflight -- dec11)
// Speaking speed per voice is measured from every episode in this checkout that already has voices.json (words / seconds),
// so the estimate gets better with every episode. Unknown voices fall back to 2.1 words/s (our kid voices measure ~2.0-2.1).
// It only times; it can't tell a hit from a miss. The hook score in QUALITY.md ("Preflight") is done by hand.
import fs from 'node:fs';
const ep = process.argv[2]; if (!ep) { console.log('usage: node tools/preflight.mjs <ep>'); process.exit(1); }
const words = t => (t.replace(/\[[^\]]*\]/g, ' ').match(/[A-Za-z0-9']+/g) || []).length;
const read = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };

// 1. measured words per second per voice id
const rate = {};
for (const d of fs.readdirSync('episodes')) {
  const s = read(`episodes/${d}/script.json`), v = read(`episodes/${d}/voices.json`); if (!s?.lines || !v || d === ep) continue;
  for (const l of s.lines) { const id = s.characters?.[l.speaker]?.voice_id; if (!id || !v[l.id]?.dur) continue;
    const r = (rate[id] ||= { w: 0, t: 0 }); r.w += words(l.tts || l.caption || ''); r.t += v[l.id].dur / (s.speed || 1); }
}
const wps = id => (rate[id]?.t > 20 ? rate[id].w / rate[id].t : 2.1);

// 2. time the script
const s = read(`episodes/${ep}/script.json`); if (!s?.lines) { console.log(`no lines in episodes/${ep}/script.json (wordless Short: time it by beat lengths)`); process.exit(0); }
const PAD = 0.3, speed = s.speed || 1; let t = 0; const rows = [], flags = [];
s.lines.forEach((l, i) => {
  const id = s.characters?.[l.speaker]?.voice_id, n = words(l.tts || l.caption || ''), dur = n / wps(id) / speed;
  rows.push({ id: l.id, speaker: l.speaker, words: n, start: t, dur, text: l.caption || l.tts, rehook: /\[REHOOK\]/i.test(JSON.stringify(l)) });
  if (i === 0 && dur > 3) flags.push(`${l.id}: the hook takes ~${dur.toFixed(1)} s to say (aim for 2.5 s, max 3): cut words or split it`);
  if (i > 0 && dur > 4) flags.push(`${l.id}: ~${dur.toFixed(1)} s in one line: split it or plan a cut inside it`);
  t += dur + PAD;
});
const total = t;
for (const r of rows) console.log(`${r.id.padEnd(4)} ${String(r.speaker).padEnd(8)} ${r.start.toFixed(1).padStart(5)}s  ${r.dur.toFixed(1).padStart(4)}s  ${r.words} words${r.rehook ? '  [REHOOK]' : ''}  ${String(r.text).slice(0, 60)}`);
console.log(`\nestimated length ~${total.toFixed(1)} s of speech + pauses (beats without lines and the ending add to this)`);
const premise = rows.slice(0, 2).reduce((a, r) => Math.max(a, r.start + r.dur), 0);
console.log(`premise said by ~${premise.toFixed(1)} s (rule: within 4 s)`); if (premise > 4) flags.push(`the first two lines end at ~${premise.toFixed(1)} s: is the premise clear by 4 s?`);
const rh = rows.find(r => r.rehook);
if (rh) { const p = rh.start / total * 100; console.log(`re-hook at ~${p.toFixed(0)} % (rule: 45-55 %)`); if (p < 42 || p > 58) flags.push(`re-hook ${rh.id} lands at ~${p.toFixed(0)} %, outside 45-55 %`); }
else if (total > 20) flags.push('no line is marked [REHOOK] (QUALITY.md: every Short over ~20 s plants one at 45-55 %)');
const last = rows.at(-1), end = String(last?.text || '');
if (/subscribe/i.test(end)) flags.push(`${last.id}: say "Follow for more!", not "subscribe" (one wording for YouTube + Instagram, Mads Dec 7)`);
const puppy = /secret puppy/i.test(s.series?.name || '');
if (puppy) console.log('Secret Puppy: no spoken follow line; end on the tease + on-screen "Ep N+1 tomorrow!", pinned playlist comment in publish.md');
if (puppy && /follow for more/i.test(end)) flags.push(`${last.id}: Secret Puppy episodes have no spoken "Follow for more!" (Mads, Dec 10)`);
if (!puppy && last && !/follow/i.test(end) && !/send this/i.test(end)) flags.push('no ending CTA: end on "Follow for more!" (version A) or a send line with "Follow for more!" as on-screen text (version B)');
if (/send this/i.test(end)) console.log('ending: send line (version B): put "Follow for more!" on screen in the last 1.5 s and tag publish.md "ending: send"');
if (!s.series) console.log('no series tag: add "series": { "name": "Sister Stories", "no": N } if this Short belongs to a series');
console.log(flags.length ? '\nFLAGS\n- ' + flags.join('\n- ') : '\nPREFLIGHT OK');
