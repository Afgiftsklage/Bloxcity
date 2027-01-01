// Script -> a first shots.js, with no hand staging. The draft that the one-command line (tools/quick.mjs) renders when an episode has no shots.js yet.
//   node tools/autostage.mjs <ep>            writes episodes/<ep>/shots.js (refuses to overwrite a hand-edited one; --force writes it anyway, the old one goes to shots.prev.js)
//   node tools/autostage.mjs <ep> --print    prints it instead
//   node tools/autostage.mjs <ep> --fix      read the framing lint (episodes/<ep>/lint.json from render-frames --lint) and check-scene (scene.json: WALL, NO FACE) and re-pick the camera for every shot that
//                                            fails on most of its frames (next framing in ALT below), remembered in episodes/<ep>/autostage.json. quick.mjs loops this.
//
// What it builds (one continuous scene in the cozy room, edit() camera grammar, acting.js does eyes, blinks, listeners and lip-sync):
//   - one beat per line (id = line id in lower case, so 'b:l03', 'w:l03:seat'), small pads, a longer pause after a question
//   - everybody on a mark facing whoever they talk to; the speaker looks at the one they answer, listeners look at the speaker
//   - a character whose first line comes after line 2 (Mom by default) waits behind the door and walks in to arrive on that line
//   - mood (eyes, brows, mouth) and one gesture per line from the tts tags: [shouting] furious + stomp, [shocked]/[gasps] shock + gasp, [smug], [nervous],
//     [whispers], [sobbing], [giggles] laugh, [defensive] shrug, [sigh] sigh, [dry] bored; "YOU" or "did it" in a caption points at the addressee
//   - camera: frame 1 on the first speaker's face, a cut on every change of speaker (cu / mcu in turn), a two-shot or over-the-shoulder every 4th line,
//     a lens punch on the stressed word of a shouted line, the walk-in as a medium shot; the grammar adds reaction cut-ins on long lines
//   - 3 or more 3D effects (graphics v2 needs them): '?' / '!' stickers, speed lines on a shout, an impact on the biggest one
//   - "Follow for more!" as a text card over the last line when script.ending is follow-text (never spoken)
//
// Steer it from script.json without touching code (all optional):
//   "stage": {
//     "marks": { "bean": [0.4, -0.95], "mom": [-1.05, -0.6] },          // floor marks [x, z] (x right, z toward the viewer). Keep the cast within ~0.8 m of each other
//     "enter": { "mom": "L09" },                                       // who walks in from the door, arriving on that line (null = on stage from frame 1)
//     "lines": { "L04": { "mood": "smug", "do": "laugh", "pose": "point", "to": [0.1, -1.2], "shot": "both", "look": "mom", "fx": "pop:!" } }
//   }                                                                  // shot: cu | mcu | ms | ws | both | ots | wide;  pose: point | hips | shrug | think | wave;  to: walk there during the line
// The result is a plain shots.js: edit it by hand like any other episode (then it is no longer regenerated unless --force).
import fs from 'node:fs'; import { makeWhen } from '../web/src/engine/when.js';

const args = process.argv.slice(2), ep = args.find(a => !a.startsWith('--')), force = args.includes('--force'), print = args.includes('--print');
if (!ep || !fs.existsSync(`episodes/${ep}/script.json`)) { console.error('usage: node tools/autostage.mjs <ep> [--force] [--print]'); process.exit(2); }
const dir = `episodes/${ep}`, script = JSON.parse(fs.readFileSync(`${dir}/script.json`)), lines = script.lines ?? [], stage = script.stage ?? {}, hints = stage.lines ?? {};
if (!lines.length) { console.error(`${ep}: script.json has no lines`); process.exit(2); }

const FIXF = `${dir}/autostage.json`, FIX = fs.existsSync(FIXF) ? JSON.parse(fs.readFileSync(FIXF)) : { alt: {}, rounds: 0 };
let fixed = [];
if (args.includes('--fix')) {
  const lint = fs.existsSync(`${dir}/lint.json`) ? JSON.parse(fs.readFileSync(`${dir}/lint.json`)) : [];
  const tl = fs.existsSync(`${dir}/timeline.json`) ? JSON.parse(fs.readFileSync(`${dir}/timeline.json`)) : { beats: [] }, beatAt = t => tl.beats.find(b => t >= b.start && t < b.end)?.id;
  const scene = fs.existsSync(`${dir}/scene.json`) ? JSON.parse(fs.readFileSync(`${dir}/scene.json`)).flags ?? [] : [];      // check-scene: a body as a foreground wall, no readable face while someone talks
  const bad = [...new Set([...lint.filter(x => x.frames.length >= 3 && x.beat).map(x => x.beat), ...scene.filter(x => x.level === 'FAIL' && /WALL|NO FACE|NECK|TINY|HIDDEN|HEAD OUT|CAPTION|SPEAKER/.test(x.kind)).map(x => beatAt(x.t))].filter(Boolean))];
  for (const b of bad) { FIX.alt[b] = (FIX.alt[b] ?? -1) + 1; fixed.push(`${b} -> framing ${FIX.alt[b]}`); }
  FIX.rounds++; fs.writeFileSync(FIXF, JSON.stringify(FIX, null, 1));
  if (!bad.length) { console.log('autostage --fix: nothing fails on most of a shot'); process.exit(0); }
}

