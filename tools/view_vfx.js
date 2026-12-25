import { FX, TEX, makeBeam } from '../js/gfx/vfx.js';
export default async function ({ E, q, THREE, U }) {
  const F = new FX(E); window.F = F; U.uTime.value = 1.0; const C = [0xffb050, 0xff5a20];
  F.D.add('circle', -7, 0, -4, { r: 1.6, life: .6 }); F.D.add('ring', -3.4, 0, -4, { r: 1.7, r0: .7, life: .6 }); F.D.add('cone', 0, 0, -5, { r: 2.6, arc: .6, a: 0, life: .6 }); F.D.add('line', 2.6, 0, -5.5, { w: 1, len: 3, a: 0, life: .6 }); F.D.add('shock', 5.5, 0, -4, { r: 2.4, c: 0xffa040, life: .6 }); F.D.add('burn', -7, 0, 0, { r: 1.6, c: 0xff6a20, life: 2 }); F.D.add('rune', -3.4, 0, 0, { r: 1.7, c: 0x9a9cff, life: 1, k: 1.2 }); F.D.add('frost', 0, 0, 0, { r: 1.7, c: 0x9fe0ff, life: 2 });
  F.R.add(3.2, .8, 0, .4, { c: 0xffe0b0, c2: 0xff7a30, r1: 1.7, life: .5 }); F.R.update(.16); F.R.add(6.4, .8, 0, 0, { c: 0xdff6ff, c2: 0x4a9cff, r1: 2.2, span: 5.6, life: .5 }); F.R.update(.12);
  F.B.add(E.cam, [-6, 5, 3], [-6, 0, 3.4], {}); F.B.add(E.cam, [-4.6, .8, 3], [-1.6, .8, 3.4], { c: 0xc9a0ff });
  F.hit(0, .9, 3.2, 1.5, 'phys', 1); F.hit(1.8, .9, 3.2, 1.5, 'fire', 1); F.hit(3.6, .9, 3.2, 1.5, 'frost'); F.hit(5.2, .9, 3.2, 1.5, 'soul'); F.dust(7, 0, 3, 8);
  F.num(0, 1.6, 3.2, '1284', { c: 0xffe08a, size: .4 }); F.num(1.9, 1.6, 3.2, '暴320', { c: 0xff7a45, size: .5 }); F.num(3.6, 1.6, 3.2, '42'); F.num(5.4, 1.6, 3.2, '+36', { c: 0x9af0a0 });
  F.begin(); const ks = Object.keys(F.I.t); ks.forEach((k, i) => F.I.put(k, -7 + (i % 10) * 1.55, .5 + (i >= 10 ? 0 : 0), i < 10 ? 5.4 : 7, .6, 1, k === 'orb' ? 0xff8a50 : null)); for (let i = 0; i < 4; i++) F.G.put(-6 + i * 1.2, 1.2, 5.4, .6, [0xffa040, 0x70c8ff, 0xc9a0ff, 0x70f0d0][i], .8, 0); F.H.put(0, 2.4, -2, .6, .6, .8, 0); F.H.put(2, 2.4, -2, .8, .3, .5, 1); F.H.put(4, 2.4, -2, .6, 1, 1, 2);
  F.A.i; F.end(); const bm = makeBeam(0xff70b0, { w: .15 }); bm.position.set(-2, .7, 1.6); bm.rotation.y = Math.PI / 2; bm.scale.set(1, 1, 6); E.scene.add(bm); U.uTime.value = 1.12; F.D.update(1.36); E.scene.fog = null; const t0 = U.uTime.value; console.log('imm', ks.join(','));
  Object.defineProperty(window, 'READY', { set(v) { this._r = v; }, get() { return this._r; } }); q.set('tm', '1.12');
}
