# mugfell: "It fell. By ITSELF." 😳
Source: research/2026-12-27-script-bank/it-fell-by-itself (bank, 27 Dec 2026), script-doctored 27 Dec after the wave-2 blind panel.
Panel fix: Panel fix: soften less, end on the coffee squirt. The rescue and the double mop (old L10-L12: 'I did! With my ELBOW!', 'Then YOU mop.', 'No. I did it. At 4:15.') are cut; Mom's direct question (old L09) moves before Bean's 'pencil cup' answer, so the lie answers her; the last line is Dottie's '...It's a FOUNTAIN.' over the squirt. Nothing added.

## State (27 Dec 2026)
- `script.json` is script-doctored from the bank script after the wave-2 blind panel (see `doctor` in script.json). Not seen or OKed by Mads. Not booked.
- Silent draft on ESTIMATED line lengths: `npm run quick -- mugfell --estimate --lock /tmp/render.lock`. Draft 24.2 s (estimates are brisk; real takes usually run longer).
  Copies: `/mnt/project-files/silent-drafts/mugfell/`.
- `npm run qa -- mugfell --pre`: everything passes except `mix` (expected: no audio bed in a silent draft). scene 1 to look at, framing 1 brief, snaps 1 frame to look at.
- `stage.lines.<id>.after` = seconds of wordless action after a line (new in autostage, 27 Dec), used for the silent loops and gags.

## After the ElevenLabs reset (1 Jan)
1. Run the jobs in `voice-jobs.json` with the connector (one take each, never retried), save to `voices_raw/`.
2. `npm run quick -- mugfell --draft` (real timings replace the estimates), judge the draft, then add the hand work below, then `npm run quick -- mugfell`.

## Hand work (quick can't stage these; delete AUTOSTAGED in line 1 of shots.js first)
- Frame 1: Bean's elbow knocks Mom's mug off the counter; it lands in two halves (mug prop + break swap). Dottie in the doorway.
- L03 (1.2 s pause): Dottie presses the halves together and stuffs pencils in; L04 sets the "pencil cup" on the table, label to camera.
- L08 (2.2 s pause): Mom pulls the pencils out and pours coffee; L09: the coffee squirts out of the crack in a long arc (particle/arc flipbook), still squirting under the card. This is the ending (panel fix) and must read big.
- LENGTH: 24 s on estimates, under the 30-45 s target, because the panel's cut (rescue + double mop) removed three lines and no lines may be added. Real takes usually add 15-25 %; if still short, give the pour/squirt and the pencil-cup gag more silent time rather than adding words.
- Plan: ~1.5 h.
