# UPNOON: making of

- **Brief** (Mads, 12 Dec 2026): 3 videos with "the narrated run, fastened speech and longer". This is video 1: a first-person kid narrator (deliberate exception to the external-narrator rule), ~4 words/s, 110-150 s, re-hook at 45-55 %, last line repeats line 1 with a new meaning.
- **Branch** `claude/project-thread-wvxfav` (main + dec05b's gravity branch merged: gravity prop pack, on-screen clock HUD, tempo/cut_at). The HUD labels are now per episode: `script.hud = { on, off, from, to }` (retime -> `timeline.hudCfg` -> Episode.tsx).
- **Fast voice**: eleven_v4 tags like [talking fast] do not speed it up (2.5 words/s). The narrator is Clancy `FLpz0UhC9a7CIfUSBo6S` on **eleven_multilingual_v2 with voice_settings.speed 1.15** (1.2 gives 4.5 words/s), read in 6 long chunks so the pace stays even, then cut into lines at the pauses (`split_chunks.py`). The twist line L27 at speed 0.95, the last line at 1.0. Mum = Sarah, Poppy = Jessica, Grandma = Grandma Muffins Oxley (eleven_v4). About 1,650 credits.
- **Alignment**: align-words fell back to the envelope on 8 lines; `fix_words.py` takes those from the chunk alignment instead.
- **Music**: dec05b's ElevenLabs cue, reused (float 0 s, hero 86 s, tag 100 s); music stops for the twist line.
- **Sets**: the town plus the frontyard set moved to x + 400 (daylight, no snow, porch posts hidden because they blocked every close-up, a short mooring post for the rope instead, TreeLine recoloured green).
- **Contact-sheet lessons**: `w:word` cuts match the FIRST occurrence of a word (use seconds when a word repeats); code-built props must be hidden in `base()` every frame or they leak into later beats; a cloud moved by one beat must be put back in `base()`; keep sky cameras below the cloud (bottom ~ y 18.5) or the frame goes white; the town already has a bench by the fountain.
- **Listen before posting**: L01 (kid sound of Clancy +3 st at speed 1.15), L10 Mum's shout, L13 and L33 Poppy, L25 Grandma, L27 the slow twist line, L37 the last line.
- **No spoken follow line**: the last line loops to line 1, "Follow for more!" is on screen only.
- Render: cloud, 4 workers, 3,640 frames (~0.65 s/frame) + Remotion.

## v2 (12 Dec, Mads: "dont like the voice of the narrator", "lack in details")
- Narrator re-voiced with **Liam** `TX3LPaxmHKxFdv7VOQHJ` (Mads' pick from 3 samples), natural pitch, eleven_multilingual_v2 speed 1.15, same 6 chunks + L27/L37. Liam reads ~25 % slower, so the pauses inside each chunk were shortened (sentence gaps to 0.26 s, commas to 0.12 s, no time-stretch) before split_chunks.py. Length stays 122.7 s. ~1,150 credits.
- Numeric cutAt values re-set for the new takes: tries [0.82, 1.88], belt [1.4, 3.37], handoff [2.2, 3.5].
- Detail pass: ropes/straps/pegs on every bench, bin, planter and postbox, notices on lamp posts and shop walls, tied café tables, full yard dressing (flower bed, window boxes, washing line, gnome, birdhouse, sandbox), 11 pieces of junk in the sky (sofa, bathtub, armchair...) near the pair at 1.4x, background walkers, a bus Max misses.
- Listen before posting: L01 (new voice), L27 twist line, L37 last line, and any chunk join (L08, L24, L34).
