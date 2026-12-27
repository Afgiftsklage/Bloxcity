# onefry: Mom's "Just ONE" Fry 🍟
Source: research/2026-12-27-script-bank/mom-just-one-fry (bank, 27 Dec 2026), script-doctored 27 Dec after the wave-2 blind panel.
Panel fix: Panel fix: hide where the taped fry ends. L04/L05/L09 notes no longer show the tape reaching Mom's cake plate or the plate moving; the far end is first seen on L10 ('Why is my CAKE moving?'). All 13 lines and captions unchanged.

## State (27 Dec 2026)
- `script.json` is script-doctored from the bank script after the wave-2 blind panel (see `doctor` in script.json). Not seen or OKed by Mads. Not booked.
- Silent draft on ESTIMATED line lengths: `npm run quick -- onefry --estimate --lock /tmp/render.lock`. Draft 27.8 s (estimates are brisk; real takes usually run longer).
  Copies: `/mnt/project-files/silent-drafts/onefry/`.
- `npm run qa -- onefry --pre`: everything passes except `mix` (expected: no audio bed in a silent draft). scene 1 to look at, framing 2 brief, snaps clean.
- `stage.lines.<id>.after` = seconds of wordless action after a line (new in autostage, 27 Dec), used for the silent loops and gags.

## After the ElevenLabs reset (1 Jan)
1. Run the jobs in `voice-jobs.json` with the connector (one take each, never retried), save to `voices_raw/`.
2. `npm run quick -- onefry --draft` (real timings replace the estimates), judge the draft, then add the hand work below, then `npm run quick -- onefry`.

## Hand work (quick can't stage these; delete AUTOSTAGED in line 1 of shots.js first)
- Dinner table + plates of fries (autostage hides the room table; bring it back with `stage.keep` or a hand set) and Mom's cake on a counter OFF frame until L10.
- The taped giant fry: a long thin yellow spline coiled on the table, unspooling hand over hand on L07 (2.5 s pause there). Its far end must stay off frame until L10 (panel fix).
- L10: cake plate sliding along the counter and dropping into Dottie's hands (new shot on the counter; the first time we see it).
- Mom plucking fries on L01/L02; Bean's bite on L13.
- Plan: ~2 h; spline fry + cake slide are the core gag. Real takes should bring it to ~32-34 s.
