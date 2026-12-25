// 武器模型：劍 sword、鐮 scythe、雙刃 twin、法杖 staff。長軸沿 +Z，握點在原點
import * as THREE from 'three';
import { geo } from '../gfx/rig.js';

/** 菱形截面刀刃：path=[[x,z,寬,厚]...] */
export function bladeGeo(path) {
  const pos = [], idx = [], n = path.length;
  for (let i = 0; i < n; i++) { const a = path[Math.max(0, i - 1)], b = path[Math.min(n - 1, i + 1)]; let dx = b[0] - a[0], dz = b[1] - a[1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; const nx = dz, nz = -dx, [x, z, w, t] = path[i]; const e = path[i][4] ?? 0.5; pos.push(x - nx * w * e, 0, z - nz * w * e, x + nx * w * 0.02, t / 2, z + nz * w * 0.02, x + nx * w * (1 - e), 0, z + nz * w * (1 - e), x + nx * w * 0.02, -t / 2, z + nz * w * 0.02); }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < 4; j++) { const a = i * 4 + j, b = i * 4 + (j + 1) % 4, c = a + 4, d = b + 4; idx.push(a, c, b, b, c, d); }
  idx.push(0, 1, 2, 0, 2, 3); const o = (n - 1) * 4; idx.push(o, o + 2, o + 1, o, o + 3, o + 2);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

export const WTIER = [
  null,
  { steel: 0x8d97a3, edge: 0xc4ccd4, guard: 0x6b5a45, grip: 0x4a3328, gem: 0x9fb4c0, g: 0 },
  { steel: 0xa2a7ad, edge: 0xe0ddd2, guard: 0xb98a3c, grip: 0x5a2c26, gem: 0xffb04a, g: 0.25 },
  { steel: 0x8fb7d6, edge: 0xe4f6ff, guard: 0x5d7c9c, grip: 0x27384f, gem: 0x7fe0ff, g: 0.6 },
  { steel: 0x7a5fb0, edge: 0xe2c8ff, guard: 0xd9b25a, grip: 0x2c1c44, gem: 0xffd86b, g: 0.9 },
  { steel: 0xd8d2cc, edge: 0xffffff, guard: 0x9b2f24, grip: 0x2a2020, gem: 0xff7a3c, g: 1.2 },
];

export function weaponParts(B, type, tier = 1, bone, { glow, side = 'R', s = 1 } = {}) {
  const T = { ...WTIER[Math.min(5, Math.max(1, tier))] }; if (glow) { T.gem = glow; T.g = Math.max(T.g, 1.3); }
  const A = (g, o) => B.add(g, { b: bone, flat: true, ...o, p: (o.p || [0, 0, 0]).map(v => v * s), s: Array.isArray(o.s) ? o.s.map(v => v * s) : (o.s || 1) * s });
  const X = Math.PI / 2;
  if (type === 'sword') {
    const L = 0.78 + tier * 0.035, w = 0.085 + tier * 0.006;
    A(bladeGeo([[0, 0.09, w * 0.9, 0.03], [0, 0.2, w, 0.034], [0, L * 0.7, w * 0.92, 0.03], [0, L * 0.92, w * 0.7, 0.024], [0, L, 0.006, 0.006]]), { c: T.steel, c2: T.edge, g: T.g * 0.12 });
    if (tier >= 3) A(bladeGeo([[0, 0.12, w * 0.3, 0.044], [0, L * 0.75, w * 0.2, 0.038], [0, L * 0.84, 0.004, 0.01]]), { c: T.gem, g: T.g });
    A(geo.box(0.24, 0.045, 0.045), { p: [0, 0, 0.075], c: T.guard }); if (tier >= 2) { A(geo.cone(0.028, 0.09, 5), { p: [0.13, 0, 0.1], r: [X * 0.6, 0, -0.5], c: T.guard }); A(geo.cone(0.028, 0.09, 5), { p: [-0.13, 0, 0.1], r: [X * 0.6, 0, 0.5], c: T.guard }); }
    A(geo.oct(0.036), { p: [0, 0.03, 0.078], c: T.gem, g: 0.6 + T.g });
    A(geo.cyl(0.02, 0.022, 0.17, 7), { p: [0, 0, -0.02], r: [X, 0, 0], c: T.grip }); A(geo.oct(0.034), { p: [0, 0, -0.12], c: T.guard });
  } else if (type === 'twin') {
    const L = 0.5 + tier * 0.02;
    A(bladeGeo([[0, 0.06, 0.06, 0.026], [0.02, 0.16, 0.075, 0.03], [0.012, L * 0.62, 0.07, 0.026], [-0.03, L * 0.88, 0.045, 0.02], [-0.07, L, 0.005, 0.005]]), { c: T.steel, c2: T.edge, g: T.g * 0.15, s: side === 'L' ? [-1, 1, 1] : [1, 1, 1] });
    if (tier >= 3) A(geo.oct(0.03), { p: [0, 0, L * 0.35], s: [0.6, 1, 2.4], c: T.gem, g: T.g });
    A(geo.tor(0.05, 0.014, 10, 5), { p: [0, 0, 0.045], r: [X, 0, 0], c: T.guard }); A(geo.cyl(0.018, 0.02, 0.14, 7), { p: [0, 0, -0.03], r: [X, 0, 0], c: T.grip }); A(geo.tor(0.028, 0.009, 8, 4), { p: [0, 0, -0.12], c: T.guard });
  } else if (type === 'scythe') {
    A(geo.cyl(0.02, 0.024, 1.5, 7), { p: [0, 0, 0.18], r: [X, 0, 0], c: T.grip }); for (const z of [-0.5, -0.05, 0.3, 0.82]) A(geo.cyl(0.03, 0.03, 0.05, 7), { p: [0, 0, z], r: [X, 0, 0], c: T.guard });
    const R = 0.56 + tier * 0.02, pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8, a = t * 1.7; pts.push([-Math.sin(a) * R * 1.05, 0.9 - (1 - Math.cos(a)) * R * 0.75, (0.17 + tier * 0.01) * (1 - Math.pow(t, 1.5)) + 0.004, 0.036 * (1 - t) + 0.004, 0.25]); }
    A(bladeGeo(pts), { c: T.steel, c2: T.edge, g: T.g * 0.14 }); if (tier >= 3) { const q = pts.slice(0, 7).map(p => [p[0] * 0.96, p[1] - 0.03, p[2] * 0.25, 0.046]); A(bladeGeo(q), { c: T.gem, g: T.g }); }
    A(geo.oct(0.07), { p: [0.02, 0, 0.9], s: [0.8, 0.8, 1.3], c: T.guard }); A(geo.oct(0.04), { p: [0.02, 0.045, 0.9], c: T.gem, g: 0.7 + T.g }); A(geo.cone(0.03, 0.16, 5), { p: [0, 0, -0.62], r: [-X, 0, 0], c: T.guard });
  } else if (type === 'staff') {
    A(geo.tube([[0, 0, -0.62, 0.02], [0.012, 0, -0.2, 0.022], [-0.01, 0, 0.3, 0.02], [0, 0, 0.66, 0.026]], 6), { c: T.grip, c2: T.guard }); for (const z of [-0.12, 0.12, 0.6]) A(geo.tor(0.03, 0.01, 8, 4), { p: [0, 0, z], c: T.guard });
    const n = tier >= 4 ? 3 : 2; for (let k = 0; k < n; k++) { const pts = []; for (let i = 0; i <= 6; i++) { const a = -0.5 + i / 6 * (2.5 + tier * 0.1); pts.push([Math.cos(a) * 0.15 * (i === 6 ? 0.85 : 1), 0, 0.82 + Math.sin(a - 0.6) * 0.17, 0.022 * (1 - i / 8), 0.016]); } A(geo.tube(pts, 5), { r: [0, 0, k * Math.PI * 2 / n + X], c: T.guard, c2: T.edge }); }
    A(tier >= 3 ? geo.oct(0.085) : geo.ico(0.07, 1), { p: [0, 0, 0.84], s: tier >= 3 ? [0.8, 0.8, 1.25] : 1, c: T.gem, g: 1.6 + T.g }); if (tier >= 2) { A(geo.cone(0.018, 0.12, 4), { p: [0.05, 0, 0.6], r: [-X, 0, 0.3], c: 0xb23a26 }); A(geo.cone(0.018, 0.12, 4), { p: [-0.05, 0, 0.58], r: [-X, 0, -0.3], c: 0xb23a26 }); }
  }
}

/** 提燈：吊點在原點，向下懸掛 */
export function lampParts(B, bone, col = 0xffb060, s = 1) {
  const A = (g, o) => B.add(g, { b: bone, ...o, p: (o.p || [0, 0, 0]).map(v => v * s), s: Array.isArray(o.s) ? o.s.map(v => v * s) : (o.s || 1) * s });
  A(geo.tor(0.03, 0.007, 8, 4), { p: [0, -0.03, 0], c: 0xb98a3c }); A(geo.cone(0.1, 0.07, 6), { p: [0, -0.09, 0], c: 0x3a2320, c2: 0xb98a3c, flat: true });
  A(geo.cyl(0.075, 0.062, 0.15, 6), { p: [0, -0.2, 0], c: col, g: 2.6, flat: true }); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6; A(geo.box(0.011, 0.16, 0.011), { p: [Math.sin(a) * 0.074, -0.2, Math.cos(a) * 0.074], c: 0x3a2320 }); }
  A(geo.cyl(0.078, 0.05, 0.03, 6), { p: [0, -0.29, 0], c: 0x3a2320, flat: true }); A(geo.cone(0.016, 0.1, 5), { p: [0, -0.36, 0], r: [Math.PI, 0, 0], c: 0xc8452e });
}
