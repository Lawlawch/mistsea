import { Rig } from '../js/gfx/rig.js'; import { NPC_MODELS, animFolk, animYing } from '../js/models/npcs.js';
export default async function ({ E, q, rigs }) {
  const ids = (q.get('ids') || 'kid,granny,smith,scribe,helm,trader,ying').split(','), sp = +(q.get('sp') || 1.4); let tot = 0;
  ids.forEach((id, i) => { const M = NPC_MODELS[id], m = M.b(), r = new Rig(m, { scale: M.s * +(q.get('s') || 1) }); r.folk = M.folk; tot += m.geo.attributes.position.count / 3; r.g.position.set((i - (ids.length - 1) / 2) * sp, 0, 0); r.g.rotation.y = +(q.get('ry') || .3); for (let k = 0; k < 60; k++) (M.ying ? animYing : animFolk)(r, { time: 1.2 + i, state: q.get('st') || 'idle' }, 1 / 30); E.scene.add(r.g); rigs.push(r); }); console.log('tris', tot);
}
