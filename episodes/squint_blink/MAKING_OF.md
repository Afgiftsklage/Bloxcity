# Making of squint_blink (22-23 Dec 2026)

Test of the "hidden reason" pet-mystery format (research: /mnt/project-files/research/2026-12-22-format-outliers/README.md). Mads said "Yeah do that" to one test; he OKed the silent picture draft on 22 Dec ("yeah its good the video").

- Story: Pebble the cat slow-blinks at Squint; he calls her a rival detective and arrests her under the laundry basket; Wren shows a slow blink is a cat's smile (fact card cites Humphrey et al. 2020, Scientific Reports). Squint is wrong by his own method; Wren finds the reason. No red: there is no crime.
- New: `web/src/squint-cat.js` (procedural clay cat: sit/stand/lie, slow blink, rub), `purr` SFX in tools/synth-audio.mjs.
- Film finish compared on the clay look (off vs on still): only light grain, kept on. No impact frame: the story is calm and has no hard hit.
- Voices: ElevenLabs rejected every generation on 22 Dec (18:00-21:00 CPH) with "Query rejected by admin query settings (code 411)", nothing charged; it worked again at 23:45. 11 lines, about 200 credits. Squint = gp2rSbqxEecjPRwvTPCw, Wren = dmWfLQZJq7wNPv9WmtiM (+3.5 st). pocketsphinx had to be pip-installed for align-words; L01 and L08 word starts set by hand from ElevenLabs' own timings.
- Gotchas: the cat Tube normals were inverted (black cat) until the ring angle was negated; Wren looked bald when her head pitched down 40 degrees (scalp to camera), 22 is fine; Squint lying prone needs E(90,0,0) with head E(-80) for the lens to face the camera.
- Listen to: L01 (gasp + loud whisper), L03 (gasp), L08 (stunned whisper), L11 ("muffled").
QA PASSED: OK TO SHIP once the review pictures look right (34.3 s, 98 MB)
