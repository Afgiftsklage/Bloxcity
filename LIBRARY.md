# Set & prop library

Reusable sets, props and character variants for December and beyond, built in Blender from code so every asset can be rebuilt or changed in seconds. The catalogue with named parts is `web/public/models/lib/manifest.json`; thumbnails are in `web/public/models/lib/thumbs/`, rendered through the same Three.js stage and QUALITY settings the episodes use.

## What exists (wave 1, built 2026-12-01)

| Asset | File | First slot | Thumbnail |
|---|---|---|---|
| Standard hinged door (gate test) | `lib/door_std.glb` | all sets | `thumbs/gate.jpg` |
| Kitchen: fridge with candy jar on top, oven, table, door | `lib/set_kitchen.glb` | 12-03 B | `thumbs/kitchen*.jpg` |
| Toy grabber claw, candy jar | `lib/prop_grabber.glb`, `lib/prop_candyjar.glb` | 12-03 B | `thumbs/kitchen_grabber.jpg` |
| Bean in a monster costume | `lib/char_bean_monster.glb` | 12-05 B | `thumbs/wearables_bean.jpg` |
| Mom in a Santa suit (beard hides) | `lib/char_mom_santa.glb` | 12-05 B | `thumbs/wearables.jpg` |
| Presents with opening lids, Christmas tree | `lib/prop_presents.glb`, `lib/prop_tree.glb` | 12-06 A | `thumbs/presents.jpg` |
| Snowy night front yard, no world edge | `lib/set_frontyard.glb` | 12-06 B | `thumbs/frontyard*.jpg` |
| Kids' bedroom: bed, closet, door, toy chest | `lib/set_bedroom.glb` | 12-08 B | `thumbs/bedroom*.jpg` |
| Hallway: four doors, grandfather clock | `lib/set_hallway.glb` | 12-12 B | `thumbs/hallway*.jpg` |
| Gingerbread, original helper, toy soldier (v1 rig) | `lib/char_gingerbread.glb`, `lib/char_helper.glb`, `lib/char_toysoldier.glb` | 12-12 B, 12-16 B, 12-19 B | `thumbs/creatures.jpg` |
| Cat (own quadruped rig) | `lib/char_cat.glb` | any | `thumbs/creatures.jpg` |
| Shadow monster | `lib/char_shadow.glb` | 12-15 A | `thumbs/shadow_monster*.jpg` |
| The present with no name (monster gift box: teeth on both jaws, slit eyes under the lid, ribbon tongue, name tag) + the same box as a plain present | `lib/char_giftbox.glb`, `lib/prop_giftbox.glb`, driven by `web/src/giftbox.js` | 12-04 town | `thumbs/gift_*.jpg` |
| Gravity pack: the mayor's giant net on four striped poles (tips forward, two front knots, sign), iron boots with buckles, soup bowl + floating soup blob, pigeon feather, bowler hat, tether ring | `lib/prop_gravity_pack.glb` (parts listed at the top of `blender/library/gravity.py`) | 12-05 gravity town | `thumbs/gravity_*.jpg` |
| Phone, walkie-talkie, pause remote, mug | `lib/prop_pack.glb` | 12-13 A, 12-16 B, 12-17 B | `thumbs/props.jpg` |
| Waffles the puppy (quadruped like the cat; floppy ears, jaw, tongue, collar) | `lib/char_puppy.glb` | Secret Puppy season, 15 Dec on | `thumbs/puppy.jpg` |
| Bathroom: hollow clawfoot tub with water, flood sheet, toilet, sink, mirror | `lib/set_bathroom.glb` | Secret Puppy ep 4 | `thumbs/bathroom.jpg` |
| Living room: green sofa (hiding gap underneath), TV, Grandma's armchair, big window | `lib/set_livingroom.glb` | Secret Puppy eps 5, 17, 24, 28 | `thumbs/livingroom.jpg` |
| Inflatable yard Santa | `lib/prop_inflatable_santa.glb` | 12-17 A | `thumbs/inflatable_santa.jpg` |

`room.glb` and `street.glb` are untouched.

## The town ("In This Town" universe, built 2026-12-01)

A whole toy town in one set, in a new flat-colour look: Main Street, two cross streets, a square with a fountain, a town hall with a clock tower, five shops, about 45 houses, a park, and houses, forest and hills all the way round so no camera angle shows a world edge (also from 30 m up).

| Asset | File | Thumbnail |
|---|---|---|
| Town set | `lib/set_town.glb` | `thumbs/town_*.jpg` |
| 20 townspeople (shopkeeper, baker, postie, officer, mayor, grandma, grandpa, builder, florist, teen, jogger, boss, dad, mum, fishmonger, artist, 4 kids) | `lib/char_town_<id>.glb` | `thumbs/town_cast_a.jpg`, `town_cast_b.jpg` |
| Car, van, bus, bicycle, scooter, ice cream cart | `lib/prop_town_vehicles.glb` | `thumbs/town_vehicles.jpg` |
| Pigeon, dog, ball, sunglasses, balloons, shopping bag, newspaper, cone, ice cream, crate, trolley, suitcase, skateboard, kite, stall | `lib/prop_town_pack.glb` | `thumbs/town_props.jpg` |

