import { Zone } from '../js/world/zone.js'; import { ZONES, HUB_DAY } from '../js/data/zones.js'; import { Rig } from '../js/gfx/rig.js'; import { buildHero, animHero } from '../js/models/hero.js'; import { lighthouseGeo } from '../js/models/props.js'; import { toon } from '../js/gfx/toon.js';
export default async function ({ E, rigs, q, THREE, U }) {
  E.scene.children.filter(c => c.isMesh).forEach(c => E.scene.remove(c)); const t0 = performance.now(); let d = ZONES[q.get('z0') || 'hub']; if (q.get('day')) d = { ...d, ...HUB_DAY, pal: { ...d.pal, ...HUB_DAY.pal } };
  const Z = new Zone(d, E, { grass: +(q.get('g') || 1) }); window.Z = Z; Z.activate(); console.log('zone', d.id, Math.round(performance.now() - t0), 'ms', 'size', Z.x1 - Z.x0, Z.z1 - Z.z0, 'grass', Z.grassN, 'cols', Z.col.length);
  if (d.lighthouse) { const L = d.lighthouse, m = new THREE.Mesh(lighthouseGeo({ h: L.h, ...L.style }), toon({ fade: true })); m.position.set(L.x, Z.h(L.x, L.z), L.z); m.castShadow = m.receiveShadow = true; E.scene.add(m); }
  const x = +(q.get('x') || 0), z = +(q.get('z') || 0); const r = new Rig(buildHero({ sex: 'm', armor: 0, weapon: { type: 'sword', tier: 1 } })); r.g.position.set(x, Z.h(x, z), z); r.g.rotation.y = .3; for (let k = 0; k < 60; k++) animHero(r, { state: 'idle', wtype: 'sword', time: 1 }, 1 / 30); E.scene.add(r.g);
  const y = Z.h(x, z); U.uLamp.value.set(x + .3, y + 1.2, z + .4, 8.5); U.uLampCol.value.setRGB(.95, .55, .26); U.uPl.value.set(x, y, z); window.INFO = () => ({ calls: E.r.info.render.calls, tris: E.r.info.render.triangles });
  q.set('y', y + .8); if (!q.get('d')) q.set('d', 23.5); if (!q.get('p')) q.set('p', .79); if (!q.get('band')) q.set('band', .23);
}
