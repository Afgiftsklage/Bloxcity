// What the picture says about the sound: where each moment takes place, and which feet, turns and arm moves the character tracks contain.
// Reads episodes/<ep>/shots.js (the same pure modules retime.mjs uses) + timeline.json. Returns { places, events, walks, narrated }.
import path from 'node:path';
import { KINDS } from './ambience.mjs';
import { rng } from './dsp.mjs';
const kindOf = (model, light, place) => { const m = String(model ?? ''), night = /night/i.test(light ?? ''); let k = /bathroom/.test(m) ? 'bath' : /hallway/.test(m) ? 'hall' : /kitchen/.test(m) ? 'kitchen' : /frontyard/.test(m) ? 'yardNight' : /town|street/.test(m) ? (night ? 'townNight' : 'street') : night || !m || /room\.glb/.test(m) && !/set_/.test(m) ? 'roomNight' : 'room';
  if (k === 'street' && /park|pond|garden|grass|meadow/i.test(place ?? '')) k = 'park'; return k; };

export async function sceneSound(ep, dir, tl, script) {
  const mod = await import(path.resolve(dir, 'shots.js')), cfg = script.sound ?? {}, defs = Object.fromEntries((mod.beats ?? []).map(b => [b.id, b]));
  const amb = typeof cfg.ambience === 'string' || cfg.ambience === false ? { default: cfg.ambience || 'none' } : cfg.ambience ?? {};
  const kindAt = (beat, place) => { const o = amb.beats?.[beat] ?? amb.places?.[place] ?? defs[beat]?.amb ?? amb.default; if (o) { if (!KINDS[o]) throw new Error(`script.sound.ambience: unknown kind "${o}" (use ${Object.keys(KINDS).join(', ')})`); return o; }
    const name = defs[beat]?.loc ?? mod.defaultLoc, loc = mod.locations?.[name]; return kindOf(loc?.model ?? mod.set?.model, loc?.light ?? (mod.set?.lighting === 'day' ? 'day' : loc || mod.set ? '' : 'night'), place); };
  // merge neighbouring shots of the same place kind
  const places = []; for (const s of tl.shots) { const k = kindAt(s.beat, s.place), p = places.at(-1); if (p && p.kind === k) p.end = s.end; else places.push({ kind: k, start: s.start, end: s.end }); }
  if (places.length) { places[0].start = 0; places.at(-1).end = tl.duration; } const placeAt = t => places.find(p => t < p.end) ?? places.at(-1);
  // a storyteller over many places stays dry; people talking in a room share the room's reverb
  const talk = {}; for (const v of tl.voices) talk[v.speaker] = (talk[v.speaker] ?? 0) + v.dur; const tot = Object.values(talk).reduce((a, b) => a + b, 0), narrated = cfg.narrator ?? (tot && Math.max(...Object.values(talk)) > 0.7 * tot ? Object.keys(talk).sort((a, b) => talk[b] - talk[a])[0] : null);

  const events = [], walks = [];
  if (mod.scene?.tracks && cfg.foley !== false) {
    const W = '../../web/src/engine/', { makeWhen } = await import(W + 'when.js'), { compileTracks } = await import(W + 'tracks.js'), { compileCamera, project } = await import(W + 'cam.js');
    const when = makeWhen(tl), tr = compileTracks(mod.scene.tracks, when, { ...mod.characters, ...(mod.trackOnly ?? {}) }), cam = mod.scene.camera ? compileCamera(mod.scene.camera, when, tr, { duration: tl.duration }) : null;
    const legacyUntil = Math.max(0, ...tl.shots.filter(s => s.legacy).map(s => s.end)), R = rng(`foley ${ep}`), feet = tl.cues.filter(c => /^(step|paw|splash)$/.test(c.sfx || c.name)).map(c => c.t);
    const seen = (p, y, t) => { if (!cam) return { on: true, d: 2, pan: 0 }; const fr = cam.at(t), q = project(fr, [p.x, p.y + y, p.z]), d = Math.hypot(p.x - fr.pos[0], p.z - fr.pos[2]); return { on: !!q && Math.abs(q[0]) < 1.15 && Math.abs(q[1]) < 1.4, d, pan: q ? Math.max(-0.6, Math.min(0.6, q[0] * 0.45)) : 0 }; };
    for (const name of tr.names) {
      const paws = !mod.characters?.[name], scale = (mod.characters?.[name] ?? mod.trackOnly?.[name])?.scale ?? 1, weight = Math.min(1, Math.max(0, (scale - 0.9) / 0.8)), H = 1 / 120; let last = null, foot = 0, w = null;
      const close = () => { if (w) { walks.push(w); w = null; } };
      for (let t = legacyUntil; t < tl.duration; t += H) {
        const fl = tr.floor(name, t); if (!fl.walk) { last = null; close(); continue; }
        const len = paws ? 0.16 : fl.walk.k.g.step * scale, n = Math.floor(fl.walk.d / len + 0.5), st = n !== last ? tr.state(name, t) : null;      // the foot lands when the leg is furthest forward (sin(phase) = 1)
        if (last === null) { last = n; foot = n; w = { name, start: t, end: t, steps: 0, on: 0, id: fl.walk.k }; }
        if (w.id !== fl.walk.k) { close(); w = { name, start: t, end: t, steps: 0, on: 0, id: fl.walk.k }; }
        w.end = t; if (n === last) continue; last = n; if (st.hide) continue;
        const s = seen(fl, 0.1, t), body = seen(fl, 0.4, t), kind = placeAt(t).kind; if (!s.on && !body.on && s.d > 4) continue; if (s.d > 14) continue;
        if (body.on) w.on++;
        const kp = typeof fl.walk.k.pose === 'function' ? fl.walk.k.pose({ t: 0, T: t, k: fl.walk.k }) : fl.walk.k.pose;
        if (!paws && ((kp?.legL ?? 0) > 55 && (kp?.legR ?? 0) > 55)) { w.riding = true; continue; }                                              // sitting while moving = riding something
        const speed = fl.walk.vnom, near = -6 * Math.log2(Math.max(1, s.d / 2.2)) * 0.8, L = (paws ? -33 : fl.walk.k.g.name === 'tiptoe' ? -34 : fl.walk.k.g.name === 'stomp' ? -24 : speed > 1.4 ? -25.5 : -28.5) + 4 * weight + near - (s.on || body.on ? 0 : 4);
        w.steps++; if (feet.some(f => Math.abs(f - t) < 0.22)) continue;                                                                                  // the author already placed a step here
        events.push({ t: +t.toFixed(3), name: paws ? 'paw' : 'step', surface: paws ? 'paw' : KINDS[kind].surface, weight, loud: L + R.n() * 1.3, pan: s.pan, auto: name });
      }
      close();
      // turns on the spot (two light shuffles) and big arm or body moves (cloth)
      if (paws) continue; const raw = mod.scene.tracks[name]; let prevT = -9;
      for (let i = 1; i < raw.length; i++) { const t = when(raw[i].poseAt ?? raw[i].t); if (raw[i].snap || t < legacyUntil + 0.1 || t > tl.duration - 0.3 || t - prevT < 0.4) continue; const a = tr.state(name, Math.max(0, t - 0.03)), b = tr.state(name, t + Math.min(0.5, raw[i].blend ?? 0.45)); if (a.hide || b.hide || a.walking > 0.3 || b.walking > 0.3) continue;
        const dA = k => Math.max(...[0, 1].map(q => Math.abs((a.pose[k]?.[q] ?? 0) - (b.pose[k]?.[q] ?? 0)))), move = Math.max(dA('armL'), dA('armR'), 1.6 * dA('torso'), Math.abs((a.pose.lift ?? 0) - (b.pose.lift ?? 0)) * 250), turn = Math.abs(((b.face - a.face) % 360 + 540) % 360 - 180);
        const p = tr.floor(name, t), s = seen(p, 0.5 * scale, t + 0.1); if (!s.on || s.d > 7) continue; const near = -5 * Math.log2(Math.max(1, s.d / 2));
        if (move > 45) { events.push({ t: +(t + 0.03).toFixed(3), name: 'cloth', dur: 0.14 + Math.min(0.2, (raw[i].blend ?? 0.45) * 0.4), loud: -35 + Math.min(5, (move - 45) / 18) + near, pan: s.pan, auto: name }); prevT = t; }
        if (turn > 60) for (const [k, at] of [[0, 0.1], [1, 0.3]]) events.push({ t: +(t + at).toFixed(3), name: 'step', surface: KINDS[placeAt(t).kind].surface, weight, loud: -33 - k * 2 + 4 * weight + near, pan: s.pan, auto: name });
      }
    }
    for (const w of walks) { delete w.id; w.start = +w.start.toFixed(2); w.end = +w.end.toFixed(2); w.on = w.on > 1; if (w.riding && w.on) events.push({ t: w.start, name: 'roll', dur: w.end - w.start + 0.3, loud: -27, pan: 0, auto: w.name }); }
  }
  events.sort((a, b) => a.t - b.t);
  return { places, events, walks, narrated };
}
