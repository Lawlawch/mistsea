// 由配置資料生成地圖：地形 SDF、懸崖、橋、植被、物件、光圖、霧海、碰撞與尋路
import * as THREE from 'three';
import { RNG, clamp, lerp, smooth, fbm, noise2, hashStr, PI, TAU } from '../core/util.js';
import { U, toon, GLSL_COMMON } from '../gfx/toon.js';
import { Builder, geo } from '../gfx/rig.js';
import { PROPS, leafTex, crownGeo } from '../models/props.js';

const smin = (a, b, k) => { const h = clamp(0.5 + 0.5 * (b - a) / k); return lerp(b, a, h) - k * h * (1 - h); };
const segD = (px, pz, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz, t = l ? clamp(((px - ax) * dx + (pz - az) * dz) / l) : 0; return [Math.hypot(px - ax - dx * t, pz - az - dz * t), t]; };
const C = h => new THREE.Color(h);
const propCache = {};
export function propGeo(name) { let c = propCache[name]; if (!c) { const P = PROPS[name], B = new Builder(hashStr(name)); P.build(B); c = propCache[name] = { g: B.geometry(), P }; if (P.crown) c.crown = crownGeo(P.crown.blobs, P.crown.per, { c1: P.crown.col[0], c2: P.crown.col[1], seed: hashStr(name) & 255 }); } return c; }
const mats = {};
const propMat = P => { const k = `p${P.fade ? 1 : 0}${P.wind || 0}`; return (mats[k] ||= toon({ fade: !!P.fade, wind: P.wind || 0, rim: 0.4 })); };
const crownMat = tex => (mats['c' + tex] ||= toon({ map: leafTex(tex), alphaTest: 0.45, side: THREE.DoubleSide, wind: 0.09, fade: true, keepN: true, rim: 0.35 }));

const GROUND = /* glsl */`
uniform vec3 uGA,uGB,uGC,uPA,uPB,uEC; uniform float uCob;
vec3 groundCol(vec2 p,vec4 zm,float lod){
  float n1=texture2D(uNoise,p*.019).r,n2=texture2D(uNoise,p*.077).g,n3=texture2D(uNoise,p*.33).b;
  vec3 g=mix(uGA,uGB,smoothstep(.42,.58,n1*.55+n2*.45)); g=mix(g,uGC,smoothstep(.6,.68,n2*.75+n3*.25)*.75); g*=.88+.2*smoothstep(.42,.58,n3)+.1*smoothstep(.6,.7,n2);
  float pm=smoothstep(.42,.56,zm.b+(n2-.5)*.42+(n3-.5)*.22);
  if(pm>.004){ vec3 q=mix(uPA,uPB,smoothstep(.36,.64,n2*.6+n3*.4))*(.86+.2*n3);
   vec2 s=p*1.55; vec2 i=floor(s),f=fract(s); float d1=9.,d2=9.; float id=0.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 o=vec2(float(x),float(y)); vec2 h=textureLod(uNoise,(mod((i+o)*7.,256.)+.5)/256.,0.).ba; vec2 r=o+.15+.7*vec2(h.y,fract(h.x*7.3+h.y*3.1))-f; float d=dot(r,r); if(d<d1){ d2=d1; d1=d; id=h.y; } else if(d<d2) d2=d; }
   float e=sqrt(d2)-sqrt(d1),cv=uCob>.5?1.:step(id,.45)*smoothstep(.46,.56,n1*.45+zm.b*.55); vec3 st=mix(uPA,uPB,.25+.75*fract(id*5.7)); float ed=uCob>.5?smoothstep(.03,.15,e):smoothstep(.16,.24,e);
   q=mix(q,mix(uPA*.55,st*(uCob>.5?1.:1.12),ed)*(.88+.24*n3),cv*(uCob>.5?1.:max(ed,smoothstep(.1,.16,e)*.6)));
   g=mix(g,q,pm); }
  g=mix(g,uEC,smoothstep(-1.15,-.2,zm.r+(n3-.5)*1.2)*.6); g*=1.-.3*smoothstep(-.35,.0,zm.r); return g*(.35+.65*zm.a); }
`;

