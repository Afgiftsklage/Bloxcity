// Several sets in one episode (Secret Puppy season, 2026-12-10): shots.js exports
//   export const locations = { yard: { model: 'lib/set_frontyard.glb', light: 'yardNight', noCast, bounds }, bed: { main: true, light: 'bedNight' }, ... }
//   export const defaultLoc = 'bed';       and each beat may say  loc: 'yard'
// All sets sit at the stage origin; only the active one is visible. Each preset below adds its own lights (hidden while another set
// is active) and sets the shared lights/fog/exposure; main.js captures that state once and re-applies it on every frame of the set.
// The presets match the library thumbnails (web/src/lib-views.js: bedNight, kitchenLights, yardNight, hallNight).
const point = (s, THREE, c, i, p, d = 6) => { const l = new THREE.PointLight(c, i, d, 2); l.position.set(...p); s.scene.add(l); return l; };

async function town(s, THREE, L, mood) {
  const forced = new URLSearchParams(location.search).get('mood');       // ?mood=night on any episode page: look at the same shots in another mood
  s.key.intensity = 0; s.practical.intensity = 0; s.rim.intensity = 0;
  const { applyTown } = await import('./town-look.js'), look = applyTown(s, THREE, L.root, forced ?? mood, L.def ?? {}); await look.ready;
  const pane = n => { let o = null; L.root.traverse(x => { if (x.name === n) o = x; }); return o; }, bad = pane('ShopWindowBroken'), good = pane('ShopWindowGlass');
  if (bad && good) { bad.visible = !!L.def?.broken; good.visible = !bad.visible; for (const o of [bad, good]) if (s.rest.has(o)) s.rest.get(o).v = o.visible; }          // Pickle's window: the set holds both panes; broken: true on the location shows the cracked one
  L.bloom = look.bloom; L.far = 300; L.ownLight = true;                    // ownLight: the room's shadow-casting key and rim are switched off, not only dimmed (two shadow passes less)
}

export const LOCATION_PRESETS = {
  // kids' bedroom at night: nightlight + warm spill from the door side; the room key is softer than in room.glb
  bedNight(s, THREE) {
    s.key.intensity = 22; s.practical.intensity = 0;
    point(s, THREE, '#ffd98a', 2.2, [-0.77, 0.75, -1.9], 3.5); point(s, THREE, '#ffc089', 3, [0.6, 1.6, 1.8], 5);
  },
  // kitchen at dinner time: the pendant over the table is the practical (pale walls blow out under the full room key)
  kitchenNight(s, THREE) {
    s.key.intensity = 16; s.practical.intensity = 0;
    point(s, THREE, '#ffd9a0', 3.2, [-0.55, 1.7, 0.45], 4.5);
  },
  // snowy front yard at night: fog matched to the sky, moon key with shadows, porch + street lamps
  yardNight(s, THREE, L) {
    s.scene.fog = new THREE.Fog('#1b2547', 14, 38); s.scene.background = new THREE.Color('#1b2547');
    L.root.traverse(o => { if (o.isMesh && /^(SkyDome|SkyMoon)/.test(o.name)) { o.material.fog = false; o.material.color.set('#000'); o.material.emissiveIntensity = 1.0; } });
    s.key.intensity = 0; s.practical.intensity = 0; s.rim.intensity = 0; s.hemi.intensity = 0.55; s.hemi.color.set('#7f95d6'); s.hemi.groundColor.set('#cfd8ee');
    const moon = new THREE.DirectionalLight('#a9bcff', 1.1); moon.position.set(-14, 22, -30); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048);
    Object.assign(moon.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 80 }); moon.shadow.bias = -0.0008; s.scene.add(moon);
    point(s, THREE, '#ffcf8a', 4, [0.75, 2.0, 0.9], 6); point(s, THREE, '#ffd9a0', 1.5, [0, 1.3, -0.9], 3);
    point(s, THREE, '#ffe3a6', 14, [-6.5, 3.3, 10.3], 11); point(s, THREE, '#ffe3a6', 14, [6.5, 3.3, 10.3], 11);
  },
  // the town (town-look.js): sky, light, haze, surface detail, props and background people.  One line in an episode picks the mood:
  //   town: { model: 'lib/set_town.glb', light: 'townDay' | 'townDusk' | 'townNight' | 'townStorm', noCast, bounds, crowd: false, clear: [[x, z, r]], ... }
  // s.aimTownSun([x, y, z]) moves the sun's shadow box to the place of the action (base() of the episode calls it).
  townDay: (s, THREE, L) => town(s, THREE, L, 'day'), townDusk: (s, THREE, L) => town(s, THREE, L, 'dusk'), townNight: (s, THREE, L) => town(s, THREE, L, 'night'), townStorm: (s, THREE, L) => town(s, THREE, L, 'storm'),
  // family bathroom in the evening (Secret Puppy Ep 4, 2026-12-16): warm ceiling lamp, a cool bounce off the tiles by the tub, door spill
  bathNight(s, THREE) {
    s.key.intensity = 8; s.practical.intensity = 0; s.rim.intensity = 0.5;
    for (const [c, i, p, d] of [['#fff1d6', 4.2, [0.1, 2.25, 0.1], 5.5], ['#d8f0ff', 1.8, [0.7, 1.3, -0.35], 2.6], ['#ffd9a0', 2.2, [1.3, 1.5, 0.9], 3.5], ['#ffe8c8', 1.4, [-0.6, 1.4, 1.2], 3.5]]) point(s, THREE, c, i, p, d);
  },
  hallNight(s, THREE) {
    s.key.intensity = 0; s.practical.intensity = 0; s.rim.intensity = 0.6;
    for (const [c, i, p, d] of [['#ffd59a', 3.5, [0.9, 0.9, 1.7], 5], ['#ffd9a0', 2.5, [1.6, 1.2, -0.3], 3], ['#9fb4ff', 1.6, [0, 1.6, -3.0], 4], ['#ffc089', 2, [0, 2.2, 2.5], 5]]) point(s, THREE, c, i, p, d);
  },
};

