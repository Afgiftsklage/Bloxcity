// VFX demo (22 Dec 2026): "When your sister blames the DOG" (dec18) unchanged, plus the engine/vfx.js switches, for a before/after.
// dec18 itself is a finished Short and stays as it was. Render: node tools/render-frames.mjs vfxdemo --from 240 --to 420
export * from '../dec18/shots.js';
export const vfx = { blur: 8, film: true };
export const fx = [
  { at: 'w:mom:candy', do: 'impactframe' }, { at: 'w:mom:candy', do: 'hitstop' },        // Mom: "...my Christmas CANDY?!"
  { at: 'w:busted:busted', do: 'impactframe' }, { at: 'w:busted:busted', do: 'hitstop' }, // "BUSTED!"
];
