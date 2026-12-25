// 程式建模工具：把基本形體合併成單一網格（可含骨架），以及骨架姿勢控制器
import * as THREE from 'three';
import { RNG, damp } from '../core/util.js';
import { toon, outlineMat } from './toon.js';

const V = new THREE.Vector3(), M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), N3 = new THREE.Matrix3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3();
const C1 = new THREE.Color(), C2 = new THREE.Color();

// ---------- 形體 ----------
export const geo = {
  sph: (r = 1, w = 12, h = 9) => new THREE.SphereGeometry(r, w, h),
  hemi: (r = 1, w = 12, h = 6, a = Math.PI / 2) => new THREE.SphereGeometry(r, w, h, 0, Math.PI * 2, 0, a),
  ico: (r = 1, d = 1) => new THREE.IcosahedronGeometry(r, d),
  box: (x, y, z) => new THREE.BoxGeometry(x, y, z),
  cyl: (rt, rb, h, s = 10, open = false) => new THREE.CylinderGeometry(rt, rb, h, s, 1, open),
  cylH: (rt, rb, h, s = 10, hs = 4, open = false) => new THREE.CylinderGeometry(rt, rb, h, s, hs, open),
  cone: (r, h, s = 8) => new THREE.ConeGeometry(r, h, s, 1),
  cap: (r, l, s = 10, c = 4) => new THREE.CapsuleGeometry(r, l, c, s),
  tor: (r, t, a = 16, b = 6, arc = Math.PI * 2) => new THREE.TorusGeometry(r, t, b, a, arc),
  lathe: (pts, s = 14) => { const q = pts[0][1] > pts[pts.length - 1][1] ? pts.slice().reverse() : pts; return new THREE.LatheGeometry(q.map(p => new THREE.Vector2(Math.max(0.0005, p[0]), p[1])), s); },
  oct: (r = 1) => new THREE.OctahedronGeometry(r, 0),
  tet: (r = 1) => new THREE.TetrahedronGeometry(r, 0),
  plane: (w, h, a = 1, b = 1) => new THREE.PlaneGeometry(w, h, a, b),
  circ: (r, s = 16) => new THREE.CircleGeometry(r, s),
  ext: (pts, depth, bevel = 0) => { const s = new THREE.Shape(); pts.forEach((p, i) => (i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1]))); const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1 }); g.translate(0, 0, -depth / 2); return g; },
  /** 圓角方塊 */
  rbox: (x, y, z, r = 0.04) => { const g = new THREE.BoxGeometry(x, y, z, 3, 3, 3), p = g.attributes.position; const hx = x / 2 - r, hy = y / 2 - r, hz = z / 2 - r; for (let i = 0; i < p.count; i++) { V.fromBufferAttribute(p, i); const k = (v, h, H) => (Math.abs(v) > H * 0.4 ? Math.sign(v) * h : 0); const cx = k(V.x, hx, x / 2), cy = k(V.y, hy, y / 2), cz = k(V.z, hz, z / 2); const dx = V.x - cx, dy = V.y - cy, dz = V.z - cz, l = Math.hypot(dx, dy, dz) || 1; const f = (Math.abs(cx) > 0 && Math.abs(cy) > 0) || (Math.abs(cx) > 0 && Math.abs(cz) > 0) || (Math.abs(cy) > 0 && Math.abs(cz) > 0); if (f) p.setXYZ(i, cx + dx / l * r, cy + dy / l * r, cz + dz / l * r); } g.computeVertexNormals(); return g; },
  /** 彎曲長條（中心線由函式給定）：pts=[[x,y,z,rx,rz]...] */
  tube: (pts, seg = 7) => {
    const pos = [], idx = [], n = pts.length; const T = new THREE.Vector3(), U0 = new THREE.Vector3(), W = new THREE.Vector3();
    for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)]; T.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); U0.set(1, 0, 0); if (Math.abs(T.x) > 0.9) U0.set(0, 0, 1); W.crossVectors(T, U0).normalize(); U0.crossVectors(W, T).normalize(); const r1 = pts[i][3], r2 = pts[i][4] ?? r1; for (let j = 0; j < seg; j++) { const t = j / seg * Math.PI * 2, c = Math.cos(t) * r1, s = Math.sin(t) * r2; pos.push(pts[i][0] + U0.x * c + W.x * s, pts[i][1] + U0.y * c + W.y * s, pts[i][2] + U0.z * c + W.z * s); } }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg, c = a + seg, d = b + seg; idx.push(a, b, c, b, d, c); }
    const c0 = pos.length / 3; pos.push(...pts[0].slice(0, 3)); const c1 = c0 + 1; pos.push(...pts[n - 1].slice(0, 3)); for (let j = 0; j < seg; j++) { idx.push(c0, (j + 1) % seg, j); idx.push(c1, (n - 1) * seg + j, (n - 1) * seg + (j + 1) % seg); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  },
  /** 由 f(u,v) → [x,y,z] 生成曲面（雙面） */
  surf: (f, a = 8, b = 8, thick = 0) => {
    const pos = [], idx = []; const put = (k) => { for (let j = 0; j <= b; j++) for (let i = 0; i <= a; i++) { const p = f(i / a, j / b, k); pos.push(p[0], p[1], p[2]); } }; put(0); const off = (a + 1) * (b + 1);
    if (thick) { const g0 = new THREE.BufferGeometry(); const id = []; for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const p = j * (a + 1) + i; id.push(p, p + 1, p + a + 1, p + 1, p + a + 2, p + a + 1); } g0.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g0.setIndex(id); g0.computeVertexNormals(); const nn = g0.attributes.normal; for (let i = 0; i < off; i++) pos.push(pos[i * 3] - nn.getX(i) * thick, pos[i * 3 + 1] - nn.getY(i) * thick, pos[i * 3 + 2] - nn.getZ(i) * thick); idx.push(...id); for (let k = 0; k < id.length; k += 3) idx.push(id[k] + off, id[k + 2] + off, id[k + 1] + off); const ring = []; for (let i = 0; i <= a; i++) ring.push(i); for (let j = 1; j <= b; j++) ring.push(j * (a + 1) + a); for (let i = a - 1; i >= 0; i--) ring.push(b * (a + 1) + i); for (let j = b - 1; j > 0; j--) ring.push(j * (a + 1)); for (let i = 0; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length]; idx.push(p, p + off, q, q, p + off, q + off); } }
    else for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const p = j * (a + 1) + i; idx.push(p, p + 1, p + a + 1, p + 1, p + a + 2, p + a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  },
};

