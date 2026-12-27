// Cast framing: the faults a cold viewer sees first, measured on the REAL outline of each face (any cast: the blocky sister family, Inspector Squint's lens
// on a stick, the clay family with big hair).  Used by tools/check-scene.mjs; can also re-judge a saved scene.json without opening the page:
//   node tools/lib/cast-framing.mjs squint_p2
//   NECK      a body stands in the picture with its head cut off by the frame (the top or a side): the torso is inside, most of the face is outside.
//             FAIL when the headless one is talking or is the shot's subject, or nobody else's face can be read; WARN when it is only a passer-by.
//             The torso must be seen by the camera (not behind a bed or a dog).  Legs-only shots (torso outside too) are not flagged: that is a chosen low angle, not a decapitation.
//   TINY      the shot's subject has a face smaller than 5 % of the picture's height for 1 s or more (WARN; FAIL under 3 % while the subject talks)
//   HIDDEN    the one who talks is the shot's subject and in the picture, but the face is covered or turned away for 0.6 s or more (FAIL; 0.4 s = WARN)
// Every run is measured inside one cut (a new camera angle starts a new run).
import fs from 'node:fs';

export const LIMITS = { neckFace: 0.35, neckRun: 0.4, neckBody: 0.10, tiny: 0.05, tinyHard: 0.03, tinyRun: 1.0, hidRun: 0.6, hidWarn: 0.4 };

// share of the face box that lies inside the picture (0..1)
export const inside = fr => { if (!fr) return 0; const w = fr[2] - fr[0], h = fr[3] - fr[1]; if (w <= 0 || h <= 0) return 0; return Math.max(0, Math.min(1, fr[2]) - Math.max(0, fr[0])) * Math.max(0, Math.min(1, fr[3]) - Math.max(0, fr[1])) / (w * h); };
const inPic = p => p && p[0] > 0.02 && p[0] < 0.98 && p[1] > 0.02 && p[1] < 0.98;

export function castFlags({ frames: F, subjects: SUB = {}, props: PROP = {}, cuts = {}, lines = [], fps = 30, L = LIMITS }) {
  const out = [], add = (level, kind, f, text) => out.push({ level, kind, f, t: +(f / fps).toFixed(2), text }), list = Object.keys(F).map(Number).sort((a, z) => a - z);
  const talk = f => lines.find(l => f >= l.a && f <= l.z)?.who, readable = q => q && q.on >= 0.5 && q.face > 0.15 && q.open >= 0.4, names = [...new Set(list.flatMap(f => Object.keys(F[f])))];
  // runs of frames where test(f) holds for one name, cut at every camera cut; each run is handed to judge(name, a, b, framesInRun)
  const runs = (test, judge) => { for (const n of names) { let a = null, fs2 = []; const close = () => { if (a != null) judge(n, a, fs2.at(-1), fs2); a = null; fs2 = []; };
    for (const f of list) { if (a != null && cuts[f] !== cuts[fs2.at(-1)]) close(); if (test(n, f)) { if (a == null) a = f; fs2.push(f); } else close(); } close(); } };
  const span = fs2 => (fs2.at(-1) - fs2[0]) / fps + (fs2.length > 1 ? (fs2[1] - fs2[0]) / fps : 0.2);
  // NECK
  runs((n, f) => { const q = F[f][n]; return !!(q && inPic(q.tp) && q.tv !== 0 && q.fr && inside(q.fr) < L.neckFace && (q.fr[1] < 0 || q.fr[0] < 0 || q.fr[2] > 1)); },
  (n, a, b, fs2) => { const d = span(fs2); if (d < L.neckRun) return; const q = F[fs2[Math.floor(fs2.length / 2)]][n], body = q.ft ? Math.min(1, q.ft[1]) - q.tp[1] : 1 - q.tp[1]; if (body < L.neckBody) return;
    const speaks = fs2.some(f => talk(f) === n), subj = fs2.some(f => SUB[f]?.includes(n)), alone = fs2.every(f => !PROP[f] && !Object.entries(F[f]).some(([m, r]) => m !== n && readable(r)));      // in a cut-in on a prop or an animal a headless passer-by is only a WARN
    const where = q.fr[1] < 0 && inside(q.fr) < L.neckFace ? 'the top of the frame' : 'the frame edge';
    add(speaks || subj || alone ? 'FAIL' : 'WARN', 'NECK', a, `${(a / fps).toFixed(1)}-${(b / fps + 0.2).toFixed(1)} s: ${n}'s head is cut off by ${where} (only ${Math.round(inside(q.fr) * 100)} % of the face in the picture) while the body stands in it${speaks ? `, and ${n} is talking` : subj ? `, and ${n} is the shot's subject` : alone ? ', and no other face can be read' : ''}: tilt or raise the camera, or frame tighter on the subject so the body leaves too`); });
  // TINY
  runs((n, f) => { const q = F[f][n]; return SUB[f]?.length === 1 && SUB[f][0] === n && q?.fr && inside(q.fr) > 0.5 && q.fr[3] - q.fr[1] < L.tiny; },
  (n, a, b, fs2) => { const d = span(fs2); if (d < L.tinyRun) return; const hs = fs2.map(f => F[f][n].fr[3] - F[f][n].fr[1]), h = hs.reduce((s, v) => s + v, 0) / hs.length, speaks = fs2.some(f => talk(f) === n);
    add(h < L.tinyHard && speaks ? 'FAIL' : 'WARN', 'TINY', a, `${(a / fps).toFixed(1)}-${(b / fps + 0.2).toFixed(1)} s: ${n} is the subject but the face is only ${(h * 100).toFixed(1)} % of the picture's height${speaks ? ` while ${n} talks` : ''}: move the camera closer or use a longer lens`); });
  // HIDDEN
  runs((n, f) => { const q = F[f][n]; return talk(f) === n && SUB[f]?.includes(n) && q?.on >= 0.5 && !readable(q); },
  (n, a, b, fs2) => { const d = span(fs2); if (d < L.hidWarn) return; const q = F[fs2[Math.floor(fs2.length / 2)]][n], why = q.face <= 0.15 ? 'turned away' : `${Math.round((1 - q.open) * 100)} % covered`;
    add(d >= L.hidRun ? 'FAIL' : 'WARN', 'HIDDEN', a, `${(a / fps).toFixed(1)}-${(b / fps + 0.2).toFixed(1)} s: ${n} talks and is the shot's subject, but the face is ${why}: move the camera so nothing stands between the lens and the face`); });
  return out.sort((x, z) => x.f - z.f);
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop()) && process.argv[2]) {
  const ep = process.argv[2], j = JSON.parse(fs.readFileSync(`episodes/${ep}/scene.json`)); if (!j.cast) { console.error('scene.json has no cast data: run tools/check-scene.mjs again'); process.exit(2); }
  const flags = castFlags({ frames: j.frames, ...j.cast }); for (const x of flags) console.log(`${x.level} ${x.kind.padEnd(8)} ${String(x.t).padStart(6)} s  f${x.f}  ${x.text}`);
  console.log(`CAST FRAMING: ${flags.filter(x => x.level === 'FAIL').length} fail, ${flags.filter(x => x.level === 'WARN').length} warn`);
}
