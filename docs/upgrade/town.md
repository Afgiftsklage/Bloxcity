# Town: moods, surfaces and background life

Code: `web/src/town-look.js` (moods, sky, surface patterns, windows, lamps), `web/src/town-dress.js` (props, string lights, townspeople, cars, birds), presets in `web/src/locations.js`, library views in `web/src/lib-views.js`. The town GLB is unchanged, so every coordinate and object name still works.

## Pick a mood
In an episode's `locations`:

    town: { model: 'lib/set_town.glb', light: 'townNight', noCast: ... }

| preset | use it for |
|---|---|
| `townDay` | normal stories (automatic for every episode that already used it) |
| `townDusk` | endings, secrets, "something is coming" |
| `townNight` | monster and mystery stories: moon, lit windows, lamps, string lights, fireflies |
| `townStorm` | bad news, a threat arriving in daytime |

Try a mood on a finished episode without editing it: add `&mood=night` (or `dusk`, `storm`) to the page address, `/?ep=kg&mood=night`.
In a library view use `townDay / townDusk / townNight / townStorm (s, THREE, opts)`.

## Options (on the location, or as `opts`)
- `crowd: false` no background people. `traffic: false` no cars. `dress: false` no added props, people or lights on strings. `balloons: false`.
- `crowd: { gather: [x, z], n: 60, r0: 2.6, y: 1.4, energy: 0.8 }` the whole town stands in rings round a spot and looks at it, some point or cheer. `r0` is the empty circle for the monster or speaker; `y` is the height they look at. At night a warm light sits over the spot.
- `clear: [[x, z, r], ...]` places that stay empty in every shot.
- `broken: true` shows the cracked window at Pickle's (otherwise the whole one).
- Any value from `MOODS` can be overridden by name, for example `exposure: 1.1`.

## What happens by itself
- Once per shot the engine samples the camera, the focus point and the cast at five moments and removes any added prop, light string or passer-by that would block a face, touch the lens, stand in an actor or idle right behind the subject.
- Background people walk, chat, shop and sit with `town-life.js`; no per-episode work. They follow the town's own clock: if an episode freezes `townAmbient`, they freeze too.

## Rules
- Night: put the actor within about 4 m of a lantern or a lit window when you can. A soft face light always follows the focus point, but a real lamp in frame looks better.
- Do not add point lights for lamps; the glow map lights the set, and only three real lights follow the action.
- Do not use additive sprites or `Points` for glows: the ambient-occlusion and blur passes draw them as solid shapes. Use emissive geometry; bloom does the rest.
- Look at the first and last frame of every camera move after changing a mood.

## Cost (software rendering, hour frame 60, shared machine)
About 20 % more per frame than the old town (4.6 s to 5.4 s) and about 7 s more for the first frame of each render worker.