// called once from main.js after the stage is built
export async function initLocations(stage, episode, THREE, Q) {
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js'), gl = new GLTFLoader(), S = stage, sc = S.scene;
  const env = () => ({ fog: sc.fog, bg: sc.background, bgI: sc.backgroundIntensity, envI: sc.environmentIntensity, exp: S.renderer.toneMappingExposure,
    key: [S.key.intensity, S.key.color.clone()], rim: [S.rim.intensity, S.rim.color.clone()], hemi: [S.hemi.intensity, S.hemi.color.clone(), S.hemi.groundColor.clone()],
    envMap: sc.environment, bgRot: sc.backgroundRotation.y, envRot: sc.environmentRotation.y, bloom: [S.bloom.strength, S.bloom.radius, S.bloom.threshold],
    prac: S.practical?.intensity ?? 0, ceil: S.ceiling?.intensity ?? 0, door: S.doorSpill?.intensity ?? 0 });
  const put = e => {
    sc.environment = e.envMap; sc.backgroundRotation.y = e.bgRot; sc.environmentRotation.y = e.envRot; [S.bloom.strength, S.bloom.radius, S.bloom.threshold] = e.bloom;
    sc.fog = e.fog; sc.background = e.bg; sc.backgroundIntensity = e.bgI; sc.environmentIntensity = e.envI; S.renderer.toneMappingExposure = e.exp;
    S.key.intensity = e.key[0]; S.key.color.copy(e.key[1]); S.rim.intensity = e.rim[0]; S.rim.color.copy(e.rim[1]);
    S.hemi.intensity = e.hemi[0]; S.hemi.color.copy(e.hemi[1]); S.hemi.groundColor.copy(e.hemi[2]);
    if (S.practical) S.practical.intensity = e.prac; if (S.ceiling) S.ceiling.intensity = e.ceil; if (S.doorSpill) S.doorSpill.intensity = e.door;
  };
  S.locs = {}; S.charDefs = episode.characters; const far0 = S.camera.far, roomLights = [S.key, S.rim, S.practical, S.ceiling, S.doorSpill].filter(Boolean);
  for (const [name, L] of Object.entries(episode.locations)) {
    let root;
    if (L.main) root = S.room;
    else {
      root = (await gl.loadAsync('/models/' + L.model)).scene; sc.add(root);
      const noCast = L.noCast ?? /^(Wall_|Ceiling|Skirting|Curtain)/;
      root.traverse(o => {
        S.rest.set(o, { p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone(), v: o.visible });
        if (o.isMesh) { o.castShadow = !noCast.test(o.name) && !noCast.test(o.parent?.name || ''); o.receiveShadow = true;
          const m = o.material; if (m.map) m.map.anisotropy = 8; const tint = Q.tints[m.name]; if (tint?.noMap) { m.map = null; m.color.set(tint.color); m.needsUpdate = true; } else if (tint) m.color.set(tint);
          if (!S.mats[m.name]) S.mats[m.name] = m; }
      });
    }
    const objs = new Map(); root.traverse(o => { if (o.name && !objs.has(o.name)) objs.set(o.name, o); });
    const before = new Set(sc.children), base = env(), loc = { name, root, obj: n => objs.get(n), bounds: L.bounds ?? null, def: L };
    S.Qday = Q.day; await LOCATION_PRESETS[L.light]?.(S, THREE, loc);
    if (loc.bloom) { S.bloom.strength = loc.bloom.strength; S.bloom.radius = loc.bloom.radius; S.bloom.threshold = loc.bloom.threshold; }
    loc.lights = sc.children.filter(o => !before.has(o) && o.isLight); loc.lightI = loc.lights.map(l => l.intensity);
    loc.env = env(); put(base); for (const l of loc.lights) l.visible = false;
    S.locs[name] = loc;
  }
  S.setLocation = name => {
    const cur = S.locs[name]; if (!cur) throw new Error('unknown location ' + name);
    for (const l of Object.values(S.locs)) { const on = l === cur; l.root.visible = on; l.lights.forEach((x, i) => { x.visible = on; x.intensity = l.lightI[i]; }); }
    put(cur.env); for (const l of roomLights) l.visible = !cur.ownLight;
    const far = cur.far ?? far0; if (S.camera.far !== far) { S.camera.far = far; S.camera.updateProjectionMatrix(); }
    S.loc = cur; S.locName = name;
  };
  S.setLocation(episode.defaultLoc ?? Object.keys(S.locs)[0]);
}