export class Zone {
  constructor(def, eng, { grass = 1, seed } = {}) {
    this.def = def; this.eng = eng; this.id = def.id; this.g = new THREE.Group(); this.r = new RNG(seed ?? hashStr(def.id)); this.col = []; this.hash = new Map(); this.lights = []; this.inst = {}; this.grassK = grass; this.keep = []; this.dispo = [];
    this._layout(); this._grid(); this._place(); this._bakeAO(); this._textures(); this._terrain(); this._props(); this._bridges(); if (grass > 0 && def.grass) this._grass(); this._mist(); if (def.water) this._water(); this._nav();
  }
  // ---------- 版面 ----------
  _layout() {
    const d = this.def, N = (this.nodes = {}); this.nl = d.nodes.map(n => ({ h: 0, ...n })); this.nl.forEach(n => (N[n.id] = n));
    this.links = (d.links || []).map(l => { const a = N[l.a], b = N[l.b]; if (!a || !b) throw new Error('bad link ' + l.a + '-' + l.b); const dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz), c = l.curve || 0, mx = (a.x + b.x) / 2 - dz / L * c, mz = (a.z + b.z) / 2 + dx / L * c, pts = []; const n = c ? 10 : 1; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; pts.push([u * u * a.x + 2 * u * t * mx + t * t * b.x, u * u * a.z + 2 * u * t * mz + t * t * b.z, t]); } return { w: 4.5, type: 'path', ...l, A: a, B: b, pts, L }; });
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const n of this.nl) { x0 = Math.min(x0, n.x - n.r); x1 = Math.max(x1, n.x + n.r); z0 = Math.min(z0, n.z - n.r); z1 = Math.max(z1, n.z + n.r); }
    const m = 16; this.x0 = Math.floor(x0 - m); this.z0 = Math.floor(z0 - m); this.x1 = Math.ceil(x1 + m); this.z1 = Math.ceil(z1 + m);
    // 裝飾小島
    const isl = d.islets ?? 14; for (let i = 0, k = 0; i < isl && k < isl * 12; k++) { const r = this.r.range(1.6, 4.4), x = this.r.range(this.x0 + 4, this.x1 - 4), z = this.r.range(this.z0 + 4, this.z1 - 4); if (this._raw(x, z)[1] > r + 3.2) { this.nl.push({ id: 'i' + i, x, z, r, h: this.r.range(-1.2, 0.8), deco: true }); i++; } }
  }
  _linkD(l, x, z) { let bd = 1e9, bt = 0; const P = l.pts; for (let i = 0; i < P.length - 1; i++) { const [d, t] = segD(x, z, P[i][0], P[i][1], P[i + 1][0], P[i + 1][1]); if (d < bd) { bd = d; bt = lerp(P[i][2], P[i + 1][2], t); } } return [bd, bt]; }
  /** 回傳 [land, walk, height, path] */
  _raw(x, z) {
    let land = 1e3, walk = 1e3, hs = 0, ws = 0, path = 1e3, br = null; const W = (d, h, k = 1) => { const w = Math.exp(-Math.max(0, d + 1.6) * 0.62) * k; hs += w * h; ws += w; };
    for (const n of this.nl) { let d; if (n.rx) { const c = Math.cos(n.rot || 0), s = Math.sin(n.rot || 0), dx = x - n.x, dz = z - n.z, u = Math.abs(dx * c + dz * s) - n.rx + 1, v = Math.abs(-dx * s + dz * c) - n.rz + 1; d = Math.hypot(Math.max(u, 0), Math.max(v, 0)) + Math.min(Math.max(u, v), 0) - 1; } else d = Math.hypot(x - n.x, z - n.z) - n.r; land = smin(land, d, 2.2); if (!n.deco) walk = smin(walk, d, 2.2); W(d, n.h); if (n.plaza) path = Math.min(path, Math.hypot(x - n.x, z - n.z) - n.plaza); }
    for (const l of this.links) { const [d0, t] = this._linkD(l, x, z), d = d0 - l.w / 2; const h = lerp(l.A.h, l.B.h, t * t * (3 - 2 * t)); if (l.type === 'bridge') { if (d < 0.2 && (!br || d < br.d)) br = { d, t, h: h + Math.sin(t * PI) * (l.camber ?? 0.35), l }; } else { land = smin(land, d, 2.2); walk = smin(walk, d, 2.2); W(d, h, 1.2); if (l.path !== 0) path = Math.min(path, d0 - (l.path || 1.15)); } }
    return [land, walk, ws ? hs / ws : 0, path, br];
  }
  _grid() {
    const s = (this.s = 0.5), nx = (this.nx = Math.round((this.x1 - this.x0) / s) + 1), nz = (this.nz = Math.round((this.z1 - this.z0) / s) + 1), n = nx * nz; this.land = new Float32Array(n); this.walk = new Float32Array(n); this.hh = new Float32Array(n); this.pth = new Float32Array(n); this.ao = new Float32Array(n).fill(1); const d = this.def, amp = d.bump ?? 1.1, en = d.edgeNoise ?? 2.6;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x = this.x0 + i * s, z = this.z0 + j * s, k = j * nx + i; let [land, walk, h, path, br] = this._raw(x, z); const e = (fbm(x * .16 + 31, z * .16, 3) - .5) * en; land += e; walk += e; const flat = smooth(0, 2.6, path);
      h += (fbm(x * .07, z * .07 + 9, 3) - .5) * amp * 2 * (0.25 + 0.75 * flat) + (noise2(x * .5, z * .5) - .5) * .14 * flat - smooth(-1.4, 0.1, land) * .22;
      for (const p of d.ponds || []) { const q = Math.hypot(x - p.x, z - p.z) / p.r + (fbm(x * .25, z * .25, 2) - .5) * .5; h -= smooth(1.15, .55, q) * p.d; path += smooth(1.2, .8, q) * 4; }
      if (br) { if (br.d < walk) walk = br.d + 0.25; if (land > -1.6) h = lerp(br.h, h, smooth(-.7, -1.6, land)); }
      this.land[k] = land; this.walk[k] = walk; this.hh[k] = h; this.pth[k] = path;
    }
  }
  _bi(A, x, z) { const fx = clamp((x - this.x0) / this.s, 0, this.nx - 1.001), fz = clamp((z - this.z0) / this.s, 0, this.nz - 1.001), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * this.nx + i; return (A[k] * (1 - u) + A[k + 1] * u) * (1 - v) + (A[k + this.nx] * (1 - u) + A[k + this.nx + 1] * u) * v; }
  h(x, z) { return this._bi(this.hh, x, z); }
  d(x, z) { return this._bi(this.walk, x, z); }
  // ---------- 物件配置 ----------
  addCol(x, z, r, tag) { const c = { x, z, r, tag }; this.col.push(c); const k = v => Math.floor(v / 4); for (let i = k(x - r - 1); i <= k(x + r + 1); i++) for (let j = k(z - r - 1); j <= k(z + r + 1); j++) { const q = i + ',' + j; let a = this.hash.get(q); if (!a) this.hash.set(q, (a = [])); a.push(c); } return c; }
  delCol(c) { const i = this.col.indexOf(c); if (i >= 0) this.col.splice(i, 1); for (const a of this.hash.values()) { const j = a.indexOf(c); if (j >= 0) a.splice(j, 1); } }
  near(x, z) { return this.hash.get(Math.floor(x / 4) + ',' + Math.floor(z / 4)) || []; }
  put(p, x, z, ry = 0, s = 1, y, tint) {
    const P = PROPS[p]; if (!P) throw new Error('no prop ' + p); y = y ?? this.h(x, z); (this.inst[p] ||= []).push({ x, y, z, ry, s, tint }); const c = Math.cos(ry), sn = Math.sin(ry);
    if (P.r) this.addCol(x, z, P.r * s, p); if (P.pillars) for (const [px, pz, pr] of P.pillars) this.addCol(x + (px * c + pz * sn) * s, z + (-px * sn + pz * c) * s, pr * s, p);
    if (P.box) { const [w, d] = P.box, hx = w / 2 * s, hz = d / 2 * s; const R = Math.hypot(hx, hz) + 2; for (let j = Math.floor((z - R - this.z0) / this.s); j <= (z + R - this.z0) / this.s; j++) for (let i = Math.floor((x - R - this.x0) / this.s); i <= (x + R - this.x0) / this.s; i++) { if (i < 0 || j < 0 || i >= this.nx || j >= this.nz) continue; const dx = this.x0 + i * this.s - x, dz = this.z0 + j * this.s - z, u = Math.abs(dx * c - dz * sn) - hx, v = Math.abs(dx * sn + dz * c) - hz; const q = Math.hypot(Math.max(u, 0), Math.max(v, 0)) + Math.min(Math.max(u, v), 0); const k = j * this.nx + i; this.walk[k] = Math.max(this.walk[k], -q); this.ao[k] = Math.min(this.ao[k], .45 + .55 * smooth(0, 1.3, q)); } }
    if (P.lit) { const l = P.lit, lz = l.z || 0; this.lights.push({ x: x + lz * sn * s, z: z + lz * c * s, r: l.r * s, c: l.c, k: l.k }); }
  }
  _free(x, z, r, gap = .3) { const k = v => Math.floor(v / 4); for (const c of this.near(x, z)) if (Math.hypot(c.x - x, c.z - z) < c.r + r + gap) return false; for (const c of this._soft || []) if (Math.hypot(c[0] - x, c[1] - z) < c[2] + r) return false; return true; }
  _place() {
    const d = this.def, r = this.r; this._soft = [...(d.keep || [])]; for (const n of this.nl) if (n.clear) this._soft.push([n.x, n.z, n.clear]);
    for (const l of this.links) { const R = l.type === 'bridge' ? l.w / 2 + 1 : 1.1, P = l.pts; for (let i = 0; i < P.length - 1; i++) { const L = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]), n = Math.ceil(L / .9); for (let k = 0; k <= n; k++) this._soft.push([lerp(P[i][0], P[i + 1][0], k / n), lerp(P[i][1], P[i + 1][1], k / n), R]); } } // 橋與步道保持暢通
    for (const [L, R] of [[d.npcs, 1.4], [d.lanterns, 1.5], [d.chests, 1.4], [d.frags, 1], [[d.start], 1.4]]) for (const o of L || []) if (o) this._soft.push([o.x, o.z, R]);
    for (const f of d.fixed || []) { this.put(f.p, f.x, f.z, f.ry || 0, f.s || 1, f.y != null ? this.h(f.x, f.z) + f.y : undefined, f.tint); this._soft.push([f.x, f.z, (PROPS[f.p].r || 1.2) + .6]); }
    for (const s of d.scatter || []) {
      const P = PROPS[s.p], sp = 1 / Math.sqrt(s.n), w = s.where || 'any'; const sd = r.int(0, 999);
      for (let z = this.z0; z < this.z1; z += sp) for (let x = this.x0; x < this.x1; x += sp) {
        const px = x + r.next() * sp, pz = z + r.next() * sp, q = r.next(), sc = r.range(...(s.s || [.8, 1.25])), ry = s.ry != null ? s.ry + r.range(-.3, .3) : r.next() * TAU; const L = this._bi(this.land, px, pz); if (L > -.35) continue; const deco = this._bi(this.walk, px, pz) > .5; if (deco && L > -.7) continue; const pa = this._bi(this.pth, px, pz);
        if (!deco) { if (w === 'edge' && (L < -(s.band || 3) || L > -.45)) continue; if (w === 'open' && L > -2.4) continue; if (w === 'path' ? pa > 1.2 || pa < -.2 : pa < (s.pd ?? .75)) continue; }
        if (s.clump && noise2(px * s.clump + sd, pz * s.clump) < (s.th ?? .55)) continue; if (q > (s.p2 ?? 1)) continue; if (d.mask && !d.mask(px, pz, s)) continue;
        const rad = (P.r || .15) * sc; if (!this._free(px, pz, rad, s.gap ?? .35)) continue; this.put(s.p, px, pz, ry, sc);
      }
    }
  }
  _bakeAO() { for (const p in this.inst) { const P = PROPS[p]; if (!P.r) continue; for (const i of this.inst[p]) { const R = P.r * i.s * 1.9 + .3; for (let b = Math.floor((i.z - R - this.z0) / this.s); b <= (i.z + R - this.z0) / this.s; b++) for (let a = Math.floor((i.x - R - this.x0) / this.s); a <= (i.x + R - this.x0) / this.s; a++) { if (a < 0 || b < 0 || a >= this.nx || b >= this.nz) continue; const q = Math.hypot(this.x0 + a * this.s - i.x, this.z0 + b * this.s - i.z) / R, k = b * this.nx + a; this.ao[k] = Math.min(this.ao[k], .5 + .5 * smooth(.25, 1, q)); } } } }
  _textures() {
    const { nx, nz } = this, F = THREE.DataUtils.toHalfFloat, a = new Uint16Array(nx * nz * 4); for (let i = 0; i < nx * nz; i++) { a[i * 4] = F(clamp(this.land[i], -20, 60)); a[i * 4 + 1] = F(this.hh[i]); a[i * 4 + 2] = F(clamp(.5 - this.pth[i] * .5)); a[i * 4 + 3] = F(this.ao[i]); }
    const t = new THREE.DataTexture(a, nx, nz, THREE.RGBAFormat, THREE.HalfFloatType); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; this.mapTex = t; this.lm = { w: 256, h: 256, f: new Float32Array(256 * 256 * 3), d: new Uint8Array(256 * 256 * 4) }; const l = new THREE.DataTexture(this.lm.d, 256, 256, THREE.RGBAFormat); l.magFilter = l.minFilter = THREE.LinearFilter; this.lightTex = l; for (const q of [...this.lights, ...(this.def.lights || [])]) this._splat(q); this._flushLM(); this.dispo.push(t, l);
  }
  _splat({ x, z, r, c, k = 1 }) { const L = this.lm, sx = (this.x1 - this.x0) / L.w, sz = (this.z1 - this.z0) / L.h, col = C(c); for (let j = Math.max(0, Math.floor((z - r - this.z0) / sz)); j <= Math.min(L.h - 1, (z + r - this.z0) / sz); j++) for (let i = Math.max(0, Math.floor((x - r - this.x0) / sx)); i <= Math.min(L.w - 1, (x + r - this.x0) / sx); i++) { const q = Math.hypot(this.x0 + (i + .5) * sx - x, this.z0 + (j + .5) * sz - z) / r; if (q >= 1) continue; const f = Math.pow(1 - q * q, 2) * k * 1.5, o = (j * L.w + i) * 3; L.f[o] += col.r * f; L.f[o + 1] += col.g * f; L.f[o + 2] += col.b * f; } }
  _flushLM() { const L = this.lm; for (let i = 0; i < L.w * L.h; i++) { for (let m = 0; m < 3; m++) L.d[i * 4 + m] = Math.min(255, Math.sqrt(L.f[i * 3 + m] / 4) * 255); L.d[i * 4 + 3] = 255; } this.lightTex.needsUpdate = true; }
  addLight(l) { this._splat(l); this._flushLM(); }
  // ---------- 地形網格 ----------
  _terrain() {
    const d = this.def, p = d.pal, st = 2, S = this.s * st, W = Math.floor((this.nx - 1) / st), D = Math.floor((this.nz - 1) / st), pos = [], idx = [], id = new Map(), segs = []; const L = (i, j) => this.land[j * st * this.nx + i * st];
    const vC = (i, j) => { const k = i + '_' + j; let v = id.get(k); if (v == null) { v = pos.length / 3; const x = this.x0 + i * S, z = this.z0 + j * S; pos.push(x, this.land_h(x, z), z); id.set(k, v); } return v; };
    const vE = (i, j, a, b) => { const k = i < a || j < b ? `${i}_${j}_${a}_${b}` : `${a}_${b}_${i}_${j}`; let v = id.get(k); if (v == null) { const da = L(i, j), db = L(a, b), t = clamp(da / (da - db), .02, .98); const x = this.x0 + lerp(i, a, t) * S, z = this.z0 + lerp(j, b, t) * S; v = pos.length / 3; pos.push(x, this.land_h(x, z), z); id.set(k, v); } return v; };
    for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) { const cs = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]], ins = cs.map(c => L(c[0], c[1]) < 0); if (!ins.some(Boolean)) continue; const poly = [], cross = []; for (let k = 0; k < 4; k++) { const a = cs[k], b = cs[(k + 1) % 4]; if (ins[k]) poly.push(vC(...a)); if (ins[k] !== ins[(k + 1) % 4]) { const v = vE(a[0], a[1], b[0], b[1]); poly.push(v); cross.push([v, ins[k]]); } } for (let k = 1; k < poly.length - 1; k++) idx.push(poly[0], poly[k], poly[k + 1]); for (let k = 0; k < cross.length; k++) { if (cross[k][1]) { const nx = cross[(k + 1) % cross.length]; segs.push([cross[k][0], nx[0]]); } } }
    const g = new THREE.BufferGeometry(), n = pos.length / 3; g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(1), 3)); g.setIndex(idx); g.computeVertexNormals(); this.pu = { uGA: { value: C(p.ga) }, uGB: { value: C(p.gb) }, uGC: { value: C(p.gc) }, uPA: { value: C(p.pa) }, uPB: { value: C(p.pb) }, uEC: { value: C(p.ec) }, uCob: { value: p.cob ? 1 : 0 } };
    const m = toon({ rim: 0, key: 'terrain', uniforms: this.pu, fHead: GROUND, fColor: `vec4 zm=texture2D(uZoneMap,(vWP.xz-uZone.xy)*uZone.zw); diffuseColor.rgb=groundCol(vWP.xz,zm,0.);` }); const me = new THREE.Mesh(g, m); me.receiveShadow = true; this.g.add(me); this.ground = me; this.dispo.push(g, m);
    // 懸崖
    const cp = [], cn = [], cc = [], lv = [[0, 0], [-.3, .16], [-1.1, .02], [-2.4, -.18], [-4.4, -.55], [-7.5, -1.3]], cols = [C(p.ec).multiplyScalar(.9), C(p.cl[0]), C(p.cl[1]), C(p.cl[0]), C(p.cl[2])], cache = new Map(), r = new RNG(5);
    const cv = v => { let a = cache.get(v); if (a) return a; const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2], e = .6; let gx = this._bi(this.land, x + e, z) - this._bi(this.land, x - e, z), gz = this._bi(this.land, x, z + e) - this._bi(this.land, x, z - e); const l = Math.hypot(gx, gz) || 1; gx /= l; gz /= l; a = lv.map(([dy, o], k) => { const q = k > 1 ? (noise2(x * .9 + k * 7, z * .9) - .5) * (.5 + k * .18) : 0; return [x + gx * (o + q), y + dy + (k > 1 ? (r.next() - .5) * .5 : 0), z + gz * (o + q)]; }); cache.set(v, a); return a; };
    const tri = (a, b, c, col) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; const j = .88 + r.next() * .24; for (const q of [a, b, c]) { cp.push(...q); cn.push(nx / l, ny / l, nz / l); cc.push(col.r * j, col.g * j, col.b * j); } };
    for (const [a, b] of segs) { const A = cv(a), B = cv(b); for (let k = 0; k < lv.length - 1; k++) { tri(A[k], A[k + 1], B[k], cols[k]); tri(B[k], A[k + 1], B[k + 1], cols[k]); } }
    const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3)); cg.setAttribute('normal', new THREE.Float32BufferAttribute(cn, 3)); cg.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3)); const cm = toon({ rim: .3, side: THREE.DoubleSide }), cme = new THREE.Mesh(cg, cm); cme.receiveShadow = true; this.g.add(cme); this.dispo.push(cg, cm);
  }
  land_h(x, z) { return this.h(x, z); }
  // ---------- 實例化物件（分塊） ----------
  _props() {
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P0 = new THREE.Vector3(), S0 = new THREE.Vector3();
    for (const name in this.inst) {
      const { g, crown, P } = propGeo(name), chunks = new Map(); for (const i of this.inst[name]) { const k = Math.floor(i.x / 30) + ',' + Math.floor(i.z / 30); (chunks.get(k) || chunks.set(k, []).get(k)).push(i); }
      for (const list of chunks.values()) for (const [ge, ma] of [[g, propMat(P)], ...(crown ? [[crown, crownMat(P.crown.tex)]] : [])]) {
        const im = new THREE.InstancedMesh(ge, ma, list.length); list.forEach((i, k) => { M4.compose(P0.set(i.x, i.y, i.z), Q.setFromAxisAngle(Y, i.ry), S0.setScalar(i.s)); im.setMatrixAt(k, M4); if (i.tint) im.setColorAt(k, C(i.tint)); }); im.castShadow = !!P.r || !!P.box || !!P.pillars; im.receiveShadow = true; im.computeBoundingSphere(); this.g.add(im); this.dispo.push(im);
      }
    }
  }
  _bridges() {
    const B = new Builder(12); let any = false; const pc = this.def.pal.plank || [0x5a4434, 0x8a6a4e];
    for (const l of this.links) { if (l.type !== 'bridge') continue; any = true; const P = l.pts; let acc = 0; const seg = []; for (let i = 0; i < P.length - 1; i++) { const q = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); seg.push(q); acc += q; } const n = Math.round(acc / .5); let posts = [];
      for (let k = 0; k <= n; k++) { let s = k / n * acc, i = 0; while (i < seg.length - 1 && s > seg[i]) { s -= seg[i]; i++; } const t = seg[i] ? s / seg[i] : 0, x = lerp(P[i][0], P[i + 1][0], t), z = lerp(P[i][1], P[i + 1][1], t); if (this._bi(this.land, x, z) < -.9) continue; const a = Math.atan2(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]), y = this.h(x, z); B.add(geo.box(l.w + B.r.range(-.1, .25), .12, .42), { p: [x, y - .07 + B.r.range(-.02, .02), z], r: [0, a + B.r.range(-.03, .03), 0], c: pc[0], c2: pc[1], cv: .05 }); if (k % 5 === 0) for (const sd of [-1, 1]) { const px = x + Math.cos(a) * sd * l.w / 2, pz = z - Math.sin(a) * sd * l.w / 2; B.add(geo.cyl(.075, .09, 1.5, 6), { p: [px, y + .1, pz], c: pc[0], flat: true }); posts.push([px, y + .72, pz, sd]); } }
      for (const sd of [-1, 1]) { const q = posts.filter(p => p[3] === sd); for (let i = 0; i < q.length - 1; i++) { const a = q[i], b = q[i + 1]; B.add(geo.tube([[a[0], a[1], a[2], .028], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - .16, (a[2] + b[2]) / 2, .028], [b[0], b[1], b[2], .028]], 4), { c: 0xb09a72 }); } }
    }
    if (any) { const g = B.geometry(), m = new THREE.Mesh(g, propMat({})); m.castShadow = m.receiveShadow = true; this.g.add(m); this.dispo.push(g); }
  }
  _grass() {
    const gd = this.def.grass, n = gd.n * this.grassK, sp = 1 / Math.sqrt(n), r = new RNG(99), chunks = new Map(); const p0 = [], nn = [], cc = [], wi = [], ix = []; const bl = gd.blades || 5; for (let b = 0; b < bl; b++) { const a = b / bl * TAU + .4, l = .1 + (b % 3) * .05, x = Math.sin(a) * l, z = Math.cos(a) * l, w = .045 * (gd.w || 1), h = (gd.h || .42) * (.7 + (b * 37 % 10) / 16), ox = Math.sin(a) * h * .35, oz = Math.cos(a) * h * .3, o = p0.length / 3; p0.push(x - w, 0, z, x + w, 0, z, x + ox * .4 - w * .7, h * .55, z + oz * .4, x + ox * .4 + w * .7, h * .55, z + oz * .4, x + ox, h, z + oz); for (let k = 0; k < 5; k++) nn.push(0, 1, 0); for (const t of [0, 0, .5, .5, 1]) { cc.push(t, t, t); wi.push(t * t); } ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o + 2, o + 3, o + 4); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p0, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3)); g.setAttribute('aWind', new THREE.Float32BufferAttribute(wi, 1)); g.setIndex(ix);
    for (let z = this.z0; z < this.z1; z += sp) for (let x = this.x0; x < this.x1; x += sp) { const px = x + r.next() * sp, pz = z + r.next() * sp, L = this._bi(this.land, px, pz); if (L > -.25) continue; const pa = this._bi(this.pth, px, pz); if (pa < .15 + r.next() * .5) continue; const q = noise2(px * .22, pz * .22); if (q < (gd.th ?? .3) + r.next() * .15) continue; if (this.def.water && this.h(px, pz) < this.def.water.y + .06) continue; if (this._bi(this.ao, px, pz) < .55) continue; const k = Math.floor(px / 22) + ',' + Math.floor(pz / 22); (chunks.get(k) || chunks.set(k, []).get(k)).push([px, this.h(px, pz) - .03, pz, r.next() * TAU, (.65 + q * .8) * r.range(.75, 1.2)]); }
    const tip = C(gd.tip), m = toon({ side: THREE.DoubleSide, wind: .16, keepN: true, rim: 0, key: 'grass', uniforms: { ...this.pu, uTip: { value: tip }, uTipG: { value: gd.glow || 0 } }, vHead: `varying vec3 vGC; uniform sampler2D uNoise,uZoneMap; uniform vec4 uZone; ${GROUND.replace(/texture2D\(uNoise,([^;]*?)\)\.(r|g|b|ba);/g, m => m)}`, vBegin: `{ vec3 rp=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz; vGC=groundCol(rp.xz,texture2D(uZoneMap,(rp.xz-uZone.xy)*uZone.zw),0.); vec2 dp=rp.xz-uPl.xz; float dl=length(dp); float pu=smoothstep(1.1,.2,dl)*aWind; transformed.xz+=(dp/max(dl,.05))*pu*.5; transformed.y*=1.-pu*.55; }`, fHead: 'varying vec3 vGC; uniform vec3 uTip; uniform float uTipG;', fColor: 'float gt=vColor.r; diffuseColor.rgb=mix(vGC*.82,uTip*(.6+vGC*1.2),gt*gt*.85+.08); totalEmissiveRadiance+=uTip*uTipG*gt*gt;' });
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P0 = new THREE.Vector3(), S0 = new THREE.Vector3(); this.grassN = 0;
    for (const a of chunks.values()) { const im = new THREE.InstancedMesh(g, m, a.length); a.forEach((q, i) => { M4.compose(P0.set(q[0], q[1], q[2]), Q.setFromAxisAngle(Y, q[3]), S0.setScalar(q[4])); im.setMatrixAt(i, M4); }); im.receiveShadow = true; im.computeBoundingSphere(); this.g.add(im); this.dispo.push(im); this.grassN += a.length; } this.dispo.push(g, m);
  }
  _mist() {
    const p = this.def.pal, mi = this.def.mist || {}, g = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2); this.mistU = []; const cx = (this.x0 + this.x1) / 2, cz = (this.z0 + this.z1) / 2, sx = this.x1 - this.x0 + 120, sz = this.z1 - this.z0 + 120;
    const sea = !!mi.sea; const layers = sea ? [[-1.6, 1]] : [[(mi.y ?? -2.6) - .9, 1], [(mi.y ?? -2.6) + .05, .62], [(mi.y ?? -2.6) + .85, .34]];
    layers.forEach(([y, a], k) => {
      const m = new THREE.ShaderMaterial({ transparent: k > 0, depthWrite: k === 0, uniforms: { ...U, uA: { value: a }, uK: { value: k }, c1: { value: C(p.m1) }, c2: { value: C(p.m2) }, c3: { value: C(p.m3 ?? p.m2) } }, vertexShader: 'varying vec3 vWP; varying float vz; void main(){ vec4 w=modelMatrix*vec4(position,1.); vWP=w.xyz; vec4 v=viewMatrix*w; vz=-v.z; gl_Position=projectionMatrix*v; }',
        fragmentShader: `${GLSL_COMMON} varying vec3 vWP; varying float vz; uniform float uA,uK; uniform vec3 c1,c2,c3;
        float N(vec2 p){ float t=uTime; float a=texture2D(uNoise,p*.0095+vec2(t*.0021,t*.0011)+uK*.31).r; float b=texture2D(uNoise,p*.027-vec2(t*.0042,-t*.002)+uK*.17).g; float c=texture2D(uNoise,p*.08+vec2(-t*.007,t*.005)).g; return a*.52+b*.33+c*.15; }
        void main(){ vec2 p=vWP.xz; vec2 zq=(p-uZone.xy)*uZone.zw; float inb=step(0.,zq.x)*step(zq.x,1.)*step(0.,zq.y)*step(zq.y,1.); float d=mix(30.,texture2D(uZoneMap,zq).r,inb); vec3 bl=inb*bakedL(vec3(p.x,0.,p.y));
        ${sea ? `float n=N(p*1.6); float w1=texture2D(uNoise,p*.06+vec2(uTime*.018,uTime*.011)).b,w2=texture2D(uNoise,p*.11-vec2(uTime*.021,-uTime*.009)).b; float gl=smoothstep(.62,.7,w1*.5+w2*.5); vec3 c=mix(c1,c2,smoothstep(.3,.7,n)); c=mix(c,c3,smoothstep(7.,0.,d)*.55); c+=gl*.5; float fo=smoothstep(.55,.0,abs(d-1.2-sin(uTime*.7+n*9.)*.5+(w1-.5)*1.6)); c=mix(c,vec3(1.),fo*.75); gl_FragColor=vec4(c+bl*.3,1.);`
        : `float n=N(p),e=1.6; vec2 gr=vec2(N(p+vec2(e,0.))-n,N(p+vec2(0.,e))-n); float li=clamp(.5+dot(gr,vec2(6.5,-9.)),0.,1.); vec3 c=mix(c1,c2,smoothstep(.18,.85,n*.62+li*.5)); c=mix(c,c3,smoothstep(.62,.95,li)*.55); c+=c2*smoothstep(5.,-1.,d)*.22; c+=bl*(.35+.4*li)*(uK<.5?.7:1.);
        float al=uK<.5?1.:smoothstep(.5-uA*.3,.86-uA*.18,n+li*.12)*uA; if(uK>.5) al*=smoothstep(-1.2,2.4,d+(n-.5)*4.); float hz=smoothstep(uCamD*1.05,uCamD*2.1,vz)*.55; c=mix(c,uMistCol*1.1,hz); gl_FragColor=vec4(c,al);`} }` });
      const me = new THREE.Mesh(g, m); me.scale.set(sx, 1, sz); me.position.set(cx, y, cz); me.renderOrder = k ? 5 + k : -1; this.g.add(me); this.mistU.push(me); this.dispo.push(m);
    }); this.dispo.push(g);
  }
  setMistLevel(dy) { this.mistU.forEach(m => { m.userData.y0 ??= m.position.y; m.position.y = m.userData.y0 + dy; }); this.mistDy = dy; U.uMistY.value = (this.def.mist?.y ?? -2.6) - .7 + dy; }
  _water() {
    const w = this.def.water, g = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, wc: { value: C(w.c) }, wc2: { value: C(w.c2) } }, vertexShader: 'varying vec3 vWP; varying float vz; void main(){ vec4 w=modelMatrix*vec4(position,1.); vWP=w.xyz; vec4 v=viewMatrix*w; vz=-v.z; gl_Position=projectionMatrix*v; }',
      fragmentShader: `${GLSL_COMMON} varying vec3 vWP; varying float vz; uniform vec3 wc,wc2; void main(){ vec2 p=vWP.xz; vec4 z=texture2D(uZoneMap,(p-uZone.xy)*uZone.zw); if(z.r>-.6) discard; float dp=vWP.y-z.g; if(dp<.0) discard; float a=texture2D(uNoise,p*.09+vec2(uTime*.02,uTime*.013)).b,b=texture2D(uNoise,p*.13-vec2(uTime*.017,-uTime*.011)).b; float s=smoothstep(.6,.66,a*.5+b*.5); vec3 c=mix(wc2,wc,smoothstep(0.,.45,dp)); vec3 bl=dynL(vWP,vec3(0.,1.,0.)); c=c*(.55+bl*1.1)+s*(.12+bl*.55); float fo=smoothstep(.09,.02,dp+(a-.5)*.09); c=mix(c,wc2*1.6+.1+bl*.4,fo*.7); gl_FragColor=vec4(applyMist(c,vWP+vec3(0.,1.,0.),vz),mix(.45,.86,smoothstep(0.,.4,dp))); }` });
    const me = new THREE.Mesh(g, m); me.scale.set(this.x1 - this.x0, 1, this.z1 - this.z0); me.position.set((this.x0 + this.x1) / 2, w.y, (this.z0 + this.z1) / 2); me.renderOrder = 2; this.g.add(me); this.dispo.push(g, m);
  }
  // ---------- 啟用／環境 ----------
  activate() {
    const d = this.def, E = this.eng, l = d.light, U_ = U; U_.uZone.value.set(this.x0 - this.s / 2, this.z0 - this.s / 2, 1 / (this.nx * this.s), 1 / (this.nz * this.s)); U_.uZoneMap.value = this.mapTex; U_.uLightMap.value = this.lightTex; U_.uMistCol.value.set(d.pal.mist); U_.uMistY.value = (d.mist?.y ?? -2.6) - .7; U_.uMistH.value = d.mist?.h ?? 3; U_.uHaze.value = d.mist?.haze ?? .35; U_.uRimCol.value.set(l.rim ?? 0x8fa8d8); U_.uWind.value = d.wind ?? 1; U_.uMinL.value = l.min ?? 0;
    E.sun.color.set(l.sun[0]); E.sun.intensity = l.sun[1]; E.sunDir.set(...(l.dir || [-.45, 1, .35])).normalize(); E.hemi.color.set(l.hemi[0]); E.hemi.groundColor.set(l.hemi[1]); E.hemi.intensity = l.hemi[2]; E.scene.background.set(d.pal.m1); this.applyPost(); E.scene.add(this.g);
  }
  applyPost() { const P = this.eng.P, q = { exposure: 1, sat: 1.08, con: 1.05, vig: .42, bloom: .55, wisp: .12, lift: 0x000005, gain: 0xffffff, ...(this.def.post || {}) }; for (const k of ['exposure', 'sat', 'con', 'vig', 'bloom', 'wisp']) P[k].value = q[k]; const h = (v, o) => o.setRGB((v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255); h(q.lift, P.lift.value); h(q.gain, P.gain.value); }
  dispose() { this.eng.scene.remove(this.g); for (const d of this.dispo) d.dispose?.(); }
  // ---------- 碰撞 ----------
  resolve(o, r) {
    for (let k = 0; k < 2; k++) { for (const c of this.near(o.x, o.z)) { const dx = o.x - c.x, dz = o.z - c.z, q = Math.hypot(dx, dz), m = c.r + r; if (q < m) { const f = q > 1e-3 ? (m - q) / q : 0; o.x += dx * f; o.z += dz * f; if (q <= 1e-3) o.x += m; } } const e = .35, lim = -Math.min(r, .55) - .15; const dd = this.d(o.x, o.z); if (dd > lim) { let gx = this.d(o.x + e, o.z) - this.d(o.x - e, o.z), gz = this.d(o.x, o.z + e) - this.d(o.x, o.z - e); const l = Math.hypot(gx, gz); if (l > 1e-4) { const f = Math.min(dd - lim, 1.5) / l; o.x -= gx * f; o.z -= gz * f; } } } return o;
  }
  walkable(x, z, r = .5) { if (this.d(x, z) > -r) return false; for (const c of this.near(x, z)) if (Math.hypot(c.x - x, c.z - z) < c.r + r * .8) return false; return true; }
  clear(x0, z0, x1, z1, r = .45) { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(L / .6); for (let i = 1; i < n; i++) if (!this.walkable(lerp(x0, x1, i / n), lerp(z0, z1, i / n), r)) return false; return true; }
  /** 找附近可站立點 */
  spot(x, z, R = 3, r = .6, rng = this.r) { if (this.walkable(x, z, r) && R < .1) return { x, z }; for (let i = 0; i < 40; i++) { const a = rng.next() * TAU, q = Math.sqrt(rng.next()) * R * (1 + i / 40), px = x + Math.sin(a) * q, pz = z + Math.cos(a) * q; if (this.walkable(px, pz, r)) return { x: px, z: pz }; } return { x, z }; }
  // ---------- 尋路 ----------
  _nav() { const W = (this.gw = this.x1 - this.x0), H_ = (this.gh = this.z1 - this.z0); const a = (this.nav = new Uint8Array(W * H_)); for (let j = 0; j < H_; j++) for (let i = 0; i < W; i++) { const x = this.x0 + i + .5, z = this.z0 + j + .5; if (this.walkable(x, z, .55)) a[j * W + i] = this.walkable(x, z, 1.3) ? 1 : 3; else if (this.walkable(x, z, .36)) a[j * W + i] = 7; } }
  path(ax, az, bx, bz, max = 9000) {
    const W = this.gw, H_ = this.gh, N = this.nav, id = (x, z) => { let i = clamp(Math.floor(x - this.x0), 0, W - 1), j = clamp(Math.floor(z - this.z0), 0, H_ - 1); if (N[j * W + i]) return j * W + i; for (let r = 1; r < 6; r++) for (let q = -r; q <= r; q++) for (const [u, v] of [[q, -r], [q, r], [-r, q], [r, q]]) { const a = i + u, b = j + v; if (a >= 0 && b >= 0 && a < W && b < H_ && N[b * W + a]) return b * W + a; } return -1; };
    const s = id(ax, az), t = id(bx, bz); if (s < 0 || t < 0) return null; if (!this._gs) { this._gs = new Float32Array(W * H_); this._pr = new Int32Array(W * H_); } const G = this._gs.fill(1e9), P = this._pr, tx = t % W, tz = (t / W) | 0, heap = [[0, s]]; G[s] = 0; P[s] = -1; const hz = k => { const dx = Math.abs(k % W - tx), dz = Math.abs(((k / W) | 0) - tz); return Math.max(dx, dz) + .414 * Math.min(dx, dz); };
    const push = e => { let i = heap.push(e) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break;[heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let a = 2 * i + 1; if (a >= heap.length) break; if (a + 1 < heap.length && heap[a + 1][0] < heap[a][0]) a++; if (heap[i][0] <= heap[a][0]) break;[heap[a], heap[i]] = [heap[i], heap[a]]; i = a; } } return r; };
    let c = 0; while (heap.length && c++ < max) { const [, k] = pop(); if (k === t) break; const i = k % W, j = (k / W) | 0; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { if (!u && !v) continue; const a = i + u, b = j + v; if (a < 0 || b < 0 || a >= W || b >= H_) continue; const q = b * W + a; if (!N[q]) continue; if (u && v && (!N[j * W + a] || !N[b * W + i])) continue; const g = G[k] + (u && v ? 1.414 : 1) * N[q]; if (g < G[q]) { G[q] = g; P[q] = k; push([g + hz(q), q]); } } }
    if (G[t] > 1e8) return null; const out = []; let k = t; while (k !== -1 && out.length < 4000) { out.push({ x: this.x0 + (k % W) + .5, z: this.z0 + ((k / W) | 0) + .5 }); k = P[k]; } out.reverse(); // 拉直
    const res = [out[0]]; let i = 0; while (i < out.length - 1) { let j = Math.min(out.length - 1, i + 14); while (j > i + 1 && !this.clear(out[i].x, out[i].z, out[j].x, out[j].z, .5)) j--; res.push(out[j]); i = j; } res[res.length - 1] = { x: bx, z: bz }; return res;
  }
}
