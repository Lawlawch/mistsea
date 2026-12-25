// 主角：可換性別、髮色、衣甲階級、頭冠、武器；以及全部動作
import { Builder, geo } from '../gfx/rig.js';
import { clamp, lerp, ease, PI } from '../core/util.js';
import { weaponParts, lampParts } from './weapons.js';

export const COATS = [
  { coat: 0x2f3a5c, coat2: 0x46557f, trim: 0xd9c9a4, cape: 0xc24a2e, cape2: 0x7a2430, pad: 0x6a5a48 },
  { coat: 0x33415f, coat2: 0x4d5f86, trim: 0xe0cfa6, cape: 0xc24a2e, cape2: 0x7a2430, pad: 0x7a6248 },
  { coat: 0x4d3a2c, coat2: 0x77593b, trim: 0xe0b765, cape: 0xa8472a, cape2: 0x5c2322, pad: 0xa8783c },
  { coat: 0x3b5670, coat2: 0x6d93ad, trim: 0xe9f4fa, cape: 0x37668c, cape2: 0x1f3554, pad: 0x9fc0d4 },
  { coat: 0x3a2a5c, coat2: 0x5d4690, trim: 0xf0cd72, cape: 0x6c3d9c, cape2: 0x2c1d55, pad: 0xd9b25a },
  { coat: 0xcfc6bd, coat2: 0xf0e9e0, trim: 0xc8452e, cape: 0x2a2024, cape2: 0x9b2f24, pad: 0xb0483a },
];
export const HAIRS = [0x2a2430, 0x6b3f2a, 0xcfd3dc, 0x9c3b2e, 0x3d6f78, 0xd9b26a];

