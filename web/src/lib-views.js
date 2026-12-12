import { TOWN_CAST } from './town-cast.js';
import * as life from './town-life.js';
import { loadGifts, Gift } from './giftbox.js';
// Camera setups for the library viewer (web/lib.html?view=<id>). One entry per asset thumbnail / smoke test.
// Positions are stage metres; v1 Bean (scale 1) is 0.86 m tall.
const night = (stage, THREE, extra = []) => {
  for (const [c, i, p, d] of extra) { const l = new THREE.PointLight(c, i, d ?? 6, 2); l.position.set(...p); stage.scene.add(l); }
};
// kitchen at night: pendant over the table is the practical, the room key is dimmed (pale walls blow out at 50)
const kitchenLights = (s, THREE) => { s.key.intensity = 16; s.practical.intensity = 0; night(s, THREE, [['#ffd9a0', 3.2, [-0.55, 1.7, 0.45], 4.5]]); };
const KITCHEN_NOCAST = /^(Wall_|Ceiling|Skirting|KitchenWin_|KitchenDoor_Stub|Pendant|FridgeLight|OvenGlow|Curtain)/;
// snowy night exterior: fog matched to the sky horizon, unlit sky dome, moon + porch + street lamps
const YARD_NOCAST = /^(Ground|SkyDome|SkyMoon|TreeLine|SnowTreeLine|Road|Sidewalk|FrontPath|Xmas|FrontDoor_Stub|StreetLamp.*Bulb|PorchLight|N\d)/;
const yardNight = (s, THREE) => {
  s.scene.fog = new THREE.Fog('#1b2547', 14, 38); s.scene.background = new THREE.Color('#1b2547');
  s.scene.traverse(o => { if (o.isMesh && /^(SkyDome|SkyMoon)/.test(o.name)) { o.material.fog = false; o.material.color.set('#000'); o.material.emissiveIntensity = 1.0; } });
  s.key.intensity = 0; s.practical.intensity = 0; s.rim.intensity = 0; s.hemi.intensity = 0.55; s.hemi.color.set('#7f95d6'); s.hemi.groundColor.set('#cfd8ee');
  const moon = new THREE.DirectionalLight('#a9bcff', 1.1); moon.position.set(-14, 22, -30); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048);
  Object.assign(moon.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 80 }); moon.shadow.bias = -0.0008; s.scene.add(moon);
  night(s, THREE, [['#ffcf8a', 4, [0.75, 2.0, 0.9], 6], ['#ffd9a0', 1.5, [0, 1.3, -0.9], 3], ['#ffe3a6', 14, [-6.5, 3.3, 10.3], 11], ['#ffe3a6', 14, [6.5, 3.3, 10.3], 11]]);
};
const sweep = (look) => ({ set: { model: 'lib/set_frontyard.glb', noCast: YARD_NOCAST }, setup: yardNight, cam: { pos: [0, 1.15, 5.5], look, fov: 50 } });
const BED_NOCAST = /^(Wall_|Ceiling|Skirting|BedroomWin_|BedroomDoor_Stub|Curtain|NightLight|GlowStar|UnderBed|ClosetDark|CeilingLamp)/;
const bedNight = (s, THREE) => { s.key.intensity = 22; s.practical.intensity = 0; night(s, THREE, [['#ffd98a', 2.2, [-0.77, 0.75, -1.9], 3.5], ['#ffc089', 3, [0.6, 1.6, 1.8], 5]]); };
const HALL_NOCAST = /^(Wall_|Ceiling|Skirting|HallWin_|Hall.*_Stub|FrontDoorIn_Stub|HallLamp|HallCeilingLamp|Wainscot)/;
const hallNight = (s, THREE) => { s.key.intensity = 0; s.practical.intensity = 0; s.rim.intensity = 0.6; night(s, THREE, [['#ffd59a', 3.5, [0.9, 0.9, 1.7], 5], ['#ffd9a0', 2.5, [1.6, 1.2, -0.3], 3], ['#9fb4ff', 1.6, [0, 1.6, -3.0], 4], ['#ffc089', 2, [0, 2.2, 2.5], 5]]); };

// THE TOWN ("In This Town" universe): daylight preset + fog to the horizon; townDusk turns on windows, lamps and a low orange sun.
export const TOWN_SET = { model: 'lib/set_town.glb', lighting: 'day', far: 260, noCast: /^(TownGround|TownFar|TownBunting|ShopWindow|ShopLight|FountainWater)/ };
export const TOWN_LAMPS = [[-40, 3.72, -3], [-30, 3.72, -3], [-14, 3.72, -3], [14, 3.72, -3], [30, 3.72, -3], [40, 3.72, -3], [-35, 3.72, 3], [-26, 3.72, 3], [-10, 3.72, 3], [0, 3.72, 3], [10, 3.72, 3], [26, 3.72, 3], [35, 3.72, 3],
  [-6.6, 3.72, -6.4], [6.6, 3.72, -6.4], [-6.6, 3.72, -18.6], [6.6, 3.72, -18.6]];
