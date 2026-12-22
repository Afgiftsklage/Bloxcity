// Runs inside the page (tools/squint-lift-stills.mjs <out> check): every number is measured on the finished poses, film frames 0-299.
(() => {
  const s = BT.stage, T = s.THREE, PRE = 45, q = s.squint, w = s.wren, V = T.Vector3, out = [], r1 = x => Math.round(x * 1000 * 10) / 10; BT.png(PRE);
  // radius of his coat (chest + skirt) by height and angle, in torso space
  const tab = new Map(), B = 48, add = o => { const p = o.geometry.attributes.position, m = q.torso.matrixWorld.clone().invert().multiply(o.matrixWorld), v = new V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); const k = Math.round(v.y / 0.008) + '|' + Math.floor((Math.atan2(v.x, v.z) + Math.PI) / 6.28319 * B) % B; tab.set(k, Math.max(tab.get(k) ?? 0, Math.hypot(v.x, v.z))); } };
  q.group.updateWorldMatrix(true, true); add(q.group.getObjectByName('TorsoMesh')); const R = (y, a) => { const k = Math.round(y / 0.008), j = Math.floor((a + Math.PI) / 6.28319 * B) % B; let v = 0; for (const d of [-1, 0, 1]) for (const e of [-1, 0, 1]) v = Math.max(v, tab.get((k + d) + '|' + (j + e + B) % B) ?? 0); return v; };
  const rows = []; let prev = null;
  for (let f = 0; f < 300; f++) {
    BT.pose(f + PRE); s.scene.updateMatrixWorld(true); const row = { f, t: f / 30, miss: r1(s.miss ?? 0), y: r1(q.group.position.y) }, inv = q.torso.matrixWorld.clone().invert(), v = new V();
    row.soles = ['LeftSole', 'RightSole'].map(n => { const o = q.group.getObjectByName(n), p = o.geometry.attributes.position; let lo = 9; for (let i = 0; i < p.count; i += 5) lo = Math.min(lo, v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).y); return r1(lo); });
    row.feet = ['LeftShoe', 'RightShoe'].map(n => w.group.getObjectByName(n).getWorldPosition(new V()).toArray().map(r1));
    let deep = 0, touch = 0, n = 0; for (const side of ['Left', 'Right']) { const h = w.group.getObjectByName(side + 'Hand_hold'); if (!h.visible) continue; const p = h.geometry.attributes.position; for (let i = 0; i < p.count; i += 3) { v.fromBufferAttribute(p, i).applyMatrix4(h.matrixWorld).applyMatrix4(inv); if (v.y < 0.03 || v.y > 0.33) continue; n++; const d = (R(v.y, Math.atan2(v.x, v.z)) - Math.hypot(v.x, v.z)) * q.scale; if (d > 0) { touch++; deep = Math.max(deep, d); } } }
    row.hand = n ? [r1(deep), Math.round(touch / n * 100)] : null;
    const head = w.headPos(new V()), lens = q.group.getObjectByName('Lens').getWorldPosition(new V()); row.gap = r1(head.distanceTo(lens)); rows.push(row);
  }
  const pr = (s.prints ?? []).map(p => ({ f: p.f - PRE, k: p.k, x: +p.x.toFixed(3), z: +p.z.toFixed(3), h: r1(p.h), pair: p.pair })), held = rows.filter(r => r.f >= 73 && !(r.f >= 174 && r.f <= 186)), L = rows.filter(r => r.f >= 72);
  const text = ['prints (film frame, foot, x, z):', ...pr.map(p => `  ${p.f} ${p.k} ${p.x} ${p.z} sole ${p.h} mm${p.pair ? '  STAMP' : ''}`),
    'soles by frame 66-82:', ...rows.slice(66, 82).map(r => `  ${r.f} L ${r.soles[0]} R ${r.soles[1]} mm`), 'soles by frame 170-190:', ...rows.slice(170, 190).map(r => `  ${r.f} L ${r.soles[0]} R ${r.soles[1]} mm`),
    `out of reach while holding: max ${Math.max(...L.map(r => r.miss))} mm at frames ${L.filter(r => r.miss > 3).map(r => r.f).join(',').slice(0, 200)}`,
    `hand inside his coat: deepest ${Math.max(...rows.map(r => r.hand?.[0] ?? 0))} mm; share of hand points inside, mean ${(L.reduce((a, r) => a + (r.hand?.[1] ?? 0), 0) / L.length).toFixed(1)} %`,
    `her face to his lens (centres): min ${Math.min(...L.map(r => r.gap))} mm at ${L.reduce((a, r) => r.gap < a.gap ? r : a).f}`,
    `her ankles: lowest ${Math.min(...rows.flatMap(r => r.feet.map(p => p[1])))} mm`, 'foot marks L/R every 15 frames:', ...rows.filter(r => r.f % 15 === 0).map(r => `  ${r.f} ${r.feet.map(p => p.join(',')).join('  ')}`)].join('\n');
  return { text, rows, prints: pr };
})()