export function buildHero(L = {}) {
  const f = L.sex === 'f', B = new Builder(11), C = { ...COATS[clamp(L.armor ?? 0, 0, 5)], ...(L.colors || {}) }, hair = L.hair ?? HAIRS[0], hair2 = L.hair2 ?? hair, skin = L.skin ?? 0xf3cfae;
  B.bone('root', null).bone('hips', 'root', 0, 0.5, 0).bone('spine', 'hips', 0, 0.07, 0).bone('chest', 'spine', 0, 0.13, 0).bone('neck', 'chest', 0, 0.23, 0).bone('head', 'neck', 0, 0.05, 0);
  B.bone('hr1', 'head', 0, 0.34, -0.24).bone('hr2', 'hr1', 0, -0.2, -0.07).bone('hr3', 'hr2', 0, -0.2, -0.02);
  for (const [s, x] of [['L', 1], ['R', -1]]) { B.bone('arm' + s, 'chest', 0.185 * x, 0.165, 0).bone('fore' + s, 'arm' + s, 0, -0.165, 0).bone('hand' + s, 'fore' + s, 0, -0.16, 0); B.bone('leg' + s, 'hips', 0.092 * x, -0.02, 0).bone('shin' + s, 'leg' + s, 0, -0.21, 0).bone('foot' + s, 'shin' + s, 0, -0.2, 0); }
  B.bone('wpn', 'handR', 0, -0.03, 0.01).bone('wpnL', 'handL', 0, -0.03, 0.01).bone('lamp', L.weapon?.type === 'twin' ? 'hips' : 'handL', L.weapon?.type === 'twin' ? 0.24 : 0.01, L.weapon?.type === 'twin' ? 0.02 : -0.05, L.weapon?.type === 'twin' ? -0.06 : 0.03);
  B.bone('cape1', 'chest', 0, 0.19, -0.13).bone('cape2', 'cape1', 0, -0.26, -0.05).bone('cape3', 'cape2', 0, -0.24, -0.04);
  // 腿與靴
  B.mir(geo.cap(0.068, 0.12), { b: 'legL', p: [0, -0.1, 0], c: 0x2a2734 }); B.mir(geo.cyl(0.066, 0.074, 0.2, 9), { b: 'shinL', p: [0, -0.1, 0], c: 0x3b2a26, c2: 0x5a4034 }); B.mir(geo.tor(0.07, 0.018, 10, 5), { b: 'shinL', p: [0, 0, 0], r: [PI / 2, 0, 0], c: C.trim });
  B.mir(geo.rbox(0.125, 0.09, 0.21, 0.035), { b: 'footL', p: [0, -0.02, 0.035], c: 0x33241f });
  // 軀幹、外套下襬
  B.add(geo.lathe([[0.02, -0.06], [0.15, -0.05], [0.142, 0.05], [0.15, 0.16], [0.175, 0.27], [0.15, 0.34], [0.07, 0.38], [0.02, 0.385]], 12), { b: 'spine', p: [0, 0, 0], s: [1.08, 1, 0.82], c: C.coat, c2: C.coat2 });
  B.add(geo.lathe([[0.15, 0.06], [0.2, -0.1], [f ? 0.29 : 0.255, -0.26], [f ? 0.27 : 0.235, -0.255], [0.14, 0.03]], 12), { b: 'hips', s: [1.05, 1, 0.92], c: C.coat, c2: C.coat2 }); B.add(geo.tor(f ? 0.282 : 0.248, 0.013, 18, 5), { b: 'hips', p: [0, -0.255, 0], r: [PI / 2, 0, 0], s: [1.05, 0.92, 1], c: C.trim });
  B.add(geo.box(0.03, 0.36, 0.012), { b: 'spine', p: [0, 0.14, 0.135], r: [-0.06, 0, 0], c: C.trim }); B.add(geo.tor(0.15, 0.024, 14, 6), { b: 'hips', p: [0, 0.055, 0], r: [PI / 2, 0, 0], s: [1.08, 0.86, 1], c: 0x5a3426 }); B.add(geo.rbox(0.07, 0.06, 0.03, 0.01), { b: 'hips', p: [0, 0.055, 0.135], c: 0xd9b25a, g: 0.1 }); B.add(geo.rbox(0.08, 0.09, 0.05, 0.015), { b: 'hips', p: [-0.15, 0.0, 0.05], r: [0, 0.8, 0], c: 0x6b4630 });
  // 圍巾
  B.add(geo.tor(0.115, 0.05, 14, 7), { b: 'chest', p: [0, 0.225, 0.005], r: [PI / 2 - 0.12, 0, 0], s: [1.1, 0.95, 1], c: C.cape }); B.add(geo.rbox(0.1, 0.05, 0.05, 0.02), { b: 'chest', p: [0.06, 0.19, 0.13], r: [0.2, 0.3, -0.4], c: C.cape2 });
  // 手臂
  B.mir(geo.sph(0.078, 9, 7), { b: 'armL', p: [0, -0.005, 0], c: C.coat2 }); B.mir(geo.cyl(0.058, 0.054, 0.17, 9), { b: 'armL', p: [0, -0.085, 0], c: C.coat }); B.mir(geo.cyl(0.054, 0.086, 0.16, 9), { b: 'foreL', p: [0, -0.075, 0], c: C.coat, c2: C.coat2 }); B.mir(geo.tor(0.08, 0.013, 10, 5), { b: 'foreL', p: [0, -0.152, 0], r: [PI / 2, 0, 0], c: C.trim }); B.mir(geo.sph(0.056, 8, 6), { b: 'handL', p: [0, -0.02, 0], s: [0.9, 1.1, 1], c: L.gloves ? 0x3a2a26 : skin });
  if ((L.armor ?? 0) >= 1) { B.mir(geo.hemi(0.105, 10, 5, 1.7), { b: 'armL', p: [0.02, 0.0, 0], r: [0, 0, -0.5], s: [1, 0.9, 1.05], c: C.pad, c2: C.trim }); if (L.armor >= 3) B.mir(geo.cone(0.03, 0.12, 5), { b: 'armL', p: [0.07, 0.07, 0], r: [0, 0, -0.9], c: C.trim, flat: true }); if (L.armor >= 4) B.add(geo.oct(0.035), { b: 'chest', p: [0, 0.1, 0.16], c: L.armor === 5 ? 0xff7a3c : 0xffd86b, g: 1.6 }); }
  // 頭
  const hy = 0.25; B.add(geo.sph(0.285, 16, 12), { b: 'head', p: [0, hy, 0], s: [1, 0.96, 0.95], c: skin }); B.mir(geo.sph(0.05, 7, 6), { b: 'head', p: [0.275, hy - 0.03, 0], s: [0.5, 1, 0.8], c: skin });
  const eyes = L.eye ?? 0x3a5a7c; B.mir(geo.sph(0.05, 10, 8), { b: 'head', p: [0.105, hy - 0.045, 0.25], r: [0.06, 0.36, 0], s: [0.88, 1.5, 0.35], c: 0x1a1420, c2: 0x2c2434 }); B.mir(geo.sph(0.036, 8, 6), { b: 'head', p: [0.106, hy - 0.066, 0.261], r: [0.06, 0.36, 0], s: [0.92, 1.12, 0.3], c: eyes, g: 0.25 }); B.mir(geo.sph(0.015, 6, 5), { b: 'head', p: [0.09, hy - 0.01, 0.273], s: [1, 1.25, 0.4], c: 0xffffff, g: 0.12 });
  B.mir(geo.sph(0.035, 6, 5), { b: 'head', p: [0.165, hy - 0.115, 0.215], r: [0, 0.6, 0], s: [1.2, 0.55, 0.3], c: 0xf0a58c }); B.mir(geo.box(0.07, 0.014, 0.02), { b: 'head', p: [0.105, hy + 0.062, 0.262], r: [0, 0.35, f ? -0.1 : 0.06], c: hair }); B.add(geo.sph(0.016, 6, 4), { b: 'head', p: [0, hy - 0.135, 0.258], s: [1.3, 0.5, 0.5], c: 0xb0604e });
  // 髮：由頭頂向外流的髮束
  const H = (g, o) => B.add(g, { b: 'head', c: hair, c2: hair2, ...o });
  H(geo.hemi(0.312, 16, 9, 1.78), { p: [0, hy + 0.012, -0.02], r: [-0.5, 0, 0] });
  const clump = (az, len, w, flick = 0.06, rad = 0.315, o = {}) => { const s = Math.sin(az), c = Math.cos(az), P = (r, y, k) => [s * r, hy + y, c * r - 0.015, k * 1.0, k * 0.5]; H(geo.tube([P(0.04, 0.335, w * 0.55), P(0.185, 0.292, w), P(rad, 0.12, w), P(rad + 0.015, 0.12 - len * 0.55, w * 0.8), P(rad + flick, 0.12 - len, 0.004)], 6), o); };
  if (!f) {
    for (const [a, l, w] of [[-0.8, 0.14, 0.072], [-0.42, 0.1, 0.078], [-0.06, 0.125, 0.08], [0.3, 0.085, 0.076], [0.68, 0.14, 0.073]]) clump(a, l, w, -0.002, 0.302);
    for (const [a, l, w, k] of [[-1.25, 0.33, 0.08, 0.03], [1.2, 0.33, 0.08, 0.03], [-1.75, 0.34, 0.1, 0.09], [1.75, 0.34, 0.1, 0.09], [-2.25, 0.4, 0.11, 0.12], [2.25, 0.4, 0.11, 0.12], [-2.75, 0.44, 0.11, 0.1], [2.75, 0.44, 0.11, 0.1], [3.14, 0.42, 0.11, 0.13]]) clump(a, l, w, k);
    for (const [x, z, rx, rz, l] of [[0.03, 0.02, 0.35, -0.35, 0.2], [-0.07, -0.05, -0.35, 0.5, 0.22], [0.1, -0.12, -0.8, -0.6, 0.2]]) H(geo.cone(0.075, l, 6), { p: [x, hy + 0.35, z], r: [rx, 0, rz], s: [1, 1, 0.7] });
  } else {
    for (const [a, l, w] of [[-0.82, 0.18, 0.072], [-0.43, 0.115, 0.079], [-0.08, 0.095, 0.078], [0.3, 0.11, 0.079], [0.7, 0.17, 0.073]]) clump(a, l, w, -0.006, 0.302);
    for (const x of [-1, 1]) { clump(1.22 * x, 0.52, 0.062, 0.0, 0.31); clump(1.7 * x, 0.3, 0.1, 0.0); clump(2.3 * x, 0.36, 0.12, -0.02); clump(2.85 * x, 0.36, 0.12, -0.03); }
    B.add(geo.tor(0.062, 0.026, 10, 6), { b: 'hr1', p: [0, 0.01, -0.03], r: [0.7, 0, 0], c: C.cape }); B.mir(geo.cone(0.05, 0.13, 5), { b: 'hr1', p: [0.07, 0.02, -0.05], r: [0.2, 0, 1.3], s: [1, 1, 0.4], c: C.cape });
    B.add(geo.lathe([[0.02, 0.05], [0.075, -0.02], [0.11, -0.16], [0.1, -0.32], [0.062, -0.48], [0.005, -0.62]], 8), { p: [0, 1.33, -0.31], s: [1, 1, 0.75], c: hair2, c2: hair, chain: [['hr1', 1.36], ['hr2', 1.14], ['hr3', 0.94]] });
  }
  helmParts(B, L.helm ?? 0, C, hy);
  // 披風
  if (L.cape !== false) { const cw = f ? 1.0 : 1.1; B.add(geo.surf((u, v) => { const a = (u - 0.5) * 2 * cw * (1 + v * 0.12), r = 0.165 + v * 0.16 + Math.sin(u * PI * 5) * 0.014 * v; return [Math.sin(a) * r * 1.15, 0.955 - v * (0.7 + 0.03 * Math.cos(a * 3)), -Math.cos(a) * r * 1.0 + 0.0 - v * 0.04]; }, 12, 9, 0.014), { c: C.cape2, c2: C.cape, chain: [['cape1', 0.95], ['cape2', 0.66], ['cape3', 0.42]] });
    B.add(geo.surf((u, v) => { const vv = 0.9 + v * 0.055, a = (u - 0.5) * 2 * cw * (1 + vv * 0.12), r = 0.172 + vv * 0.162 + Math.sin(u * PI * 5) * 0.014 * vv; return [Math.sin(a) * r * 1.15, 0.955 - vv * (0.7 + 0.03 * Math.cos(a * 3)), -Math.cos(a) * r - vv * 0.04]; }, 12, 1, 0.008), { c: C.trim, chain: [['cape1', 0.95], ['cape2', 0.66], ['cape3', 0.42]] }); }
  // 武器與提燈
  if (L.weapon) { weaponParts(B, L.weapon.type, L.weapon.tier, 'wpn', { glow: L.weapon.glow }); if (L.weapon.type === 'twin') weaponParts(B, 'twin', L.weapon.tier, 'wpnL', { glow: L.weapon.glow, side: 'L' }); }
  if (L.lamp !== false) lampParts(B, 'lamp', L.lampCol ?? 0xffb060, 1.05);
  if (L.deco) L.deco(B, hy);
  return B.model();
}

