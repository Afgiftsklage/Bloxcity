// Fingerprint of everything the mix was built from (timing, cues, voice files): check-mix and render-video use it to spot a master that no longer fits the timeline.
import fs from 'node:fs'; import { hash } from './dsp.mjs';
export const mixSignature = (tl, dir) => hash(JSON.stringify([tl.duration, tl.voices, tl.cues, tl.music, tl.captions.length, tl.voices.map(v => hash(fs.readFileSync(`${dir}/${v.file}`).toString('latin1')))])).toString(16);
