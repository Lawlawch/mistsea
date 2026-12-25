import * as THREE from 'three'; import { Engine } from '../js/gfx/engine.js'; import { U, toon } from '../js/gfx/toon.js'; import { Rig, Builder, geo } from '../js/gfx/rig.js'; import { buildHero, animHero } from '../js/models/hero.js';
const q = new URLSearchParams(location.search); const E = new Engine(document.getElementById('c'), q.get('q') || 'high'); window.E = E; window.THREE = THREE; window.U = U;
const B = new Builder(); B.add(geo.box(40, 0.2, 40), { p: [0, -0.1, 0], c: 0x4a6a58 }); const fl = new THREE.Mesh(B.geometry(), toon({})); fl.receiveShadow = true; E.scene.add(fl);
U.uLamp.value.set(0, 1.4, 1.2, 9); U.uLampCol.value.setRGB(1.0, .62, .3); E.sun.color.set(0xbfd0ff); E.sun.intensity = 2.2; E.hemi.intensity = 1.6;
const mode = q.get('m') || 'hero'; const rigs = []; window.rigs = rigs;
async function go() {
  if (mode === 'hero') {
    const list = [[{ sex: 'm', armor: 0, weapon: { type: 'sword', tier: 1 } }, { state: 'idle', wtype: 'sword' }], [{ sex: 'f', hair: 0x6b3f2a, armor: 1, weapon: { type: 'twin', tier: 2 } }, { state: 'run', wtype: 'twin', phase: 1, k: 1 }], [{ sex: 'm', hair: 0xcfd3dc, armor: 3, helm: 3, weapon: { type: 'scythe', tier: 3 } }, { state: 'attack', wtype: 'scythe', combo: 0, t: .55 }], [{ sex: 'f', hair: 0x2a2430, armor: 4, helm: 4, weapon: { type: 'staff', tier: 4 } }, { state: 'cast', wtype: 'staff', cast: 'raise', t: .4 }], [{ sex: 'm', armor: 5, helm: 5, weapon: { type: 'sword', tier: 5 } }, { state: 'attack', wtype: 'sword', combo: 2, t: .56 }], [{ sex: 'f', hair: 0x3d6f78, armor: 2, helm: 2, weapon: { type: 'sword', tier: 2 } }, { state: 'attack', wtype: 'sword', combo: 0, t: .5 }]];
    list.forEach(([l, s], i) => { const r = new Rig(buildHero(l)); r.g.position.set((i - (list.length - 1) / 2) * 1.5, 0, 0); r.g.rotation.y = +(q.get('ry') || 0.35); for (let k = 0; k < 60; k++) animHero(r, { time: 1, ...s }, 1 / 30); E.scene.add(r.g); rigs.push(r); });
  } else { const mod = await import('./view_' + mode + '.js'); await mod.default({ E, rigs, q, THREE, U }); }
  E.camBase.dist = +(q.get('d') || 11); E.camBase.pitch = +(q.get('p') || .62); E.camBase.yaw = +(q.get('yaw') || 0); E.lookT.set(+(q.get('x') || 0), +(q.get('y') || .75), +(q.get('z') || 0)); E.P.focus.value = .52; E.P.band.value = +(q.get('band') || .3); E.snap(); U.uTime.value = +(q.get('tm') || 1.3); E.updateLights(0.016); E.render(); E.render(); window.READY = 1;
}
go().catch(e => { console.error(e.stack || e); window.READY = 2; });
