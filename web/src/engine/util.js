export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const sat = x => clamp(x, 0, 1);
export const smooth = t => { t = sat(t); return t * t * (3 - 2 * t); };
export const easeOut = t => 1 - Math.pow(1 - sat(t), 3);
export const easeIn = t => Math.pow(sat(t), 3);
export const easeInOut = t => { t = sat(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export const backOut = t => { t = sat(t); const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
// progress of a sub-interval [a,b] of t
export const seg = (t, a, b) => sat((t - a) / (b - a));
export const rad = d => d * Math.PI / 180;
// deterministic smooth noise in [-1,1] (sum of incommensurate sines) — used for handheld drift
export const wobble = (t, seed = 0) => (Math.sin(t * 1.31 + seed * 12.9898) + Math.sin(t * 2.17 + seed * 78.233) * 0.6 + Math.sin(t * 3.71 + seed * 37.719) * 0.3) / 1.9;
export const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
// seeded noise with rests, in [-1,1]: a new value every `step` s, eased over the first `move` share and then held (living things re-settle, they don't sway like a pendulum)
export const settle = (t, step, seed, move = 0.45) => { const u = t / step + seed * 7.3, i = Math.floor(u), r = j => hash(j * 1.37 + seed * 91.7) * 2 - 1; return lerp(r(i - 1), r(i), smooth((u - i) / move)); };
// lid closure 0..1 of one blink, u = seconds since it started (5 frames: down fast, up slower)
export const blinkAt = u => u < 0 || u > 0.17 ? 0 : u < 0.05 ? smooth(u / 0.05) : u < 0.09 ? 1 : 1 - smooth((u - 0.09) / 0.08);
// closure of a character that blinks at irregular moments (about every `per` s, sometimes twice)
export const blinks = (t, seed, per = 2.9) => { const i = Math.floor(t / per + seed * 5); let b = 0; for (const j of [i - 1, i]) { const at = (j + 0.15 + 0.6 * hash(j * 7.7 + seed * 23) - seed * 5) * per; b = Math.max(b, blinkAt(t - at), hash(j * 3.3 + seed) > 0.75 ? blinkAt(t - at - 0.26) : 0); } return b; };
