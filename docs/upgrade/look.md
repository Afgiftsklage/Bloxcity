# Look 2: the render look (lane `look`, December 2026)

On by default for every episode. Code: `web/src/engine/look.js`; numbers: `quality.js` -> `look2`; hooked up in `engine/stage.js`.

**Old picture back** (re-cutting a published video): `export const look = 1;` in the episode's `shots.js`, or `&look=1` in the page URL for a quick A/B.
Lighting preset names (`night`, `day`, `bedNight`, `bathNight`, `townDay` ...) are unchanged; look 2 scales whatever they set at draw time and restores it after the frame.

## What it does
| Part | What the viewer gets | Knob (`look2`) |
|---|---|---|
| Rim light | A cool edge from upper left and a warm one opposite, relative to the camera, so every shot has it. Characters and `stage.lib` creatures full strength, props 40 %, lit screens none | `night/day.rim`, `rim2` |
| Face fill + highlight shoulder | A face is never black and never clips to white. Faces cannot trigger the bloom | `fill`, `shoulder` |
| Background falloff | Set materials get darker and cooler behind the focus distance; glowing things keep their glow | `behind` |
| Soft shadows | Sharp where a foot touches, soft further away | `shadow` |
| Moonlight | Enters through the set's own window (`MoonGlass` or `*Win_Sky` mesh) and draws panes on the floor | `moon` |
| Depth of field | Thin-lens blur from the AO depth buffer; stronger in close-ups; no smear round the subject | `dof` |
| Tone and grade | Half ACES, half hue-true curve; white eyes and white walls are white, not cream; light vignette by day | `grade`, `exposure` |
| Quiet patterns | The plaid rug is mixed 50 % with a flat colour | `calm` |

## Rules for new shots
- **Focus.** Faces that look at the camera within about 1.2 m of the focus point stay sharp automatically. A prop up to 0.5 m in front of the focus stays sharp too. For an insert, set `focus` to the prop.
- **Do not add a front light because a face looks dark.** Fill is built in. For one beat: `stage.look2 = { hero: 1.4, behind: 1.3 }` in `base()` (rim + fill, background darkening; 1 = normal).
- **Glow** needs emissive above about 1.2 at exposure 1. Below that it reads as a lit screen without a halo.
- **A new indoor set** gets moonlight if its glass mesh is named `<Something>Win_Sky` and faces +z. Without one, the moon light is blocked completely.
- **Your own shadow-casting light:** leave `shadow.radius` alone (a default is used). Spot lights: near 0.5, far 9 and a negative radius.
- **A see-through mesh** (`transparent` and `depthWrite: false`, or additive) is ignored by AO and focus.
- **A very loud floor or wall pattern** goes in `look2.calm` by material name.
- `s.grade.uniforms` still has `warmth`, `saturation`, `vignette`; `contrast` is now an S-curve amount (0 = none), not a multiplier.

## Safety
- A shader that fails to compile stops the render with an error. Before, the object just vanished.
- The AO noise now has a fixed seed (both looks). It was random per page load, so frames from different render workers had different grain.
- The shadow filter replaces a block of three.js 0.170's shader. If a three.js update changes that block, a console warning says so and the stock filter is used.
