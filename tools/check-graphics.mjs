// Graphics check: captions, badge, cards, end line and 3D effects of an episode, in a second and without rendering.
//   node tools/check-graphics.mjs <ep> [--wide] [--words]     exit code 1 = something sits under the platforms' buttons, overlaps, or a wrong effect line
// The same overlay check runs inside the render (remotion/src/Root.tsx), so a bad overlay can't reach an MP4. --words prints the caption timing table.
import fs from 'node:fs'; import path from 'node:path';
import { plan, graphicsVersion } from '../remotion/src/plan.mjs'; import { fxList, FX_KINDS, fxProblems, BEFORE_VFX } from '../web/src/engine/fx-list.mjs';
const args = process.argv.slice(2), ep = args.find(a => !a.startsWith('--')), wide = args.includes('--wide'), dir = path.resolve(`episodes/${ep}`), json = f => fs.existsSync(`${dir}/${f}`) ? JSON.parse(fs.readFileSync(`${dir}/${f}`)) : {};
const tl = json('timeline.json'), script = json('script.json'), P = plan(tl, script, { wide }), v2 = graphicsVersion(tl, script) >= 2, bad = [...P.hard], warn = [...P.soft];
if (args.includes('--words')) for (const w of P.words) console.log(`${String(w.from).padStart(5)}  ${(w.from / tl.fps).toFixed(2).padStart(6)} s  up ${String(w.dur).padStart(2)} f  shift ${String(w.from - w.onset).padStart(2)}  ${w.text}${w.kind ? `  [${w.kind}]` : ''}${w.soft ? '  [soft]' : ''}`);
const mod = await import(`${dir}/shots.js`); let list = [];
try { list = fxList(mod, tl); bad.push(...fxProblems(list, mod, tl)); } catch (e) { bad.push(e.message); }
if (v2 && script.graphics?.fx !== false) {
  const need = Math.max(3, Math.round(tl.duration / 12));
  const seen = list.filter(e => e.do !== 'hitstop');         // a hit-stop is timing, not a picture
  if (seen.length < need) {                                 // every impact, reveal, shout and magic moment already has a sound cue: suggest the picture for it
    const MAP = { sting: 'pop', boing: 'impact', boom: 'impact', thud: 'impact', crash: 'impact', knock: 'impact', sparkle: 'sparkle', shimmer: 'glow', ding: 'sparkle', whoosh: 'speed', splash: 'splash', gurgle: 'splash', freeze: 'pop', kaching: 'confetti', pop: 'dust' }, who = Object.keys(mod.characters ?? {});
    const tips = (tl.cues ?? []).filter(c => MAP[c.name]).slice(0, 12).map(c => { const b = tl.beats.find(x => x.id === c.beat); return `  { at: 'b:${c.beat}+${(c.t - b.start).toFixed(2)}', do: '${MAP[c.name]}', on: '${who.includes(b.speaker) ? b.speaker : who[0]}' },      // the "${c.name}" sound`; });
    bad.push(`only ${seen.length} visual effect(s) in ${tl.duration.toFixed(0)} s; this length needs at least ${need} (or "graphics": { "fx": false } in script.json for a story that has none).\n  Add to shots.js  export const fx = [ ... ]  (kinds: ${FX_KINDS.join(', ')}). Moments that already have a sound:\n${tips.join('\n')}`);
  }
}
if (v2 && !BEFORE_VFX.has(tl.ep) && !list.some(e => e.do === 'impactframe'))           // Mads 22 Dec: impact frames on for new Shorts
  warn.push(`no impact frame: put one on the story's biggest hit (the bust, the slam, the reveal), with a hit-stop on the same moment:\n    { at: 'w:<speaker>:<word>', do: 'impactframe' }, { at: 'w:<speaker>:<word>', do: 'hitstop' },   (one per Short is plenty; docs/upgrade/vfx.md)`);
const d = P.words.map(w => w.dur).sort((a, b) => a - b), late = P.words.map(w => Math.abs(w.from - w.onset));
console.log(`${ep}: graphics v${v2 ? 2 : 1} · ${P.words.length} caption words, shortest ${d[0] ?? '-'} frames, ${late.filter(x => x).length} moved to be readable (most ${Math.max(0, ...late)} frames) · ${P.words.filter(w => w.kind).length} key words · ${P.cards.length} cards${P.cards.some(c => c.style === 'end') ? ' incl. the end line' : ''} · ${list.length} effects`);
warn.forEach(m => console.log('  note:', m)); bad.forEach(m => console.log('  FAIL:', m));
console.log(bad.length ? 'GRAPHICS CHECK FAILED' : 'GRAPHICS CHECK PASSED'); process.exit(bad.length ? 1 : 0);
