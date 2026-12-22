// The list of 3D effects an episode asks for. Pure (no three.js), so tools/check-graphics.mjs can read it too. The drawing is in fx.js.
// In shots.js, either on the episode or on a beat (next to its sfx, same time format):
//   export const fx = [ { at: 'w:busted:busted', do: 'impact', on: 'dottie' } ];                 // times as in when.js: seconds | 'b:beat+0.2' | 'e:beat' | 'w:beat:word'
//   B('busted', { line: 'L13', fx: [{ at: 'w:busted', do: 'impact', on: 'dottie' }], ... })       // beat-local: seconds | negative = before the end | 'w:word+0.1'
// on: a character name, a track-only actor (the dog), [x, y, z], [x, z] on the floor, or s => [x, y, z] / Vector3 / Object3D.   part: 'head' | 'chest' | 'body' | 'feet' (each kind has its own default)
// All kinds take: size (1), dur (seconds), dx / dy / dz (metres), through: true (keep going across a cut; the default is to end at the cut), color.
import { makeWhen } from './when.js';
export const FX = {
  impact:   { dur: 0.42, part: 'chest' },               // comic starburst + flying stars: a hit, a crash, a caught-you
  dust:     { dur: 0.75, part: 'feet' },               // cartoon puffs rolling out along the floor: a landing, a stomp, something dropped
  sparkle:  { dur: 1.1, part: 'body' },                // four-point twinkles round a shiny or magic thing
  glow:     { dur: 1.2, part: 'chest' },                // a soft halo with turning rays behind the subject: the reveal
  steam:    { dur: 1.1, part: 'head' },                // anger: puffs shoot out of both ears + a red anger mark
  sweat:    { dur: 0.9, part: 'head' },                // drops jump off the head: caught, nervous
  pop:      { dur: 0.9, part: 'head' },                // a big sticker over the head, text: '!' | '?' | '!?' | '...'
  stars:    { dur: 1.5, part: 'head' },                // dizzy stars circling the head
  hearts:   { dur: 1.4, part: 'head' },                // hearts float up
  zzz:      { dur: 2.4, part: 'head' },                // Z z z from a sleeper
  confetti: { dur: 1.6, part: 'head', through: true }, // a party burst: a win, the button
  splash:   { dur: 0.8, part: 'feet' },                // water drops + a ring
  speed:    { dur: 0.45, part: 'body' },               // speed lines from the frame edges toward the subject: a shout, a dash, a shock
  flash:    { dur: 0.2, part: 'body' },                // one white frame-flash that dies in 6 frames
  impactframe: { dur: 0.067, part: 'body' },          // 2 frames: the whole picture inverted, then black ink on white (mode: 'invert' | 'ink' | 'both'). Drawn by engine/vfx.js
  hitstop:  { dur: 0.13, part: 'body' },               // freeze-on-hit: the pose holds for dur (4 frames) while the camera shakes (size = shake amount). Drawn by engine/vfx.js
};
export const FX_KINDS = Object.keys(FX), EMOTES = new Set(['pop']), SCREEN = new Set(['flash', 'impactframe', 'hitstop']);   // SCREEN: whole-frame kinds, no `on:`
const norm = s => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
export function fxList(mod, timeline) {
  const when = makeWhen(timeline), out = [];
  const add = (e, at, where) => { if (!FX[e.do]) throw new Error(`fx ${where}: unknown effect "${e.do}" (use ${FX_KINDS.join(', ')})`); if (e.on == null && !SCREEN.has(e.do)) throw new Error(`fx ${where}: "${e.do}" needs on: (a character, [x, y, z] or a function)`); out.push({ ...FX[e.do], ...e, t: at, i: out.length, where }); };
  for (const e of mod.fx ?? []) add(e, when(e.at ?? 0), `"${e.do}" at ${e.at}`);
  for (const b of mod.beats ?? []) for (const e of b.fx ?? []) {
    const B = timeline.beats.find(x => x.id === b.id), where = `"${e.do}" at ${e.at ?? 0} in beat ${b.id}`; if (!B) continue; let t = e.at ?? 0;
    if (typeof t === 'string') { const m = t.match(/^w:([a-z0-9]+)(?:#(\d+))?([+-][\d.]+)?$/i), w = m && (B.words ?? []).filter(w2 => norm(w2.text) === norm(m[1]))[(+m[2] || 1) - 1]; if (!w) throw new Error(`fx ${where}: no such word in the line`); t = w.start + (+m[3] || 0); } else if (t < 0) t += B.end - B.start;
    add(e, B.start + t, where);
  }
  return out.sort((a, b) => a.t - b.t);
}
export function fxProblems(list, mod, timeline) {
  const bad = [], names = new Set([...Object.keys(mod.characters ?? {}), ...Object.keys(mod.trackOnly ?? {}), ...Object.keys(mod.scene?.tracks ?? {})]), fl = list.filter(e => e.do === 'flash');
  for (const e of list) { if (typeof e.on === 'string' && !names.has(e.on)) bad.push(`fx ${e.where}: no character "${e.on}"`); if (e.t < 0 || e.t >= timeline.duration) bad.push(`fx ${e.where}: outside the video`); }
  const im = list.filter(e => e.do === 'impactframe' || e.do === 'flash');
  for (let i = 1; i < im.length; i++) if (im[i].t - im[i - 1].t < 1 && (im[i].do === 'impactframe' || im[i - 1].do === 'impactframe')) bad.push(`fx: an impact frame within a second of another flash or impact frame (${im[i - 1].t.toFixed(1)} s and ${im[i].t.toFixed(1)} s); one per second at most, for photosensitive viewers`);
  for (let i = 1; i < fl.length; i++) if (fl[i].t - fl[i - 1].t < 1) bad.push(`fx: two flashes within a second (${fl[i - 1].t.toFixed(1)} s and ${fl[i].t.toFixed(1)} s); one per second at most, for photosensitive viewers`);
  return bad;
}

// Default since 22 Dec (Mads: "yes" to film finish + impact frames on new Shorts, motion blur stays off):
// every episode NOT listed here gets the film finish unless shots.js says  export const vfx = { film: false }.
// Listed = delivered, booked or already being built on 22 Dec, so they render exactly as before (opt in with vfx = { film: true }).
export const BEFORE_VFX = new Set(['cardtest', 'onescene', 'hour', 'kg', 'dec02', 'dec02b', 'dec02c', 'dec03', 'dec08', 'dec09', 'dec09b', 'dec11',
  'dec12', 'dec14', 'dec17', 'dec18', 'dec18b', 'dec23', 'dec24', 'dec24b', 'dec25', 'noon', 'upnoon', 'three',
  ...Array.from({ length: 9 }, (_, i) => `ep0${i + 1}`), 'ep10', 'sp01', 'sp02', 'sp03', 'sp04', 'sp05',
  'acttest', 'camdemo', 'seat', 'qseat', 'squint_cover', 'squint_family', 'squint_lift', 'squint_look', 'squint_look2', 'squint_p1']);