export function helmParts(B, tier, C, hy = 0.25, b = 'head') {
  if (!tier) return; const A = (g, o) => B.add(g, { b, ...o });
  if (tier === 1) { A(geo.tor(0.3, 0.022, 18, 5), { p: [0, hy + 0.1, -0.01], r: [PI / 2 - 0.2, 0, 0], c: 0xc24a2e }); A(geo.box(0.05, 0.2, 0.01), { p: [0.05, hy - 0.02, -0.32], r: [0.3, 0, 0.15], c: 0xc24a2e }); A(geo.box(0.05, 0.16, 0.01), { p: [-0.04, hy, -0.325], r: [0.35, 0, -0.2], c: 0xa23a26 }); } // 額帶
  if (tier === 2) { A(geo.cone(0.5, 0.24, 18), { p: [0, hy + 0.29, -0.02], r: [-0.1, 0, 0], c: 0x8a6a3c, c2: 0xd9b87a }); A(geo.tor(0.49, 0.014, 20, 4), { p: [0, hy + 0.17, -0.01], r: [PI / 2 - 0.1, 0, 0], c: 0x6b4d2a }); } // 斗笠
  if (tier === 3) { A(geo.hemi(0.335, 14, 7, 1.5), { p: [0, hy + 0.04, -0.03], r: [-0.25, 0, 0], c: 0x5d7c9c, c2: 0xcfe4f0 }); for (const x of [-1, 1]) A(geo.cone(0.045, 0.3, 5), { p: [0.27 * x, hy + 0.3, -0.05], r: [-0.2, 0, -0.5 * x], c: 0xe9f4fa, flat: true }); A(geo.oct(0.05), { p: [0, hy + 0.2, 0.28], c: 0x7fe0ff, g: 1.4 }); } // 霜盔
  if (tier === 4) { A(geo.tor(0.31, 0.018, 20, 5), { p: [0, hy + 0.16, -0.02], r: [PI / 2 - 0.22, 0, 0], c: 0xd9b25a }); for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.36; A(geo.oct(0.032), { p: [Math.sin(a) * 0.31, hy + 0.25 + Math.cos(a) * 0.09, Math.cos(a) * 0.27 + 0.02], s: [0.7, 1.9, 0.7], c: i === 3 ? 0xff9ad0 : 0xffd86b, g: i === 3 ? 2 : 0.7 }); } A(geo.tor(0.4, 0.01, 26, 4), { p: [0, hy + 0.1, -0.2], c: 0xffd86b, g: 0.8 }); } // 星冠
  if (tier === 5) { A(geo.tor(0.31, 0.024, 20, 5), { p: [0, hy + 0.14, -0.02], r: [PI / 2 - 0.22, 0, 0], c: 0xe8e0d8 }); for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2 + 0.52; A(geo.cone(0.03, 0.2 + (i % 2) * 0.08, 5), { p: [Math.sin(a) * 0.3, hy + 0.27, Math.cos(a) * 0.29 - 0.03], r: [Math.cos(a) * 0.25, 0, -Math.sin(a) * 0.25], c: 0xe8e0d8, c2: 0xff7a3c, g: t => t * 1.5, flat: true }); } } // 燼冠
}

