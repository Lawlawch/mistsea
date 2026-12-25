// 地圖：由地形距離場畫成漆面地圖，並記錄走過的地方（沒走過的仍罩在霧裡）
import { clamp, dist, hashStr, PI, RNG, smooth, TAU } from '../core/util.js';
import { ZONES } from '../data/zones.js';
import { Zone } from '../world/zone.js';

export const PX = 3; const CELL = 3; const cache = new Map(), sk = {};
const rgb = c => [(c >> 16) & 255, (c >> 8) & 255, c & 255], mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
/** 只有版面的輕量區域，給還沒載入的地圖用 */
export const sketch = id => sk[id] || (sk[id] = (() => { const z = Object.create(Zone.prototype); z.def = ZONES[id]; z.r = new RNG(hashStr(id)); z._layout(); return z; })());

/** 畫出整張地圖（未加霧）。live：目前載入中的 Zone */
export function mapOf(id, live) {
  const key = id + (live ? '*' : ''); if (cache.has(key)) return cache.get(key); if (!live && cache.has(id + '*')) return cache.get(id + '*');
  const z = live || sketch(id), d = z.def, W = Math.round((z.x1 - z.x0) * PX), H = Math.round((z.z1 - z.z0) * PX), cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'), im = x.createImageData(W, H), o = im.data, P = d.pal;
  const land = mix(mix(rgb(P.gb), [150, 150, 160], .12), [24, 24, 34], .3), path = mix(rgb(P.pb), land, .3), edge = mix(rgb(P.m3), [255, 255, 255], .25), pond = mix(rgb(d.water?.c2 ?? 0x5a8a9a), land, .45);
  const st = live ? 1 : 2; for (let j = 0; j < H; j += st) for (let i = 0; i < W; i += st) {
    const wx = z.x0 + (i + .5) / PX, wz = z.z0 + (j + .5) / PX; let w, p, h, h2; if (live) { w = z.d(wx, wz); if (w > 1.7) continue; p = z._bi(z.pth, wx, wz); h = z.h(wx + .8, wz - .8); h2 = z.h(wx - .8, wz + .8); } else { const r = z._raw(wx, wz); w = r[4] ? Math.min(r[1], r[4].d) : r[1]; if (w > 1.7) continue; p = r[3]; h = h2 = 0; }
    let c = mix(land, path, 1 - smooth(-.5, .5, p)); if (d.water && live && z.h(wx, wz) < d.water.y) c = pond; const k = 1 + clamp((h - h2) * .3, -.3, .3), e = smooth(-1.5, -.15, w) * (1 - smooth(.05, .3, w)), a = w < .1 ? 1 : (1 - smooth(.1, 1.7, w)) * .34; c = mix(c.map(v => v * k), edge, w < .1 ? e * .75 : .9);
    for (let q = 0; q < st; q++) for (let s = 0; s < st; s++) { const b = ((j + q) * W + i + s) * 4; o[b] = c[0]; o[b + 1] = c[1]; o[b + 2] = c[2]; o[b + 3] = a * 255; }
  }
  x.putImageData(im, 0, 0); const at = (a, b) => [(a - z.x0) * PX, (b - z.z0) * PX];
  for (const f of d.fixed || []) if (/^house/.test(f.p)) { const [a, b] = at(f.x, f.z); x.save(); x.translate(a, b); x.fillStyle = 'rgba(30,18,24,.9)'; x.strokeStyle = 'rgba(255,226,190,.85)'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(-9, 1); x.lineTo(0, -8); x.lineTo(9, 1); x.lineTo(6.5, 1); x.lineTo(6.5, 8); x.lineTo(-6.5, 8); x.lineTo(-6.5, 1); x.closePath(); x.fill(); x.stroke(); x.restore(); }
  const L = d.lighthouse; if (L) { const [a, b] = at(L.x, L.z); x.save(); x.translate(a, b); x.fillStyle = '#efe4d2'; x.strokeStyle = '#2a171f'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(-5, 11); x.lineTo(-3, -5); x.lineTo(3, -5); x.lineTo(5, 11); x.closePath(); x.fill(); x.stroke(); x.fillStyle = '#ffb65a'; x.beginPath(); x.arc(0, -8, 3.6, 0, TAU); x.fill(); x.stroke(); x.restore(); }
  const m = { cv, W, H, x0: z.x0, z0: z.z0, x1: z.x1, z1: z.z1, def: d }; cache.set(key, m); if (cache.size > 9) cache.delete(cache.keys().next().value); return m;
}
export const forget = id => { cache.delete(id); cache.delete(id + '*'); };

