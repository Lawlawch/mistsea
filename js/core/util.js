// 共用數學、亂數、雜訊工具
export const TAU = Math.PI * 2;
export const PI = Math.PI;
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const remap = (v, a, b, c, d) => c + (d - c) * clamp((v - a) / (b - a));
export const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
export const dampAng = (a, b, k, dt) => a + angDiff(a, b) * (1 - Math.exp(-k * dt));
export const dist = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
export const dist2 = (ax, az, bx, bz) => (ax - bx) * (ax - bx) + (az - bz) * (az - bz);
export const angTo = (ax, az, bx, bz) => Math.atan2(bx - ax, bz - az); // forward = (sin a, cos a)

export const ease = {
  inQ: t => t * t, outQ: t => 1 - (1 - t) * (1 - t), io: t => t * t * (3 - 2 * t),
  outC: t => 1 - Math.pow(1 - t, 3), inC: t => t * t * t, outE: t => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  outBack: t => { const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
  pulse: t => Math.sin(clamp(t) * PI),
};

export class RNG {
  constructor(seed = 1) { this.s = seed >>> 0 || 1; }
  next() { let t = (this.s += 0x6d2b79f5); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  range(a, b) { return a + (b - a) * this.next(); }
  int(a, b) { return Math.floor(a + (b - a + 1) * this.next()); }
  pick(arr) { return arr[Math.floor(this.next() * arr.length)]; }
  chance(p) { return this.next() < p; }
  sign() { return this.next() < 0.5 ? -1 : 1; }
  gauss() { return (this.next() + this.next() + this.next() - 1.5) / 1.5; }
  weighted(list, w = o => o.w) { let t = 0; for (const o of list) t += w(o); let r = this.next() * t; for (const o of list) { r -= w(o); if (r <= 0) return o; } return list[list.length - 1]; }
  shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
}
export const rnd = new RNG((Date.now() ^ 0x9e3779b9) >>> 0);

export function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

// 2D value noise
const P = new Uint8Array(512);
{ const r = new RNG(1337), a = []; for (let i = 0; i < 256; i++) a.push(i); r.shuffle(a); for (let i = 0; i < 512; i++) P[i] = a[i & 255]; }
const G = (i, j) => P[(P[i & 255] + j) & 255] / 255;
export function noise2(x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j;
  const a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return lerp(lerp(G(i, j), G(i + 1, j), a), lerp(G(i, j + 1), G(i + 1, j + 1), a), b);
}
export function fbm(x, y, o = 4) { let s = 0, a = 0.5, n = 0; for (let k = 0; k < o; k++) { s += a * noise2(x, y); n += a; x = x * 2.03 + 17.1; y = y * 2.03 - 9.7; a *= 0.5; } return s / n; }

export const fmt = n => { n = Math.round(n); return n >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : n >= 1e4 ? (n / 1e3).toFixed(1) + 'K' : String(n); };
export const pct = (v, d = 0) => (v * 100).toFixed(d) + '%';
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// 極簡事件匯流排
export class Bus {
  constructor() { this.m = new Map(); }
  on(k, f) { if (!this.m.has(k)) this.m.set(k, []); this.m.get(k).push(f); return () => this.off(k, f); }
  off(k, f) { const a = this.m.get(k); if (a) { const i = a.indexOf(f); if (i >= 0) a.splice(i, 1); } }
  emit(k, ...a) { const l = this.m.get(k); if (l) for (const f of l.slice()) f(...a); }
}
export const bus = new Bus();