// ---------- 動作 ----------
const HAND0 = { sword: 0.55, twin: 0.35, scythe: -1.35, staff: -1.4 };
/** 關鍵影格：frames=[[t,{bone:[x,y,z]}]...] */
export function keys(R, t, fr) {
  let i = 0; while (i < fr.length - 1 && t > fr[i + 1][0]) i++; const a = fr[i], b = fr[Math.min(i + 1, fr.length - 1)]; const u = a === b ? 1 : ease.io(clamp((t - a[0]) / (b[0] - a[0])));
  const ks = new Set([...Object.keys(a[1]), ...Object.keys(b[1])]); for (const k of ks) { const p = a[1][k] || [0, 0, 0], q = b[1][k] || [0, 0, 0]; if (k[0] === '@') R.p(k.slice(1), lerp(p[0], q[0], u), lerp(p[1], q[1], u), lerp(p[2], q[2], u)); else R.r(k, lerp(p[0], q[0], u), lerp(p[1], q[1], u), lerp(p[2], q[2], u)); }
}
// 右臂水平揮：armR=[0,θ,-1.5]；θ −0.8（右後）→ 2.3（左前）
const ATK = {
  sword: [
    [[0, { hips: [0, -0.5, 0], chest: [0, -0.5, 0], armR: [-0.3, -0.7, -1.5], handR: [1.1, 0, 0], armL: [-0.5, 0, 0.5] }], [0.28, { hips: [0, -0.7, 0], chest: [0, -0.7, 0], armR: [-0.4, -0.9, -1.6], handR: [1.2, 0, 0], armL: [-0.7, 0, 0.6] }], [0.5, { hips: [0.1, 0.5, 0], chest: [0.15, 0.6, 0], armR: [0, 1.9, -1.4], handR: [1.4, 0, 0], armL: [0.5, 0, 0.7], legL: [-0.5, 0, 0], legR: [0.45, 0, 0], '@hips': [0, -0.05, 0.08] }], [1, { hips: [0.05, 0.45, 0], chest: [0.1, 0.5, 0], armR: [0.2, 2.1, -1.2], handR: [1.2, 0, 0], armL: [0.4, 0, 0.5], legL: [-0.3, 0, 0], legR: [0.3, 0, 0] }]],
    [[0, { hips: [0, 0.5, 0], chest: [0, 0.6, 0], armR: [0, 2.1, -1.3], handR: [1.2, 0, 0], armL: [0.3, 0, 0.5] }], [0.25, { hips: [0, 0.65, 0], chest: [0, 0.8, 0], armR: [0, 2.3, -1.4], handR: [1.2, 0, 0] }], [0.5, { hips: [0.1, -0.5, 0], chest: [0.1, -0.7, 0], armR: [0, -0.5, -1.55], handR: [1.4, 0, 0], armL: [-0.8, 0, 0.4], legR: [-0.55, 0, 0], legL: [0.45, 0, 0], '@hips': [0, -0.05, 0.1] }], [1, { hips: [0, -0.4, 0], chest: [0, -0.5, 0], armR: [0, -0.6, -1.4], handR: [1.1, 0, 0], armL: [-0.5, 0, 0.4], legR: [-0.3, 0, 0], legL: [0.3, 0, 0] }]],
    [[0, { chest: [-0.2, 0, 0], armR: [-2.6, 0, -0.2], handR: [0.4, 0, 0], armL: [-1.8, 0, 0.3] }], [0.36, { hips: [-0.1, 0, 0], chest: [-0.35, 0, 0], armR: [-3.0, 0, -0.1], handR: [0.1, 0, 0], armL: [-2.4, 0, 0.3], legL: [-0.5, 0, 0], shinL: [0.8, 0, 0], '@hips': [0, 0.16, 0] }], [0.54, { hips: [0.35, 0, 0], chest: [0.5, 0, 0], armR: [-0.5, 0, 0.05], handR: [1.2, 0, 0], armL: [0.5, 0, 0.5], legL: [-0.8, 0, 0], shinL: [0.7, 0, 0], legR: [0.6, 0, 0], '@hips': [0, -0.16, 0.16] }], [1, { hips: [0.25, 0, 0], chest: [0.35, 0, 0], armR: [-0.4, 0, 0], handR: [1.1, 0, 0], armL: [0.3, 0, 0.4], legL: [-0.5, 0, 0], shinL: [0.5, 0, 0], legR: [0.4, 0, 0], '@hips': [0, -0.1, 0.1] }]],
  ],
  scythe: [
    [[0, { hips: [0, -0.7, 0], chest: [0, -0.7, 0], armR: [-0.2, -0.8, -1.4], handR: [1.4, 0, 0], armL: [-0.9, 0.3, -0.3] }], [0.36, { hips: [0.05, -0.95, 0], chest: [0, -1.0, 0], armR: [-0.2, -1.1, -1.5], handR: [1.5, 0, 0], armL: [-1.1, 0.3, -0.4] }], [0.6, { hips: [0.15, 0.9, 0], chest: [0.2, 0.9, 0], armR: [0, 1.7, -1.4], handR: [1.6, 0, 0], armL: [-0.3, 0, 0.8], legL: [-0.6, 0, 0], legR: [0.5, 0, 0], '@hips': [0, -0.1, 0.06] }], [1, { hips: [0.1, 1.0, 0], chest: [0.1, 0.9, 0], armR: [0, 1.9, -1.3], handR: [1.5, 0, 0], legL: [-0.4, 0, 0], legR: [0.4, 0, 0] }]],
    [[0, { hips: [0, 0.8, 0], chest: [0, 0.8, 0], armR: [0, 1.9, -1.3], handR: [1.5, 0, 0] }], [0.34, { hips: [0.05, 1.05, 0], chest: [0, 1.0, 0], armR: [0, 2.2, -1.4], handR: [1.5, 0, 0] }], [0.6, { hips: [0.15, -0.9, 0], chest: [0.15, -0.9, 0], armR: [0, -0.4, -1.5], handR: [1.6, 0, 0], armL: [-0.8, 0, 0.5], legR: [-0.6, 0, 0], legL: [0.5, 0, 0], '@hips': [0, -0.1, 0.06] }], [1, { hips: [0.1, -0.9, 0], chest: [0.1, -0.8, 0], armR: [0, -0.6, -1.4], handR: [1.5, 0, 0], legR: [-0.4, 0, 0], legL: [0.4, 0, 0] }]],
    [[0, { hips: [0, -0.6, 0], armR: [-0.4, -0.6, -1.5], handR: [1.5, 0, 0] }], [0.25, { hips: [0.1, -1.4, 0], chest: [0, -0.8, 0], armR: [-0.3, -1.0, -1.5], handR: [1.5, 0, 0], '@hips': [0, -0.12, 0] }], [0.75, { hips: [0.1, 5.2, 0], chest: [0.1, 0.6, 0], armR: [0, 0.6, -1.5], handR: [1.6, 0, 0], armL: [0, 0, 1.3], legL: [-0.4, 0, 0.2], legR: [0.4, 0, -0.2], '@hips': [0, 0.06, 0] }], [1, { hips: [0.15, 6.28, 0], chest: [0.1, 0.5, 0], armR: [0, 0.9, -1.4], handR: [1.5, 0, 0], legL: [-0.5, 0, 0], legR: [0.5, 0, 0], '@hips': [0, -0.1, 0] }]],
  ],
  twin: [
    [[0, { hips: [0, -0.4, 0], chest: [0, -0.6, 0], armR: [-0.4, -0.6, -1.3], handR: [1, 0, 0], armL: [-0.6, 0, 0.3] }], [0.45, { hips: [0.15, 0.5, 0], chest: [0.1, 0.6, 0], armR: [-0.2, 1.8, -1.2], handR: [1.4, 0, 0], armL: [0.6, 0, 0.6], legL: [-0.6, 0, 0], legR: [0.5, 0, 0] }], [1, { hips: [0.1, 0.4, 0], chest: [0.1, 0.5, 0], armR: [0, 1.9, -1.1], handR: [1.1, 0, 0], armL: [0.4, 0, 0.5], legL: [-0.4, 0, 0], legR: [0.3, 0, 0] }]],
    [[0, { hips: [0, 0.4, 0], chest: [0, 0.6, 0], armL: [-0.4, 0.6, 1.3], handL: [1, 0, 0], armR: [0, 1.4, -0.9] }], [0.45, { hips: [0.15, -0.5, 0], chest: [0.1, -0.6, 0], armL: [-0.2, -1.8, 1.2], handL: [1.4, 0, 0], armR: [0.6, 0, -0.6], legR: [-0.6, 0, 0], legL: [0.5, 0, 0] }], [1, { hips: [0.1, -0.4, 0], chest: [0.1, -0.5, 0], armL: [0, -1.9, 1.1], handL: [1.1, 0, 0], armR: [0.4, 0, -0.5], legR: [-0.4, 0, 0], legL: [0.3, 0, 0] }]],
    [[0, { chest: [-0.2, 0, 0], armR: [-1.2, -0.6, -1.2], armL: [-1.2, 0.6, 1.2], handR: [0.8, 0, 0], handL: [0.8, 0, 0] }], [0.3, { chest: [-0.35, 0, 0], armR: [-1.4, -0.9, -1.4], armL: [-1.4, 0.9, 1.4], handR: [0.8, 0, 0], handL: [0.8, 0, 0], '@hips': [0, 0.08, 0] }], [0.55, { hips: [0.4, 0, 0], chest: [0.4, 0, 0], armR: [-0.7, 1.6, -0.9], armL: [-0.7, -1.6, 0.9], handR: [1.5, 0, 0], handL: [1.5, 0, 0], legL: [-0.9, 0, 0], shinL: [0.7, 0, 0], legR: [0.7, 0, 0], '@hips': [0, -0.14, 0.2] }], [1, { hips: [0.25, 0, 0], chest: [0.25, 0, 0], armR: [-0.5, 1.4, -0.8], armL: [-0.5, -1.4, 0.8], handR: [1.2, 0, 0], handL: [1.2, 0, 0], legL: [-0.6, 0, 0], shinL: [0.5, 0, 0], legR: [0.5, 0, 0], '@hips': [0, -0.08, 0.1] }]],
  ],
  staff: [
    [[0, { chest: [0, -0.3, 0], armR: [-0.6, 0, -0.5], handR: [-0.9, 0, 0] }], [0.35, { hips: [0, -0.3, 0], chest: [-0.1, -0.5, 0], armR: [-0.9, -0.3, -0.7], handR: [-1.1, 0, 0], armL: [-0.8, 0, 0.3] }], [0.55, { hips: [0.08, 0.3, 0], chest: [0.15, 0.4, 0], armR: [-1.5, 0.3, -0.1], handR: [0.2, 0, 0], armL: [0.3, 0, 0.5], legL: [-0.4, 0, 0], legR: [0.35, 0, 0] }], [1, { hips: [0, 0.2, 0], chest: [0.05, 0.3, 0], armR: [-1.2, 0.2, -0.1], handR: [-0.4, 0, 0], legL: [-0.2, 0, 0], legR: [0.2, 0, 0] }]],
    [[0, { chest: [0, 0.3, 0], armR: [-1.0, 0.8, -0.3], handR: [-0.6, 0, 0] }], [0.35, { hips: [0, 0.3, 0], chest: [-0.1, 0.5, 0], armR: [-1.1, 1.2, -0.5], handR: [-0.9, 0, 0] }], [0.55, { hips: [0.08, -0.3, 0], chest: [0.15, -0.4, 0], armR: [-1.5, -0.2, -0.2], handR: [0.2, 0, 0], legR: [-0.4, 0, 0], legL: [0.35, 0, 0] }], [1, { chest: [0.05, -0.2, 0], armR: [-1.2, -0.1, -0.2], handR: [-0.4, 0, 0] }]],
    [[0, { chest: [-0.2, 0, 0], armR: [-2.2, 0, -0.3], handR: [-0.6, 0, 0], armL: [-1.4, 0, 0.4] }], [0.4, { chest: [-0.35, 0, 0], armR: [-2.8, 0, -0.2], handR: [-0.3, 0, 0], armL: [-2.0, 0, 0.5], '@hips': [0, 0.12, 0] }], [0.58, { hips: [0.25, 0, 0], chest: [0.35, 0, 0], armR: [-1.3, 0, 0], handR: [0.5, 0, 0], armL: [-1.2, 0, 0.3], legL: [-0.7, 0, 0], shinL: [0.5, 0, 0], legR: [0.5, 0, 0], '@hips': [0, -0.12, 0.1] }], [1, { hips: [0.1, 0, 0], chest: [0.2, 0, 0], armR: [-1.1, 0, 0], handR: [-0.2, 0, 0], legL: [-0.4, 0, 0], shinL: [0.3, 0, 0], legR: [0.3, 0, 0] }]],
  ],
};
const CASTS = {
  slash: [[0, { hips: [0, -0.8, 0], chest: [0, -0.7, 0], armR: [-0.3, -0.9, -1.5], handR: [1.2, 0, 0], armL: [-0.9, 0, 0.4] }], [0.35, { hips: [0, -0.9, 0], chest: [0, -0.8, 0], armR: [-0.3, -1.0, -1.5], handR: [1.3, 0, 0], armL: [-1.0, 0, 0.4], '@hips': [0, -0.06, 0] }], [0.55, { hips: [0.15, 0.7, 0], chest: [0.2, 0.7, 0], armR: [0, 2.0, -1.5], handR: [1.5, 0, 0], armL: [0.5, 0, 0.9], legL: [-0.7, 0, 0], legR: [0.6, 0, 0], '@hips': [0, -0.08, 0.1] }], [1, { hips: [0.05, 0.4, 0], chest: [0.1, 0.4, 0], armR: [0, 1.8, -1.2], handR: [1.1, 0, 0] }]],
  raise: [[0, { armL: [-1.6, 0, 0.2], armR: [0.2, 0, -0.3] }], [0.35, { chest: [-0.25, 0, 0], head: [-0.25, 0, 0], armL: [-2.8, 0, 0.2], foreL: [-0.1, 0, 0], armR: [0.4, 0, -0.5], '@hips': [0, 0.05, 0] }], [0.6, { hips: [0.1, 0, 0], chest: [0.25, 0, 0], armL: [-1.3, 0, 0.1], armR: [0.5, 0, -0.6], legL: [-0.4, 0, 0], legR: [0.3, 0, 0], '@hips': [0, -0.08, 0] }], [1, { chest: [0.1, 0, 0], armL: [-1.0, 0, 0.1], armR: [0.3, 0, -0.4] }]],
  nova: [[0, { hips: [0.3, 0, 0], chest: [0.4, 0, 0], armL: [-0.6, 0, -0.3], armR: [-0.6, 0, 0.3], legL: [-0.7, 0, 0], shinL: [1.1, 0, 0], legR: [-0.3, 0, 0], shinR: [1, 0, 0], '@hips': [0, -0.16, 0] }], [0.35, { hips: [0.4, 0, 0], chest: [0.5, 0, 0], head: [0.2, 0, 0], armL: [-0.8, 0, -0.4], armR: [-0.8, 0, 0.4], legL: [-0.9, 0, 0], shinL: [1.4, 0, 0], legR: [-0.4, 0, 0], shinR: [1.3, 0, 0], '@hips': [0, -0.2, 0] }], [0.55, { chest: [-0.4, 0, 0], head: [-0.3, 0, 0], armL: [-0.4, 0, 1.7], armR: [-0.4, 0, -1.7], legL: [0, 0, 0.2], legR: [0, 0, -0.2], '@hips': [0, 0.14, 0] }], [1, { chest: [-0.1, 0, 0], armL: [-0.2, 0, 0.9], armR: [-0.2, 0, -0.9] }]],
  thrust: [[0, { hips: [0, -0.6, 0], chest: [0, -0.5, 0], armL: [-0.6, 0.3, 0.3], armR: [0.5, 0, -0.4] }], [0.3, { hips: [0, -0.8, 0], chest: [0, -0.6, 0], armL: [-0.3, 0.5, 0.5], armR: [0.7, 0, -0.5] }], [0.5, { hips: [0.15, 0.4, 0], chest: [0.2, 0.5, 0], armL: [-1.6, -0.3, 0.05], armR: [0.6, 0, -0.7], legL: [-0.8, 0, 0], shinL: [0.4, 0, 0], legR: [0.7, 0, 0], '@hips': [0, -0.1, 0.12] }], [1, { chest: [0.1, 0.3, 0], armL: [-1.4, -0.2, 0.05], armR: [0.3, 0, -0.4] }]],
};
const DUR = {};
/**
 * st: { state, t(0..1), k(速度比), wtype, combo, cast, time, turn }
 */
