# QUALITY.md — Blocky Tales house style

Every episode must match these settings. The machine-readable copies live in `web/src/quality.js` (render look),
`tools/*.mjs` (audio / timing constants) and `remotion/src/Episode.tsx` (captions). Change the code and this file together.

## Format
| | |
|---|---|
| Canvas | 1080 × 1920 (9:16), 30 fps |
| Length | ~60 s (EP01: 57.6 s) |
| Cuts | hard cuts only, every 1–2 s (target 1.5 s), snapped to word starts; no dissolves |
| Structure | hook in the first 2 s → escalation → **mid-video re-hook at ~45-55 %** → twist/reveal → button that loops back to the hook |
| Characters | blocky avatars, cylinder head, 2D face decal; original designs (no third-party names, logos or assets) |

## 1. Blender (headless) — `blender/build_assets.py`
- Blender 4.2 LTS, run with `blender -b --python blender/build_assets.py`; exports GLB (`export_apply`, Y-up) to `web/public/models/`.
- Pivot rig (empties, no armature): `Root > Torso > Head / LeftArm / RightArm / LeftLeg / RightLeg`. Pivots sit at hip, neck, shoulders and hips.
- Proportions (m, before scale): leg 0.115×0.115×0.30, torso 0.27×0.16×0.30, arm 0.095×0.095×0.29, head cylinder r 0.145 × h 0.25.
  Character scale: kid 1.0, big sibling 1.12, adult 1.65.
- Every box/cylinder gets a 3-segment bevel + weighted normals (soft toy edges). Characters face stage +z.
- Real PBR textures (Poly Haven, CC0, 1k: base colour + GL normal + roughness) on floor, walls, wood, rug, couch, bedding;
  fetched by `tools/fetch-assets.mjs`. Box-projected UVs at real-world scale. Flat colours for toys/characters.
- Set dressing rule: a cozy room needs a window (cool light source), a warm practical lamp, string lights (bloom), and soft furniture.

## 2. Three.js animation — `web/` + `episodes/<ep>/shots.js`
- Frames are a pure function of time (`BT.renderFrame(n)`), so they can render in any order / in parallel.
- Poses are keyframed per beat in `shots.js` (degrees): arms `[forward, out, twist]`, legs `forward`, head `[up, left, tilt]`, torso `[lean, twist, side]`.
- Automatic secondary motion on every character: breathing, blinking, talk-bob.
- Camera, every shot: default lens 38° vertical FOV; slow dolly (push-in 7 % of the subject distance unless the shot sets its own move);
  handheld drift ±12 mm position, ±0.35° roll; a repeated setup inside a beat punches in ×0.84.
- Faces: 1024×512 canvas decal wrapped ±62° on the head. Swappable **eyes** (open, wide, shock, half, squint, sad, angry, closed, happy, wince),
  **brows** (neutral, raised, angry, worried, sad, skeptic), **mouths** (smile, smirk, frown, flat, whisper, o, grin, teeth, wobble, scream)
  plus pupils "look", blush, sweat drop, frosting.
- Lip sync: mouth openness = the speaker's voice envelope (per frame, from the processed clip), quantised to 6 steps.
  Expression cues are timed to words with `c.w('word')`.
