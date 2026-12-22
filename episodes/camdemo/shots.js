// camdemo — camera grammar v2 on dec18 ("When your sister blames the DOG"): same script, voices, actors and set, only the camera is new.
// 0-31 s is authored; from "genius" on nothing is written, so everything after it shows what the automatic cut-ins do on their own.
// Compare: node tools/shotlint.mjs dec18   and   node tools/shotlint.mjs camdemo.   How it works: web/src/engine/grammar.js, docs/upgrade/camera.md
import { edit, shot, on, both, ots, prop } from '../../web/src/engine/grammar.js';
import * as dec18 from '../dec18/shots.js';
export * from '../dec18/shots.js';

const TIN = [-0.02, 0.1, -0.86];
const pepper = (size, o) => on('pepper', size, { w: 0.2, fwd: 0.2, up: -0.12, ...o });          // he lies in his bed: aim at the muzzle, not at the track point
export const scene = { tracks: dec18.scene.tracks, camera: edit('room', [
  shot(0, on('bean', 'cu')),                                       // a shocked face is the first picture...
  shot('w:hook:moms', both(['dottie', TIN])),                      // ...and this is what he saw
  shot('b:shh', on('dottie', 'cu')),
  shot('w:shh:dog', pepper('mcu')),
  shot('b:plant', both(['dottie', [0.24, 0.17, -0.85]]), { to: pepper('cu'), when: 'b:plant+0.6', dur: 0.8 }),       // one real move: from the culprit to the scapegoat
  shot('b:mom', on('mom', 'ms')),
  shot('w:mom:candy', on('dottie', 'cu')),
  shot('w:point:pepper', both(['dottie', 'mom'])),
  shot('b:wake', pepper('cu')),
  shot('b:bad', on('mom', 'cu'), { punch: 'w:bad:bad' }),
  shot('b:sad', pepper('cu', { h: 0.02 }), { move: 'push' }),
  shot('b:didnt', on('bean', 'cu')),
  shot('b:lie', ots('mom', 'dottie')),
  shot('w:lie:lie', on('dottie', 'cu')),
  shot('b:good', on('dottie', 'mcu')),
  shot('w:good:boy', pepper('mcu')),
  shot('b:star', on('mom', 'mcu')),
  shot('w:star:wrapper', prop({ hand: 'mom' }, 0.15, { pitch: 8, y: 0.1 })),
  shot('w:star:star', on('dottie', 'cu')),
], { avoid: { tree: [-0.92, 0.08, 0, 1.5, -2.4, -1.48], table: [0.73, 1.68, 0, 0.42, 0, 0.6] } }) };
