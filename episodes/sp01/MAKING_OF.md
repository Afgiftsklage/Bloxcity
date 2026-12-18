# sp01 — Secret Puppy Ep 1: making of (10 Dec 2026)

Spec: /mnt/project-files/series/secret-puppy-season-1.md (30 episodes, ~1:20 each, recap first, Shorts recut into movies).
Owner asks (Mads, 10 Dec): "The recap shows just the first scene and then smoothly transition into todays episode", "One episode should be around 1:20", "remember to make the transition smooth from the first clip".

## Structure (79.8 s, 30 beats, 58 shots)
- **Recap (0–8.8 s, beats rc1–rc3, L01–L03, Bean VO):** Waffles pokes out of the snowy hedge (frame 1 = the premise), Dottie scoops him up; on the porch she hides him behind her back while Mom wags a finger in the doorway; one continuous push into Dottie's cracked closet where Waffles peeks out. The push ends on `RECAP_END`.
- **Transition:** b04's first shot starts exactly at `RECAP_END` (same position, look and fov) and pulls back out of the closet while the door swings open. The theme keeps running across the join (music cue "theme" from 0).
- **Day 1:** Bean catches her, she blackmails him (the remote Duchess chewed); dinner: NO pets, Waffles barks under the table, "Bean's TUMMY", the real gurgle, Mom lifts the cloth [REHOOK, ~49 %] and finds Duchess; Waffles is in Dottie's hood; Bean is sent to his room; Mom's gold-star chart (0/20); Waffles pops up behind Dottie on "EASY!"; the cat saw everything; Bean: "Follow for more!".

## Reuse in later episodes
`import { recapBeats, setupSeries, pup, hoodPup, catPose, RECAP_END, locations } from '../sp01/shots.js'`, copy voices L01–L03 (+ words/scribe entries) and the theme (`audio/music_src.mp3`, also /mnt/project-files/music/secret_puppy_theme_85s.mp3). Start the new episode's first beat with a shot whose start = RECAP_END (see `pullOut`), and keep the "theme" cue running from 0.

## New engine pieces
- `web/src/locations.js`: several library sets in one episode (`export const locations`, `defaultLoc`, per-beat `loc`). Each set has a lighting preset; only the active set and its lights are visible. Location objects: `s.locs.<name>.obj('Name')` (names repeat across sets). Lint bounds come from the active location.
- `tools/synth-audio.mjs`: sfx can be a file (`{ name: 'file', file: 'audio/sfx/bark1.mp3' }`).
- Dottie's hoodie hood (prim pouch on her torso) and a second Waffles that rides in it (`hoodPup(s, c, peek)`).
- Duchess = library cat recoloured grey with a pink bow.

## Lessons
- A beat without `loc` uses `defaultLoc`, so the first contact sheet showed every kitchen beat in the bedroom. Fixed with `b.loc ??= LOC(b.id)`.
- The yard's wreath is a separate object that floats in front of the doorway (not on the door): hide it when someone stands in the door.
- The closet door swings into the camera's line of sight: shoot the recap through the gap from the left-door side, door open 35 %.
- The 9:16 frame is ~0.5 m wide at 2 m: two people in the bedroom don't fit side by side, so the bedroom is shot in singles.

## Audio
Voices: ElevenLabs eleven_v4, Liam (Bean +3.5 st), Jessica (Dottie +3), Sarah (Mom +1.5). Barks/whimper: ElevenLabs sfx. Theme: new ElevenLabs music cue (85 s, 100 bpm); Scribe found no vocals in it. MIX CHECK PASSED (worst word margin 7.5 dB).
Credits: ~1.3K voices, ~50 sfx, 900 music, 468 vocal check.

## Listen before posting
Barks (b05, b14, b28), Dottie's whisper lines (L04, L05), fake sweetness (L12, L14, L16), Bean's groan before "UGH" (L22), Dottie's gasp on "20 stars? EASY!" (L24), Bean's whisper (L25), and the theme itself (new cue).
