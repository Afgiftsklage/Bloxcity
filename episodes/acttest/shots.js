// acttest: a voice-free demo of the acting layer (docs/upgrade/acting.md). Every named gesture, a walk, a run and a turn on the spot.
//   node tools/retime.mjs acttest && node tools/stills.mjs acttest /tmp/acttest 20,60,100
import * as cam from '../../web/src/engine/cam.js';
export const characters = { bean: { scale: 1.0, skin: '#F7C59A', bend: true }, dottie: { scale: 1.12, skin: '#F2B890', bend: true }, mom: { scale: 1.65, skin: '#EDB48C', bend: true } };
export const beats = [{ id: 'gest', dur: 10 }, { id: 'walk', dur: 5 }];
const list = names => names.map((name, i) => ({ t: 0.4 + i * 1.9, do: name }));
export const scene = {
  tracks: {
    bean: [{ t: 0, at: [-0.42, 0.3], face: 6, expr: { mood: 'happy' } }, ...list(['gasp', 'flinch', 'doubletake', 'jump', 'laugh']),
      { t: 11.6, at: [0.75, 0.4], leave: 10.1, face: 90, speed: 0.9 }, { t: 12.4, face: -90, turn: 0.6 }, { t: 13.9, at: [-0.65, 0.4], gait: 'run', leave: 12.9, speed: 1.6, face: 10 }],
    dottie: [{ t: 0, at: [0.1, 0.45], face: 0, expr: { mood: 'smug' } }, ...list(['shrug', 'no', 'facepalm', 'stomp', 'scoff']), { t: 10.4, look: 'bean', at: [0.05, -0.35], leave: 9.6, face: 0 }],
    mom: [{ t: 0, at: [0.68, -0.35], face: -12, expr: { mood: 'suspicious' } }, ...list(['nod', 'sigh', 'peek', 'beckon', 'gasp']), { t: 10.2, look: 'bean' }],
  },
  camera: [cam.seg('room', 0, 'end', cam.take(cam.F([0.15, 1.05, 2.25], [0.15, 0.72, 0.1], { fov: 70, focus: 'dottie' }), []))],
};
export function base(s) { for (const n of ['Cake', 'CakePlate', 'CakeStandFoot', 'Crumbs']) { const o = s.obj(n); if (o) o.visible = false; } }