/** 探索紀錄：每 3 公尺一格，存成 base64 位元 */
export class Fog {
  constructor() { this.v = new Map(); }
  get(S, id, z) { const B = z || sketch(id), nx = Math.ceil((B.x1 - B.x0) / CELL), nz = Math.ceil((B.z1 - B.z0) / CELL); let f = this.v.get(id); if (f && f.S === S && f.nx === nx && f.nz === nz) return f; f = { S, id, x0: B.x0, z0: B.z0, nx, nz, b: new Uint8Array(nx * nz), ver: 1 }; const s = S.fog?.[id]; if (s) try { const r = atob(s); for (let i = 0; i < nx * nz; i++) f.b[i] = (r.charCodeAt(i >> 3) >> (i & 7)) & 1; } catch { /* 壞掉就重走一次 */ } if (id === 'hub') f.b.fill(1); this.v.set(id, f); return f; }
  reveal(f, x, z, R = 12) { const i0 = Math.max(0, Math.floor((x - R - f.x0) / CELL)), i1 = Math.min(f.nx - 1, Math.ceil((x + R - f.x0) / CELL)), j0 = Math.max(0, Math.floor((z - R - f.z0) / CELL)), j1 = Math.min(f.nz - 1, Math.ceil((z + R - f.z0) / CELL)); let ch = false; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * f.nx + i; if (!f.b[k] && dist(f.x0 + (i + .5) * CELL, f.z0 + (j + .5) * CELL, x, z) < R) { f.b[k] = 1; ch = true; } } if (ch) { f.ver++; let s = ''; for (let i = 0; i < f.b.length; i += 8) { let c = 0; for (let q = 0; q < 8; q++) if (f.b[i + q]) c |= 1 << q; s += String.fromCharCode(c); } (f.S.fog = f.S.fog || {})[f.id] = btoa(s); } return ch; }
  seen(f, x, z) { const i = Math.floor((x - f.x0) / CELL), j = Math.floor((z - f.z0) / CELL); return i >= 0 && j >= 0 && i < f.nx && j < f.nz && !!f.b[j * f.nx + i]; }
  /** 加上霧之後的地圖 */
  view(m, f) { if (f.cv && f.cvV === f.ver && f.m === m) return f.cv; const mk = document.createElement('canvas'); mk.width = f.nx; mk.height = f.nz; const a = mk.getContext('2d'), im = a.createImageData(f.nx, f.nz); for (let i = 0; i < f.b.length; i++) im.data[i * 4 + 3] = f.b[i] ? 255 : 0; a.putImageData(im, 0, 0); const cv = f.cv && f.cv.width === m.W && f.cv.height === m.H ? f.cv : document.createElement('canvas'); cv.width = m.W; cv.height = m.H; const x = cv.getContext('2d'); x.drawImage(m.cv, 0, 0); x.globalCompositeOperation = 'destination-in'; x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(mk, 0, 0, f.nx * CELL * PX, f.nz * CELL * PX); x.globalCompositeOperation = 'source-over'; f.cv = cv; f.cvV = f.ver; f.m = m; return cv; }
}

// ---------- 圖釘 ----------
const dia = (x, r) => { x.beginPath(); x.moveTo(0, -r); x.lineTo(r * .8, 0); x.lineTo(0, r); x.lineTo(-r * .8, 0); x.closePath(); };
export function pin(x, k, sx, sy, s = 1, o = {}) {
  x.save(); x.translate(sx, sy); x.scale(s, s); x.lineWidth = 1.4; x.strokeStyle = '#1a0e13';
  switch (k) {
    case 'me': x.rotate(o.a || 0); x.fillStyle = '#ffd68a'; x.beginPath(); x.moveTo(0, -8); x.lineTo(5.6, 6); x.lineTo(0, 3); x.lineTo(-5.6, 6); x.closePath(); x.fill(); x.stroke(); break;
    case 'lamp': x.fillStyle = o.on ? '#ffb24e' : '#8d8088'; if (o.on) { x.shadowColor = '#ff9a40'; x.shadowBlur = 8; } x.beginPath(); x.moveTo(0, -7.5); x.bezierCurveTo(2, -3, 5, -1, 5, 2.4); x.arc(0, 2.4, 5, 0, PI); x.bezierCurveTo(-5, -1, -2, -3, 0, -7.5); x.fill(); x.shadowBlur = 0; x.stroke(); break;
    case 'npc': x.fillStyle = '#fbe9d2'; x.beginPath(); x.arc(0, 0, 3.6, 0, TAU); x.fill(); x.stroke(); break;
    case 'side': x.fillStyle = '#9fe6d8'; dia(x, 6); x.fill(); x.stroke(); break;
    case 'goal': x.fillStyle = '#ff8a45'; dia(x, 8.4); x.fill(); x.stroke(); x.fillStyle = '#fff0d8'; dia(x, 3.4); x.fill(); break;
    case 'chest': x.fillStyle = '#f2c14e'; x.beginPath(); x.rect(-5, -3.6, 10, 7.6); x.fill(); x.stroke(); x.beginPath(); x.moveTo(-5, -.4); x.lineTo(5, -.4); x.stroke(); break;
    case 'frag': x.fillStyle = '#aef0ff'; x.shadowColor = '#7fe0ff'; x.shadowBlur = 8; dia(x, 5.6); x.fill(); x.shadowBlur = 0; x.stroke(); break;
    case 'foe': x.fillStyle = o.on ? '#ff5a45' : '#c8685c'; x.beginPath(); x.arc(0, 0, o.big ? 4.6 : 2.8, 0, TAU); x.fill(); x.stroke(); break;
    case 'boss': x.fillStyle = '#d43c34'; x.beginPath(); x.moveTo(-7, -6); x.lineTo(-3.4, -2.6); x.lineTo(3.4, -2.6); x.lineTo(7, -6); x.lineTo(7, 1); x.bezierCurveTo(7, 5, 3, 8, 0, 9); x.bezierCurveTo(-3, 8, -7, 5, -7, 1); x.closePath(); x.fill(); x.stroke(); x.fillStyle = '#ffe6cc'; x.fillRect(-4.2, .6, 3, 1.8); x.fillRect(1.2, .6, 3, 1.8); break;
    case 'boat': x.fillStyle = '#cfe2f2'; x.beginPath(); x.moveTo(-7, 2); x.lineTo(7, 2); x.lineTo(4.4, 6.4); x.lineTo(-4.4, 6.4); x.closePath(); x.moveTo(0, 1); x.lineTo(0, -7); x.lineTo(5.4, 1); x.closePath(); x.fill(); x.stroke(); break;
    case 'abyss': x.strokeStyle = '#b6a4ff'; x.lineWidth = 2; for (const [r, a] of [[6, 0], [3, 2]]) { x.beginPath(); x.arc(0, 0, r, a, a + 4.4); x.stroke(); } break;
  }
  x.restore();
}
