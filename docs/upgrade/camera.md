# Camera and editing: grammar v2, shot lint, taste book

Why: measured on the finished MP4s (22 Dec 2026), the best Short (secret chocolate, dec02) spends 6 % of its time with the camera travelling and never goes
longer than 2.7 s without a new readable picture. The one-scene Shorts since 10 Dec travel 22-33 % of the time, hold one picture for up to 3.7-7.5 s, and in dec18
Mom's entrance line "Who opened my" plays over a pan across an empty bed. The continuous STAGING (everyone acts on their own track) is good and stays.
What changes is the coverage: cut between angles inside the scene, and move the camera only when the move itself shows something.

## 1. How a new episode gets it
In `shots.js`, build the camera with `edit()`. That call is the version switch: an episode with a list of `cam.seg(...)` takes, or with per-beat `shots`, renders exactly as before.
```js
import { edit, shot, on, both, ots, prop } from '../../web/src/engine/grammar.js';
export const scene = { tracks: {...}, camera: edit('room', [
  shot(0,                 on('bean', 'cu')),                              // a readable face (or the object) is the first picture
  shot('w:hook:moms',     both(['dottie', [-0.02, 0.1, -0.86]])),         // names and points, fitted into 9:16
  shot('w:shh:dog',       on('pepper', 'mcu', { w: 0.2, fwd: 0.2, up: -0.12 })),   // an animal: head width + where the muzzle is
  shot('b:bad',           on('mom', 'cu'), { punch: 'w:bad:bad' }),       // lens punch on a word
  shot('b:lie',           ots('mom', 'dottie')),                          // over Mom's shoulder: two depth layers for free
  shot('w:star:wrapper',  prop({ hand: 'mom' }, 0.15, { pitch: 8 })),     // INSERT: what she holds, 15 cm wide
  shot('b:plant', both(['dottie', DOG]), { to: on('pepper', 'cu'), when: 'b:plant+0.5' }),   // one real move
], { avoid: { tree: [-0.92, 0.08, 0, 1.5, -2.4, -1.48] } }) };
```
A shot lasts until the next one. Times are the usual `when` strings. Working example: `episodes/camdemo` (dec18's story, voices and acting, new camera).

| Framing | What it does |
|---|---|
| `on(who, size)` | size = face width / frame width: `ecu` 72 %, `cu` 52 %, `mcu` 36 %, `ms` 24 %, `ws` 14 %, or a number |
| `both([a, b, ...])` | the closest framing that holds all of them above the captions |
| `ots(over, who)` | over a shoulder; steps sideways until the near body clears the far face |
| `prop(point, width)` | insert. Point = `[x,y,z]`, `{ on, fwd, side, up }` or `{ hand: 'mom', left: true }`. The hand is estimated from the pose (up to about 10 cm off): look at one still and nudge with `x` / `y` |
| `free(pos, look)` | by hand |

Decided for you, once per shot, each can be overridden (`side`/`az`, `h`, `x`, `y`, `fov`, `focus`, `move`, `trace: false`, `fill: false`):
- **Lens and distance** per size (30-32 deg close-ups, 35-38 medium, 44 wide). No room to step back = the lens widens and the face keeps its size.
- **Real head position**: sitting, bending and leaning are included (the old `cam.near` aimed at a standing head), averaged over 0.35 s.
- **Angle**: three-quarter on the face; inside the room; not through furniture, bodies or raised arms (the actor's own too); same side of the conversation; at least
  30 degrees or a full size away from the last shot of the same face. A face that looks down is filmed from lower.
- **Eyes on one line, eye trace**: heads sit at the same height above the caption band, with looking room, at most 15 % of the frame width from where the eye was before the cut.
- **Move**: `creep`, a slow push that already runs on frame 1 and settles over about 4 s. Others: `push`, `pull`, `arc` (9 degrees), `hold`. No handheld wobble. `to` moves start quickly, stop softly and take
  as long as the turn needs (45 deg/s).
- **Focus** on the front of the face, not the middle of the head. `rack: { to, at }` pulls it.
- **Automatic cut-ins**: a shot longer than 3 s without a `to` is split on word starts (listener's reaction, then the speaker closer). `edit(..., { react: ['bean'] })` names who may react;
  `fill: false` on a shot or on the edit turns it off. Automatic shots are marked in the `retime` output. They are a safety net: write the important cuts yourself.

Animals on the floor: also pass `az` (world degrees, toward the muzzle), `h: 0.12`, `y: 0.06`, or half the frame is empty rug (`pepper()` in `episodes/camdemo/shots.js`).

Other sets: `bounds` = the room, `bounds: null` = outdoors; a shot in another place takes its own `{ place, bounds, avoid }`. The cozy room's fixed furniture is built in; for anything else
`node tools/shotlint.mjs <ep> --boxes` prints the set as an `avoid` list to copy from.

## 2. Checks, in this order
1. `npm run retime -- <ep>`: for an `edit()` episode prints every shot and FAILs on a weak opening frame, a face under the captions or cut off, a hidden actor, the same picture twice, nothing new for 3.5 s,
   the lens outside the set or in furniture. WARNs on people in the way, no insert, few close-ups, travelling over 12 %. Pure maths: it does not know props in the set.
2. `npm run shotlint -- <ep>` (about 20 s, no rendering, ANY episode old or new): the same questions against the real models, including "face hidden by <object>". FAIL = exit code 1.
3. `npm run contact -- <ep>` and look.
4. `npm run tastebook -- <final>.mp4 <best>.mp4 --sheets <dir>` on the finished cut.

The checks measure; they can't see taste. An opening on a full-frame object is fine although shotlint asks for a face. Shotlint knows character rigs only: a dog's close-up counts as "without a face".

## 3. Numbers to beat (dec02, from tastebook / shotlint)
New readable picture every 1.2-1.6 s, longest gap under 3 s, first cut before 2 s, close-ups 60 % or more, readable face 75 % or more of the time, travelling under 10 %, at least one insert.

## 4. Montage
`node tools/montage.mjs out.jpg --rows "old:dirA|new:dirB" --from 196 --to 250 --step 3 --w 180` puts two versions of a move under each other; `--labels "a|b"` captions tiles.

## 5. Replaces in QUALITY.md
"Cut only for a change of place or time" and "hand over with one eased camera move" (One-scene episodes) no longer hold for `edit()` episodes: inside a scene, a change of subject is a cut.
Keep: at most one whip per video, one move per shot, characters keep acting across the cut.
