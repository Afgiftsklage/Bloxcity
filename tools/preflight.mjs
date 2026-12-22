// Preflight a script BEFORE spending voice credits: estimated length per line, hook and long-line flags, re-hook position.
//   node tools/preflight.mjs dec11            (npm run preflight -- dec11)
// Speaking speed per voice is measured from every episode in this checkout that already has voices.json (words / seconds),
// so the estimate gets better with every episode. Unknown voices fall back to 2.1 words/s (our kid voices measure ~2.0-2.1).
// It only times and lints; it can't tell a hit from a miss. The judging is done by readers: STORY.md section 8 (script gate).
// Story lint (STORY.md): the `story` plan block, the word budget, long lines, worn words, and engine/trap rotation.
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
// 3. story lint (STORY.md). Flags are things to fix before voices; notes are things to look at.
const notes = [], st = s.story || {}, format = st.format || (puppy ? 'serial' : 'sister');
const NEED = ['format', 'engine', 'game', 'question', 'viewer_knows', 'evidence', 'opening', 'ending'];
const missing = NEED.filter(k => st[k] === undefined || st[k] === '');
if (!s.story) flags.push('no "story" plan block in script.json (STORY.md section 8, step 2): ' + NEED.join(', '));
else if (missing.length) flags.push(`story plan block is missing: ${missing.join(', ')}`);
const isAsk = r => /follow for more|send this/i.test(String(r.text));
const story = rows.filter(r => !isAsk(r)), spoken = story.reduce((a, r) => a + r.words, 0);
const BUDGET = { sister: [50, 75, 85], town: [90, 110, 120] }[format];   // [low, high, hard cap]; gags and the serial have none
console.log(`\nstory: ${format}, ${spoken} spoken words in ${story.length} lines (the ask not counted)` + (BUDGET ? `, budget ${BUDGET[0]}-${BUDGET[1]}` : ''));
if (BUDGET && spoken > BUDGET[2]) flags.push(`${spoken} words: over the ${BUDGET[2]}-word cap for a ${format} Short. Cut lines that say what the picture shows`);
else if (BUDGET && (spoken > BUDGET[1] || spoken < BUDGET[0])) notes.push(`${spoken} words is outside the ${BUDGET[0]}-${BUDGET[1]} budget`);
if (format !== 'town') {
  for (const r of story) if (r.words > 10) flags.push(`${r.id}: ${r.words} words in one line (cap 10): split it or cut it`);
  const long = story.filter(r => r.words > 8 && r.words <= 10); if (long.length > 2) notes.push(`${long.length} lines over 8 words (${long.map(r => r.id).join(', ')}): at most two`);
}
const all = story.map(r => String(r.text)).join(' \n '), count = re => (all.match(re) || []).length;
if (/\boops\b/i.test(all) && /\bbusted\b/i.test(all)) flags.push('"Oops" and "BUSTED" are both in the script: one or neither (15 of 26 sister scripts ended on that pair)');
for (const [w, re] of [['Relax.', /\brelax\b/gi], ['Interesting.', /\binteresting\b/gi]])
  if (count(re) > (w === 'Relax.' && st.callback === 'relax' ? 2 : 1)) notes.push(`"${w}" is said ${count(re)} times: a signature word is used once, where it is the joke (twice only as a planted call-back: "callback": "relax")`);
const ask = rows.find(isAsk);
if (ask && ask.dur > 1.5) notes.push(`${ask.id}: the ask takes ~${ask.dur.toFixed(1)} s as its own beat. Our one hit with a 4 s spoken ask lost 17 % of its remaining viewers there; hits with no spoken ask lost 1-8 %. Keep it under 1.5 s over action (STORY.md section 9)`);
// rotation against the other scripts in this checkout that carry a plan block and a number in the same series
if (s.series?.no && st.engine) for (const d of fs.readdirSync('episodes')) {
  const o = d === ep ? null : read(`episodes/${d}/script.json`); if (!o?.story || o.series?.name !== s.series.name || !o.series?.no) continue;
  const gap = s.series.no - o.series.no; if (gap < 1) continue;
  if (gap === 1 && o.story.engine === st.engine) flags.push(`same engine ("${st.engine}") as the previous Short (${d}): never twice in a row`);
  if (gap <= 5 && st.trap && o.story.trap === st.trap) flags.push(`same trap type ("${st.trap}") as ${d}, ${gap} Short${gap > 1 ? 's' : ''} ago: not within five`);
  if (gap === 1 && st.opening && o.story.opening === st.opening) notes.push(`same opening type (${st.opening}) as the previous Short (${d}): fine once, not three in a row`);
}
if (notes.length) console.log('\nNOTES\n- ' + notes.join('\n- '));
console.log(flags.length ? '\nFLAGS\n- ' + flags.join('\n- ') : '\nPREFLIGHT OK');
if (!flags.length) console.log('Next: scorecard by someone who did not write it, then the blind panel (STORY.md section 8, steps 5-6).');