/** 平滑法線（位置雜湊合併） */
function smoothN(pos, nor) {
  const m = new Map(), n = pos.length / 3, out = new Float32Array(pos.length); const key = i => `${Math.round(pos[i * 3] * 500)},${Math.round(pos[i * 3 + 1] * 500)},${Math.round(pos[i * 3 + 2] * 500)}`;
  for (let i = 0; i < n; i++) { const k = key(i); let a = m.get(k); if (!a) m.set(k, (a = [0, 0, 0])); a[0] += nor[i * 3]; a[1] += nor[i * 3 + 1]; a[2] += nor[i * 3 + 2]; }
  for (let i = 0; i < n; i++) { const a = m.get(key(i)), l = Math.hypot(a[0], a[1], a[2]) || 1; out[i * 3] = a[0] / l; out[i * 3 + 1] = a[1] / l; out[i * 3 + 2] = a[2] / l; } return out;
}

export class Builder {
  constructor(seed = 7) { this.pos = []; this.nor = []; this.col = []; this.glow = []; this.on = []; this.wind = []; this.si = []; this.sw = []; this.bones = []; this.bi = {}; this.r = new RNG(seed); this.stack = [new THREE.Matrix4()]; }
  /** 骨頭：位置相對於父骨 */
  bone(name, parent, x = 0, y = 0, z = 0, r) { const b = { name, parent: parent == null ? -1 : this.bi[parent], x, y, z, r: r || [0, 0, 0] }; M.compose(V.set(x, y, z), Q.setFromEuler(E.set(...b.r)), S.set(1, 1, 1)); b.w = new THREE.Matrix4(); if (b.parent >= 0) b.w.multiplyMatrices(this.bones[b.parent].w, M); else b.w.copy(M); this.bi[name] = this.bones.length; this.bones.push(b); return this; }
  push(p = [0, 0, 0], r = [0, 0, 0], s = 1) { const m = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s)); this.stack.push(this.stack[this.stack.length - 1].clone().multiply(m)); return this; }
  pop() { this.stack.pop(); return this; }
  /**
   * o: b 骨、p 位置、r 旋轉、s 縮放、c 顏色、c2 漸層頂色、g 發光、flat 平面著色、jit 抖動、wind 風權重、chain 多骨權重 [[bone,y]...]
   */
  add(g, o = {}) {
    if (o.flat && g.index) g = g.toNonIndexed(); else if (!o.flat && g.index) g = g.toNonIndexed();
    const p0 = g.attributes.position, n = p0.count; const sc = o.s == null ? [1, 1, 1] : typeof o.s === 'number' ? [o.s, o.s, o.s] : o.s;
    M2.compose(V.set(...(o.p || [0, 0, 0])), Q.setFromEuler(E.set(...(o.r || [0, 0, 0]), o.ord || 'XYZ')), S.set(...sc));
    M.copy(this.stack[this.stack.length - 1]).multiply(M2); const bi = o.b != null ? this.bi[o.b] : 0; if (this.bones.length) M.premultiply(this.bones[bi].w);
    const pos = new Float32Array(n * 3); let mny = 1e9, mxy = -1e9; const ly = new Float32Array(n); const flip = M.determinant() < 0;
    const jm = o.jit ? new Map() : null;
    for (let i = 0; i < n; i++) { V.fromBufferAttribute(p0, i); if (o.fn) o.fn(V); if (jm) { const k = `${V.x.toFixed(3)},${V.y.toFixed(3)},${V.z.toFixed(3)}`; let j = jm.get(k); if (!j) jm.set(k, (j = [this.r.range(-1, 1) * o.jit, this.r.range(-1, 1) * o.jit, this.r.range(-1, 1) * o.jit])); V.x += j[0]; V.y += j[1]; V.z += j[2]; } ly[i] = V.y; if (V.y < mny) mny = V.y; if (V.y > mxy) mxy = V.y; V.applyMatrix4(M); pos[i * 3] = V.x; pos[i * 3 + 1] = V.y; pos[i * 3 + 2] = V.z; }
    // 面法線 → 平滑或平面
    const fn = new Float32Array(n * 3); for (let i = 0; i < n; i += 3) { const a = i * 3, b = a + 3, c = a + 6; const ax = pos[b] - pos[a], ay = pos[b + 1] - pos[a + 1], az = pos[b + 2] - pos[a + 2], bx = pos[c] - pos[a], by = pos[c + 1] - pos[a + 1], bz = pos[c + 2] - pos[a + 2]; let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; if (flip) { x = -x; y = -y; z = -z; } const l = Math.hypot(x, y, z) || 1; for (let k = 0; k < 3; k++) { fn[a + k * 3] = x / l; fn[a + k * 3 + 1] = y / l; fn[a + k * 3 + 2] = z / l; } }
    if (flip) for (let i = 0; i < n; i += 3) for (let k = 0; k < 3; k++) { const a = i * 3 + 3 + k, b = i * 3 + 6 + k; const t = pos[a]; pos[a] = pos[b]; pos[b] = t; if (k === 0) { const tt = ly[i + 1]; ly[i + 1] = ly[i + 2]; ly[i + 2] = tt; } }
    const sn = smoothN(pos, fn); const nn = o.up ? null : o.flat ? fn : sn;
    C1.setHex(o.c ?? 0xffffff); if (o.c2 != null) C2.setHex(o.c2); const cc = o.c2 != null;
    const w = o.chain;
    for (let i = 0; i < n; i++) {
      const a = i * 3; this.pos.push(pos[a], pos[a + 1], pos[a + 2]); if (nn) this.nor.push(nn[a], nn[a + 1], nn[a + 2]); else this.nor.push(0, 1, 0); this.on.push(sn[a], sn[a + 1], sn[a + 2]);
      let r = C1.r, gg = C1.g, bb = C1.b; const t = (ly[i] - mny) / (mxy - mny || 1); if (cc) { const k = o.cpow ? Math.pow(t, o.cpow) : t; r += (C2.r - r) * k; gg += (C2.g - gg) * k; bb += (C2.b - bb) * k; } if (o.cv) { const f = 1 + (this.r.next() - 0.5) * o.cv; const ff = o.flat ? (i % 3 === 0 ? (this._cf = f) : this._cf) : 1; r *= ff; gg *= ff; bb *= ff; }
      this.col.push(r, gg, bb); this.glow.push(typeof o.g === 'function' ? o.g(t) : o.g || 0); this.wind.push(o.wind ? (typeof o.wind === 'function' ? o.wind(t) : o.wind * t) : 0);
      if (w) { const y = pos[a + 1]; let k = 0; while (k < w.length - 1 && y < w[k + 1][1]) k++; const b0 = this.bi[w[k][0]], nx = w[k + 1]; if (nx) { const u = Math.min(1, Math.max(0, (w[k][1] - y) / (w[k][1] - nx[1] || 1))); this.si.push(b0, this.bi[nx[0]], 0, 0); this.sw.push(1 - u, u, 0, 0); } else { this.si.push(b0, 0, 0, 0); this.sw.push(1, 0, 0, 0); } }
      else { this.si.push(bi, 0, 0, 0); this.sw.push(1, 0, 0, 0); }
    }
    return this;
  }
  /** 左右對稱 */
  mir(g, o) { this.add(g, o); const p = (o.p || [0, 0, 0]).slice(), r = (o.r || [0, 0, 0]).slice(), s = o.s == null ? [1, 1, 1] : typeof o.s === 'number' ? [o.s, o.s, o.s] : o.s.slice(); const b2 = o.b && /L$/.test(o.b) ? o.b.replace(/L$/, 'R') : o.b; p[0] *= -1; r[1] *= -1; r[2] *= -1; s[0] *= -1; this.add(g, { ...o, p, r, s, b: b2 }); return this; }
  geometry() {
    const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', f(this.pos, 3)); g.setAttribute('normal', f(this.nor, 3)); g.setAttribute('color', f(this.col, 3)); g.setAttribute('aGlow', f(this.glow, 1)); g.setAttribute('aON', f(this.on, 3));
    if (this.wind.some(v => v)) g.setAttribute('aWind', f(this.wind, 1));
    if (this.bones.length) { g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', f(this.sw, 4)); }
    g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
  model() { return { geo: this.geometry(), bones: this.bones, bi: this.bi, inv: this.bones.map(b => b.w.clone().invert()) }; }
}

const geoVer = new WeakMap();
/** 骨架實例：r/a/p/s 設定目標姿勢，end() 以阻尼趨近 */
export class Rig {
  constructor(model, { outline = true, outlineW = 2.2, outlineC = 0x140c12, scale = 1, rim = 0.5, transparent = false } = {}) {
    this.model = model; this.g = new THREE.Group(); const n = model.bones.length; this.n = n;
    this.b = model.bones.map(d => { const b = new THREE.Bone(); b.name = d.name; b.position.set(d.x, d.y, d.z); b.rotation.set(...d.r); return b; });
    model.bones.forEach((d, i) => { if (d.parent >= 0) this.b[d.parent].add(this.b[i]); });
    this.sk = new THREE.Skeleton(this.b, model.inv.map(m => m.clone())); this.mat = toon({ actor: true, rim, transparent }); this.u = this.mat.userData.u;
    this.mesh = new THREE.SkinnedMesh(model.geo, this.mat); this.mesh.castShadow = true; this.mesh.receiveShadow = true;
    model.bones.forEach((d, i) => { if (d.parent < 0) this.mesh.add(this.b[i]); }); this.mesh.bind(this.sk, new THREE.Matrix4());
    const bs = model.geo.boundingSphere; this.mesh.boundingSphere = new THREE.Sphere(bs.center.clone(), bs.radius * 1.7 + 0.5); this.g.add(this.mesh); this.g.scale.setScalar(scale); this.scale = scale;
    if (outline) { this.om = outlineMat({ width: outlineW, color: outlineC }); this.ol = new THREE.SkinnedMesh(model.geo, this.om); this.ol.bind(this.sk, new THREE.Matrix4()); this.ol.boundingSphere = this.mesh.boundingSphere; this.g.add(this.ol); }
    this.T = new Float32Array(n * 9); this.C = new Float32Array(n * 9); for (let i = 0; i < n; i++) this.C[i * 9 + 6] = this.C[i * 9 + 7] = this.C[i * 9 + 8] = 1;
  }
  has(k) { return this.model.bi[k] != null; }
  begin() { const T = this.T; T.fill(0); for (let i = 0; i < this.n; i++) T[i * 9 + 6] = T[i * 9 + 7] = T[i * 9 + 8] = 1; }
  r(k, x = 0, y = 0, z = 0) { const i = this.model.bi[k]; if (i == null) return this; const o = i * 9; this.T[o] = x; this.T[o + 1] = y; this.T[o + 2] = z; return this; }
  a(k, x = 0, y = 0, z = 0) { const i = this.model.bi[k]; if (i == null) return this; const o = i * 9; this.T[o] += x; this.T[o + 1] += y; this.T[o + 2] += z; return this; }
  p(k, x = 0, y = 0, z = 0) { const i = this.model.bi[k]; if (i == null) return this; const o = i * 9; this.T[o + 3] += x; this.T[o + 4] += y; this.T[o + 5] += z; return this; }
  s(k, x = 1, y = x, z = x) { const i = this.model.bi[k]; if (i == null) return this; const o = i * 9; this.T[o + 6] *= x; this.T[o + 7] *= y; this.T[o + 8] *= z; return this; }
  end(dt, k = 14) { const T = this.T, C = this.C, B = this.model.bones, f = k >= 999 ? 1 : 1 - Math.exp(-k * dt); for (let i = 0; i < this.n; i++) { const o = i * 9; for (let j = 0; j < 9; j++) C[o + j] += (T[o + j] - C[o + j]) * f; const b = this.b[i], d = B[i]; b.rotation.set(d.r[0] + C[o], d.r[1] + C[o + 1], d.r[2] + C[o + 2]); b.position.set(d.x + C[o + 3], d.y + C[o + 4], d.z + C[o + 5]); b.scale.set(C[o + 6], C[o + 7], C[o + 8]); } }
  /** 骨頭世界座標 */
  wp(k, out = new THREE.Vector3(), lx = 0, ly = 0, lz = 0) { const b = this.b[this.model.bi[k]]; if (!b) return out.set(0, 0, 0); b.updateWorldMatrix(true, false); return out.set(lx, ly, lz).applyMatrix4(b.matrixWorld); }
  setOutline(hex, glow = 0, w) { if (!this.om) return; this.om.uniforms.uC.value.setHex(hex); this.om.uniforms.uG.value = glow; if (w) this.om.uniforms.uW.value = w; }
  dissolve(v) { this.u.uDissolve.value = v; if (this.om) this.om.uniforms.uDissolve.value = v; }
  dispose() { this.mat.dispose(); if (this.om) this.om.dispose(); this.sk.dispose(); }
}