// ---- the cast this engine has rigs for (sizes and skins as in every sister episode)
const CAST = {
  bean:   { scale: 1.0,  skin: '#F7C59A', bend: true },
  dottie: { scale: 1.12, skin: '#F2B890', bend: true },
  mom:    { scale: 1.65, skin: '#EDB48C', bend: true },
};
// ---- Inspector Squint (27 Dec 2026): his own cast, two rooms, the clay look. The runtime half is web/src/squint-auto.js.
//   head = height of the face's middle above the floor (m, measured on the rigs), w = face width the camera frames (Squint: the lens)
const SQ_CAST = { squint: { head: 0.48, w: 0.21 }, wren: { head: 0.98, w: 0.30 }, mom: { head: 1.50, w: 0.32 }, bo: { head: 0.74, w: 0.24 } };          // w with the hair (Wren's bun), so the framing lint's round head fits
const SQ_PETS = { moss: { head: 0.42, w: 0.40 }, pebble: { head: 0.24, w: 0.30 } };
// Squint stands ON the furniture (perch: the duvet, the table top) with the family in front of it: his lens is then at a kid's face height, so he is big in
// every two-shot and never under the captions (on the floor he was at 75 % of the picture's height in every wider shot). "stage": { "perch": false } keeps him on the floor.
const SQ_ROOMS = {
  kitchen: { marks: { mom: [-0.88, -0.34], wren: [0.56, -0.36], bo: [0.40, -0.40], squint: [-0.14, -0.78], moss: [1.05, -0.30], pebble: [0.95, 0.10] }, perch: 0.66, floor: { squint: [-0.04, 0.02] },
    door: [-0.98, -1.95], via: [-1.0, -0.45], bounds: { x: [-2.3, 2.3], y: [0.08, 2.55], z: [-1.95, 2.6] },
    avoid: { table: [-0.66, 0.38, 0, 0.66, -1.24, -0.62], counter: [-0.37, 2.53, 0, 0.84, -2.12, -1.5], stool: [0.74, 1.16, 0, 0.51, -0.93, -0.51], stool2: [1.21, 1.71, 0, 0.51, -1.05, -0.55] } },
  bedroom: { marks: { mom: [-0.74, -0.84], wren: [0.60, -0.80], bo: [0.34, -0.86], squint: [-0.04, -1.26], moss: [1.02, -0.62], pebble: [-1.0, -0.55] }, perch: 0.50, floor: { squint: [0.0, -0.30] },
    door: [1.62, -1.95], via: [1.3, -0.85], bounds: { x: [-2.3, 2.3], y: [0.08, 2.55], z: [-1.9, 2.5] },
    avoid: { bed: [-1.17, 0.77, 0, 0.5, -2.1, -1.11], nightstand: [-1.76, -1.34, 0, 0.92, -1.98, -1.58] } },
};
const OFFSCREEN = new Set(['narrator']);
const SQUINT = script.story?.format === 'squint' || (script.cast ?? []).includes('squint') || lines.some(l => l.speaker === 'squint');
const ROOM = SQUINT ? (SQ_ROOMS[script.room] ? script.room : 'kitchen') : 'room', RM = SQUINT ? SQ_ROOMS[ROOM] : null;
const RIGS = SQUINT ? SQ_CAST : CAST, PETS = SQUINT ? SQ_PETS : {};
const speakers = [...new Set(lines.map(l => l.speaker))].filter(s => !OFFSCREEN.has(s));
const unknown = speakers.filter(s => !RIGS[s] && !PETS[s]); if (unknown.length) { console.error(`${ep}: no rig for ${unknown.join(', ')} (autostage knows ${[...Object.keys(RIGS), ...Object.keys(PETS)].join(', ')}); stage this episode by hand`); process.exit(2); }
const cast = [...new Set([...(SQUINT ? script.cast ?? [] : []), ...speakers, ...Object.keys(stage.marks ?? {})])].filter(n => RIGS[n]);
const pets = SQUINT ? [...new Set([...(script.cast ?? []), ...speakers])].filter(n => PETS[n] && (n !== 'moss' || true)) : [];

// ---- marks: the open floor in front of the couch, kids close together (9:16 at a group lens is only ~1 m wide), grown-ups to the side
const PERCH = SQUINT && stage.perch !== false ? (typeof stage.perch === 'number' ? stage.perch : RM.perch) : 0;
const DEFAULT_MARKS = SQUINT ? { ...RM.marks, ...(PERCH ? {} : RM.floor), ...(cast.includes('wren') && cast.includes('bo') ? (ROOM === 'bedroom' ? { wren: [0.78, -0.70], bo: [0.30, -0.90] } : { wren: [0.74, -0.22], bo: [0.34, -0.42] }) : {}) } : { dottie: [-0.32, -0.98], bean: [0.4, -0.95], mom: [-1.05, -1.3] };
const DOOR = SQUINT ? RM.door : [-2.05, 1.05];
const marks = Object.fromEntries([...cast, ...pets].map((n, i) => [n, stage.marks?.[n] ?? DEFAULT_MARKS[n] ?? [0.9 * (i % 2 ? 1 : -1), -0.6]]));

// ---- facing: toward the partner but opened up to the viewer (stage "cheat"), or every two-shot is two profiles
const DEG = 180 / Math.PI, CHEAT = stage.cheat ?? 0.45;
const cheat = (n, other) => { if (!other || !marks[other]) return 0; const a = marks[n], b = marks[other], f = Math.atan2(b[0] - a[0], b[1] - a[1]) * DEG; return Math.round(f * (1 - (SQUINT && n === 'squint' ? Math.max(CHEAT, 0.72) : CHEAT))); };   // Squint's face is a flat lens: turned far from the camera it is a thin line

// ---- who answers whom
const id = l => l.id.toLowerCase();
const others = (who, i) => { for (const d of [-1, 1, -2, 2, -3, 3]) { const s = lines[i + d]?.speaker; if (s && s !== who && cast.includes(s)) return s; } return cast.find(n => n !== who) ?? null; };
const addressee = lines.map((l, i) => hints[l.id]?.look ?? others(l.speaker, i));
const firstLine = Object.fromEntries(cast.map(n => [n, lines.findIndex(l => l.speaker === n)]));
const enters = Object.fromEntries(cast.map(n => [n, stage.enter && n in stage.enter ? (stage.enter[n] ? lines.findIndex(l => l.id === stage.enter[n]) : -1) : (firstLine[n] > 2 && n === 'mom' ? firstLine[n] : -1)]));

