# Sound: how it works now

Same commands as before: `npm run audio -- <ep>`, then `npm run check -- <ep>`. `audio/mix.wav` is now the finished master and the video plays it.
A new `npm run retime` removes `master` from timeline.json, so run `audio` again after every retime (without it the video falls back to the old separate layers).

## The chain (tools/synth-audio.mjs)
| Step | Setting | File |
|---|---|---|
| Voice | 85 Hz high-pass, tone matched per character, de-ess, 3:1 compression at 80 % wet, every line at -14 LUFS (`gain_db` on a line still offsets it). Same length, no shift | `tools/lib/voice-chain.mjs` |
| Music | 14 dB under the voices while someone talks, 8.5 dB under in pauses of 0.7 s or more, plus a dip around 2 kHz under speech. Starts on a note attack, stops just before one and rings out for half a second | `synth-audio.mjs` |
| Quiet passages | a cue that sits more than 9 dB below the rest of its track is lifted to 6 dB below (`"asIs": true` on the cue keeps it) | `synth-audio.mjs` |
| Effects | `gain` sets how loud an effect feels (loudest 50 ms), not its peak. A repeat always differs a little; rebuilds are bit-identical | `tools/lib/foley.mjs` |
| Footsteps, paws, cloth, wheels | read from the character tracks: one sound per foot contact, by surface, body size, distance and screen side. One-scene episodes only | `tools/lib/scene-sound.mjs` |
| Place | quiet ambience + shared reverb, from the beat's `loc` and set model | `tools/lib/ambience.mjs` |
| Words | effects, then music and ambience, step back until every word is 7.5 dB clear (6.5 on a phone speaker) | `synth-audio.mjs` |
| Master | -14 LUFS, true peak -1.5 dBTP | `tools/lib/dsp.mjs` |

## Switches in script.json (all optional)
```json
"sound": { "ambience": { "default": "room", "places": { "pond": "park" }, "beats": { "froze": "none" } }, "foley": false, "narrator": "bean", "musicSnap": false, "lufs": -14 }
```
Ambience kinds: `room roomNight kitchen bath hall street park townNight yardNight none`. A set the tool does not know becomes `room`; add its model name to `kindOf` in scene-sound.mjs.
A speaker with over 70 % of the talking counts as narrator and gets no reverb.

## New effect names for shots.js
`splash` (`big: true`), `door`, `latch`, `drip`, `cloth`, `roll` (`dur`), `paw`, `step` (`surface: wood | tile | pavement | grass | snow | water`, `weight` 0-1).
From recordings in `music/sfx/` (manifest.json): `bark`, `whimper`, `growl`, `bell`. To add one: put the files there and name them in the manifest; several files rotate.

## check-mix fails on
word clearance (also through a phone speaker), loudness off by more than 0.7, true peak above -1 dBTP, 0.2 s or more without sound, no sound in the first 0.2 s,
someone walking on screen in silence, an unknown effect name, and a mix that belongs to an older timeline or other voices.
It notes a quiet first second, captions timed over silence, and action beats with no effect.

## Changing the sound of a finished video
`node tools/mux-audio.mjs <ep> --video in.mp4 --out out.mp4` replaces the sound in seconds and copies the picture. `npm run video` does this by itself at the end,
because Remotion's own file plays its sound 43 ms late.

## Music library
`music/library.json` now also lists `mischief` (the EP05 cue), `xmas-playful`, `secret-puppy`, `clocktower` and `battle-beat`. `mischief` has carried ten episodes: pick another when it fits.
