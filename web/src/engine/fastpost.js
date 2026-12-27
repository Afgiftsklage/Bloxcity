// Render speed-ups that leave the picture alone (pipeline lane, Dec 2026). Installed from main.js after stage.init; `?nofast` in the page URL
// switches them off for an A/B. They wrap whatever passes the stage has, so new passes need nothing here.
//   1. Shadow maps once per frame. three.js redraws every shadow map in each renderer.render(scene): the beauty pass, the GTAO normals pass and
//      the depth-of-field depth pass each did it, though nothing moves in between.
//   2. 4x MSAA only where there are edges. The composer's two buffers were both multisampled, so every full-screen pass (copy, AO blend, DOF, bloom)
//      wrote 4 samples per pixel and resolved them again, all four always equal. Now the scene is drawn into the MSAA buffer and the rest uses plain ones.
export function fastPost(stage) {
  const r = stage.renderer, comp = stage.composer, msaa = comp.renderTarget1; if (!msaa?.samples) return false;
  const plain = () => { const t = msaa.clone(); t.samples = 0; return t; }, A = plain(), B = plain(); comp.renderTarget2.dispose(); comp.renderTarget2 = A;
  comp.swapBuffers = function () { const t = this.readBuffer; this.readBuffer = this.writeBuffer; this.writeBuffer = t === msaa ? (this.readBuffer === A ? B : A) : t; };
  const render = comp.render.bind(comp), sm = r.shadowMap;
  comp.render = dt => {
    comp.readBuffer = msaa; comp.writeBuffer = A;      // RenderPass draws into readBuffer; the first swapping pass reads it and never gets it back as a target
    const auto = sm.autoUpdate; sm.autoUpdate = false; sm.needsUpdate = !stage._shadowsFresh; stage._shadowsFresh = false;       // drawn by the first scene pass, reused by the others (speed.js reuse: or already drawn by the mirror floor this frame)
    const off = []; stage.scene.traverseVisible(l => { if (l.isLight && l.intensity === 0) off.push(l); }); for (const l of off) l.visible = false;
    try { render(dt); } finally { for (const l of off) l.visible = true; sm.autoUpdate = auto; sm.needsUpdate = false; }
  };
  for (const p of comp.passes) if (p.gtaoMaterial && p.pdMaterial) { lean(p.gtaoMaterial); lean(p.pdMaterial); }
  return true;
}
//   4. (in fastPost) Lights at intensity 0 leave the shader. Sets keep their unused lamps around (town and bathroom scenes: 5-6 of ~11 lights are off, two of
//      them with 2048 px soft shadows) and three computes every one of them for every pixel.
//   3. The AO and its blur turn 60+ depth samples per pixel into 3D points with full 4x4 matrix products. A perspective matrix is mostly zeros
//      (the 16:9 version's off-axis terms are kept), so the same points come from a few multiplications.
const LEAN = [
  [`vec4 clipSpacePosition = vec4(vec3(screenPosition, depth) * 2.0 - 1.0, 1.0);
			vec4 viewSpacePosition = cameraProjectionMatrixInverse * clipSpacePosition;
			return viewSpacePosition.xyz / viewSpacePosition.w;`,
   `vec3 q = vec3(screenPosition, depth) * 2.0 - 1.0; mat4 I = cameraProjectionMatrixInverse;
			return vec3(I[0][0] * q.x + I[3][0], I[1][1] * q.y + I[3][1], I[3][2]) / (I[2][3] * q.z + I[3][3]);`],
  [`vec4 sampleClipPos = cameraProjectionMatrix * vec4(sampleViewPos, 1.);
			vec2 sampleUv = sampleClipPos.xy / sampleClipPos.w * 0.5 + 0.5;`,
   `vec2 sampleUv = (vec2(cameraProjectionMatrix[0][0], cameraProjectionMatrix[1][1]) * sampleViewPos.xy + cameraProjectionMatrix[2].xy * sampleViewPos.z) / -sampleViewPos.z * 0.5 + 0.5;`],
];
function lean(mat) { let s = mat.fragmentShader; for (const [a, b] of LEAN) s = s.replace(a, b); if (s !== mat.fragmentShader) { mat.fragmentShader = s; mat.needsUpdate = true; } }

// Every worker browser made its own random noise for the ambient-occlusion blur (three's GTAOPass calls Math.random), so neighbouring frames, drawn by
// different workers, had different grain in every corner: a faint shimmer in the video and bits spent on it. One fixed noise for all.
export function fixedNoise(stage) {
  const real = Math.random; let a = 20261222; Math.random = () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  try { for (const p of stage.composer.passes) if (p.pdNoiseTexture && p.generateNoise) { p.pdNoiseTexture.dispose(); p.pdNoiseTexture = p.generateNoise(); p.pdMaterial.uniforms.tNoise.value = p.pdNoiseTexture; } }
  finally { Math.random = real; }
}