- Framing rules (checked by the contact-sheet lint): camera inside the room and ≥ 6 cm from any object, the subject's head fully in frame,
  nothing between lens and face (including the character's own arms), head above the caption band.

## 3. Render look — `web/src/quality.js`
| Setting | Value |
|---|---|
| Tone mapping | ACES Filmic, exposure 1.05, sRGB output |
| Anti-aliasing | 4× MSAA on a half-float target |
| Shadows | PCF soft, 2048² maps, bias −0.0012 / normal bias 0.003; walls, window dressing and emissives never cast |
| HDRI | Poly Haven `lebombo` 1k, intensity 0.16 (night) → 0.30 (ceiling light on) |
| Key | warm spot `#ffc089`, 50 cd, from front-right-above (motivated by the floor lamp), penumbra 0.85 |
| Rim | cool "moon" directional `#7fa4ff`, 2.6, from behind through the window |
| Fill | hemisphere `#6477b8` / `#2b2233`, 0.7 ; lamp practical point `#ffae5e`, 3 |
| Ambient occlusion | GTAO: radius 0.22, exponent 1.6, scale 1.15, 16 samples |
| Depth of field | Bokeh, aperture 0.0042, max blur 0.0085; focus distance = camera → **speaker's head**, recomputed every frame |
| Bloom | strength 0.32, radius 0.65, threshold 0.92 (only emissives and hot highlights glow) |
| Grade | warmth +0.06, saturation 1.12, contrast 1.06, lift 0.012, warm highlights / cool shadows split-tone |
| Vignette | 0.42, softness 0.62 |
| Output | caption-free PNG, 1080×1920, 30 fps → `episodes/<ep>/frames/f_00000.png` |

## 4. Voices — ElevenLabs connector
- Model **`eleven_v4`**, direction tags in square brackets (`[whispers]`, `[screaming]`, `[trembling voice]`, `[deep voice]`, `[giggles]` …).
- **One take per line** (`generations_count: 1`), one line per generation, a different voice per character. Raw takes → `episodes/<ep>/voices_raw/Lxx.mp3`.
- Cast (premade voices): Bean = Liam `TX3LPaxmHKxFdv7VOQHJ`, Dottie = Jessica `cgSgspJ2msm6clMCkdW9`, Mom = Sarah `EXAVITQu4vr4xnSDxMaL`.
- High-pitched cartoon voices: add `[high voice]` to kid lines **and** pitch up in post with formants shifted (rubberband):
  kids +3 to +3.5 semitones, adults +1.5; a kid "doing a monster voice" is −1.5. Duration is not changed.
- Processing (`tools/process-voices.mjs`): 70 Hz high-pass → trim silence (−45 dBFS; keep 40 ms pre-roll, 120 ms tail)
  → normalise every line to **−17 dBFS** (gated RMS of the spoken part, ±1 dB) → soft-limit peaks at −3 dBFS (leaves headroom so voice + bed never clips in the final mix).
- Word timings: `tools/transcribe.py` (faster-whisper `small.en`) aligned to the script text; also proves each take says the right words.

## 5. Music & sound effects — `tools/synth-audio.mjs`
- 100 % synthesised in JavaScript (oscillators, noise, filters, Karplus-Strong plucks). No samples, no generated audio.
- Music sections and effects are triggered by cue points in the timeline (`music:` / `sfx:` on each beat; `at: 'w:word'` pins an effect to a spoken word).
- Music bed ≈ −24 dBFS RMS before ducking; effects peak ≈ −4 dBFS.
- Ducking: under each line the bed is pulled to 9 dB below speech level, then tightened per word until
  **every spoken word is ≥ 6 dB above music + effects** (measured on the louder stereo channel). `tools/check-mix.mjs` fails the build otherwise.

## 6. Assembly — Remotion (`remotion/`, `tools/render-video.mjs`; every audio layer plays at 0.89 = −1 dB so the encoded true peak stays below 0 dBFS)
- Layers: PNG frames + individual voice clips + ducked bed.
- Captions: `@remotion/captions` (`createTikTokStyleCaptions`, `combineTokensWithinMilliseconds: 0`) → **one word at a time**.
  Fredoka Bold, 136 px (long words shrink to fit), white, 28 px black outline (`paint-order: stroke fill`), soft drop shadow,
  centred at **68 %** of the height, spring pop-in (scale 0.55 → 1 in ~8 frames).
  A word disappears 250 ms after it was spoken, so silent beats stay caption-free.
- Encode: H.264, **CRF 12**, yuv420p, BT.709, PNG intermediate frames, AAC 320 kb/s.

## Mid-video re-hook (owner rule, 2026-12-04)
Viewers decide a second time around the middle. Every Short over ~20 s plants a **second hook between 45 % and 55 % of its length**
(at ~20-27 s in a 45-55 s sister Short; at ~50-75 s in a 100-150 s "In this world" Short):
- a **contradiction** of what we just learned (the sister who "never lies" is caught lying; the rule suddenly doesn't work on Mom), or
- a spoken or shown **open question** that only the ending answers ("…so why was the cookie jar still full?").
Rules: it must come from the story (no "wait for it", no on-screen "PART 2"), it must not give away the twist, and it gets its own shot plus a sting or music change.
It is on top of "something new every 8-10 s", not instead of it. Mark it in the script as `[REHOOK]` and check it on the contact sheet.
Wordless 10-15 s gag loops are exempt. Source: owner OK on 2026-12-04 after the razvanpb "hook script" prompt (second hook at 40-60 s of a long video, scaled down to Shorts).

## Quest chain: several small payoffs, not one (owner rule, 2026-12-17)
One promise paid off at the very end is not enough. Every Short over ~20 s carries **at least 3 small problem → payoff loops**
that each close on screen before the next opens, with the main twist as the last one:
- sister Short (40-55 s): e.g. lie 1 caught → lie 2 caught → the twist that turns it on her;
- "In this town" / narrated run (100-150 s): one loop every ~25-35 s (the rule causes a problem → someone solves or fails it), on top of the opening list of jokes;
- Secret Puppy episode: hide the puppy → near-miss 1 solved → near-miss 2 solved → cliffhanger for the next episode.
"Something new every 8-10 s" is about pace; the quest chain is about payoffs. The `[REHOOK]` usually opens a loop, it doesn't close one.
Mark each loop in the script as `[LOOP n: problem → payoff]` and check on the contact sheet that every payoff is visible, not just told.
Wordless 10-15 s gag loops are exempt (one gag = one loop). Source: Danny Why, "The Easiest Way To Get Monetized on YouTube" (QH4A3l6ht_A, watched 2026-12-17: "a video needs several quests, not one").

## Checks and craft rules from the Afgiftsklage pipeline (2026-12-07)
Mads' other channel (Afgiftsklage, same PC, same ElevenLabs pool, same Cadence) found these the hard way. Source: its lessons doc
for Bloxcity (7 Dec) and the public repo `Afgiftsklage/afgiftsklage-media`. Only what fits our rules is here; the open questions are in the PR that added this.

**Frame-to-frame check (every final).** One watch-through and a contact sheet missed broken frames there (half a bus missing, people
through walls, jitter). `tools/framecheck.py` compares every frame with its neighbours on a 9 × 16 grid and lists one-frame pops (BROKEN),
hitches (JUMP), doubled frames (FREEZE), stuck renders (HOLD) and black frames, grouped into events with one strip each. On a finished MP4
it ignores the caption band (a new caption word is not a glitch). Expect lip-sync, fast arm snaps and same-character punch-ins in the list:
the tool finds candidates, a person decides. Reference run on the chocolate Short: 16 events, mostly arm snaps and a flickering beam at 31-32 s.

**Hand and prop overlap check.** Their figure held a phone with the hand through it in every pose until a box test was added.
`BT.lint` (contact sheet) and `npm run overlaps` now test, in each mesh's own rotated box: a hand inside a prop (phone, remote, present),
a prop or a hand inside a head, a prop inside a body. Touching passes; props under 8 cm (crumbs, shards) and see-through effects (smoke, glow)
are skipped. First runs: EP09 flags Mom's raised hand inside her head (shot 38), dec02c a hand inside Bean's head for one frame (shot 24),
dec09b passes.

**Calm camera: one subject, one move per shot.** Their owner (7 Dec): "the camera moves a bit too much... which can confuse the viewer".
Our cuts every 1-2 s already carry the energy, so inside a shot:
- the shot holds one subject and makes at most **one** move: the default push-in, or a reveal, or a follow; otherwise only the handheld drift;
- at most **one whip pan per video**, no orbit around a character, and a focus pull counts as the move;
- each new shot starts with its subject where the eye was at the end of the last one.
Measure it: `framecheck` prints MOTION (mean change inside shots). With `--ref` it compares with the best Short and says
"CALM THE CAMERA" above 1.5×. Measured: chocolate 2.55 (the reference), story-worse 3.24, bell town 1.90.
**Locked shots and exact loops:** add `still: true` to a shot spec (22 Dec 2026, `three`): no default push-in and no handheld drift. For a loop
that must match frame for frame, use the same `still` shot first and last, build both ends from the same pose function, turn idle and blink off there,
and have everything on its mark about 0.35 s before the cut (the joint smoothing looks 10 frames back). Then compare frame 0 with the last frame.

**Animation craft that transfers 1:1 to our three.js pipeline:** every move starts on a word cue (we have word timings); nothing moves at constant
speed (ease in and out); anticipation → action → small reaction (a felt, not seen, shake that dies in ~0.25 s); stagger anything plural by
0.09-0.27 s (crowds, presents, gems); light is an actor (a lamp blinks once before a reveal); captions pop once and stand still.

**Vinyl-toy look (to test, not adopted).** Their look test got most of its lift from real materials and a key + rim light on the models they
already had. Our sets already use Poly Haven PBR textures and an HDRI; the characters are still flat colours. Try on one shot first and put the frame
next to the chocolate Short: character material roughness ~0.35-0.5 with slight variation (never uniform), metalness ~0, keep the cool rim so
silhouettes pop in the dark room. If colours look off under ACES, test Khronos PBR Neutral tone mapping. Check every new HDRI for logos or billboards
(no brands rule). Poly Haven is CC0: no account, no credit needed.

**Shared render PC.** The PC also runs Afgiftsklage's Blender queue (Cycles jobs of 40-90 h on weekdays, nights included).
- Before a render: `powershell -ExecutionPolicy Bypass -File tools\pc-check.ps1` (read-only). WAIT = ask Mads; never stop his jobs.
- Wallpaper Engine and Medal take ~11-25 % of the GPU and restart at login: ask Mads to close them for a long render.
- `npm run frames -- <ep> --status <OneDrive folder>\bloxcity-status.json` writes progress every ~2 min (job, stage, done/total, ETA)
  so Mads can see if it stopped. A file named `STOP` in the episode folder (or next to the status file) pauses it after the current frames;
  delete it and run the same command to resume (finished frames are skipped).
- A driver install can crash a running render: only between jobs. Never overwrite an earlier render (render-video keeps the old MP4).
- PC briefs must be self-contained (the PC can't read project memory): paths, rules, checks and the stop rule go in the brief itself.
- ElevenLabs credits are one pool for both channels: check the balance before a batch of voices or a music cue.

**Endings, CTA wording, series tag, AI label (Mads, 2026-12-07).**
- **The ask is on-screen text only (Mads, 2026-12-22; replaces the spoken follow line and the send-line test of 2026-12-07).** Every Short
  still ends with a follow CTA, worded **"Follow for more!"** on both platforms (never "subscribe"), but nobody says it: it is a text card over
  the **last story beat** for the last 1.5 s (a `cards` entry on the last beat in `shots.js`, e.g. `{ text: 'Follow for more!', at: -1.5 }`;
  same type and position as the Secret Puppy end text below), so the last thing heard is the story's own last line. No spoken ask and no
  spoken "Send this to..." line. Tag `ending: follow-text` in publish.md. Why: the one hit with a 4 s spoken send line lost 17 % of its remaining
  viewers in the last 6 % of its length, hits with no spoken ask lost 1-8 % (`research/2026-12-22-storytelling/05`). The send-line A/B is closed
  unread (two Shorts). If shares are tested again, put the habit in the dialogue or the title, not in an ask.
- **Secret Puppy exception (Mads, 2026-12-10):** the daily serial "The Secret Puppy" has NO spoken "Follow for more!" and no send line.
  It ends on the one-line tease of tomorrow, then on-screen end text **"Ep N+1 tomorrow!"** (Fredoka Bold, white, black outline ~10 px,
  ~110 px, centred at y≈1560 below the caption band, fades in over 0.2 s once the last caption is gone, held to the last frame; Ep 30:
  "Movie: Jan 20"). Every episode also gets a **pinned first comment linking the "Secret Puppy" playlist**. Why: 99.7 % of 335K views in
  28 days came from non-subscribers. If the end text was not rendered in, add it afterwards without a re-render:
  `ffmpeg -i in.mp4 -vf "drawtext=fontfile=Fredoka-Bold.ttf:text='Ep 2 tomorrow!':fontsize=110:fontcolor=white:borderw=10:bordercolor=black:x=(w-tw)/2:y=1560:alpha='if(lt(t,T),0,min(1,(t-T)/0.2))'" -c:v libx264 -preset slow -crf 16 -pix_fmt yuv420p -movflags +faststart -c:a copy out.mp4`
  (T = the second the last caption disappears; convert `remotion/public/fonts/Fredoka-Bold.woff2` to .ttf with fontTools first).
  Season rules: `research/series/secret-puppy-season-1.md`.
- **Horizontal 16:9 version of every Secret Puppy episode (Mads, 2026-12-18).** Each new episode is rendered twice: the vertical Short
  and a 1920x1080 version for the long-form Secret Puppy movie. Same shots, same audio; the camera keeps its aim and the frame opens up
  sideways, so the 3D set (more room, more of the town) fills the sides. Nothing is pillarboxed or blurred.
  `node tools/render-frames.mjs <ep> --contact --wide` (check `contact_sheet_wide.jpg`: set edges, half-heads at the sides, empty walls),
  then `node tools/render-frames.mjs <ep> --wide --workers 4` → `frames_wide/`, then `node tools/render-video.mjs <ep> --wide` → `out/<ep>_wide.mp4`.
  The wide version drops the corner series tag and the "Ep N+1 tomorrow!" card (any card with `wide: false` is left out too); captions sit as a
  lower third (86 %, 92 px). Framing knobs in `quality.js` `wide`: `tan` 0.8 (share of the vertical frame's height kept) and `lift` 0.6 (keep the
  top, crop the floor); per episode `export const wide = { tan, lift }` in shots.js. If a side shows the edge of a set or a character standing
  idle, fix it in the shot (or add set dressing), not by going back to vertical. Save `<slot>-wide.mp4` next to the vertical MP4 in project files.
  The movie itself is cut later from these files (PUBLISHING.md, "Secret Puppy movie").
- **Series tag (approved, opt-in per episode):** `script.json` → `"series": { "name": "Sister Stories", "no": 14 }` draws a small pill at the top left
  (yellow `#14` + the series name) for the whole video, like an episode number. It's a corner marker, not a title card: no premise text in it.
  Number = the Short's place in its series in posting order; note it in the results table so the next thread continues the count.
  Series names: "Sister Stories" (When your sister…), "In This Town" (town Shorts). Preview: project files `afgiftsklage-lessons/series-tag-preview.jpg`.
- **No AI label** on screen or in captions (Mads' decision; the cartoon voices are not realistic). Revisit only if a platform asks for one.

**Story rules and the script gate live in [STORY.md](STORY.md)** (22 Dec 2026): premise test, opening method, engines, dialogue, the scorecard and
the blind panel a script passes before voices. Where this file and STORY.md disagree on writing, STORY.md wins, except for the owner rules it lists
as unchanged. The cast bible is [CHARACTERS.md](CHARACTERS.md).

**Preflight before voicing.** (STORY.md section 3 replaces the hook score below with a picture-first check; the timing tool is unchanged.) Write **3 hooks** in 3 different shapes (cold open mid-action, a stake first, the familiar person: "the sister who
always..."). Score each 0-2 on: the stake in the first 4 words · one concrete thing (the LAST slice, a million gems) · something at stake for a kid ·
talks to one viewer · said in 2.5 s or less. Drop any with a greeting, "wait for it", "in this video", or a setup that turns out to be a dream or a joke.
The score only removes weak hooks; it can't predict a hit (the method's own author measured almost coin-flip accuracy on real hooks).
Then `npm run preflight -- <ep>` estimates every line from our voices' measured speed and flags a hook over 3 s, a line over 4 s, a premise
later than 4 s, a missing `[REHOOK]` or one outside 45-55 %, and a spoken ask at the end (since 22 Dec the follow CTA is on-screen text only). Fix length by cutting words, never by speeding up the voice.
Since 22 Dec it also lints the story: the `story` plan block, the word budget (sister 50-75, town 90-110), lines over 10 words, "Oops" with "BUSTED",
repeated signature words, and the same engine or trap as recent Shorts in the series (STORY.md section 8).
Test each line for a 10-year-old: if they would ask "what does that mean?", rewrite it.

## Engine upgrade (22 December 2026)
Seven parts of the engine were rebuilt in one pass after the views drop. New episodes get all of it by default; the how-to for each part is in `docs/upgrade/`.

| Part | What a new episode gets without asking | Switch | How-to |
|---|---|---|---|
| Look 2 | camera-relative rim light, face fill, soft contact shadows, moonlight through the window, depth of field, neutral whites | `export const look = 1` = old picture | [look.md](docs/upgrade/look.md) |
| Town | paved and dressed streets, bunting, string lights, 50-60 background people, moods `townNight`, `townDusk`, `townStorm`, `crowd: { gather }` | `light: 'townNight'` on the location | [town.md](docs/upgrade/town.md) |
| Acting | eyes that follow `look` and lead head turns, blinks, breath, listener reactions, blended expressions, word-driven mouths, walks with knees, 15 reactions (`do: 'gasp'`), 16 moods | `export const acting = false` | [acting.md](docs/upgrade/acting.md) |
| Camera | `edit()` shot grammar inside one scene, eased moves, automatic cut-ins, `npm run shotlint`, `npm run tastebook` | opt in with `edit()` | [camera.md](docs/upgrade/camera.md) |
| Captions and effects | frame-accurate captions, gold key words, red shouts, safe zones for the platform buttons, gold Follow end line, 14 named 3D effects (`export const fx`) | `"graphics": 1` or `{ "version": 2, "fx": false }` | [graphics.md](docs/upgrade/graphics.md) |
| Sound | cleaner voice chain, phrase ducking, room tone, automatic footsteps, -14 LUFS master at -1.5 dBTP, sound muxed in sync | `"sound": { "version": 1 }` = old chain | [sound.md](docs/upgrade/sound.md) |
| Production | `npm run make`, `npm run draft`, `npm run qa` (one PASS/FAIL gate with a review sheet), `tools/compare.mjs`, faster reproducible frames, upload-ready encode | | [pipeline.md](docs/upgrade/pipeline.md) |
| Studio VFX (22 Dec; new Shorts since Mads' yes 22 Dec 18:12) | NEW episodes get the film finish (grain + lens edge) by default and check-graphics notes a missing impact frame; episodes listed in `BEFORE_VFX` (engine/fx-list.mjs: delivered, booked or in progress on 22 Dec) render as before. Motion blur stays opt-in (`export const vfx = { blur: 8 }`, ~4.6x render time). `vfx = { film: false }` turns the finish off. fx kinds `impactframe` + `hitstop` go on the one big hit | `--blur 8 --film` on render-frames for an A/B | [vfx.md](docs/upgrade/vfx.md) |

Episodes delivered before the upgrade keep their captions and overlays (list `FINISHED` in `remotion/src/plan.mjs`). They do get look 2, the acting layer and the new sound
when re-rendered, unless they set the switches above (as `three` does). Known gaps: every hand is still a fist, the sound effects are still synthesized,
indoor walls are bare next to the reference, and nobody has measured these changes on viewers yet.

## Episode workflow
0. **Title first** → pick the title format from [PUBLISHING.md](PUBLISHING.md) (relatable POV / "When your…", or an "In this world" rule) and make sure the story delivers it.
1. **Script** → `episodes/<ep>/script.json` (lines, speaker, TTS text with tags, caption text).
   **Script gate before any voice credits** → [STORY.md](STORY.md) section 8 (premises, plan block, scorecard, blind panel) + `npm run preflight -- <ep>`.
**Fast path (22 Dec 2026): `npm run quick -- <ep>`** does steps 2-6 in one command for a cast and set it knows (Bean, Dottie, Mom in the cozy room): it writes the
   voice jobs for Claude's ElevenLabs calls, then timings, a cleared music cue, the staging and camera from the script (`tools/autostage.mjs`, self-repairing against the
   framing lint and the scene check), the draft, the render and the qa gate. About 26 min from voice takes to a QA-PASSED 28 s video. The story's props and physical gags
   are still added by hand after the first draft. How it works and its limits: [docs/upgrade/quick.md](docs/upgrade/quick.md).
2. **Voices** → ElevenLabs, one take per line → `voices_raw/` → `npm run voices -- <ep>` → `npm run captions -- <ep>`.
3. **Timing and sound** → `npm run make -- <ep> --to audio` (voices, retime, audio, mix check in the right order; it skips what is up to date).
   Word timings: `npm run words -- <ep>`, then fix first words and shouts by hand. Never run `npm run captions` on a hand-fixed words.json.
   Run `npm run audio -- <ep>` again after every retime: the video plays `audio/mix.wav`, the finished master.
4. **Draft** → `npm run make -- <ep> --draft` gives a half-size video with sound and captions in about 5 minutes. Watch it at full speed, with and without sound.
   Fix every FAIL and every shot without a clear face, and repeat until the draft works on its own.
   The draft draws every card, the series badge and the end line as a yellow box with its text, at the time and place the full video shows it, so judge card timing here.
   The scene check looks at every frame for a head whose top pops out of the picture for a few frames (`HEAD OUT`): lower that pose's `lift` or reaction, or frame looser.
   It also measures the real outline of every face, for any cast (Squint's lens, the clay family's big heads, the blocky sister heads; `tools/lib/cast-framing.mjs`):
   `NECK` a body in the picture whose head the frame cuts off (FAIL when that one talks, is the subject, or no other face can be read), `TINY` a subject whose face is under 5 % of the height,
   `HIDDEN` a talking subject whose face is covered or turned away. Re-judge a saved run without the page: `node tools/lib/cast-framing.mjs <ep>`.
   The lint poses each frame on its own; the finished video can differ by a few centimetres (Squint behind Mom in squint_p2 shot 4), so still look at the draft.
5. **Render** → `npm run make -- <ep>` (frames, video, checks). After a crash or an edit, run the same command: it carries on where it stopped
   and never overwrites a finished MP4. Renders run in the cloud or on the Mac, never on the Windows PC (Mads, 12 Dec).
6. **Gate** → it must end with `QA PASSED` (`npm run qa -- <ep>` runs it alone). Open `qa/review.jpg`, `qa/first.jpg` and `qa/flags.jpg` and look at them.
   A FAIL you accept needs a written reason in `qa-accept.json`. The single checks still exist: `contact`, `overlaps`, `shotlint`, `check`, `framecheck`,
   `node tools/check-graphics.mjs <ep>`.
7. **Compare** → `npm run tastebook -- <mp4> <best Short>.mp4` prints shot length, first cut, longest gap without a new picture and camera travel next to our best videos.
   A before/after of two versions: `node tools/compare.mjs A B out.mp4 --labels "before,after"`.
8. **Deliver** the MP4 only after 6, with `qa/review.jpg` next to it. Put the last line of the qa output in MAKING_OF.md.
9. **Publish** → `episodes/<ep>/publish.md` (titles, YouTube description + tags, Instagram caption + max 5 tags) per PUBLISHING.md; after posting, add the episode's views to the results table there.

## Character styles
- **v1 "toy"** (EP01): cylinder head, wrapped face decal, 3-segment soft bevels. Models `char_*.glb`, built by `blender/build_assets.py`.
- **v2 "block"** (EP02 onward, the default): box head 0.25 × 0.22 × 0.22 m, torso 0.30 × 0.30 × 0.15, arms 0.12 square, legs 0.147 × 0.15, 9 mm bevels,
  flat face decal on the front of the head. Models `char2_*.glb`, built by `blender/build_ep02.py`. Same pivot rig and pose API.
  In `shots.js`: `{ model: 'char2_bean', scale, skin, head: { type: 'box', w: 0.25, h: 0.22, d: 0.22 } }`.
- Original designs only: no third-party names, logos, faces or assets.

## Sets and lighting presets
- An episode picks its set in `shots.js`: `export const set = { model, lighting, noCast, bounds, lights, materials }`.
- `lighting: 'night'` (default, EP01 cozy room): values in sections 3 above.
- `lighting: 'day'` (EP02 street): Poly Haven `kloofendal_48d_partly_cloudy_puresky` 2k as environment (0.7) **and** visible sky (0.85);
  sun key `#fff0d4` 3.3 from the camera side with a 4096² shadow map that follows the focus point; cool sky rim `#cfe2ff` 1.5 from behind;
  hemisphere 0.55; exposure 0.92; bloom 0.22 / threshold 0.95. Everything else (ACES, GTAO, DOF, grade, vignette) is unchanged.
- One set can hold several locations (EP02: park, house door, candy shop, candy fantasy along one street); cut between them with hard cuts.
- Multi-location stories run 60–90 s; keep the same cut rhythm (1–2 s).

## Deliverables
- Final MP4s are sent to the user and are **not** committed (GitHub's 100 MB file limit); frames are never committed.

## Speed and voices (EP03 onward)
- **Voices at natural pitch** (`pitch_semitones: 0`, no `[high voice]` tag). EP01–02 used pitched-up voices; that style is retired.
- **1.5× episodes**: `"speed": 1.5` in `script.json`. Voices are time-stretched 1.5× with pitch preserved (rubberband `tempo=1.5`);
  everything else is authored in final on-screen time, so music, effects and animation are composed at the fast pace rather than sped up afterwards.
- Cut rhythm scales with speed: 1–2 s of story = **0.67–1.33 s on screen** (target 1.0 s). Line padding 0.07 s before / 0.13 s after.
- Target length: about 135 s of story → **~85–90 s finished** (EP03: 83.5 s, 85 shots, 31 lines).
- Bigger plots need three acts and 4+ voices; budget roughly 65 ElevenLabs credits per line.

## Music (feedback after EP03)
- The code-synthesised music used in EP01–03 (plucked "sneak / comedy / happy / panic" loops) was judged **bad** by the owner. Do not reuse it.
- Until a replacement is agreed: keep the synthesised **sound effects**, and decide the music approach with the owner before making the episode
  (options: no music bed, a much simpler and quieter bed, or generated music from the ElevenLabs music model).

## EP04 — back to the EP01 format (performance data, Nov 2026)
- Channel stats at the time: EP01 "He touched the cake at 3 AM" 3.4K views (best), the ghost shorts 2.2K / 1K,
  "Breaking the window" (EP03, 1.5× / natural voices / 84 s) 431, "don't open the box" 158.
- So EP04 deliberately reuses the EP01 recipe: v1 toy characters, the cozy room at night, one location, ~57 s,
  **pitched-up voices at normal speed**, a "NEVER … at 3 AM" hook, a fake-out reveal, a sibling deal, and Mom catching them in the last beat.
  This overrides the "speed and voices (EP03 onward)" defaults for this format; keep the EP03 style for multi-location stories.
- Music: **ElevenLabs music** (`eleven_music_v2_5`, instrumental, one ~60 s cue per episode) replaces the synthesised loops.
  `script.json` → `"music": { "file": "audio/music_src.mp3", "cues": { name: startSec | { "endAt": sec } | "continue" } }`;
  each timeline music section plays its cue's slice of the file, a cue used again resumes where it stopped, `stop` = silence,
  `{ endAt }` lands the track's own ending on the last frame. Levelled to −24 dBFS RMS, then the usual ducking (≥ 6 dB under every word).
  Synthesised **sound effects** are unchanged.
- Small props can be built in code from an episode's `setup()` with `s.prim(kind, dims, opts)` and lights with `s.addLight('spot' | 'point', opts)`
  (EP04: tooth, flashlight with a real beam, fairy wand). They reset every frame like the GLB props.

## EP05 — same recipe, new props (Nov 2026)
- Format unchanged from EP04 (toy characters, cozy room at night, pitched-up voices, ElevenLabs music, Mom catches them); 18 lines → 68.4 s, 46 shots.
- The cake is hidden (`s.obj('Cake').visible = false` in `base`) and the room becomes a game corner: a TV on a low stand facing the couch, a console and
  controllers, all built with `s.prim`. The TV screen is an `s.label` canvas redrawn every frame from story time (an original 8-bit game, `drawGame` in `shots.js`),
  with a cool spot light from the screen as the kids' face light.
- A character can hide under the blanket lump with only its legs showing: hide every mesh except the leg meshes each frame (`s.dotRest` in EP05).
- New synthesised effects in `tools/synth-audio.mjs`: `blip` (8-bit coin) and `jingle` (loud 8-bit title fanfare).

## EP06 — sister + cookie + 3 AM (Dec 2026)
- Picked from the owner's YouTube Studio data (PUBLISHING.md): the sister/cookie rivalry and the 3 AM sneak are the two best patterns. 15 lines → 53.1 s, 37 shots.
- Same recipe as EP04/EP05. The action is at the table: Bean at the left end, Dottie at the right end, so close-ups use `on:` shots and
  the only full two-shot is a wide from z = 2.2 at 58° (a 9:16 frame is only ~0.85 m wide at 2 m with the default lens; use over-the-shoulder or wide for two characters 1.3 m apart).
- Props in `setup()`: plate + crumbs, a standing note (`s.label` with a `draw` callback; two versions, the signed one shows from the reveal), coaster stack,
  the coaster "cookie" (one copy per place it can be: table, plate, each hand, floor) and a marker. Bean's hand meshes get a cloned material that is tinted for the marker stains.
- A prop held in the hand nearest the camera reads; the far hand hides behind the body. A rigid arm reaches the mouth at about `[110, -30, 0]`.
- Close shots under the ceiling light clip faces and white props: `base()` lowers `toneMappingExposure` to 0.76× for those beats.
- `script.json` lines accept `gain_db` (per-line trim) for one-word lines that land under −17 dBFS after the limiter.
- Music: EP05's ElevenLabs cue reused (a new cue costs ~1500 credits and the monthly quota was nearly used); generate a fresh one when credits allow.

## EP07 — "When your sister…" Christmas episode (Dec 2026)
- Format picked from `research/2026-12-overnight-findings.md` (idea 1). EP01 recipe (toy characters, cozy room at night, pitched-up voices, Mom catches them), **16 lines → 47.9 s, 36 shots**.
  The reasoning and the production log are in `episodes/ep07/MAKING_OF.md`.
- **Premise card (opt-in):** `script.json` → `"hook": { "text": "When your sister … 😭🎁", "seconds": 2.7 }`. `retime.mjs` copies it to `timeline.hook` and `remotion/src/Episode.tsx`
  shows it from frame 0: white rounded card, Fredoka Bold 62 px, black text, top at 8.5 % of the height, 86 % wide, fades out over the last 6 frames. No `hook` field = no card.
  Keep the first shot's top 20 % free of faces.
- No Blender: the whole Christmas set is code-built in `setup()` (tree, bulbs that twinkle from `base()`, presents, a walled giant present with a hinged lid, a Santa hat parented to `s.mom.head`, the HOMEWORK box).
  A cone is `s.prim('cyl', [0, r, h])`.
- Emissive values that survive the bloom in the night room: small bulbs 3, glowing eyes 0.9 with a 0.12 point light, a "treasure" glow 0.9 with a 0.5 point light. Anything near 3 at close range turns the frame white.
- `on:` camera distances do not scale with the character: for Mom (scale 1.65) use about 1.1–1.3 where a kid shot uses 0.7–0.9, and `pitch: -10…-14` so her hat stays in frame.
- A 9:16 frame is only ~1 m wide at 2 m: two kids fit side by side if they stand 0.3–0.5 m apart, one slightly behind the other; three subjects have to be stacked in depth or split into separate shots.
- The toy arms are too short to lift a prop above the head: slide the held prop out past the fists (`inBoth(…, reach)` in `shots.js`) or it covers the face.
- **Word timings:** `tools/transcribe.py` passes the caption as a prompt and whisper then returns evenly spread times on slow lines with pauses (EP07: "socks" 0.5 s early, the second "Ho" 1 s early).
  Check `words.json` against the envelopes in `voices.json` (print both side by side) and correct by hand until the tool is fixed. EP07's `words.json` is hand-corrected.
- New synthesised effects: `sleigh` (sleigh bells), `rattle` (loose pieces in a shaken box), `squish` (a soft parcel).
- Music: the EP05 ElevenLabs cue reused (a music generation is a flat 1,500 credits). Decide per episode whether a new cue is worth it.
- `tools/stills.mjs <ep> <out dir> <frames>` renders full-resolution review stills. Remotion renders with `concurrency: 1` by default (`--concurrency N` to override): parallel tabs left black fragments on the kitchen episode.

## EP08 — "When your sister tells Santa EVERYTHING" (Dec 2026)
- Research idea 2: the blame format with Santa as the judge. EP01 recipe, **17 lines → 46.5 s, 36 shots**. Reasoning and log: `episodes/ep08/MAKING_OF.md`.
- **A character on a screen:** Santa is a 2D canvas drawing (`episodes/ep08/santa.js`, `drawSanta(ctx, W, H, state)`) on an `s.label` plane; `base()` redraws it every frame from the beat and time
  and sets `material.map.needsUpdate`. Labels are not reset per frame, so set every animated property every frame.
- Screen brightness: label `emissive: 1` blows out under the bloom; **`emissiveIntensity = 0.5`** with the base colour black reads as a lit screen. A spot light parented to the tablet lights the kids and takes the screen's tint.
- Fill the frame with the screen for the on-screen character's lines (camera ~0.87 m from a 0.4 × 0.7 m screen at fov 46); zoom inside the canvas rather than with the camera, and keep it under ~0.45 or the eyes leave the frame.
- **Unrolling paper:** a label plane whose `scale.y` and `map.repeat.y` / `map.offset.y` grow together (so the text is revealed, not stretched), plus a cylinder that shrinks and moves with the leading edge.
- `on: 'mom'` cameras land inside the tree from where Mom stands in this layout. Use an explicit camera instead: about 1.5 m away, looking at y 1.2 (her face), fov 54.
- Shots that look back at the kids from the table: camera at z −0.42, look y 0.71, fov 57 keeps Dottie's head in and both kids above the captions.
- **Word timings without whisper:** `tools/align-words.py <ep>` (pocketsphinx, offline) writes `words.json`; unknown words fall back to the loudness envelope. Still check first words and long screams by hand.
- **Network:** downloading generated voices needs the cloud environment "Bloxcity" (it allows the ElevenLabs audio host). The default environment can generate takes but not fetch them.


## Voice-free videos: text cards and the music library (Dec 2026)
Built for the December quick gags (15–30 s, no dialogue). Proven with `episodes/cardtest` (8.2 s render test, not an episode).
- **No voices needed.** With no `lines` in `script.json` there is no `voices.json` / `words.json`; `npm run retime` times every beat by its `dur`. Skip `npm run voices` and `npm run captions`.
- **Premise card for the whole video:** `"hook": { "text": "When … 🥶", "seconds": "all" }`. It does not fade at the end, so the loop point stays clean. Keep faces out of the top 20 % in every shot.
- **Text cards** come from the shot file: a beat's `cards: [{ at, dur, text, style, x, y, size, rot, tail }]`. `at` is seconds into the beat (negative = before its end), `dur` defaults to the rest of the beat, `x` / `y` are per cent of the frame.

  | style | Look | Use | Default place |
  |---|---|---|---|
  | `pop` | the spoken-caption look: white Fredoka Bold 136 px, black outline, spring pop-in; long text shrinks (min 70 px), `\n` breaks the line | a reaction word ("NOPE", "MY BLANKET?!") | centred at 68 % |
  | `label` | white 54 px on a dark pill with a white border | a fact on screen ("FLOOR: -40°") | centred at 30 % |
  | `bubble` | black 60 px in a white speech bubble; `tail: 'left' \| 'right' \| 'up' \| 'down'` points at the speaker | someone we cannot hear ("SCHOOL! NOW!") | centred at 30 % |

  Reading time: 0.45 s + 0.22 s per word (a single pop word: 0.5 s). `npm run retime` lists every card and flags the ones that are up too briefly.
  Cards must not give away the twist, the same rule as the captions. Emoji work (Noto Color Emoji).
- **Music library:** `music/*.mp3` with `music/library.json` (prompt, tempo, bar length, section starts, where the ending is). In `script.json`:
  `"music": { "level_db": -16, "cues": { "sneak": { "track": "christmas-comedy", "from": "sneak" }, "button": { "track": "christmas-comedy", "endAt": "end" } } }`.
  `from` is seconds or a section name; `endAt: "end"` lands the track's own ending on the last frame; `fadeIn` / `fadeOut` (s) soften a switch; one video can mix tracks.
  The older form (`"file": "audio/music_src.mp3"` with numeric cues) still works and gives the same result as before (EP08's bed rebuilds bit-identical).
- **Level:** with no voice to duck under, music sits at **−16 dBFS RMS** (−24 with voices). `npm run check` then tests the bed (−20 … −12 dB RMS) and the peak instead of word margins.
- **Cut on the beat:** make beat lengths multiples of the track's beat (0.5 s for the 120 bpm comedy cue) and every cut lands on a beat. `node tools/music-info.mjs music/<file>.mp3 [--beats]` prints tempo, the beat grid, loudness per second and where the sound ends.
- **New cues:** ElevenLabs `eleven_music_v2_5`, one take, came to about 900 credits for a 2-minute cue. Checking a cue for vocals with a transcription pass cost another 660 credits per cue, so only do that when the prompt risks lyrics.
  Sections were picked from loudness and spectrum per bar; the owner approved the sound of the test clip on 2026-12-01, so both cues are cleared for reuse.
- New synthesised effects: `alarm`, `freeze`, `clink`, `shiver`, `glide`, `slip`, `slurp`.
- A character can lie on a bed: `ch.at(x, zFeet, yaw, y)` then `ch.group.rotation.x = -Math.PI / 2` (head toward −z). Scale the `Duvet` / `DuvetFold` props in y to cover the body.

## Natural motion, lip-sync and eating (Mads, 10 Dec 2026)
- "Animate them more, arms can bend": use the bendy rig (`characters.x.bend = true`; `pose()` takes `elbowL/R`, `kneeL/R` in degrees).
- "Quite stiff, turn and bend more naturally": main.js blends every character's joints with where they were up to ~0.2 s earlier in the same shot
  (head leads, arms follow through), and idle characters shift their weight between legs. Pose switches no longer snap. `episode.smooth = false` opts out.
- "Mouths must move with the speech": every mouth talks (also `teeth`), closes between syllables and changes shape per syllable. Don't give a speaking
  character `mouth: 'wobble'` or `'puff'` (those stay still).
- "Food disappears and they don't chew": never hide food in one frame. Use `s.eat(t, biteTimes)` + `s.bite(mesh, bites / total, axis, end)` so it shrinks
  bite by bite, bring the hand to the mouth on each bite, and set `mouth: 'chew'` while chewing (jaw + cheeks + head bob are automatic).
- Voices: check a new voice's raw take for energy above 3 kHz before using it (Penelope had almost none and sounded "like through a microwave").

## One-scene episodes: character tracks + camera takes (Mads, 10 Dec 2026)
Mads: "Currently, not two characters move at the same time. They move scene by scene, which is kinda weird... If you build everything in one
scene, it's easier to make them move without so many cuts, instead we just move the camera." So a Short can now be **one continuous scene**:
every character runs on its own track on the video's clock, and the camera makes eased moves in long takes instead of cutting every 1-2 s.
The camera presets and rules are ported from Afgiftsklage's `pipeline3d/blender/cam.py` + `CAMERA.md` (10 Dec 2026) and the
blender-pro-look camera notes. Demo: `episodes/onescene` (16 s, three characters, one take, 0 cuts).

**How to write one.** In `shots.js`, keep `beats` for timing, voices, sfx, music and cards (an `act` is optional and still runs on top), and add:
```js
import * as cam from '../../web/src/engine/cam.js';
import { POSES } from '../../web/src/engine/tracks.js';
export const scene = {
  tracks: {                                  // keys on the VIDEO clock: 3.2 | 'b:beat+0.2' | 'e:beat' | 'w:beat:word+0.1'
    mom:  [ { t: 0, at: [-2.05, 1.05], face: 95, hide: true }, { t: 'b:enter', hide: false },
            { t: 'w:enter:noise', at: [0.05, -0.12], via: [[-1.05, 0.95]], face: 'jade', look: 'jade', pose: POSES.hips, expr: { brows: 'angry' } } ],
    jade: [ { t: 0, at: [0.4, 0.45], pose: POSES.dance }, { t: 'b:enter+0.3', pose: {}, face: 'mom', look: 'mom' } ] },
  camera: [ cam.seg('room', 0, 'end', cam.take(cam.F([0.1, 0.95, 2.2], [0.1, 0.6, 0.5], { fov: 56 }), [
    { move: 'push', to: cam.F([0.16, 0.85, 1.65], [0.16, 0.6, 0.5], { fov: 54 }), at: 0, dur: 3, ease: 'out' },
    { move: 'pan', to: cam.F([1.55, 1.35, 2.2], { on: 'mom', up: -0.12 }, { fov: 54 }), at: 'b:enter', dur: 2.2, subject: 'mom' },
    { move: 'handover', to: THREE_SHOT, at: 'b:meet+0.1', dur: 1.6, subject: ['mom', 'jade'] } ])) ] };
```
- **Tracks** (`web/src/engine/tracks.js`). A key with a new `at` is a walk that ARRIVES at `t` (it leaves as late as the gait allows, or at `leave`),
  along `via` waypoints, with a speed ramp, a walk cycle locked to the distance walked (no foot sliding) and the body turning into the walk.
  `face` (degrees, a character's name or a point) and `look` (head only, max 60°) follow moving characters. `pose` (object or function) blends from
  the last pose over `blend` s; `expr` and `hide` switch at `t`. Ready poses: `POSES.relaxed / hips / point / shrug / think / phone / wave / dance / build`.
- **Camera takes** (`web/src/engine/cam.js`). A framing is `cam.F(pos, look, { fov, focus })`; `look` can be a point, a name or `{ on, up, side }`,
  so a hold on a walking character pans with them. Moves: `push / pull / pan / truck / crane / move / handover` (to a framing), `rack` (focus only),
  `orbit` (max 25°), `follow` (spring on a walker, for town walks), `path` (smooth curve through points), `whip` (0.22 s, one per video),
  `crash` (lens punch). A `cam.seg` is one take; a new seg is a cut.
- `npm run retime -- <ep>` writes the takes as the shots and prints the **camera check**. It must say OK:
  FAIL = two moves at once, more than one whip, a cut inside one place, a one-frame pop, gaps between takes, the camera outside the room;
  WARN = less than 0.5 s hold between moves, a pan faster than 60°/s, the move's `subject` out of frame or behind the captions after the move lands.

**Rules for one-scene Shorts** (the calm-camera rule above, adapted to long takes):
- Cut only for a change of place or time. In one place, hand over to the next subject with one eased camera move (Afgiftsklage, 8 Dec).
  **Changed 22 Dec 2026:** this holds for long takes only. The one-scene Shorts made this way showed a new picture every 2.4-3 s against 1.1-1.4 s in the hits,
  with gaps of up to 7.5 s. New episodes use `edit()` (web/src/engine/grammar.js, docs/upgrade/camera.md): one continuous scene where everybody keeps moving, and a change of
  subject is a hard cut to a framed shot. Still at most one whip per video and one move per shot.
- One camera move at a time, then hold at least 0.5 s (1-2 s after a reveal). Start the first move on frame 1 (`ease: 'out'`), never frozen.
- The camera lags the action a little (aims 0.1 s behind the tracks): it reacts, it doesn't predict.
- While the camera holds, the characters carry the energy: overlap their actions (one turns while another walks) instead of cutting.
- 9:16 is narrow: at fov 56 a frame is ~1 m wide at 1.7 m. Keep the cast within ~0.8 m across for a group shot, use fov 56-66 for group
  shots and 38-46 for close-ups. Mom (scale 1.65) fills the frame under ~2 m: pan with her from a corner instead of following close.
- Block on the open floor in front of the coffee table (z 0 to 1.2); the door is on the left wall at z ~1.05. The kids can face away from the camera
  in a three-shot as long as the one speaking or reacting faces it.
- Old episodes (per-beat `shots`) render exactly as before; `scene` is opt-in.