export const townDay = (s, THREE, { wide = false, broken = false } = {}) => {
  s.scene.fog = new THREE.Fog('#cfe6f7', 70, 240);
  const g = n => s.obj(n); g('ShopWindowBroken').visible = broken; g('ShopWindowGlass').visible = !broken;
  if (s.mats.town_glass) { s.mats.town_glass.transparent = true; s.mats.town_glass.opacity = 0.22; s.mats.town_glass.depthWrite = false; }
  const h = wide ? 34 : 12; Object.assign(s.key.shadow.camera, { left: -h, right: h, top: h, bottom: -h, far: 90 }); s.key.shadow.camera.updateProjectionMatrix();
  s.fx.dof = !wide;
};
export const townDusk = (s, THREE, opt = {}) => {
  townDay(s, THREE, opt); s.scene.fog.color.set('#e9a98a');
  s.key.color.set('#ff9a5a'); s.key.intensity = 2.2; s.rim.color.set('#8fa0ff'); s.rim.intensity = 1.0; s.hemi.intensity = 0.35; s.hemi.color.set('#ffb38a'); s.hemi.groundColor.set('#5a5a8a');
  s.scene.backgroundIntensity = 0.45; s.scene.environmentIntensity = 0.32; s.renderer.toneMappingExposure = 0.8;
  const lit = (m, c, i) => { if (s.mats[m]) { s.mats[m].emissive.set(c); s.mats[m].emissiveIntensity = i; } };
  lit('town_win', '#ffd27a', 1.6); lit('town_shopwin', '#ffe2a8', 1.8); lit('town_lamp', '#ffe9b0', 3.0); lit('town_shoplight', '#fff1cf', 3.0);
  s.townLamps = TOWN_LAMPS.filter(p => Math.abs(p[0]) < 16).map(p => { const l = new THREE.PointLight(opt.lampColor ?? '#ffd9a0', 9, 11, 2); l.position.set(p[0], p[1] - 0.3, p[2]); s.scene.add(l); return l; });
};
const CAST_IDS = ['pickle', 'baker', 'postie', 'officer', 'mayor', 'grandma', 'grandpa', 'builder', 'florist', 'teen', 'jogger', 'boss', 'dad', 'mum', 'fishmonger', 'artist', 'kid_cap', 'kid_pigtails', 'kid_backpack', 'kid_afro'];
const pick = ids => Object.fromEntries(ids.map(i => [i, TOWN_CAST[i]]));
const lineup = (s, ids, x0, z) => ids.forEach((id, i) => s[id].at(-1.7 + (i % 5) * 0.85 + (i > 4 ? 0.42 : 0), z + (i > 4 ? -1.0 : 0.6), 0).pose({ arms: [0, 6, 0], head: [0, (4.5 - i) * 4, 0] }).expr(i % 3 === 0 ? { mouth: 'smile', eyes: 'happy' } : {}));
// a street scene in front of Pickle's: kid in the middle, shopkeeper in the doorway, everybody else stopped to look
const crowd = (s) => {
  const spots = { kid_cap: [-9.9, -3.3, 20], kid_pigtails: [-9.1, -3.0, -30], pickle: [-9.2, -4.9, 10], mum: [-8.2, -3.6, -50], officer: [-11.6, -3.4, 60], baker: [-12.4, -2.9, 70], postie: [-7.4, -2.8, -70],
    mayor: [-10.8, -1.6, 160], grandma: [-12.0, -1.5, 130], grandpa: [-12.9, -1.9, 110], builder: [-6.6, -3.9, -80], florist: [-8.4, -1.4, 200], teen: [-13.4, -3.6, 80], jogger: [-5.6, -2.9, -85], boss: [-14.2, -2.6, 85],
    dad: [-6.9, -1.6, 215], fishmonger: [-13.6, -4.6, 60], artist: [-4.8, -3.6, -80], kid_backpack: [-9.6, -1.9, 170], kid_afro: [-11.3, -2.6, 100] };
  for (const [id, [x, z, f]] of Object.entries(spots)) s[id]?.at(x, z, f).pose({ arms: [0, 6, 0] });
  s.kid_cap?.pose({ arms: [20, 30, 0] }).expr({ eyes: 'wide', brows: 'worried', mouth: 'grit' }); s.pickle?.pose({ armR: [60, 20, 0] }).expr({ brows: 'angry' });
  s.obj('ShopDoor_Pivot').rotation.y = -1.6;
};
const townSun = (s, focus) => { s.key.target.position.set(...focus); };
export const VIEWS = {
  // THE TOWN
  // the present with no name (giftbox.py): shut it is a present, open it is a monster; next to it the same box as an ordinary present with a name on it
  ...Object.fromEntries([['gift_shut', 0, 0, -8], ['gift_peek', 24, 0, -8], ['gift_roar', 62, 1, -8], ['gift_side', 62, 1, 40]].map(([id, lid, tongue, yaw]) => [id, { set: TOWN_SET, chars: pick(['kid_cap']),
    async setup(s, T) { townDusk(s, T); const kit = await loadGifts(T); const g = new Gift(s, T, kit.monster, { tint: '#1E7A4C' }), p = new Gift(s, T, kit.plain, { tint: '#3B6FD9', ribbon: '#F2C14E' });
      g.place(0, -3.6, yaw).open(lid).eyes(lid > 30 ? 1 : 0).tag('', 1); p.place(1.5, -4.6, -20, 0.8).open(0).tag('LILY', 1); s.kid_cap.at(2.4, -3.3, -60).pose({ arms: [10, 20, 0] }).expr({ eyes: 'wide', brows: 'worried' });
      if (tongue) g.tongueTo([2.4, 0.55, -3.3], 1, 0); s.fill = s.addLight('point', { color: '#ffe0bd', distance: 9, pos: [0.5, 1.9, -1.2] }); s.fill.intensity = 12; },
    cam: { pos: [0.35, 0.75, -1.9], look: [0.05, 0.42, -3.6], fov: 44 } }])),
  // GRAVITY PACK (gravity.py, dec05b): the mayor's net over the square, his iron boots, soup blob, feather, hat
  gravity_net: { set: TOWN_SET, chars: pick(['mayor', 'kid_cap']), props: [{ file: 'lib/prop_gravity_pack.glb', pos: [0, 0, -16.4] }],
    setup(s, T) { townDay(s, T, { wide: true }); s.mayor.at(0.8, -12.6, 10); s.kid_cap.at(-0.6, -12.2, 20); for (const n of ['IronBootL', 'IronBootR', 'SoupBowl', 'SoupBlob', 'Feather', 'FloatHat', 'TetherRing']) s.lib[n].visible = false; },
    cam: { pos: [0.5, 1.3, -5.2], look: [0, 4.6, -16.4], fov: 62 } },
  gravity_props: { set: TOWN_SET, chars: pick(['mayor']), props: [{ file: 'lib/prop_gravity_pack.glb', pos: [-4.0, 0, -12.0] }],
    setup(s, T) { townDay(s, T); s.mayor.at(-0.5, -5.9, 25); s.lib.NetRoot.visible = false;
      for (const [n, leg] of [['IronBootL', s.mayor.legL], ['IronBootR', s.mayor.legR]]) { leg.add(s.lib[n]); s.lib[n].position.set(0, -0.403, 0.0); }
      const lay = { SoupBowl: [0.0, 0, -5.5], SoupBlob: [0.0, 0.45, -5.5], Feather: [0.3, 0.3, -5.3], FloatHat: [0.38, 0, -5.9], TetherRing: [0.2, 0.04, -5.1] };
      for (const [n, p] of Object.entries(lay)) { s.scene.attach(s.lib[n]); s.lib[n].position.set(...p); } },
    cam: { pos: [-0.1, 0.8, -3.3], look: [-0.12, 0.55, -5.8], fov: 52 } },
  town_main: { set: TOWN_SET, setup(s, T) { townDay(s, T); }, cam: { pos: [-2.5, 1.5, 3.6], look: [-9, 2.2, -6], fov: 55 } },
  town_square: { set: TOWN_SET, setup(s, T) { townDay(s, T, { wide: true }); }, cam: { pos: [1.6, 2.2, 3.8], look: [0, 4.2, -20], fov: 55 } },
  town_cast_a: { set: TOWN_SET, chars: pick(CAST_IDS.slice(0, 10)), setup(s, T) { townDay(s, T); lineup(s, CAST_IDS.slice(0, 10), -3.4, -6.2); }, cam: { pos: [0, 1.5, 1.2], look: [0, 0.8, -6.2], fov: 46 } },
  town_cast_b: { set: TOWN_SET, chars: pick(CAST_IDS.slice(10)), setup(s, T) { townDay(s, T); lineup(s, CAST_IDS.slice(10), -3.4, -6.2); }, cam: { pos: [0, 1.5, 1.2], look: [0, 0.8, -6.2], fov: 46 } },
  town_crowd: { set: TOWN_SET, chars: pick(CAST_IDS), setup(s, T) { townDay(s, T, { broken: true }); crowd(s); }, cam: { pos: [-7.2, 1.35, 1.9], look: [-10.6, 1.25, -4.2], fov: 52, focus: [-9.6, 1.0, -3.2] } },
  town_crowd_dusk: { set: TOWN_SET, chars: pick(CAST_IDS), setup(s, T) { townDusk(s, T, { broken: true }); crowd(s); }, cam: { pos: [-7.2, 1.35, 1.9], look: [-10.6, 1.25, -4.2], fov: 52, focus: [-9.6, 1.0, -3.2] } },
  town_crowd_high: { set: TOWN_SET, chars: pick(CAST_IDS), setup(s, T) { townDusk(s, T, { wide: true, broken: true }); crowd(s); }, cam: { pos: [-9, 13, 13], look: [-8, 0.5, -5], fov: 50 } },
  town_street: { set: TOWN_SET, setup(s, T) { townDay(s, T, { wide: true }); }, cam: { pos: [-16.5, 1.6, 0.8], look: [20, 2.6, -1.5], fov: 50 } },
  town_shop_broken: { set: TOWN_SET, setup(s, T) { townDay(s, T, { broken: true }); s.obj('ShopDoor_Pivot').rotation.y = -1.2; }, cam: { pos: [-10.6, 1.3, -1.6], look: [-11.6, 1.6, -5.2], fov: 50 } },
  town_dusk: { set: TOWN_SET, setup(s, T) { townDusk(s, T); }, cam: { pos: [-3.5, 1.5, 3.8], look: [-9, 2.4, -6], fov: 55 } },
  town_roofs: { set: TOWN_SET, setup(s, T) { townDusk(s, T, { wide: true }); }, cam: { pos: [-6, 22, 26], look: [-4, 1, -6], fov: 50 } },
  town_vehicles: { set: TOWN_SET, chars: pick(['postie', 'kid_cap', 'jogger']), props: [{ file: 'lib/prop_town_vehicles.glb' }],
    setup(s, T) { townDay(s, T, { wide: true }); const put = (n, x, z, r) => { s.lib[n].position.set(x, 0, z); s.lib[n].rotation.y = r; };
      put('Car', 3.5, 1.2, Math.PI / 2); put('Van', -2.5, -1.3, -Math.PI / 2); put('Bus', 9.5, -1.2, -Math.PI / 2); put('Bicycle', 1.2, 3.3, Math.PI / 2); put('Scooter', 0.2, 3.9, 0.4); put('IceCreamCart', -1.6, 3.6, Math.PI * 0.8);
      s.postie.at(-0.6, 3.6, 150); s.kid_cap.at(-2.4, 4.2, 40).pose({ armR: [70, 10, 0] }); s.jogger.at(2.4, 3.7, 90).pose({ legL: 30, legR: -30, armL: [-30, 6, 0], armR: [30, 6, 0] }); },
    cam: { pos: [1.0, 2.4, -4.4], look: [1.5, 0.7, 2.2], fov: 62 } },
  town_props: { set: TOWN_SET, chars: pick(['kid_pigtails', 'grandma']), props: [{ file: 'lib/prop_town_pack.glb', pos: [-4.2, 0, -6.6] }],
    setup(s, T) { townDay(s, T); s.kid_pigtails.at(-3.3, -7.6, 10); s.grandma.at(1.9, -7.7, -15); const g = s.lib.Sunglasses; s.grandma.head.add(g); g.position.set(0, 0.112, 0.152); g.rotation.set(0, 0, 0); },
    cam: { pos: [0.2, 1.5, -2.2], look: [0.2, 0.6, -6.9], fov: 62 } },
  // TOWN LIFE (animated, node tools/render-lib-clip.mjs town_life): everyday street, then a ball goes through the shop window at 5.0 s
  town_life: { set: TOWN_SET, chars: pick(CAST_IDS), props: [{ file: 'lib/prop_town_vehicles.glb', pos: [0, -50, 0] }, { file: 'lib/prop_town_pack.glb', pos: [0, -50, 0] }], duration: 9,
    setup(s, T) { townDay(s, T, { wide: true }); s.fx.dof = false; for (const n of ['Car', 'Van', 'Bus', 'Bicycle', 'PigeonRoot', 'DogRoot', 'Ball', 'BalloonsRoot']) s.scene.attach(s.lib[n]); for (const n of ['Van', 'Bicycle']) s.lib[n].position.set(0, -50, 0); s.kid_backpack.hold('balloons', s.lib.BalloonsRoot, true, 'L'); s.lib.BalloonsRoot.position.set(0, -0.3, 0); s.lib.BalloonsRoot.scale.setScalar(0.8); },
    frame(s, t, T) {
      const B = 5.0, hit = t >= B, shop = [-11.2, 1.6, -5.2];
      s.obj('ShopWindowBroken').visible = hit; s.obj('ShopWindowGlass').visible = !hit; life.townAmbient(s, t, { wind: 0.7 });
      // traffic
      life.drive(s.lib, 'Car', [[-40, 1.25], [30, 1.25]], life.travel(t, -3.2, 7.5, { accel: 1.5 }), t);
      life.drive(s.lib, 'Bus', [[32, -1.25], [-60, -1.25]], life.travel(t, -6.5, 6.0, { accel: 1.5 }), t);        // passes before the window breaks
      // walkers (they stop and turn when the window breaks)
      const stopD = (v, t0) => life.travel(Math.min(t, B + 0.25), t0, v), walkOrStare = (ch, path, v, t0, gait, extra = {}) => { life.walk(ch, path, stopD(v, t0), t, { gait, moving: 1 - life.spring(t - B - 0.2, 0, 7) * 0 - (hit ? T.MathUtils.smoothstep(t, B, B + 0.4) : 0), ...extra });
        if (hit) { life.react(ch, t, B + 0.15 + ch.seed * 0.3, 'turn', { to: [shop[0], shop[2]] }); } };
      walkOrStare(s.postie, [[-19, -3.2], [-2, -3.2]], 1.3, -4.2, 'walk');
      walkOrStare(s.grandma, [[-4.5, -3.9], [-16, -3.9]], 0.55, -6, 'shuffle');
      walkOrStare(s.kid_pigtails, [[-3.2, -3.0], [-9.0, -2.9], [-9.4, -1.0]], 1.5, 0.0, 'skip');
      walkOrStare(s.boss, [[-16, 3.4], [2, 3.4]], 1.6, -4.5, 'brisk');
      walkOrStare(s.kid_backpack, [[-13.8, -2.9], [-6, -2.9]], 0.9, -1.5, 'walk', { carry: 'L' });
      life.dog(s.lib, t, { at: [s.kid_backpack.group.position.x + 0.55, 0, s.kid_backpack.group.position.z + 0.35], heading: hit ? 60 : 90, dist: hit && t > B + 0.4 ? null : stopD(0.9, -1.5), excited: hit ? 1 : 0.4, sit: T.MathUtils.smoothstep(t, B + 0.6, B + 1.1) });
      life.stroll(s.jogger, t, [[-30, 3.9], [12, 3.9]], { speed: 3.0, offset: 0.18 });
      // people standing around
      s.mum.at(-6.6, -3.7, 0); s.dad.at(-5.7, -3.5, 0); if (!hit) life.chat(s.mum, s.dad, t); else for (const c of [s.mum, s.dad]) { life.idle(c, t, { look: shop, attention: 1 }); life.react(c, t, B + 0.1 + c.seed * 0.3, 'turn', { to: [shop[0], shop[2]] }); }
      s.officer.at(-13.2, -3.1, 100); life.idle(s.officer, t, { look: hit ? shop : null, attention: 1 }); if (hit) life.react(s.officer, t, B + 0.2, 'turn', { to: [shop[0], shop[2]] });
      s.mayor.at(-8.2, -1.2 - 2.0, 200); life.idle(s.mayor, t, { mood: 'happy', look: hit ? shop : [-3, 1.5, 3], attention: hit ? 1 : 0.5 });
      s.pickle.at(-9.3, -4.75, 0); life.idle(s.pickle, t, {}); if (hit) life.react(s.pickle, t, B + 0.5, 'facepalm', { hold: 2.5 });
      s.florist.at(-14.6, -4.0, 130); life.idle(s.florist, t, { mood: 'calm' }); s.teen.at(-15.3, -3.2, 60); life.idle(s.teen, t, { mood: 'bored' });
      s.kid_cap.at(-11.0, -1.7, 185); life.idle(s.kid_cap, t, { mood: hit ? 'nervous' : 'happy' }); if (!hit) s.kid_cap.pose({ armR: [T.MathUtils.lerp(-60, 110, T.MathUtils.smoothstep(t, 4.4, 4.9)), 10, 0], torso: [T.MathUtils.lerp(-8, 14, T.MathUtils.smoothstep(t, 4.5, 4.9)), 0, 0] }); else life.react(s.kid_cap, t, B + 0.9, 'hideFace', { hold: 3 });
      for (const [id, x, z, f] of [['baker', -17.5, -3.8, 80], ['grandpa', -7.4, 3.3, 200], ['builder', -4.2, 3.5, 215], ['fishmonger', -12.6, 3.4, 170], ['artist', -1.8, -3.6, -80], ['kid_afro', -8.6, 3.9, 190]]) { s[id].at(x, z, f); life.idle(s[id], t, { look: hit ? shop : null, attention: 1 }); }
      // the ball: thrown at 4.9, through the window at 5.0
      const u = T.MathUtils.clamp((t - 4.88) / 0.14, 0, 1), bp = t < 4.88 ? [-10.75, 1.25, -1.95] : [T.MathUtils.lerp(-10.75, -11.9, u), 1.25 + 0.5 * Math.sin(u * 2.2), T.MathUtils.lerp(-1.95, -5.6, u)];
      s.lib.Ball.position.set(...bp); s.lib.Ball.rotation.x = -t * 14; s.lib.Ball.visible = t > 4.3 && u < 1;
      // reactions ripple out from the window
      const crowd = CAST_IDS.filter(i => !['kid_cap', 'pickle', 'jogger'].includes(i));
      if (hit) { life.crowdReact(s, crowd, t, B + 0.05, 'gasp', [shop[0], shop[2]], { hold: 0.9 }); life.crowdLook(s, crowd, t, B + 0.3, shop); }
      life.pigeon(s.lib, t, { at: [-9.6, 0, -2.1], heading: 140, peck: !hit, fly: (t - B - 0.05) / 1.6 });
    },
    cam: t => ({ pos: [-6.3 - t * 0.05, 1.55, 1.9 - t * 0.06], look: [-10.3, 1.15, -4.0], fov: 56 }) },
  town_park: { set: TOWN_SET, setup(s, T) { townDay(s, T, { wide: true }); }, cam: { pos: [35.8, 1.7, 5.5], look: [36.5, 1.6, 16], fov: 60 } },
  town_sweep_east: { set: TOWN_SET, setup(s, T) { townDay(s, T, { wide: true }); }, cam: { pos: [0, 1.5, 0], look: [40, 2.5, 0], fov: 55 } },
  town_sweep_west: { set: TOWN_SET, setup(s, T) { townDay(s, T, { wide: true }); }, cam: { pos: [0, 1.5, 0], look: [-40, 2.5, 0], fov: 55 } },
  town_sweep_south: { set: TOWN_SET, setup(s, T) { townDay(s, T, { wide: true }); }, cam: { pos: [21, 1.5, -6], look: [21, 2.5, 40], fov: 55 } },
  town_sweep_north: { set: TOWN_SET, setup(s, T) { townDay(s, T, { wide: true }); }, cam: { pos: [-21, 1.5, 6], look: [-21, 2.5, -40], fov: 55 } },
  town_sweep_high: { set: TOWN_SET, setup(s, T) { townDay(s, T, { wide: true }); }, cam: { pos: [0, 30, 10], look: [30, 6, -40], fov: 60 } },

  // GATE: standard hinged door in a doorway cut into room.glb's front wall, next to v1 Bean
  gate: {
    set: { model: 'room.glb' },
    chars: { bean: { scale: 1.0, skin: '#F7C59A' } },
    props: [{ file: 'lib/door_std.glb', pos: [0.75, 0, 2.4], rotY: 180 }],
    cuts: [{ wall: 'Wall_Front', x: 0.75, w: 1.17, h: 2.1, skirting: 'Skirting_Front' }],
    setup(s, THREE) {
      s.bean.at(-0.1, 1.8, 165).pose({ head: [4, -28, 0], armR: [8, 6, 0] }).expr({ eyes: 'wide', brows: 'worried' });
      s.lib.DoorStd_Pivot.rotation.y = -55 * Math.PI / 180;
      night(s, THREE, [['#ffc089', 7, [0.4, 1.9, 0.6]], ['#9fb4ff', 1.4, [0.9, 1.2, 3.0], 2.5]]);
    },
    cam: { pos: [-0.35, 1.0, -1.1], look: [0.35, 1.0, 2.4], focus: [-0.05, 0.75, 1.8] },
  },
  // KITCHEN: wide, fridge + candy jar hero
  kitchen: {
    set: { model: 'lib/set_kitchen.glb', noCast: KITCHEN_NOCAST },
    chars: {},
    setup(s, THREE) { kitchenLights(s, THREE); },
    cam: { pos: [-1.95, 1.62, 2.05], look: [0.35, 0.95, -1.6], fov: 50 },
  },
  // KITCHEN STORY TEST: Dec 3 "candy too high" — Bean with the toy grabber, Dottie watching, jar on the fridge
  kitchen_grabber: {
    set: { model: 'lib/set_kitchen.glb', noCast: KITCHEN_NOCAST },
    chars: { bean: { scale: 1.0, skin: '#F7C59A' }, dottie: { scale: 1.12, skin: '#F2B890' } },
    props: [{ file: 'lib/prop_grabber.glb' }],
    setup(s, THREE) {
      s.bean.at(1.25, -0.95, 200).pose({ armR: [172, 4, 0], armL: [20, 10, 0], head: [28, 0, 0] }).expr({ eyes: 'wide', mouth: 'grit' });
      const g = s.lib.Grabber; g.position.set(0, -0.27, 0.02); g.rotation.set(0, 0, 0); s.bean.hold('grabber', g);
      s.dottie.at(0.45, -0.55, 130).pose({ head: [22, 15, 0], arms: [30, 12, 0] }).expr({ eyes: 'wide' });
      s.lib.FridgeDoorPivot && (s.obj('FridgeDoorPivot').rotation.y = 0.0);
      kitchenLights(s, THREE);
    },
    cam: { pos: [0.05, 0.75, 1.15], look: [1.25, 1.25, -1.7], focus: [1.25, 0.75, -0.95], fov: 44 },
  },
  // fridge open: interior light check
  kitchen_fridge: {
    set: { model: 'lib/set_kitchen.glb', noCast: KITCHEN_NOCAST },
    setup(s, THREE) {
      s.obj('FridgeDoorPivot').rotation.y = 100 * Math.PI / 180; s.obj('OvenDoorPivot').rotation.x = 0.0;
      kitchenLights(s, THREE); night(s, THREE, [['#eaf6ff', 1.2, [1.6, 1.0, -1.2], 1.8]]);
    },
    cam: { pos: [0.7, 1.05, 0.6], look: [1.55, 0.8, -1.8], fov: 44 },
  },
  // WEARABLES: Bean's monster costume + Mom's Santa suit (Dec 5), in the cozy room
  wearables: {
    set: { model: 'room.glb' },
    chars: { bean: { model: 'lib/char_bean_monster', scale: 1.0, skin: '#F7C59A' }, mom: { model: 'lib/char_mom_santa', scale: 1.65, skin: '#EDB48C' } },
    setup(s, THREE) {
      s.bean.at(-0.12, 0.95, 15).pose({ armL: [70, 25, 0], armR: [70, 25, 0], head: [5, 0, 0] }).expr({ eyes: 'angry', mouth: 'grin' });
      s.mom.at(0.55, 0.1, -15).pose({ armR: [40, 10, 0], head: [-8, 10, 0] }).expr({ eyes: 'happy' });
      night(s, THREE, [['#ffc089', 6, [0.0, 1.6, 2.0], 5]]);
    },
    cam: { pos: [0.12, 1.0, 2.3], look: [0.15, 0.95, 0.3], focus: [0.1, 0.9, 0.45], fov: 56 },
  },
  wearables_bean: {
    set: { model: 'room.glb' },
    chars: { bean: { model: 'lib/char_bean_monster', scale: 1.0, skin: '#F7C59A' } },
    setup(s, THREE) { s.bean.at(0.2, 0.3, 25).pose({ armL: [80, 30, 0], armR: [80, 30, 0] }).expr({ eyes: 'angry', mouth: 'grin' }); night(s, THREE, [['#ffc089', 5, [0.4, 1.4, 1.6], 4]]); },
    cam: { pos: [0.45, 0.8, 1.75], look: [0.2, 0.6, 0.3], fov: 40 },
  },
  // PRESENTS + TREE (Dec 6): dropped into room.glb without changing it; one lid open
  presents: {
    set: { model: 'room.glb' },
    props: [{ file: 'lib/prop_tree.glb', pos: [-1.6, 0, 0.5], noCast: /Tier|TreeLight|Star/ }, { file: 'lib/prop_presents.glb', pos: [-1.15, 0, 1.3], rotY: 25 }],
    setup(s, THREE) {
      s.lib.Present_XLLidPivot.rotation.x = -105 * Math.PI / 180;
      night(s, THREE, [['#ffc089', 7, [-0.4, 1.5, 1.9], 4.5], ['#ffd27a', 1.6, [-1.2, 1.0, 1.0], 2.2]]);
    },
    cam: { pos: [0.95, 1.45, 2.3], look: [-1.1, 0.7, 0.7], focus: [-0.9, 0.5, 1.1], fov: 56 },
  },
  // FRONT YARD (Dec 6 B): hero view + the camera sweep every exterior must pass (no visible world edge)
  frontyard: {
    set: { model: 'lib/set_frontyard.glb', noCast: YARD_NOCAST },
    chars: { bean: { scale: 1.0, skin: '#F7C59A' }, dottie: { scale: 1.12, skin: '#F2B890' } },
    setup(s, THREE) {
      yardNight(s, THREE);
      s.bean.at(-0.45, 4.6, 180).pose({ head: [18, 0, 0] }); s.dottie.at(0.5, 4.9, 195).pose({ head: [20, 0, 0] });
    },
    cam: { pos: [1.1, 1.25, 9.6], look: [0, 2.3, 0], focus: [0, 0.8, 4.7], fov: 54 },
  },
  frontyard_sweep_house: sweep([0, 1.6, 0]),
  frontyard_sweep_street: sweep([0, 1.3, 20]),
  frontyard_sweep_left: sweep([-20, 1.3, 5.5]),
  frontyard_sweep_right: sweep([20, 1.3, 5.5]),
  frontyard_sweep_up: { ...sweep([0, 6, 18]), cam: { pos: [0, 0.4, 6], look: [3, 5, 16], fov: 60 } },
  // BEDROOM (Dec 8): wide with the closet ajar, and the under-bed / door test
  bedroom: {
    set: { model: 'lib/set_bedroom.glb', noCast: BED_NOCAST },
    chars: { bean: { scale: 1.0, skin: '#F7C59A' } },
    setup(s, THREE) {
      bedNight(s, THREE); s.obj('ClosetDoorR_Pivot').rotation.y = 35 * Math.PI / 180;
      s.bean.at(-1.5, -0.9, 30, 0.38).sit().pose({ head: [0, 35, 0] }).expr({ eyes: 'wide', brows: 'worried' });
    },
    cam: { pos: [1.15, 1.35, 2.15], look: [-0.7, 0.75, -1.3], focus: [-1.4, 0.9, -0.9], fov: 60 },
  },
  bedroom_door: {
    set: { model: 'lib/set_bedroom.glb', noCast: BED_NOCAST },
    setup(s, THREE) { bedNight(s, THREE); s.obj('BedroomDoor_Pivot').rotation.y = -100 * Math.PI / 180; s.obj('ToyChestLidPivot').rotation.x = -95 * Math.PI / 180; },
    cam: { pos: [-1.5, 1.1, -0.6], look: [1.8, 0.9, 1.4], fov: 54 },
  },
  // HALLWAY (Dec 12): looking down the hall from the front door, one door ajar, kid sneaking
  hallway: {
    set: { model: 'lib/set_hallway.glb', noCast: HALL_NOCAST },
    chars: { bean: { scale: 1.0, skin: '#F7C59A' } },
    setup(s, THREE) {
      hallNight(s, THREE); s.obj('HallDoorR1_Pivot').rotation.y = -60 * Math.PI / 180; s.obj('ClockPendulumPivot').rotation.z = 0.2;
      s.bean.at(0.15, 0.6, 165).pose({ legL: 25, legR: -15, armL: [25, 10, 0], armR: [-20, 10, 0], head: [0, -25, 0] }).expr({ eyes: 'wide', brows: 'worried' });
    },
    cam: { pos: [0.35, 1.05, 3.1], look: [-0.1, 0.95, -2.5], focus: [0.15, 0.8, 0.6], fov: 54 },
  },
  hallway_front: {
    set: { model: 'lib/set_hallway.glb', noCast: HALL_NOCAST },
    setup(s, THREE) { hallNight(s, THREE); s.obj('FrontDoorIn_Pivot').rotation.y = -70 * Math.PI / 180; },
    cam: { pos: [-0.3, 1.1, -2.6], look: [0.1, 1.0, 3.5], fov: 54 },
  },
  // CREATURES at scale 0.5 next to Bean, plus the cat
  creatures: {
    set: { model: 'room.glb' },
    chars: { bean: { scale: 1.0, skin: '#F7C59A' }, ginger: { model: 'lib/char_gingerbread', scale: 0.5, skin: '#B8743B' },
             helper: { model: 'lib/char_helper', scale: 0.5, skin: '#F2C9A0' }, soldier: { model: 'lib/char_toysoldier', scale: 0.5, skin: '#F5CBA7' } },
    props: [{ file: 'lib/char_cat.glb', pos: [0.35, 0, 1.15], rotY: -40 }],
    setup(s, THREE) {
      s.bean.at(-0.55, 0.55, 20).pose({ head: [-20, 0, 0] }).expr({ eyes: 'wide', mouth: 'o' });
      s.ginger.at(-0.05, 0.75, -10).pose({ armL: [0, 40, 0], armR: [0, 40, 0] }).expr({ eyes: 'happy', mouth: 'grin' });
      s.helper.at(0.3, 0.6, -20).pose({ armR: [150, 10, 0] }).expr({ mouth: 'grin' });
      s.soldier.at(0.62, 0.45, -25).pose({ armR: [120, -20, 0] });
      night(s, THREE, [['#ffc089', 6, [0.2, 1.4, 2.0], 4]]);
    },
    cam: { pos: [0.2, 0.75, 2.3], look: [0.2, 0.42, 0.5], focus: [0.2, 0.3, 0.65], fov: 62 },
  },
  // PUPPY (Secret Puppy season, Dec 10): Waffles in the bedroom with Dottie, Bean and the cat for scale
  puppy: {
    set: { model: 'lib/set_bedroom.glb', noCast: BED_NOCAST },
    chars: { bean: { scale: 1.0, skin: '#F7C59A' }, dottie: { scale: 1.12, skin: '#F2B890' } },
    props: [{ file: 'lib/char_puppy.glb', pos: [0.05, 0, 0.55], rotY: 50 }, { file: 'lib/char_cat.glb', pos: [-0.75, 0, -0.1], rotY: 35 }],
    setup(s, THREE) {
      bedNight(s, THREE); s.obj('ClosetDoorR_Pivot').rotation.y = 70 * Math.PI / 180;
      s.dottie.at(0.45, 0.2, -30).pose({ head: [25, 0, 0], armL: [40, 0, 0], armR: [40, 0, 0] }).expr({ eyes: 'happy', mouth: 'grin' });
      s.bean.at(-0.35, -0.35, 20).pose({ head: [20, 0, 0] }).expr({ eyes: 'wide', mouth: 'o' });
    },
    cam: { pos: [0.1, 0.9, 2.2], look: [0.0, 0.55, 0.0], focus: [0.05, 0.25, 0.55], fov: 58 },
  },
  // BATHROOM (Secret Puppy ep 4): Waffles in the tub, Dottie at the tub, Bean in the doorway
  bathroom: {
    set: { model: 'lib/set_bathroom.glb', noCast: /^(Wall_|Ceiling|Skirting|BathWin_|BathDoor_Stub|CeilingLamp|BathWater|FloodWater|Tiles_|TileCap_)/ },
    chars: { bean: { scale: 1.0, skin: '#F7C59A' }, dottie: { scale: 1.12, skin: '#F2B890' } },
    props: [{ file: 'lib/char_puppy.glb', pos: [0.5, 0.4, -1.18], rotY: 25 }],
    setup(s, THREE) {
      s.key.intensity = 18; s.practical.intensity = 0;
      night(s, THREE, [['#fff1d6', 3.4, [0, 2.3, 0], 4.5], ['#ffd9a0', 2, [1.2, 1.4, 1.2], 4]]);
      s.obj('BathDoor_Pivot').rotation.y = -80 * Math.PI / 180; s.obj('FloodWater').visible = false;
      s.dottie.at(-0.45, -0.75, 125).pose({ armL: [70, 0, 0], armR: [70, 0, 0], head: [15, 0, 0] }).expr({ eyes: 'happy', mouth: 'grin' });
      s.bean.at(1.0, 0.45, 235).pose({ head: [0, 10, 0] }).expr({ eyes: 'wide', mouth: 'o' });
    },
    cam: { pos: [-0.55, 1.6, 1.5], look: [0.25, 0.7, -0.9], focus: [0.4, 0.6, -1.0], fov: 72 },
  },
  // LIVING ROOM (Secret Puppy eps 5/17/24/28): Waffles peeking from under the sofa, the cat in its basket
  livingroom: {
    set: { model: 'lib/set_livingroom.glb', noCast: /^(Wall_|Ceiling|Skirting|LivingWin_|LivingDoor_Stub|Curtain|CeilingLamp|UnderSofa|LampShade|TVScreen)/ },
    chars: { bean: { scale: 1.0, skin: '#F7C59A' }, dottie: { scale: 1.12, skin: '#F2B890' } },
    props: [{ file: 'lib/char_puppy.glb', pos: [-0.88, 0, 0.65], rotY: 90 }, { file: 'lib/char_cat.glb', pos: [0.55, 0.13, -1.55], rotY: 20 }],
    setup(s, THREE) {
      s.key.intensity = 18; s.practical.intensity = 0;
      night(s, THREE, [['#ffe0b0', 3.2, [2.2, 1.6, -1.8], 4.5], ['#fff1d6', 2.4, [0, 2.3, 0.3], 5]]);
      s.dottie.at(-0.35, -0.35, 40).pose({ head: [0, -35, 0], armR: [60, 0, 0] }).expr({ eyes: 'wide', mouth: 'grin' });
      s.bean.at(0.75, 0.05, 0).pose({ head: [10, -40, 0] }).expr({ eyes: 'wide', brows: 'worried' });
    },
    cam: { pos: [1.6, 1.05, 2.15], look: [-0.4, 0.6, -0.9], focus: [0.1, 0.6, 0.0], fov: 68 },
  },
  // SHADOW MONSTER glimpse: in the bedroom closet, only the eyes and grin pop
  shadow_monster: {
    set: { model: 'lib/set_bedroom.glb', noCast: BED_NOCAST },
    props: [{ file: 'lib/char_shadow.glb', pos: [1.82, 0.08, -0.95], rotY: -90 }],
    setup(s, THREE) { bedNight(s, THREE); s.key.intensity = 8; s.obj('ClosetDoorL_Pivot').rotation.y = -30 * Math.PI / 180; s.obj('ClosetDoorR_Pivot').rotation.y = 85 * Math.PI / 180; },
    cam: { pos: [-0.9, 0.85, -0.5], look: [1.7, 0.85, -1.1], fov: 46 },
  },
  shadow_monster_lit: {
    set: { model: 'room.glb' },
    props: [{ file: 'lib/char_shadow.glb', pos: [0.2, 0, 0.5], rotY: 0 }],
    setup(s, THREE) { night(s, THREE, [['#ffc089', 8, [0.4, 1.6, 2.0], 5]]); },
    cam: { pos: [0.3, 0.8, 2.25], look: [0.2, 0.55, 0.5], fov: 44 },
  },
  // INFLATABLE SANTA in the snowy yard
  inflatable_santa: {
    set: { model: 'lib/set_frontyard.glb', noCast: YARD_NOCAST },
    chars: { bean: { scale: 1.0, skin: '#F7C59A' } },
    props: [{ file: 'lib/prop_inflatable_santa.glb', pos: [3.4, 0, 4.0], rotY: -15 }],
    setup(s, THREE) { yardNight(s, THREE); s.lib.SantaSway.rotation.z = 0.08; s.bean.at(2.2, 5.6, 140).pose({ head: [25, 0, 0] }).expr({ eyes: 'wide' }); },
    cam: { pos: [1.2, 1.55, 7.9], look: [3.2, 1.25, 4.0], focus: [3.2, 1.4, 4.0], fov: 50 },
  },
  // PROP PACK on the kitchen table
  props: {
    set: { model: 'lib/set_kitchen.glb', noCast: KITCHEN_NOCAST },
    props: [{ file: 'lib/prop_pack.glb', pos: [-0.55, 0.625, 0.45] }],
    setup(s, THREE) {
      kitchenLights(s, THREE);
      const lay = { Phone: [-0.27, 0.012, -0.05, 0.3], Walkie: [-0.1, 0.025, 0.12, -0.3], PauseRemote: [0.1, 0.016, -0.08, 0.2], Mug: [0.3, 0, 0.05, 0] };
      for (const [n, [x, y, z, r]] of Object.entries(lay)) { const o = s.lib[n]; o.position.set(x, y, z); if (n !== 'Mug') o.rotation.set(-Math.PI / 2, 0, r, 'YXZ'); o.rotation.y = r; }
      s.obj('FruitBowl').visible = false; for (let i = 0; i < 4; i++) s.obj('Fruit' + i).visible = false; s.obj('Banana').visible = false;
    },
    cam: { pos: [-0.55, 1.15, 1.05], look: [-0.55, 0.64, 0.45], fov: 46 },
  },
};