export function animHero(R, st, dt) {
  const T = st.time, w = st.wtype || 'sword', h0 = HAND0[w]; R.begin(); let k = 16;
  const idle = () => { const b = Math.sin(T * 2.1); R.r('chest', 0.02 + b * 0.02).r('head', -b * 0.02, Math.sin(T * 0.7) * 0.12).r('armL', -0.5 + b * 0.03, 0, 0.22).r('foreL', -0.75).r('armR', w === 'scythe' || w === 'staff' ? -0.35 : 0.1, 0, -0.24 - b * 0.02).r('foreR', w === 'scythe' || w === 'staff' ? -0.55 : -0.25).r('handR', h0 + (w === 'scythe' || w === 'staff' ? 0.9 : 0)).r('legL', 0, 0.1, 0.05).r('legR', 0, -0.1, -0.05); if (w === 'twin') R.r('armL', 0.1, 0, 0.24 + b * 0.02).r('foreL', -0.25).r('handL', h0); R.p('hips', 0, b * 0.008, 0); };
  switch (st.state) {
    case 'run': {
      const p = st.phase, s = Math.sin(p), c = Math.cos(p), a = clamp(st.k, 0.3, 1.25); R.p('hips', 0, Math.abs(c) * 0.06 * a - 0.02, 0).r('hips', 0.14 * a, s * 0.14, 0).r('chest', 0.12 * a, -s * 0.24, 0).r('head', -0.16 * a, s * 0.1, 0);
      R.r('legL', -s * 0.95 * a - 0.1).r('shinL', Math.max(0, Math.sin(p - 1.9)) * 1.5 * a + 0.12).r('legR', s * 0.95 * a - 0.1).r('shinR', Math.max(0, -Math.sin(p - 1.9)) * 1.5 * a + 0.12).r('footL', 0.2 * s).r('footR', -0.2 * s);
      R.r('armL', w === 'twin' ? s * 0.9 * a : -0.55 + s * 0.3, 0, 0.28).r('foreL', w === 'twin' ? -1 : -0.7); R.r('armR', -s * 0.9 * a + 0.2, 0, -0.3).r('foreR', -0.7).r('handR', w === 'scythe' || w === 'staff' ? 0.2 : 0.9); if (w === 'twin') R.r('handL', 0.9); k = 20; break;
    }
    case 'attack': { idle(); keys(R, st.t, ATK[w][st.combo % 3]); k = 34; if (w === 'scythe' && st.combo % 3 === 2) k = 999; break; }
    case 'cast': idle(); keys(R, st.t, CASTS[st.cast] || CASTS.raise); k = 26; break;
    case 'channel': R.p('hips', 0, 0.12 + Math.sin(T * 5) * 0.03, 0).r('chest', -0.2).r('head', -0.25).r('armL', -2.5, 0, 0.5).r('armR', -0.3, 0, -1.2).r('legL', 0.15).r('shinL', 0.3).r('legR', -0.2).r('shinR', 0.6).r('handR', 0.6); break;
    case 'dodge': { const t = st.t; R.p('hips', 0, -0.22 + Math.sin(t * PI) * 0.1, 0).r('hips', ease.io(t) * PI * 2, 0, 0).r('chest', 0.7).r('head', 0.5).r('legL', -1.5).r('shinL', 1.9).r('legR', -1.4).r('shinR', 1.8).r('armL', -0.9, 0, 0.2).r('foreL', -1.4).r('armR', -0.9, 0, -0.2).r('foreR', -1.4).r('handR', 1.5); k = 999; break; }
    case 'dash': R.p('hips', 0, -0.1, 0.1).r('hips', 0.55).r('chest', 0.3).r('head', -0.5).r('armL', 0.9, 0, 0.4).r('armR', 0.9, 0, -0.4).r('handR', 1.4).r('legL', -0.9).r('shinL', 0.8).r('legR', 0.9).r('shinR', 0.5); k = 40; break;
    case 'hurt': idle(); R.r('chest', -0.35, 0.3, 0).r('head', -0.3).a('armL', 0.3, 0, 0.5).a('armR', 0.3, 0, -0.5).p('hips', 0, -0.05, -0.06); k = 30; break;
    case 'dead': { const t = ease.outQ(clamp(st.t * 1.6)); R.p('hips', 0, -0.4 * t, -0.1 * t).r('hips', -1.45 * t, 0, 0.12 * t).r('head', -0.2 * t, 0.4 * t).r('armL', -0.3, 0, 1.2 * t).r('armR', -0.3, 0, -1.3 * t).r('legL', -0.25 * t, 0, 0.1).r('shinL', 0.5 * t).r('legR', 0.1).r('handR', 1); k = 20; break; }
    case 'sit': R.p('hips', 0, -0.3, 0).r('legL', -1.45, 0.3).r('shinL', 0.9).r('legR', -1.4, -0.3).r('shinR', 1.2).r('chest', 0.12 + Math.sin(T * 1.6) * 0.02).r('head', 0.12).r('armL', -0.9, 0, 0.1).r('foreL', -0.4).r('armR', -0.5, 0, -0.15).r('foreR', -0.8).r('handR', 1.4); break;
    case 'lift': R.r('chest', -0.12).r('head', -0.3).r('armL', -2.7 + Math.sin(T * 2) * 0.04, 0, 0.12).r('armR', 0.1, 0, -0.3).r('foreR', -0.3).r('handR', h0); k = 5; break;
    default: idle(); k = 12;
  }
  if (st.state !== 'dodge' && st.state !== 'dead') R.a('head', -0.2);
  // 披風、馬尾、提燈的慣性
  const sp = st.state === 'run' ? st.k : st.state === 'dodge' || st.state === 'dash' ? 1.6 : 0, tw = clamp(st.turn || 0, -1.2, 1.2), wv = Math.sin(T * 3.3) * 0.06, f = Math.sin(T * 9) * 0.07 * sp;
  R.r('cape1', 0.12 + sp * 0.62 + wv * 0.5 + f, 0, tw * 0.25).r('cape2', 0.06 + sp * 0.32 + wv + f * 1.4, 0, tw * 0.3).r('cape3', 0.04 + sp * 0.2 + wv * 1.6 - f * 1.6, 0, tw * 0.3); R.r('hr1', 0.1 + sp * 0.75 + wv + f, 0, tw * 0.4).r('hr2', 0.05 + sp * 0.3 + wv * 1.3, 0, tw * 0.4).r('hr3', -0.05 + sp * 0.15 - f * 2, 0, tw * 0.3);
  // 讓提燈垂直
  const iL = R.model.bi; if (iL.lamp != null && w !== 'twin') { const C = R.C, g = n => C[iL[n] * 9]; const sum = g('hips') + g('spine') + g('chest') + g('armL') + g('foreL') + g('handL'); if (st.state !== 'dodge') R.r('lamp', -sum + sp * 0.35 + Math.sin(T * 2.6) * 0.08, 0, Math.sin(T * 1.9) * 0.08 - (C[iL.armL * 9 + 2] || 0)); }
  R.end(dt, k);
}
