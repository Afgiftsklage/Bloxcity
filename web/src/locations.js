// Several sets in one episode (Secret Puppy season, 2026-12-10): shots.js exports
//   export const locations = { yard: { model: 'lib/set_frontyard.glb', light: 'yardNight', noCast, bounds }, bed: { main: true, light: 'bedNight' }, ... }
//   export const defaultLoc = 'bed';       and each beat may say  loc: 'yard'
// All sets sit at the stage origin; only the active one is visible. Each preset below adds its own lights (hidden while another set
// is active) and sets the shared lights/fog/exposure; main.js captures that state once and re-applies it on every frame of the set.
// The presets match the library thumbnails (web/src/lib-views.js: bedNight, kitchenLights, yardNight, hallNight).
const point = (s, THREE, c, i, p, d = 6) => { const l = new THREE.PointLight(c, i, d, 2); l.position.set(...p); s.scene.add(l); return l; };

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
  // the town by day (Secret Puppy Ep 3, 2026-12-11): a night-rigged stage (bedroom main set) can still show the daylight town.
  // Loads the day HDRI as background + environment, adds its own sun (shadow box follows s.sunFocus, set per frame in base()) and sky rim.
  async townDay(s, THREE, L) {
    const { RGBELoader } = await import('three/addons/loaders/RGBELoader.js'), D = s.Qday;
    const hdr = await new RGBELoader().loadAsync('/' + D.hdri.file), pm = new THREE.PMREMGenerator(s.renderer);
    s.scene.environment = pm.fromEquirectangular(hdr).texture; pm.dispose();
    hdr.mapping = THREE.EquirectangularReflectionMapping; s.scene.background = hdr; s.scene.backgroundIntensity = D.hdri.background;
    s.scene.backgroundRotation.y = s.scene.environmentRotation.y = D.hdri.rotation; s.scene.environmentIntensity = D.hdri.intensity;
    s.scene.fog = new THREE.Fog('#cfe6f7', 70, 240); s.renderer.toneMappingExposure = D.exposure;
    s.key.intensity = 0; s.practical.intensity = 0; s.rim.intensity = 0; s.hemi.intensity = D.hemi.intensity; s.hemi.color.set(D.hemi.sky); s.hemi.groundColor.set(D.hemi.ground);
    const sun = s.townSun = new THREE.DirectionalLight(D.sun.color, D.sun.intensity); sun.castShadow = true; sun.shadow.mapSize.set(D.sun.mapSize, D.sun.mapSize);
    sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.012; const h = 7; Object.assign(sun.shadow.camera, { left: -h, right: h, top: h, bottom: -h, near: 0.5, far: 60 });
    const rim = s.townRim = new THREE.DirectionalLight(D.rim.color, D.rim.intensity); s.scene.add(sun, sun.target, rim, rim.target);
    s.aimTownSun = (f) => { sun.target.position.set(...f); sun.position.set(f[0] + D.sun.offset[0], f[1] + D.sun.offset[1], f[2] + D.sun.offset[2]);
      rim.target.position.set(...f); rim.position.set(f[0] + D.rim.offset[0], f[1] + D.rim.offset[1], f[2] + D.rim.offset[2]); };
    s.aimTownSun([0, 0, 0]);
    L.root.traverse(o => { if (o.isMesh && o.material?.name === 'town_glass') { const m = o.material; m.transparent = true; m.opacity = 0.22; m.depthWrite = false; } });
    L.bloom = D.bloom;
  },
  // family bathroom in the evening (Secret Puppy Ep 4, 2026-12-16): warm ceiling lamp, a cool bounce off the tiles by the tub, door spill
  bathNight(s, THREE) {
    s.key.intensity = 8; s.practical.intensity = 0; s.rim.intensity = 0.5;
    for (const [c, i, p, d] of [['#fff1d6', 4.2, [0.1, 2.25, 0.1], 5.5], ['#d8f0ff', 1.8, [0.7, 1.3, -0.35], 2.6], ['#ffd9a0', 2.2, [1.3, 1.5, 0.9], 3.5], ['#ffe8c8', 1.4, [-0.6, 1.4, 1.2], 3.5]]) point(s, THREE, c, i, p, d);
  },
  // Inspector Squint, the family kitchen at dusk (look test 2026-12-22): warm table lamp in the frame against a cool dusk window.
  // Stage lights used: key = large warm lamp off screen left, rim = cool window light.  Added: squintLamp (the lamp in the frame, casts shadows)
  // and squintDome (soft sky, driven by engine/accum.js).  Sizes and positions belong to the table at world height L.table.
  squintDusk(s, THREE, L) {
    const T = s.squintTable ?? [0, 0.7, 0];
    s.renderer.toneMappingExposure = 1.22; s.scene.environmentIntensity = 0.09; s.practical.intensity = 0; s.scene.background = new THREE.Color('#0d1a24');
    s.hemi.intensity = 0.10; s.hemi.color.set('#6f9fb4'); s.hemi.groundColor.set('#3a3226');
    s.key.color.set('#ffd9ae'); s.key.intensity = 31; s.key.position.set(T[0] - 0.95, T[1] + 1.05, T[2] + 1.45); s.key.target.position.set(T[0] - 0.14, T[1] + 0.22, T[2] + 0.05); s.key.angle = 0.40; s.key.penumbra = 1;
    s.rim.color.set('#86c4e6'); s.rim.intensity = 2.5; s.rim.position.set(T[0] + 1.7, T[1] + 1.3, T[2] - 2.0); s.rim.target.position.set(...T);
    Object.assign(s.rim.shadow.camera, { left: -1, right: 1, top: 1, bottom: -1, near: 0.3, far: 6 }); s.rim.shadow.camera.updateProjectionMatrix();
    const lamp = s.squintLamp = new THREE.SpotLight('#ffc27a', 8.5, 0, 1.15, 0.7, 2); lamp.position.set(T[0] - 0.17, T[1] + 0.615, T[2] - 0.60); lamp.target.position.set(T[0] - 0.05, T[1], T[2] + 0.1); lamp.castShadow = true;
    lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -0.0008; lamp.shadow.normalBias = 0.003; lamp.shadow.camera.near = 0.12; lamp.shadow.camera.far = 3;
    const wall = s.squintGlow = new THREE.PointLight('#ffb765', 0.45, 3.2, 2); wall.position.set(T[0] - 0.17, T[1] + 0.52, T[2] - 0.75);
    const bounce = s.squintBounce = new THREE.PointLight('#ffe2b8', 0.32, 1.6, 2); bounce.position.set(T[0] - 0.16, T[1] + 0.10, T[2] + 0.62);          // lamp light coming back off the table into a face that looks down
    const dome = s.squintDome = new THREE.DirectionalLight('#9fc4cf', 0.70); dome.position.set(T[0], T[1] + 3, T[2]); dome.target.position.set(T[0], T[1] + 0.1, T[2]); dome.castShadow = true;
    dome.shadow.mapSize.set(1024, 1024); dome.shadow.bias = -0.0012; dome.shadow.normalBias = 0.004; Object.assign(dome.shadow.camera, { left: -0.95, right: 0.95, top: 0.95, bottom: -0.95, near: 0.5, far: 6 });
    s.scene.add(lamp, lamp.target, wall, bounce, dome, dome.target); L.bloom = { strength: 0.16, radius: 0.6, threshold: 0.95 };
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
  S.locs = {};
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
    const before = new Set(sc.children), base = env(), loc = { name, root, obj: n => objs.get(n), bounds: L.bounds ?? null };
    S.Qday = Q.day; await LOCATION_PRESETS[L.light]?.(S, THREE, loc);
    if (loc.bloom) { S.bloom.strength = loc.bloom.strength; S.bloom.radius = loc.bloom.radius; S.bloom.threshold = loc.bloom.threshold; }
    loc.lights = sc.children.filter(o => !before.has(o) && o.isLight); loc.lightI = loc.lights.map(l => l.intensity);
    loc.env = env(); put(base); for (const l of loc.lights) l.visible = false;
    S.locs[name] = loc;
  }
  S.setLocation = name => {
    const cur = S.locs[name]; if (!cur) throw new Error('unknown location ' + name);
    for (const l of Object.values(S.locs)) { const on = l === cur; l.root.visible = on; l.lights.forEach((x, i) => { x.visible = on; x.intensity = l.lightI[i]; }); }
    put(cur.env); S.loc = cur; S.locName = name;
  };
  S.setLocation(episode.defaultLoc ?? Object.keys(S.locs)[0]);
}