```js
import { TOWN_SET, townDay, townDusk } from '../../web/src/lib-views.js';
import { TOWN_CAST } from '../../web/src/town-cast.js';
export const set = TOWN_SET;                                   // day lighting, camera far 260
export const characters = { pickle: TOWN_CAST.pickle, kid: TOWN_CAST.kid_cap, mum: TOWN_CAST.mum, officer: TOWN_CAST.officer };
// once after init: townDay(stage, THREE, { broken: true })    or townDusk(stage, THREE, { lampColor: '#ff5a4a' })
```

Every townsperson is the full v1 rig with the standard head, so `pose()`, `expr()`, the face decal and lip sync work on all of them: any of them can speak. Adults have real adult proportions instead of being scaled-up kids. The map, named parts and materials are in the manifest and at the top of `blender/library/town.py`. Pickle's shop is the hero: real interior, hinged door, and a window pane that swaps to a broken one. `stage.js` takes `set.far` for the long views.

### Natural movement (`web/src/town-life.js`)

Movement helpers for the v1 rig and the town props. All are pure functions of time, called every frame after `stage.reset()`.

- `walk(ch, path, dist, t, { gait })`: the step phase comes from the distance walked and the hips drop with the leg angle, so feet do not slide. Gaits: `shuffle`, `walk`, `brisk`, `skip`, `run`, `sneak`. `travel(t, t0, speed)` gives the distance with a soft start and stop. `stroll()` loops background people.
- `idle(ch, t, { look, mood })`: weight shifts, uneven arms, eased glances (moods `calm`, `bored`, `nervous`, `happy`). `chat(a, b, t)` and `talkGesture()` for talking with hands.
- `react(ch, t, t0, kind)`: gasp, leanBack, nod, shake, wave, cheer, shrug, point, laugh, facepalm, hideFace, jump, turn (head first, body after), sunglasses. `crowdReact()` and `crowdLook()` ripple a reaction through a crowd with human delays.
- `drive()`, `bicycle()`, `pigeon()` (head-bob walk, peck, fly off), `dog()` (trot, wag, sit, sniff), `balloons()`, `townAmbient()` (flag, fountain, clock, bunting).

Every character moves a little differently (stride, bounce, timing come from its name). Example: the `town_life` view in `web/src/lib-views.js`; render it with `node tools/render-lib-clip.mjs town_life`.

## Using an asset in an episode

```js
export const set = { model: 'lib/set_kitchen.glb', noCast: /^(Wall_|Ceiling|Skirting|KitchenWin_|KitchenDoor_Stub|Pendant|FridgeLight|OvenGlow|Curtain)/ };
export const characters = { bean: { model: 'lib/char_bean_monster', scale: 1.0, skin: '#F7C59A' }, ginger: { model: 'lib/char_gingerbread', scale: 0.5, skin: '#B8743B' } };
// open things by their named pivots
stage.obj('FridgeDoorPivot').rotation.y = rad(100) * open;
```

Lighting stays in code. The night rig in `stage.js` was tuned for `room.glb`; each set's lighting helper in `web/src/lib-views.js` (`kitchenLights`, `bedNight`, `hallNight`, `yardNight`) is a working starting point. Props that are not v1 rigs (cat, shadow monster, inflatable Santa, presents, tree) load as extra GLBs, as `web/src/lib-viewer.js` shows.

## Build rules (from the council verdict)

- Scale to the v1 toy characters; origins on the floor. Doors stay 2.02 m, like `room.glb`.
- Every door is `door_unit()` in `blender/kit.py`: a named `<prefix>Pivot`, opening onto a dark stub (or a lit one with `glow=`).
- Each room gets its own size, wall colour and one hero silhouette at head height.
- Christmas and snow are layers: `Xmas*` and `Snow*` objects, `paper_*` and `yard_ground` materials.
- Every exterior passes a camera sweep before use (`frontyard_sweep_*` views).
- No climbing setups, no lookalike elf.

## Rebuilding and adding assets

```bash
python3.13 -m venv /tmp/bpy && /tmp/bpy/bin/pip install bpy==5.3.0      # Blender 5.3 as a Python module
/tmp/bpy/bin/python -c "import runpy,sys; sys.argv=['x','--','kitchen']; runpy.run_path('blender/build_library.py')"
node tools/render-lib.mjs kitchen kitchen_grabber                         # thumbnails through the episode renderer
```

Or inside an open Blender: set `BT_ROOT` and exec `blender/build_library.py` (see its header). A new asset is one file, `blender/library/<name>.py` with `build(kit)`, plus a view in `web/src/lib-views.js` for its thumbnail and a manifest entry.

## Timings

The gate (first door, tooling included, through to a vertical render next to Bean in `room.glb`) took about 12 minutes. After that, Blender builds take 0.1 to 7 seconds per asset and a thumbnail about 10 seconds; the time goes into design and look checks.
