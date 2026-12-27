# quiet: Who can stay quiet the LONGEST? 🤫
Source: research/2026-12-27-script-bank/the-quiet-game (bank, 27 Dec 2026), script-doctored 27 Dec after the wave-2 blind panel.
Panel fix: Panel fix: open on the stakes. The two remote lines ('Bean took the REMOTE!' / 'She took it FIRST!') are cut; the remote tug stays in the picture under Mom's line, so line 1 is now the stakes. The three silent loops are unchanged, carried by stage.lines.L01.after. Nothing added.

## State (27 Dec 2026)
- `script.json` is script-doctored from the bank script after the wave-2 blind panel (see `doctor` in script.json). Not seen or OKed by Mads. Not booked.
- Silent draft on ESTIMATED line lengths: `npm run quick -- quiet --estimate --lock /tmp/render.lock`. Draft 27.8 s (estimates are brisk; real takes usually run longer).
  Copies: `/mnt/project-files/silent-drafts/quiet/`.
- `npm run qa -- quiet --pre`: everything passes except `mix` (expected: no audio bed in a silent draft). snaps clean, scene/framing/shots/graphics PASS.
- `stage.lines.<id>.after` = seconds of wordless action after a line (new in autostage, 27 Dec), used for the silent loops and gags.

## After the ElevenLabs reset (1 Jan)
1. Run the jobs in `voice-jobs.json` with the connector (one take each, never retried), save to `voices_raw/`.
2. `npm run quick -- quiet --draft` (real timings replace the estimates), judge the draft, then add the hand work below, then `npm run quick -- quiet`.

## Hand work (quick can't stage these; delete AUTOSTAGED in line 1 of shots.js first)
- Couch pose: Mom lying flat, eyes closed, bowl of ice cream on her chest (cozy-room couch). Kids standing over her tugging the remote in frame 1 (remote prop in both hands, then let go on "ice cream").
- The 19 s silent stretch after L01 is ONE beat now: split it in shots.js into three loops (~6 s each) with their own shots: feather under Bean's nose (feather prop, Bean trembles, counting dip at camera); Duchess set on Bean's head (cat prop parented to his head; no cat rig in the sister autostage); balloon growing behind his ear (scaled sphere, pin), Bean turns it round.
- Pop: balloon burst flipbook + hair blow-back on Dottie for L02 (impact fx already lands there).
- Last beat: Mom slides the bowl to Bean, eyes closed.
- Plan: ~1.5 h in setup/afterActing; reuse seat's prop style. Length after real takes should land ~30 s; if short, lengthen the loops, never add lines.
