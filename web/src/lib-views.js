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
export const VIEWS = {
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