// ---- mood and gesture from the tts tags
const tags = l => [...(l.tts ?? '').matchAll(/\[([^\]]+)\]/g)].map(m => m[1].toLowerCase()).join(' ');
const RULES = [   // first match wins: [tag words, mood, gesture]
  [/scream|shout|yell|furious|angry/, 'furious', 'stomp'],
  [/shock|gasp|horrif|stunned/, 'shock', 'gasp'],
  ...(SQUINT ? [[/alarm/, 'shock', 'gasp']] : []),
  [/sob|cry|wail/, 'crying', null],
  [/giggl|laugh/, 'joy', 'laugh'],
  [/smug|singsong|sing-song|proud|innocent/, 'smug', null],
  ...(SQUINT ? [[/grand|certain|triumph/, 'smug', null], [/outrag|stern|lectur|bossy|firm/, 'cross', null], [/pleading|small|worried/, 'scared', null]] : []),          // Squint scripts' tags (27 Dec 2026)
  [/defensive|protest/, 'cross', 'shrug'],
  [/nervous|scared|trembl|panic/, 'scared', null],
  [/sigh|tired|fed up|exasperat/, 'bored', 'sigh'],
  [/whisper|sneaky|secret/, 'suspicious', null],
  [/suspicious|squint/, 'suspicious', null],
  [/dry|flat|deadpan|calm/, 'bored', null],
  [/happy|excited|cheer/, 'happy', null],
  ...(SQUINT ? [[/bright|helpful|kind|friendly|thrilled|curious/, 'happy', null]] : []),
];
const caps = l => (l.caption ?? '').split(/\s+/).filter(w => /[A-Z]{2,}/.test(w.replace(/[^A-Za-z]/g, '')));
const norm = w => w.toLowerCase().replace(/[^a-z0-9]/g, '');
const stressWord = l => { const c = caps(l).map(norm).find(w => w && !/-/.test(w)); return c ?? null; };
const feel = l => { const t = tags(l), h = hints[l.id] ?? {}; const r = RULES.find(([re]) => re.test(t)); return { mood: h.mood ?? r?.[1] ?? ((l.caption ?? '').includes('?') ? 'suspicious' : 'happy'), do: h.do !== undefined ? h.do : r?.[2] ?? null, tagText: t }; };
const POSE_NAMES = { point: 'POSES.point', hips: 'POSES.hips', shrug: 'POSES.shrug', think: 'POSES.think', wave: 'POSES.wave', relaxed: '{}' };
const poseFor = (l, f) => { const h = hints[l.id]?.pose; if (h) return POSE_NAMES[h] ?? JSON.stringify(h);
  if (/\byou\b.*\b(did|ate|took|broke|stole)\b|\bdid it\b|\bthat was (him|her|you)\b/i.test(l.caption ?? '') || /\bYOU\b/.test(l.caption ?? '')) return 'POSES.point';
  if (f.mood === 'furious' && l.speaker === 'mom') return 'POSES.hips'; if (f.mood === 'cross') return 'POSES.shrug'; if (f.mood === 'suspicious' && /\?/.test(l.caption ?? '')) return 'POSES.think'; return '{}'; };

// ---- beats
const music = Object.keys(script.music?.cues ?? {})[0];
const followText = (script.ending ?? 'follow-text') === 'follow-text';
const beats = lines.map((l, i) => {
  const q = /\?\s*$/.test(l.caption ?? ''), last = i === lines.length - 1, p = [i ? 0.05 : 0.0, (last ? 0.45 : q ? 0.3 : 0.15) + (+hints[l.id]?.after || 0)];     // stage.lines.L03.after: seconds of silent action after the line (a wordless loop)
  const o = { line: l.id, pad: p }; if (!i && music) o.music = music; if (last && followText) o.cards = [{ style: 'end', text: 'Follow for more!', at: -1.5 }];
  return `  B('${id(l)}', ${js(o)}),`;
});

