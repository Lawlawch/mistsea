// 第二舞台：與主畫面共用同一個 WebGL，負責對話立繪、紙娃娃與物品圖示
import * as THREE from 'three';
import { clamp, damp, ease, PI } from '../core/util.js';
import { Builder, Rig } from './rig.js';
import { NOISE, OUTLINE_RES, outlineMat, toon, U } from './toon.js';
import { animHero, buildHero } from '../models/hero.js';
import { animFolk, animYing, NPC_MODELS } from '../models/npcs.js';
import { ENEMY_MODELS } from '../models/enemies.js';
import { BOSS_MODELS } from '../models/bosses.js';
import { itemModel } from '../models/items.js';

const blank = (() => { const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1, THREE.RGBAFormat); t.needsUpdate = true; return t; })();
const S0 = { k: 0, ph: 0, w: 0, a: 0, r: 0, turn: 0, act: null, hurt: 0, dead: 0, guard: 1, state: 'idle' };
const FS = `varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }`;
const TONE = `vec3 aces(vec3 x){ x*=.86; return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }`;

export class Stage {
  constructor(eng) {
    this.e = eng; this.t = 0; this.views = new Map(); this.rigs = new Map(); this.cache = new Map(); this.scene = new THREE.Scene();
    // 與主場景同樣的燈光組成（半球光＋一盞投影平行光），著色器可以共用
    this.hemi = new THREE.HemisphereLight(0xc8d8ff, 0x6a4a48, 1.5); this.sun = new THREE.DirectionalLight(0xfff0dc, 2.6); this.sun.castShadow = true; this.sun.shadow.mapSize.set(512, 512); this.sun.shadow.bias = -0.0008; this.sun.shadow.normalBias = 0.03; this.sun.shadow.radius = 3;
    const c = this.sun.shadow.camera; c.near = .1; c.far = 20; c.left = c.bottom = -1.6; c.right = c.top = 1.6; this.scene.add(this.hemi, this.sun, this.sun.target); this.cam = new THREE.PerspectiveCamera(16, 1, .1, 60);
    this.mat = new THREE.ShaderMaterial({
      vertexShader: FS, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, toneMapped: false,
      uniforms: { t: { value: null }, uNoise: { value: NOISE }, px: { value: new THREE.Vector2() }, a: { value: 1 }, time: { value: 0 }, veil: { value: 0 }, ghost: { value: 0 }, dim: { value: 0 }, fb: { value: 0 }, asp: { value: 1 }, head: { value: new THREE.Vector3(.5, .7, .2) }, mist: { value: new THREE.Color(0x9fb4c8) }, glow: { value: 1 } },
      fragmentShader: `uniform sampler2D t,uNoise; uniform vec2 px; uniform vec3 head,mist; uniform float a,time,veil,ghost,dim,fb,asp,glow; varying vec2 v; ${TONE}
      void main(){ vec4 c=texture2D(t,v); vec3 g=vec3(0.); for(int i=0;i<14;i++){ float k=float(i)+.5, r=sqrt(k/14.)*15., q=k*2.39996; vec2 o=vec2(cos(q),sin(q))*r*px*glow; g+=max(texture2D(t,v+o).rgb-.95,0.); } g/=14.;
        vec3 q=c.a>.003?c.rgb/c.a:vec3(0.); q=pow(aces(q),vec3(1./2.2)); q=mix(vec3(dot(q,vec3(.3,.59,.11))),q,1.1); float al=c.a; vec3 gl=pow(g/(1.+g),vec3(.7))*.85;
        if(ghost>0.){ float n=texture2D(uNoise,v*vec2(asp,1.)*.7+vec2(0.,-time*.04)).r; float l=dot(q,vec3(.3,.59,.11)); q=mix(q,mix(vec3(.16,.26,.36),vec3(.86,.97,1.),l),.72*ghost); al*=mix(1.,.45+.6*n,ghost); }
        if(veil>0.){ vec2 d=(v-head.xy)*vec2(asp,1.)/head.z; float n=texture2D(uNoise,v*vec2(asp,1.)*.55+vec2(time*.021,-time*.013)).r*.65+texture2D(uNoise,v*vec2(asp,1.)*1.6-vec2(time*.03,time*.01)).g*.35; float m=smoothstep(1.12,.52,length(d)+(n-.5)*1.1)*veil; vec3 mc=mist*(.62+.75*n); q=mix(q,mc,m*.97); al=max(al,m*.96); gl*=1.-m; }
        q*=1.-dim*.62; float f=a*(fb>0.?smoothstep(0.,fb,v.y):1.); al*=f; gl_FragColor=vec4(q*al+gl*f*(1.-dim*.7),al); }`,
    });
    this.mIcon = toon({ rim: .55, noMist: true, glowK: 2.6, side: THREE.DoubleSide }); this.oIcon = outlineMat({ width: 2.4, color: 0x120a0e }); eng.over = () => this.draw();
  }
  // ---------- 中性環境 ----------
  _in(lamp) { const s = (this._sv = this._sv || {}); for (const k of ['uMistY', 'uMistH', 'uHaze', 'uFlick', 'uWind', 'uMinL']) s[k] = U[k].value; s.map = U.uLightMap.value; s.lamp = U.uLamp.value.clone(); s.lc = U.uLampCol.value.clone(); s.vl = U.uVL.value.map(q => q.clone()); s.res = OUTLINE_RES.value.clone(); s.rim = U.uRimCol.value.clone(); U.uMistY.value = -999; U.uMistH.value = 1; U.uHaze.value = 0; U.uFlick.value = 1; U.uWind.value = .4; U.uMinL.value = .05; U.uLightMap.value = blank; U.uLamp.value.set(...(lamp || [0, -99, 0, 1])); U.uLampCol.value.setRGB(1.1, .62, .3); U.uRimCol.value.setRGB(.75, .85, 1.1); for (const q of U.uVL.value) q.set(0, -99, 0, 1); const r = this.e.r; s.cc = r.getClearColor(new THREE.Color()); s.ca = r.getClearAlpha(); r.setClearColor(0x000000, 0); }
  _out() { const s = this._sv; for (const k of ['uMistY', 'uMistH', 'uHaze', 'uFlick', 'uWind', 'uMinL']) U[k].value = s[k]; U.uLightMap.value = s.map; U.uLamp.value.copy(s.lamp); U.uLampCol.value.copy(s.lc); U.uRimCol.value.copy(s.rim); U.uVL.value.forEach((q, i) => q.copy(s.vl[i])); OUTLINE_RES.value.copy(s.res); this.e.r.setClearColor(s.cc, s.ca); }
  // ---------- 角色 ----------
  /** 取得（並快取）角色：npc:kid、hero（look）、enemy:slime、boss:moss */
  actor(key, look) {
    if (key === 'hero' || key === 'doll') { const k = JSON.stringify(look); let a = this.rigs.get(key); if (a && a.k === k) return a; if (a) { this.scene.remove(a.rig.g); a.rig.model.geo.dispose(); a.rig.dispose(); } const rig = new Rig(buildHero(look), { outlineW: 2.4 }); a = { k, rig, s: 1, t: 1, anim: (R, o, dt) => animHero(R, { state: 'idle', wtype: look.weapon?.type || 'sword', k: 0, ph: 0, turn: 0, ...o }, dt), head: 1.25, hr: .34 }; this._add(key, a); return a; }
    let a = this.rigs.get(key); if (a) return a; const [t, id] = key.split(':'); const M = { npc: NPC_MODELS, enemy: ENEMY_MODELS, boss: BOSS_MODELS }[t][id]; if (!M) return null; const rig = new Rig(M.b(), { scale: M.s || 1, outlineW: 2.4 }); rig.folk = M.folk; const s = M.s || 1;
    a = { rig, s, t: Math.random() * 6, anim: M.ying ? animYing : t === 'npc' ? animFolk : (R, o, dt) => M.a(R, o, dt), head: (M.ying ? 1.32 : 1.2) * s, hr: (M.ying ? .27 : .31) * s, ying: M.ying }; this._add(key, a); return a;
  }
  _add(key, a) { a.rig.g.visible = false; this.scene.add(a.rig.g); this.rigs.set(key, a); for (let i = 0; i < 40; i++) a.anim(a.rig, { ...S0, time: a.t }, 1 / 30); if (this.rigs.size > 9) for (const [k, q] of this.rigs) { if (k === key || k === 'hero' || k === 'doll' || [...this.views.values()].some(v => v.key === k)) continue; this.scene.remove(q.rig.g); q.rig.model.geo.dispose(); q.rig.dispose(); this.rigs.delete(k); break; } }
  /** 顯示一個視窗。o：{key,look,rect:()=>{x,y,w,h},yaw,y,h,pitch,veil,ghost,state,fb,side} */
  show(id, o) { const v = this.views.get(id); const a = this.actor(o.key, o.look); if (!a) return null; const n = { id, a: v && !v.off ? v.a : 0, k: 0, veilK: o.veil || 0, dimK: 0, ...o, act: a, off: false }; if (v) { n.rt = v.rt; if (v.key === o.key) { n.veilK = v.veilK; n.k = v.k; } else n.a = Math.min(n.a, .35); } this.views.set(id, n); return n; }
  hide(id, now) { const v = this.views.get(id); if (v) { v.off = true; if (now) { v.rt?.dispose(); this.views.delete(id); } } }
  clear() { for (const k of [...this.views.keys()]) this.hide(k, true); }
  get active() { return this.views.size > 0; }
  update(dt) { this.t += dt; for (const v of this.views.values()) { v.a = clamp(v.a + (v.off ? -dt * 5 : dt * 5)); if (v.off && v.a <= 0) { v.rt?.dispose(); this.views.delete(v.id); continue; } v.veilK = damp(v.veilK, v.veil || 0, 2.5, dt); v.dimK = damp(v.dimK, v.dim || 0, 9, dt); const a = v.act; a.t += dt; a.anim(a.rig, { ...S0, time: a.t, state: v.state || 'idle', ...(v.pose || {}) }, dt); } }
  draw() {
    if (!this.views.size) return; const e = this.e, r = e.r, d = e.d;
    for (const v of this.views.values()) {
      const R = v.rect?.(); if (!R || R.w < 8 || R.h < 8) continue; const k = Math.min(1, 980 / Math.max(R.w * d, R.h * d)), W = Math.max(8, Math.round(R.w * d * k)), H = Math.max(8, Math.round(R.h * d * k)); if (!v.rt || v.rt.width !== W || v.rt.height !== H) { v.rt?.dispose(); v.rt = e._rt(W, H, { depthBuffer: true, samples: e.qName === 'low' ? 2 : 4 }); }
      const a = v.act, s = a.s, y = v.y ?? a.head * .86, h = v.h ?? (a.ying ? .86 : 1.18 * s), asp = W / H, fov = 16 * PI / 180, D = h / 2 / Math.tan(fov / 2), pt = v.pitch ?? .04; this._in([(v.side || 1) * .5, y + .1, 1.0, 2.4]); OUTLINE_RES.value.set(W, H).multiplyScalar(1 / Math.max(.8, d * k * 1.05));
      for (const q of this.rigs.values()) q.rig.g.visible = q === a; a.rig.g.position.set(v.x || 0, 0, 0); a.rig.g.rotation.y = v.yaw ?? .4; const u = a.rig.u; u.uFlash.value = 0; this.cam.aspect = asp; this.cam.position.set(0, y + Math.sin(pt) * D, Math.cos(pt) * D); this.cam.lookAt(0, y, 0); this.cam.updateProjectionMatrix(); this.sun.target.position.set(0, y - .1, 0); const sd = v.side || 1; this.sun.position.set(-2.6 * sd, y + 3.4, 3.6);
      r.setRenderTarget(v.rt); r.render(this.scene, this.cam); this._out(); const M = this.mat.uniforms; M.t.value = v.rt.texture; M.px.value.set(1 / W, 1 / H); M.a.value = ease.outQ(v.a); M.time.value = this.t; M.veil.value = v.veilK; M.ghost.value = v.ghost || 0; M.dim.value = v.dimK; M.fb.value = v.fb ?? .16; M.asp.value = asp; M.glow.value = d * k; const hy = .5 + (a.head - y) / h; M.head.value.set(.5 + (v.hx ?? .02 * sd), hy, a.hr / h * 1.9);
      const off = v.slide === 0 ? 0 : (1 - ease.outQ(v.a)) * -28 * sd; r.setRenderTarget(null); r.autoClear = false; r.setViewport(Math.round((R.x + off) * d), Math.round(e.H - (R.y + R.h) * d), Math.round(R.w * d), Math.round(R.h * d)); e._blit(this.mat, null); r.autoClear = true;
    }
    r.setViewport(0, 0, e.W, e.H);
  }
  // ---------- 圖示 ----------
  _shot(obj, S, { fit = 1.12, rx = 0, ry = 0, rz = 0, sun = [-2, 4, 4], glow = 1 } = {}) {
    const e = this.e, r = e.r; if (!this.iRT) this.iRT = {}; const T = (this.iRT[S] = this.iRT[S] || { a: e._rt(S, S, { depthBuffer: true, samples: 4 }), b: new THREE.WebGLRenderTarget(S, S, { depthBuffer: false }) }); for (const q of this.rigs.values()) q.rig.g.visible = false; obj.visible = true; const G = new THREE.Group(); G.add(obj); G.rotation.set(rx, ry, rz); this.scene.add(G); G.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(obj, true), c = bb.getCenter(new THREE.Vector3()), z = bb.getSize(new THREE.Vector3()), h = Math.max(z.x, z.y) * fit, D = h / 2 / Math.tan(8 * PI / 180); this._in(); OUTLINE_RES.value.set(S, S).multiplyScalar(1 / (S / 72)); this.cam.aspect = 1; this.cam.position.set(c.x, c.y, c.z + D); this.cam.lookAt(c); this.cam.updateProjectionMatrix(); this.sun.target.position.copy(c); this.sun.position.set(c.x + sun[0], c.y + sun[1], c.z + sun[2]);
    r.setRenderTarget(T.a); r.render(this.scene, this.cam); this._out(); this.scene.remove(G); const M = this.mat.uniforms; M.t.value = T.a.texture; M.px.value.set(1 / S, 1 / S); M.a.value = 1; M.veil.value = 0; M.ghost.value = 0; M.dim.value = 0; M.fb.value = 0; M.asp.value = 1; M.glow.value = S / 128 * glow; const cc = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha(); r.setClearColor(0, 0); e._blit(this.mat, T.b); r.setClearColor(cc, ca); const px = new Uint8Array(S * S * 4); r.readRenderTargetPixels(T.b, 0, 0, S, S, px); r.setRenderTarget(null);
    const cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d'), im = x.createImageData(S, S), o = im.data; for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const a = ((S - 1 - j) * S + i) * 4, b = (j * S + i) * 4, al = px[a + 3]; if (al) { const k = 255 / al; o[b] = Math.min(255, px[a] * k); o[b + 1] = Math.min(255, px[a + 1] * k); o[b + 2] = Math.min(255, px[a + 2] * k); o[b + 3] = al; } else { const m = Math.max(px[a], px[a + 1], px[a + 2]); if (m > 2) { const k = 255 / m; o[b] = px[a] * k; o[b + 1] = px[a + 1] * k; o[b + 2] = px[a + 2] * k; o[b + 3] = m; } } } x.putImageData(im, 0, 0); return cv.toDataURL();
  }
  /** 物品圖示：k 為 itemKey 或雜項名（coin/dust/hp/oil/…） */
  keyOf(it, S = 128) { return itemModel(it).key + S; }
  item(it, S = 128) { const M = itemModel(it), k = M.key + S; let u = this.cache.get(k); if (u) return u; const B = new Builder(5); M.build(B); const g = B.geometry(), m = new THREE.Group(), a = new THREE.Mesh(g, this.mIcon), b = new THREE.Mesh(g, this.oIcon); a.castShadow = a.receiveShadow = true; m.add(a, b); u = this._shot(m, S, M.view); g.dispose(); this.cache.set(k, u); return u; }
  /** 敵人／首領頭像 */
  mob(kind, id, S = 160) { const k = kind + id + S; let u = this.cache.get(k); if (u) return u; const a = this.actor(kind + ':' + id); if (!a) return ''; for (let i = 0; i < 12; i++) a.anim(a.rig, { ...S0, time: 1.3 + i / 30 }, 1 / 30); this.scene.remove(a.rig.g); a.rig.g.visible = true; const y = a.rig.g.rotation.y; a.rig.g.rotation.y = 0; a.rig.g.position.set(0, 0, 0); u = this._shot(a.rig.g, S, { ry: .5, rx: .12, fit: 1.06 }); for (const q of this.rigs.values()) q.rig.g.visible = false; this.scene.add(a.rig.g); a.rig.g.rotation.y = y; this.cache.set(k, u); return u; }
}
