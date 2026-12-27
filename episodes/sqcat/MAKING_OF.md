# sqcat: Why Do Cats Knock Things OFF Tables? 🐈
Source: research/2026-12-27-script-bank/squint-cat-knocks-off (bank, 27 Dec 2026), script-doctored 27 Dec after the wave-2 blind panel.
Panel fix: Panel fixes: L07 'He's GOOD' cut (now 'From under the TABLE?'); the ending is a bigger final push: Pebble sweeps the badge, the bag, the cookie jar and the fruit bowl off in one push instead of the badge alone. Last line unchanged. Nothing added.

## State (27 Dec 2026)
- `script.json` is script-doctored from the bank script after the wave-2 blind panel (see `doctor` in script.json). Not seen or OKed by Mads. Not booked.
- Silent draft on ESTIMATED line lengths: `npm run quick -- sqcat --estimate --lock /tmp/render.lock`. Draft 29.6 s (estimates are brisk; real takes usually run longer).
  Copies: `/mnt/project-files/silent-drafts/sqcat/`.
- `npm run qa -- sqcat --pre`: everything passes except `mix` (expected: no audio bed in a silent draft). scene 2 to look at, 1 shot-lint warning, snaps WARN: Moss turns 174 deg / 115 deg in one frame (pet head turn to the speaker, fix by easing the pet turn).
- `stage.lines.<id>.after` = seconds of wordless action after a line (new in autostage, 27 Dec), used for the silent loops and gags.

## After the ElevenLabs reset (1 Jan)
1. Run the jobs in `voice-jobs.json` with the connector (one take each, never retried) (Moss has NO voice yet: voice_id is null, pick one; Pebble is silent), save to `voices_raw/`.
2. `npm run quick -- sqcat --draft` (real timings replace the estimates), judge the draft, then add the hand work below, then `npm run quick -- sqcat`.

## Hand work (quick can't stage these; delete AUTOSTAGED in line 1 of shots.js first)
- Pebble ON the counter beside the red evidence bag (the autostage pet mark is on the floor): move her mark onto the counter, add the slow paw push (3x: L01, L05, L09, and the final sweep).
- Red evidence bag prop falling on Squint with a THUD (L01, L05), Moss's two tiny hands up from under the table (L02, L06), sock prop (L04).
- L08: Wren lifts Squint onto the counter; L09: Pebble pushes Squint off, bag lands on him, 1 s hold (2 s pause there).
- Ending (panel fix, bigger push): badge, evidence bag, cookie jar and fruit bowl lined up on the counter edge; one long sweep; cut as the shadow falls on him.
- Fact card for L10 ("cats push things for attention/play") only if a solid vet/behaviour source is found; else cut the card (and per the bank, Wren's L10).
- Plan: ~2.5 h (cat paw animation is new).