// ---- tracks
const T = (who, i) => `b:${id(lines[i])}`;
const tracks = {};
for (const n of cast) {
  const keys = [], m = marks[n], e = enters[n];
  const faceOf = i => addressee[i] && addressee[i] !== n ? String(cheat(n, addressee[i])) : '0';
  if (e > 0) { keys.push(`{ t: 0, at: ${js(DOOR)}, face: ${SQUINT ? 180 : 100}, hide: true }`, `{ t: 'b:${id(lines[e])}-2.6', hide: false }`, `{ t: 'b:${id(lines[e])}', at: ${js(m)}, ${SQUINT ? `via: ${js([RM.via])}, ` : ''}face: ${faceOf(e)}, look: ${addressee[e] && addressee[e] !== n ? `'${addressee[e]}'` : 'null'}, expr: { mood: '${feel(lines[e]).mood}' } }`); }
  else keys.push(`{ t: 0, at: ${js(m)}, ${SQUINT && n === 'squint' && PERCH ? `y: ${PERCH}, ` : ''}face: ${firstSpeakerFace(n)}, look: ${firstLook(n)}, expr: { mood: '${n === lines[0].speaker ? feel(lines[0]).mood : 'happy'}' } }`);
  let where = m;
  lines.forEach((l, i) => {
    if (i < Math.max(e, 0) || (e > 0 && i === e && l.speaker === n && !hints[l.id]?.to)) { if (i === e && l.speaker === n) keys.push(speakKey(n, l, i, true)); return; }
    const h = hints[l.id] ?? {};
    if (l.speaker === n) keys.push(speakKey(n, l, i, false));
    else if (cast.includes(l.speaker)) keys.push(SQUINT && n === 'squint' ? `{ t: '${T(n, i)}+0.15', face: ${cheat(n, l.speaker)}, turn: 0.4 }` : `{ t: '${T(n, i)}+0.15', look: '${l.speaker}' }`);     // listening (acting.js adds the reactions)
    if (h.to && (h.who ?? l.speaker) === n) { where = h.to; keys.push(`{ t: 'e:${id(l)}', at: ${js(h.to)}, leave: '${T(n, i)}+0.1' }`); }
  });
  // stage.gags move: the new spot goes on the track when the move ends (gags.js draws the carry), so the camera and the look-ats follow; keys stay in time order
  for (const g of (stage.gags ?? []).filter(g => g.do === 'move' && g.who === n && Array.isArray(g.to))) {
    let tt; if (typeof g.at === 'string' && !/^[+-]/.test(g.at)) { const m = g.at.match(/^(.*?)([+-][\d.]+)?$/), v = +(m[2] ?? 0) + (g.dur ?? 0.6); tt = `${m[1]}${v >= 0 ? '+' : ''}${+v.toFixed(2)}`; }
    else { const off = (g.at == null ? 0 : +g.at) + (g.dur ?? 0.6); tt = g.line ? `b:${g.line.toLowerCase()}+${+off.toFixed(2)}` : off; } keys.push(`{ t: ${typeof tt === 'string' ? `'${tt}'` : tt}, at: ${js([g.to[0], g.to[2]])}, y: ${g.to[1]} }`);
  }
  const W0 = (() => { try { const tl = JSON.parse(fs.readFileSync(`${dir}/timeline.json`)); return makeWhen(tl); } catch { return null; } })();
  if (W0) { const tk = k => { const m = k.match(/^\{ t: (?:'([^']+)'|([\d.]+))/); try { return m ? (m[1] ? W0(m[1]) : +m[2]) : 0; } catch { return 0; } }; keys.sort((a, b) => tk(a) - tk(b)); }
  tracks[n] = keys;
}
function firstLook(n) { const s = lines[0].speaker, a = n === s ? addressee[0] : s; if (SQUINT && n === 'squint') return 'null'; return firstSpeakerFace(n) === '0' || !a ? 'null' : `'${a}'`; }
function firstSpeakerFace(n) { const s = lines[0].speaker; if (n === s) { const a = addressee[0]; return /viewer|to us|camera/.test(tags(lines[0])) || !a || enters[a] > 0 ? '0' : String(cheat(n, a)); } return cast.includes(s) && enters[n] <= 0 ? String(cheat(n, s)) : '0'; }
function speakKey(n, l, i, entering) {
  const f = feel(l), pose = SQUINT ? (n === 'squint' ? 'STILL' : '{}') : poseFor(l, f), a = addressee[i], toViewer = /viewer|to us|camera/.test(f.tagText), look = toViewer || !a || (SQUINT && n === 'squint') ? 'null' : `'${a}'`;
  const stress = stressWord(l), dos = f.do && !SQUINT ? `, do: { name: '${f.do}', at: '${stress ? `w:${id(l)}:${stress}` : `b:${id(l)}+0.1`}' }` : '';
  // no acting.js gestures in Squint scripts: 'gasp' moved the clay family's hands 30 cm in one frame (snaps check on qsq_p2, 27 Dec 2026)
  return `{ t: '${T(n, i)}${entering ? '+0.05' : ''}', face: ${toViewer ? 0 : cheat(n, a)}, turn: 0.3, look: ${look}, pose: ${pose}, blend: 0.3, expr: { mood: '${f.mood}' }${dos} }`;
}

// ---- camera
// Squint cast: the grammar assumes a block head 0.27 m wide at every height; these faces are smaller, so every framing names the real face width (w),
// and an over-the-shoulder's share is scaled the same way. Squint (0.5 m tall) and a standing Mom never share a two-shot: one of them would be tiny.
const gsc = n => { const hd = RIGS[n]?.head ?? 0.725; return hd > 0.5 ? hd / 0.725 : 0.8; };
const LIE = Object.fromEntries((stage.gags ?? []).filter(g => g.do === 'lie' && Array.isArray(g.pos)).map(g => { const h = ({ bean: 0.85, dottie: 0.95, mom: 1.4 }[g.who] ?? 0.9) - 0.13, d = g.head ?? 1; return [g.who, [+(g.pos[0] + d * h * 0.95).toFixed(3), +(g.pos[1] + 0.11 + 0.3 * h).toFixed(3), +(g.pos[2] - 0.09 * h).toFixed(3)]]; }));   // gags.js lie: on her side, head end raised as on a cushion
const ON = (who, size, o = {}) => LIE[who] ? `prop(${js(LIE[who])}, ${({ ecu: 0.3, cu: 0.42, mcu: 0.6, ms: 0.9, ws: 1.4 }[size] ?? 0.6)})` : ON0(who, size, o);
const ON0 = (who, size, o = {}) => { const w = SQUINT ? RIGS[who]?.w : null, x = { ...(w ? { w } : {}), ...o }; return `on('${who}', '${size}'${Object.keys(x).length ? ', { ' + Object.entries(x).map(([k, v]) => `${k}: ${v}`).join(', ') + ' }' : ''})`; };
const OTS = (over, who) => SQUINT ? `ots('${over}', '${who}', { share: ${+(0.3 * 0.27 * gsc(who) / RIGS[who].w).toFixed(2)} })` : `ots('${over}', '${who}')`;
const pairBad = (x, y) => SQUINT && [x, y].includes('squint') && [x, y].includes('mom');
const holdAt = (n, i) => { const f = cheat(n, addressee[i]) / DEG, m = marks[n], up = ({ squint: 0.62, mom: 1.18, bo: 0.56 }[n] ?? 0.78) + (n === 'squint' ? PERCH : 0), fwd = n === 'squint' ? 0.10 : 0.24; return [+(m[0] + Math.sin(f) * fwd).toFixed(3), up, +(m[1] + Math.cos(f) * fwd).toFixed(3)]; };
const TLF = `${dir}/timeline.json`, WHEN = (() => { try { const tl = JSON.parse(fs.readFileSync(TLF)); return tl.beats?.length && tl.beats.every((b, k) => b.id === id(lines[k] ?? {})) ? makeWhen(tl) : null; } catch { return null; } })();
// ---- gags (27 Dec 2026, web/src/engine/gags.js): script.json "stage.gags" = props and physical comedy, staged with no hand code.
// Each gag gets a camera insert on its moment (unless "insert": false) and the effect that sells it (a landing = impact, a pop = impact, a pratfall = dust).
const GAGS = (stage.gags ?? []).map((g, i) => ({ ...g, ...(g.line ? { line: g.line } : {}) }));
const GAG_ACTS = ['move', 'lie', 'place', 'reveal', 'hide', 'hold', 'throw', 'slide', 'drop', 'push', 'pop', 'squirt', 'reel', 'follow', 'pratfall', 'reach', 'paw', 'shake', 'spin', 'grow', 'level', 'bite', 'count'];
for (const g of GAGS) { if (!GAG_ACTS.includes(g.do)) { console.error(`${ep}: stage.gags: unknown action "${g.do}" (use ${GAG_ACTS.join(', ')})`); process.exit(2); }
  if (g.line && !lines.some(l => l.id === g.line)) { console.error(`${ep}: stage.gags: no line ${g.line}`); process.exit(2); } }
const HGT = SQUINT ? { squint: 0.62, wren: 1.05, mom: 1.62, bo: 0.8, moss: 0.5, pebble: 0.35 } : { bean: 0.85, dottie: 0.95, mom: 1.4 };
const gagTime = (g, extra = 0) => { if (typeof g.at === 'string' && !/^[+-]/.test(g.at)) { if (!extra) return g.at; const m = g.at.match(/^(.*?)([+-][\d.]+)?$/), v = +(m[2] ?? 0) + extra; return `${m[1]}${v >= 0 ? '+' : ''}${+v.toFixed(2)}`; }
  const off = (g.at == null ? 0 : +g.at) + extra; if (!g.line) return +off.toFixed(2); return `b:${g.line.toLowerCase()}${off >= 0 ? '+' : ''}${+off.toFixed(2)}`; };
const gagPt = (p, depth = 0) => {
  if (p == null || depth > 5) return null; if (Array.isArray(p)) return p;
  const o = [p.side ?? 0, p.up ?? 0, p.fwd ?? 0];
  if (p.prop) { const last = [...GAGS].reverse().find(g => g.prop === p.prop && (Array.isArray(g.pos) || Array.isArray(g.to))); const b = last ? (Array.isArray(last.to) ? last.to : last.pos) : [0, 0.5, -1]; return [b[0] + o[0], b[1] + o[1], b[2] + o[2]]; }
  if (p.path) { const g = GAGS.find(g => g.prop === p.path && Array.isArray(g.path)); return g ? g.path.at(-1) : [0, 0.5, -1]; }
  if (p.on) { const m = marks[p.on] ?? [0, -1], h = HGT[p.on] ?? 0.8, y = (SQUINT && p.on === 'squint' ? PERCH : 0) + (p.head ? h + 0.08 : h * 0.5) + (p.up ?? 0); return [+(m[0] + (p.side ?? 0)).toFixed(3), +y.toFixed(3), +(m[1] + (p.fwd ?? (p.hand ? 0.2 : 0))).toFixed(3)]; }
  return [p.x ?? 0, p.y ?? 0, p.z ?? 0];
};
const prevPos = g => { const i = GAGS.indexOf(g); for (let k = i - 1; k >= 0; k--) { const x = GAGS[k]; if (x.prop !== g.prop) continue; const p = x.do === 'hold' ? gagPt({ on: x.who, hand: x.hand ?? 'R' }) : gagPt(x.to ?? x.pos); if (p) return p; } return null; };
const throwFrame = g => { const a = prevPos(g), b = gagPt(g.to); if (!a || !b) return b; const k = g.to?.on ? 0.65 : 0.5;      // thrown to someone: lean toward the catch, so the catcher is in the shot
  return [a[0] + (b[0] - a[0]) * k, Math.max(a[1], b[1]) + (g.h ?? 0.25) * 0.5, a[2] + (b[2] - a[2]) * k]; };
const INSERT_DO = { throw: g => throwFrame(g), slide: g => gagPt(g.to), drop: g => gagPt(g.to), push: g => g.onto ? gagPt(g.onto) : gagPt(g.from ?? { prop: g.prop }), pop: g => gagPt(g.pos ?? g.to), squirt: g => { const f = gagPt(g.from), d = g.dir ?? [1, 0.4, 0]; return f && [f[0] + d[0] * 0.25, f[1], f[2] + d[2] * 0.25]; },
  reel: g => { const P = g.path ?? GAGS.find(x => x.prop === g.prop && x.path)?.path; return P ? P[Math.floor(P.length / 2)] : null; }, follow: g => gagPt({ path: g.path }), reveal: g => gagPt(g.pos ?? g.to), hold: g => gagPt({ on: g.who, hand: g.hand ?? 'R' }), paw: g => gagPt(g.to), move: g => g.to, bite: g => gagPt({ on: g.who, head: true }) };
const gagInserts = GAGS.filter(g => g.line && (g.insert ?? (INSERT_DO[g.do] && !['hold', 'reveal', 'paw'].includes(g.do) ? true : false)) && (g.do === 'pratfall' || INSERT_DO[g.do])).map(g => {
  const pt = g.look ?? (g.do === 'pratfall' ? null : INSERT_DO[g.do](g)), lead = g.lead ?? ({ push: 0.1, drop: -0.25, pop: 0.3, throw: -0.1, squirt: 0.05, reel: 0.1 }[g.do] ?? 0);
  const w = g.w ?? (g.do === 'throw' ? (() => { const a = prevPos(g), b = gagPt(g.to); return a && b ? +Math.min(1.6, Math.hypot(a[0] - b[0], a[2] - b[2]) + 0.35).toFixed(2) : 0.6; })() : 0.5);
  return { line: g.line, t: gagTime(g, lead), dur: g.dur ?? { throw: 0.6, slide: 1.0, drop: 0.5, push: 1.1, pop: 3.0, squirt: 1.6, reel: 2.0, pratfall: 1.0 }[g.do] ?? 1, frame: g.do === 'pratfall' ? (() => { const m = marks[g.who] ?? [0, -1], h = HGT[g.who] ?? 0.8; return `prop(${js([+m[0].toFixed(3), +(h * 0.3).toFixed(3), +(m[1] + h * 0.35).toFixed(3)])}, ${+(h * 1.25).toFixed(2)})`; })() : `prop(${js(pt.map(v => +(+v).toFixed(3)))}, ${w}${g.az != null ? `, { az: ${g.az} }` : ''})`, what: `${g.do} ${g.prop ?? g.who}`, off: (g.at == null ? 0 : typeof g.at === 'string' && !/^[+-]/.test(g.at) ? (() => { try { return WHEN(g.at) - WHEN(`b:${g.line.toLowerCase()}`); } catch { return 99; } })() : +g.at) + lead };
});
const gagFx = [];
for (const g of GAGS) {
  if (g.fx === false) continue;
  if (g.fx) { const [k, text] = String(g.fx).split(':'); gagFx.push({ at: gagTime(g, g.fxAt ?? 0.2), do: k, on: g.who ?? g.on ?? (g.to?.on) ?? cast[0], ...(text ? { text } : {}) }); continue; }
  const land = (g.dur ?? { drop: 0.5, push: 1.1, throw: 0.6 }[g.do]) ?? 0, who = (g.onto ?? g.to)?.on ?? (g.pos ?? {}).on;
  if ((g.do === 'drop' || g.do === 'push') && who) gagFx.push({ at: gagTime(g, land), do: 'impact', on: who });
  else if (g.do === 'drop' || g.do === 'push') { const p0 = gagPt(g.do === 'drop' ? g.to : g.onto ?? (g.from ?? prevPos(g) ?? { prop: g.prop })), dv = g.dir ?? [1, 0, 0], dn = Math.hypot(dv[0], dv[2]) || 1, far = (g.nudge ?? 0.14) + (g.out ?? 0.18), p = g.do === 'push' && !g.onto && p0 ? [p0[0] + dv[0] / dn * far, 0, p0[2] + dv[2] / dn * far] : p0; if (p) gagFx.push({ at: gagTime(g, land), do: 'dust', on: [p[0], p[2]] }); }
  if (g.do === 'pop') gagFx.push({ at: g.until ?? gagTime(g, g.dur ?? 3), do: 'impact', on: g.victim ?? (g.pos ?? {}).on ?? cast[0] });
  if (g.do === 'pratfall') gagFx.push({ at: gagTime(g, 0.35), do: 'dust', on: g.who });
}
const gagAvoid = Object.fromEntries(GAGS.filter(g => g.do === 'place' && /^(table|counter)/.test(g.kind ?? g.prop) && Array.isArray(g.pos)).map(g => { const w = g.w ?? (/^counter/.test(g.kind ?? g.prop) ? 1.2 : 1.0), d = g.d ?? (/^counter/.test(g.kind ?? g.prop) ? 0.5 : 0.55), h = g.h ?? (/^counter/.test(g.kind ?? g.prop) ? 0.62 : 0.44), [x, , z] = g.pos;
  return [g.prop, [x - w / 2, x + w / 2, 0, h, z - d / 2, z + d / 2].map(v => +v.toFixed(3))]; }));
const libProps = [...new Set(GAGS.map(g => g.kind ?? '').filter(k => k.startsWith('lib:')).map(k => k.slice(4)))].map(n => ({ name: n, file: `lib/${n === 'cat' ? 'char_cat' : n}.glb` }));
const gagsJs = GAGS.length ? GAGS.map(g => '  ' + js(g) + ',').join('\n') : '';

const shots = []; let sizeFlip = 0, lastSubject = null;
const camLine = (l, i) => {
  const h = hints[l.id] ?? {}, f = feel(l), who = cast.includes(l.speaker) ? l.speaker : null, a = addressee[i], t = i ? `'b:${id(l)}'` : '0', stress = stressWord(l);
  if (!who && PETS[l.speaker]) { const m = marks[l.speaker]; shots.push(`  shot(${t}, prop(${js([m[0], PETS[l.speaker].head, m[1]])}, ${PETS[l.speaker].w})),   // ${l.speaker} (no rig: framed as an object)`); lastSubject = null; return; }
  if (!who) return;
  let fr;
  const k = FIX.alt[id(l)];
  if (k != null) { const ALT = [ON(who, 'mcu'), ON(who, 'cu', { side: 25 }), ON(who, 'mcu', { side: -30 }), ON(who, 'ms'), ...(a && cast.includes(a) ? [OTS(a, who)] : []), ON(who, 'ws')];
    shots.push(`  shot(${t}, ${ALT[Math.min(k, ALT.length - 1)]}),   // re-picked by --fix (round ${k + 1})`); lastSubject = who; }
  else {
    if ((h.shot === 'both' || h.shot === 'wide') && !pairBad(who, a)) fr = `both(${js([who, a].filter(Boolean))})`;
    else if ((h.shot === 'ots' || h.shot === 'both' || h.shot === 'wide') && a) fr = OTS(a, who);
    else if (h.shot) fr = ON(who, h.shot);
    else if (i === enters[who]) fr = ON(who, 'ms');
    else if (i && i % 4 === 3 && a && enters[a] < i) fr = sizeFlip++ % 2 || pairBad(who, a) ? OTS(a, who) : `both(${js([who, a])})`;
    else if (who === lastSubject && i) fr = null;                                      // same speaker again: keep the shot (the grammar cuts in if it runs long)
    else fr = ON(who, i === 0 || f.mood === 'furious' || f.mood === 'shock' ? 'cu' : sizeFlip++ % 2 ? 'mcu' : 'cu');
    const opt = f.mood === 'furious' && stress ? `, { punch: 'w:${id(l)}:${stress}' }` : '';
    if (fr && (LIE[who] || LIE[a]) && /^(both|ots)/.test(fr)) fr = ON(who, 'mcu');                    // a lying body (stage.gags lie) is framed where it really is
    if (fr) { shots.push(`  shot(${t}, ${fr}${opt}),`); lastSubject = who; }
  }
  // an insert: the prop the speaker holds up (stage.lines.L04.hold + insert: true), or any point (insert: [x, y, z])
  if (SQUINT && h.insert) { const at = Array.isArray(h.insert) ? h.insert : holdAt(who, i); shots.push(`  shot('${stress ? `w:${id(l)}:${stress}` : `b:${id(l)}+0.6`}', prop(${js(at)}, ${h.insertW ?? 0.24}), { fill: false }),   // insert`); lastSubject = null; }
};
let keepTo = -1, lastIns = null, backN = 0;
const backWho = (l, k, wide) => { k += FIX.alt[id(l)] ?? 0;   // quick's re-frame loop bumps the line's alt when a shot inside it fails: the cutaways change person too
  let pool = [l.speaker, ...cast.filter(c => c !== l.speaker)].filter(c => !LIE[c]); if (wide && pool.length > 1) pool = pool.filter(c => c !== l.speaker);   // a wide insert already shows the speaker: cut to someone else
  return pool.length ? pool[k % pool.length] : l.speaker; };   // after a gag: the speaker, then the others in turn (not a lying body)                                                                                     // a gag insert held over the next lines ("keep": "L09"): those lines get no shot of their own
lines.forEach((l, i) => {
  const n0 = shots.length; if (i > keepTo) camLine(l, i); else if (SQUINT && hints[l.id]?.insert) camLine(l, i);
  const ins = gagInserts.filter(x => x.line === l.id).sort((a, b) => a.off - b.off); let lastOff = -9;
  for (const gi of ins) {
    if (!i && gi.off < 0.6) { gi.off = 0.6; gi.t = 'b:' + id(l) + '+0.6'; }                              // frame 1 stays a readable face (shot lint); the gag cuts in at 0.6 s
    if (gi.off < 0.6 && shots.length > n0 && lastOff < -1) { shots.length = n0; }                    // the gag starts with the line: the insert IS the line's shot
    if (gi.off - lastOff < 0.7) continue; lastOff = gi.off;
    const t = gi.off < 0.6 ? `'b:${id(l)}'` : typeof gi.t === 'string' ? `'${gi.t}'` : gi.t;
    let frame = gi.frame; const pm = frame.match(/^prop\((\[[^\]]+\]), ([\d.]+)/);
    if (pm && lastIns && shots.at(-1)?.includes('// gag:')) { const p = JSON.parse(pm[1]), w = +pm[2], q = lastIns;          // two inserts in a row that would look the same: a full size step and 35 degrees round
      if (Math.hypot(p[0] - q.p[0], p[1] - q.p[1], p[2] - q.p[2]) < 0.45 && Math.max(w, q.w) / Math.min(w, q.w) < 1.5 && !/az:/.test(frame)) frame = `prop(${pm[1]}, ${+(w * (w > 0.7 ? 0.55 : 1.8)).toFixed(2)}, { az: ${q.az >= 0 ? -35 : 35} })`; }
    { const m2 = frame.match(/^prop\((\[[^\]]+\]), ([\d.]+)(?:, \{ az: (-?[\d.]+) \})?/); lastIns = m2 ? { p: JSON.parse(m2[1]), w: +m2[2], az: +(m2[3] ?? 0) } : null; }
    shots.push(`  shot(${t}, ${frame}, { fill: false }),   // gag: ${gi.what}`); lastSubject = null;
    // back to the speaker when the line goes on well past the gag (needs the timeline of an earlier pass: quick's re-frame loop has it)
    const kg = GAGS.find(g => g.line === l.id && g.keep && gagInserts.find(x => x === gi) && `${g.do} ${g.prop ?? g.who}` === gi.what); if (kg) { keepTo = Math.max(keepTo, lines.findIndex(x => x.id === kg.keep)); continue; }
    if (WHEN && cast.includes(l.speaker) && gi.dur > 3.2) { try { const ti = !i && gi.off < 0.6 ? 0 : WHEN(gi.t), mid = ti + 2, re = ti + gi.dur - 0.9;      // a long gag (a balloon growing for 5 s): insert, a reaction, the insert again for its payoff
      if (re - mid > 1.2) { const who = backWho(l, backN++, (lastIns?.w ?? 0) >= 1); shots.push(`  shot(${+mid.toFixed(2)}, ${ON(who, 'mcu')}),   // reaction during a long gag`);
        const m3 = frame.match(/^prop\((\[[^\]]+\]), ([\d.]+)/); shots.push(`  shot(${+re.toFixed(2)}, ${m3 ? `prop(${m3[1]}, ${+(+m3[2] * 0.75).toFixed(2)}, { az: ${(lastIns?.az ?? 0) >= 0 ? -30 : 30} })` : frame}, { fill: false }),   // gag payoff: ${gi.what}`); } } catch {} }
    if (WHEN && cast.includes(l.speaker)) { try { const ti = !i && gi.off < 0.6 ? 0 : WHEN(gi.t), back = ti + Math.max(1.3, gi.dur + 0.4), nx = ins.indexOf(gi) + 1, next = nx < ins.length ? WHEN(ins[nx].t) : WHEN(`e:${id(l)}`);
      if (back < next - 0.6) { const who = backWho(l, backN++, (lastIns?.w ?? 0) >= 1); shots.push(`  shot(${+back.toFixed(2)}, ${ON(who, 'mcu')}),   // back from the gag`); lastSubject = who;
        for (let tb = back + 2.4; tb < next - 1.4; tb += 2.4) { const w2 = backWho(l, backN++); shots.push(`  shot(${+tb.toFixed(2)}, ${ON(w2, w2 === who ? 'cu' : 'mcu')}),   // reaction in a long gag line`); } } } catch {} }   // a long line (a silent stretch full of gags) keeps cutting: something new every 2-3 s
  }
});


// ---- effects: at least three
const fx = [];
lines.forEach((l, i) => { const h = hints[l.id] ?? {}, f = feel(l), stress = stressWord(l), at = stress ? `w:${id(l)}:${stress}` : `b:${id(l)}+0.2`, a = addressee[i];
  if (!cast.includes(l.speaker)) return;
  if (h.fx) { const [k, text] = String(h.fx).split(':'); fx.push({ at, do: k, on: l.speaker, ...(text ? { text } : {}) }); return; }
  if (f.mood === 'furious') fx.push({ at, do: 'speed', on: l.speaker });
  else if (f.mood === 'shock') fx.push({ at, do: 'pop', text: '!', on: l.speaker });
  else if (/\?\s*$/.test(l.caption ?? '') && a && cast.includes(a)) fx.push({ at: `e:${id(l)}-0.1`, do: 'pop', text: '?', on: a });
});
const spaced = []; for (const e of fx) if (!spaced.length || spaced.at(-1).at.split(':')[1] !== e.at.split(':')[1]) spaced.push(e);
while (spaced.length < 3) { const l = lines[Math.min(lines.length - 1, Math.round((spaced.length + 1) * lines.length / 4))], who = cast.includes(l.speaker) ? l.speaker : cast[0]; spaced.push({ at: `b:${id(l)}+0.25`, do: spaced.length % 2 ? 'sweat' : 'pop', ...(spaced.length % 2 ? {} : { text: '!' }), on: who }); }
const vEnd = WHEN ? WHEN(`e:${id(lines.at(-1))}`) : Infinity;
for (const e of gagFx) { let te = Infinity; try { te = WHEN ? WHEN(e.at) : 0; } catch {} if (te < vEnd - 0.1) spaced.push(e); else console.warn(`autostage: gag effect "${e.do}" at ${e.at} is past the end of the video: left out (start that gag earlier)`); }
if (WHEN) for (const g of GAGS) { try { const t0 = typeof g.at === 'string' && !/^[+-]/.test(g.at) ? WHEN(g.at) : WHEN(`b:${(g.line ?? lines[0].id).toLowerCase()}`) + (+g.at || 0); if (g.line && t0 > vEnd - 0.2) console.warn(`autostage: gag "${g.do} ${g.prop ?? g.who}" starts at ${t0.toFixed(2)} s, after the video ends (${vEnd.toFixed(2)} s)`); } catch {} }
const big = lines.findIndex(l => feel(l).mood === 'furious'); if (big >= 0 && spaced.length < 6) spaced.push({ at: `b:${id(lines[big])}+0.05`, do: 'impact', on: addressee[big] && cast.includes(addressee[big]) ? addressee[big] : lines[big].speaker });

// ---- write
function js(v) { return JSON.stringify(v).replace(/"([a-zA-Z_][a-zA-Z0-9_]*)":/g, '$1: ').replace(/,/g, ', ').replace(/"/g, "'"); }
const outSister = () => `// ${ep} — "${script.title ?? ep}"  (AUTOSTAGED by tools/autostage.mjs on ${new Date().toISOString().slice(0, 10)}: a first draft to judge and then edit by hand)
// Regenerate: node tools/autostage.mjs ${ep} --force   (steer it from script.json "stage" instead of editing, while you still want to regenerate)
// Once you edit this file by hand, delete the AUTOSTAGED word above so nothing overwrites it.
import { POSES } from '../../web/src/engine/tracks.js';
import { edit, shot, on, both, ots${GAGS.length ? ', prop' : ''} } from '../../web/src/engine/grammar.js';
${GAGS.length ? "import { makeGags } from '../../web/src/engine/gags.js';\n" : ''}
export const characters = ${js(Object.fromEntries(cast.map(n => [n, CAST[n]])))};
${libProps.length ? `export const props = ${js(libProps)};\n` : ''}
const B = (id, o) => ({ id, ...o });
export const beats = [
${beats.join('\n')}
];

export const fx = [
${spaced.map(e => '  ' + js(e) + ',').join('\n')}
];

// the room's coffee table, cake, blanket lump and toy blocks stand where the cast stands: off unless script.json stage.keep names them
const CLUTTER = ${js(['TableTop', 'TableLeg0', 'TableLeg1', 'TableLeg2', 'TableLeg3', 'Cake', 'BlanketLump', 'ToyBlock0', 'ToyBlock1', 'ToyBlock2', 'ToyBlockTop'].filter(n => !(stage.keep ?? []).includes(n)))};
${GAGS.length ? `
// props and gags from script.json stage.gags (web/src/engine/gags.js)
const G = makeGags([
${gagsJs}
]);
export const setup = G.setup, afterActing = G.afterActing;
` : ''}export function base(s${GAGS.length ? ', c' : ''}) { for (const n of CLUTTER) { const o = s.obj(n); if (o) o.visible = false; }${GAGS.length ? ' G.base(s, c);' : ''} }

export const scene = {
  tracks: {
${Object.entries(tracks).map(([n, k]) => `    ${n}: [\n${k.map(x => '      ' + x + ',').join('\n')}\n    ],`).join('\n')}
  },
  camera: edit('room', [
${shots.join('\n')}
  ], { react: ${js(cast)}${Object.keys(gagAvoid).length ? `, avoid: ${js(gagAvoid)}` : ''} }),
};
`;
// the Squint version: same beats, tracks, camera and effects; room, cast, faces and gestures come from web/src/squint-auto.js
const sqLines = lines.map((l, i) => { const h = hints[l.id] ?? {}, f = feel(l), p = h.pose ? h.pose === 'point' : !SQUINT ? false : poseFor(l, f) === 'POSES.point' || (l.speaker === 'squint' && /!/.test(l.caption ?? '') && /\b(him|her|you|he|she|it|them|monster|bed|there)\b/i.test(l.caption ?? ''));
  return { id: id(l), who: l.speaker, to: addressee[i] ?? null, mood: f.mood, ...(p ? { point: true } : {}), ...(h.hold ? { hold: h.hold } : {}) }; });
const outSquint = () => `// ${ep} — "${script.title ?? ep}"  (AUTOSTAGED by tools/autostage.mjs on ${new Date().toISOString().slice(0, 10)}: a first draft to judge and then edit by hand)
// Inspector Squint, ${ROOM}: the room, the clay look, faces, pointing and held props are web/src/squint-auto.js; the camera is the edit() grammar.
// Regenerate: node tools/autostage.mjs ${ep} --force   (steer it from script.json "stage" instead of editing, while you still want to regenerate)
// Once you edit this file by hand, delete the AUTOSTAGED word above so nothing overwrites it. Evidence and gags go into setup / afterActing below.
import { edit, shot, on, both, ots, prop } from '../../web/src/engine/grammar.js';
import { squintCast, roomOf, squintLook, autoSquint } from '../../web/src/squint-auto.js';
${GAGS.length ? "import { makeGags } from '../../web/src/engine/gags.js';\nimport { clayify } from '../../web/src/engine/clay.js';\nimport { grab } from '../../web/src/squint-family.js';\n" : ''}
const DRAFT = new URLSearchParams(globalThis.location?.search ?? '').has('draft');
squintLook();
const ROOM = roomOf('${ROOM}', { moss: ${pets.includes('moss')} });
export const characters = squintCast(${js(cast)}), props = ${libProps.length ? `[...ROOM.props, ...${js(libProps)}]` : 'ROOM.props'}, set = ROOM.set, acting = { life: 0.8, gaze: 1, spring: 1 };
const STILL = { torso: [0, 0, 0], armL: [0, 16, 0], armR: [0, 16, 0], elbowL: 20, elbowR: 20 };

const B = (id, o) => ({ id, ...o });
export const beats = [
${beats.join('\n')}
];

export const fx = [
${spaced.map(e => '  ' + js(e) + ',').join('\n')}
];

const A = autoSquint({ room: '${ROOM}', draft: DRAFT, pets: ${js(Object.fromEntries(pets.map(n => [n, [...marks[n].slice(0, 2), stage.petFace?.[n] ?? 0, ...(stage.petY?.[n] ? [stage.petY[n]] : [])]])))}, lines: [
${sqLines.map(l => '  ' + js(l) + ',').join('\n')}
] });
${GAGS.length ? `// props and gags from script.json stage.gags (web/src/engine/gags.js)
const G = makeGags([
${gagsJs}
], { clay: o => clayify(o), grab });
export const setup = s => { A.setup(s); G.setup(s); }, base = (s, c) => { A.base(s, c); G.base(s, c); }, afterActing = (s, t) => { A.afterActing(s, t); G.afterActing(s, t); }, beforeRender = A.beforeRender;` : 'export const setup = A.setup, base = A.base, afterActing = A.afterActing, beforeRender = A.beforeRender;'}

export const scene = {
  tracks: {
${Object.entries(tracks).map(([n, k]) => `    ${n}: [\n${k.map(x => '      ' + x + ',').join('\n')}\n    ],`).join('\n')}
  },
  camera: edit('${ROOM}', [
${shots.join('\n')}
  ], { react: ${js(cast)}, bounds: ${js(RM?.bounds ?? null)}, avoid: ${js({ ...(RM?.avoid ?? {}), ...gagAvoid })}, maxHold: 1.6 }),
};
`;
const out = SQUINT ? outSquint() : outSister();
if (print) { process.stdout.write(out); process.exit(0); }
const file = `${dir}/shots.js`;
if (fs.existsSync(file) && !force && !/AUTOSTAGED/.test(fs.readFileSync(file, 'utf8').split('\n')[0])) { console.error(`${file} was written by hand: not overwritten (--force writes it anyway and keeps the old one as shots.prev.js)`); process.exit(3); }
if (fs.existsSync(file) && force) fs.copyFileSync(file, `${dir}/shots.prev.js`);
fs.writeFileSync(file, out);
console.log(`${fixed.length ? 'fixed ' + fixed.join(', ') + '; ' : ''}wrote ${file}: ${cast.length} characters, ${lines.length} beats, ${shots.length} shots, ${spaced.length} effects${Object.values(enters).some(e => e > 0) ? ', entrance: ' + cast.filter(n => enters[n] > 0).map(n => `${n} on ${lines[enters[n]].id}`).join(', ') : ''}`);
