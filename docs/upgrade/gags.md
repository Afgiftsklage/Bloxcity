# Gag kit (27 Dec 2026)

Physical comedy beats as reusable staged actions, written in `script.json` and staged with no episode code.

## Use

1. Add `"stage": { "gags": [ ... ] }` to the episode's `script.json` (format and every action in the header of `web/src/engine/gags.js`).
   Optional `"stage": { "marks": { "mom": [x, z] } }` moves the cast's standing spots.
2. `npm run quick -- <ep> --estimate --lock /tmp/render.lock` (silent draft) or the normal voiced run. Autostage writes the gags into `shots.js`
   (`const G = makeGags([...])`), adds an insert shot per gag, impact/dust effects, track keys for `move` gags, and lists library props in `export const props`.
3. `node tools/gagcheck.mjs <ep>`: STAGING (shots.js is exactly what autostage prints, so no hand staging), CHANGE (picture changes at least every 4 s,
   frame diff on the draft MP4), GAGS (a shuffled contact sheet `qa/gags.jpg` + `qa/gags-brief.md` for a blind reader, key in `qa/gags-key.json`).
   Score a reader's answer with `node tools/gagcheck.mjs <ep> --score "A=L07,B=L03"`.
4. `npm run qa -- <ep> --pre` as usual (the mix check always fails on a silent draft: there is no audio yet).

Actions: place, reveal, hide, hold, bite (`who`: the hand lifts it to the mouth, the biter turns to camera, a chunk goes with crumbs; `left` = what stays), throw, slide, drop, push, pop, squirt, reel, follow, move (a character, `fall` for a tumble), lie, pratfall, reach, paw (Squint's cat), shake, spin, grow, level (the thermometer column).
Props: table, counter, plate, fries, fry, cake, mug (with `text`), mughalf, pencils, balloon, feather, remote, bowl, bag, sock, badge, jar, fruitbowl, cushion, box, ball, phone, bell, broom, bucket, duster, tray, pizzabox (`open` 0..1), slice, thermometer (with `level` gags: `to` 0..1, `drip`), blanket,
long paths giantfry / rope / tape, and `lib:<name>` for a library GLB.

Per gag: `repeat: "name"` (beats the script repeats on purpose; gagcheck --score counts same-name lines as one and prints the strict score too; mark them before a reader sees the sheet), `insert: false` (no insert shot), `keep: "L09"` (hold the insert over later lines), `fx` (extra effect), `until` (end on a time, e.g. a balloon bursting on a word).
Times use when.js: `b:l03+0.4` (beat start), `e:l03` (beat end incl. pause), `s:l03` (end of the spoken words), `w:l03:word`.

## Lessons

- A page error in the scene (an unknown preset, a typo) does not fail fast: lint and check-scene stall for minutes. Check `autostage --print` and one test frame first.
- Hand props read at phone size only at about twice real size (fry, cushion).
- A held prop raised high ends up inside the head unless it sits forward of the face.
- Lying or falling characters talking = NO FACE in check-scene: let them fall after their words (`s:` anchor) or give the pratfall a `dur` to get up.
- Effects or gags placed after the video's end are left out with a warning; anchor late gags to `s:` of the last line.
- Two inserts of the same kind back to back fail shotlint as look-alikes: autostage now steps size and angle.
