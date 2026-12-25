// 天氣：全部在頂點著色器裡算，以鏡頭為中心無縫環繞，不佔用一般粒子
import * as THREE from 'three';
import { U, GLSL_COMMON } from './toon.js';
import { TEX } from './vfx.js';
import { rnd, TAU, PI } from '../core/util.js';

/** n 數量、t 貼圖、add 發光、s 尺寸範圍、v 速度、sw [擺幅, 頻率, 翻滾, 明滅]、c 兩端顏色、k 亮度、a 濃度、st 沿風向拉長、g 陣風幅度、box 範圍、y 中心高度、low 只在低處 */
const K = {
  mote: [{ n: 190, t: 'glow', add: 1, s: [.06, .15], v: [.16, .07, -.05], sw: [.7, .5, 0, .8], c: [0xbfdcff, 0xfff0d0], k: .95 }, { n: 26, t: 'dust', add: 1, s: [1.6, 3.4], v: [.45, 0, .1], sw: [.6, .2, 0, 0], c: [0x54688a, 0x6a7a96], k: .07, low: 1 }],
  ember: [{ n: 130, t: 'glow', add: 1, s: [.055, .13], v: [.22, .5, -.12], sw: [.55, .9, 0, 2.4], c: [0xff7a2a, 0xffc062], k: 2.2 }, { n: 80, t: 'glow', add: 1, s: [.05, .11], v: [.1, .05, 0], sw: [.6, .4, 0, .7], c: [0xffe0b0, 0xa8c4ff], k: .6 }],
  firefly: [{ n: 130, t: 'glow', add: 1, s: [.13, .27], v: [.08, .03, .04], sw: [1.5, .55, 0, 1.5], c: [0xb8ff5a, 0x6affc8], k: 2.6, low: 1, blink: 1 }, { n: 150, t: 'glow', add: 1, s: [.05, .1], v: [.12, .12, 0], sw: [.6, .5, 0, .8], c: [0xc8ffe0, 0xe8ffc0], k: .7 }],
  leaf: [{ n: 260, t: 'leaf', s: [.17, .34], v: [1.15, -.85, .35], sw: [.9, 1.1, 2.6, 0], c: [0xe83c14, 0xffc85a], k: 2, a: 1, g: 1.1 }, { n: 80, t: 'glow', add: 1, s: [.05, .11], v: [.5, .06, .1], sw: [.6, .5, 0, .9], c: [0xffb070, 0xffe0a0], k: .9, g: .8 }],
  snow: [{ n: 640, t: 'glow', s: [.11, .27], v: [2.3, -1.75, .75], sw: [.5, .9, 0, 0], c: [0xeaf4ff, 0xffffff], k: 1.7, a: 1, g: 1.2 }, { n: 34, t: 'spark', add: 1, s: [.09, .15], v: [11, -1.1, 2.6], sw: [.4, .5, 0, 0], c: [0xa8c8e8, 0xd8ecff], k: .26, st: 17, g: 1.4 }],
  stardust: [{ n: 230, t: 'glint', add: 1, s: [.12, .3], v: [.12, -.12, .04], sw: [.4, .4, 0, 2.2], c: [0xbfa8ff, 0xffe6b0], k: 1.9, blink: 1 }, { n: 40, t: 'dust', add: 1, s: [1.5, 3.2], v: [1.1, 0, .25], sw: [.5, .3, 0, 0], c: [0x6a5a80, 0x8a7060], k: .08, low: 1, g: .8 }],
  ash: [{ n: 330, t: 'dust', s: [.09, .2], v: [.2, -.34, .08], sw: [.7, .6, 0, 0], c: [0x2c2a34, 0xffffff], k: 1.5, a: 1 }, { n: 60, t: 'glow', add: 1, s: [.055, .12], v: [.12, .55, -.05], sw: [.6, .8, 0, 2.2], c: [0xfff0d0, 0xffb46a], k: 2 }],
  petal: [{ n: 240, t: 'petal', s: [.13, .26], v: [.75, -.6, .3], sw: [.9, .9, 2.1, 0], c: [0xffb4ca, 0xfff0f4], k: 1.5, a: 1, g: .9 }, { n: 90, t: 'glow', add: 1, s: [.05, .12], v: [.15, .06, 0], sw: [.7, .5, 0, .7], c: [0xfff4c8, 0xffffff], k: .8 }],
};
const N = 640;
class Layer {
  constructor(tex, geo, add) {
    this.u = { ...U, tex: { value: tex }, uBox: { value: new THREE.Vector3(36, 9.6, 30) }, uOff: { value: new THREE.Vector3() }, uMid: { value: new THREE.Vector3() }, uC0: { value: new THREE.Color() }, uC1: { value: new THREE.Color() }, uSw: { value: new THREE.Vector4() }, uSz: { value: new THREE.Vector4() }, uO: { value: new THREE.Vector4() }, uDir: { value: new THREE.Vector3(1, 0, 0) } };
    this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: add ? THREE.CustomBlending : THREE.NormalBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms: this.u, defines: add ? { ADD: 1 } : {},
      vertexShader: `attribute vec4 iS,iR; uniform float uTime; uniform vec3 uBox,uOff,uMid,uC0,uC1,uDir; uniform vec4 uSw,uSz,uO,uZone; uniform sampler2D uZoneMap; varying vec2 vU; varying vec4 vC; varying vec3 vWP;
      void main(){ float t=uTime; vec3 p=iS.xyz*uBox+uOff*(.72+.56*iR.x); p+=vec3(sin(t*uSw.y*(.6+.8*iR.y)+iR.z*6.283),.38*sin(t*uSw.y*1.6*(.6+.8*iR.w)+iR.y*6.283),.7*cos(t*uSw.y*(.5+.8*iR.z)+iR.w*6.283))*uSw.x;
      vec3 o=uMid-uBox*.5; p=mod(p-o,uBox)+o; vec3 e=abs(p-uMid)/(uBox*.5); float f=(1.-smoothstep(.8,1.,e.x))*(1.-smoothstep(.78,1.,e.y))*(1.-smoothstep(.8,1.,e.z)); float h=texture2D(uZoneMap,(p.xz-uZone.xy)*uZone.zw).g; if(uO.z>.5){ p.y=h+.35+iS.w*(uO.z>1.5?.7:2.6)+sin(t*.6+iR.y*6.283)*.25; f=(1.-smoothstep(.8,1.,e.x))*(1.-smoothstep(.8,1.,e.z)); } else f*=smoothstep(0.,.4,p.y-h);
      float tw=1.; if(uSw.w>0.){ float s=sin(t*uSw.w*(.6+.9*iR.x)+iR.w*6.283); tw=uO.w>.5?pow(max(0.,s*.5+.5),4.):.62+.38*s; } float s=mix(uSz.x,uSz.y,iR.w*iR.w); vWP=p; vec4 v; vec2 c=position.xy;
      if(uSw.z>0.){ float a=iR.x*6.283+t*uSw.z*(.5+iR.y),b=iR.z*6.283+t*uSw.z*.8*(.5+iR.w); float ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b); vec3 q=vec3(c.x,c.y*cb,c.y*sb); q=vec3(q.x*ca+q.z*sa,q.y,-q.x*sa+q.z*ca); v=viewMatrix*vec4(p+q*s,1.); tw*=.72+.28*cb; }
      else { v=viewMatrix*vec4(p,1.); if(uO.y>0.){ vec2 d=normalize((viewMatrix*vec4(uDir,0.)).xy+1e-4); c=vec2(c.x*d.y+c.y*d.x*uO.y,-c.x*d.x+c.y*d.y*uO.y); } v.xy+=c*s; f*=smoothstep(2.5,6.,-v.z); }
      gl_Position=f<.004?vec4(2.,2.,2.,1.):projectionMatrix*v; vU=(position.xy*.484+.5+vec2(mod(uSz.z,4.),floor(uSz.z/4.)))*.25; vC=vec4(mix(uC0,uC1,iR.z)*uSz.w*tw,uO.x*f); }`,
      fragmentShader: `${GLSL_COMMON} uniform sampler2D tex; varying vec2 vU; varying vec4 vC; varying vec3 vWP; void main(){ float a=texture2D(tex,vU).a*vC.a; if(a<.004) discard;
      #ifdef ADD
       gl_FragColor=vec4(vC.rgb*a,0.);
      #else
       gl_FragColor=vec4(vC.rgb*(.34+bakedL(vWP)*.62+uLampCol*.1),a);
      #endif
      }` });
    this.mesh = new THREE.Mesh(geo.clone(), this.m); this.mesh.frustumCulled = false; this.mesh.renderOrder = add ? 27 : 26; this.mesh.visible = false; this.v = new THREE.Vector3(); this.add = !!add;
  }
  set(o) { const u = this.u; this.o = o; this.mesh.visible = !!o; if (!o) return; u.uC0.value.setHex(o.c[0]); u.uC1.value.setHex(o.c[1]); u.uSw.value.set(...o.sw); u.uSz.value.set(o.s[0], o.s[1], TEX[o.t], o.k ?? 1); u.uO.value.set(o.a ?? 1, o.st || 0, o.low ? (o.t === 'dust' ? 2 : 1) : 0, o.blink || 0); this.v.set(...o.v); u.uDir.value.copy(this.v).normalize(); u.uOff.value.set(rnd.range(0, 40), rnd.range(0, 20), rnd.range(0, 40)); }
  update(dt, look, q, gust) { const o = this.o; if (!o) return; const k = 1 + (o.g || 0) * gust, f = this.u.uOff.value; f.x += this.v.x * dt * k; f.y += this.v.y * dt * (1 + (k - 1) * .3); f.z += this.v.z * dt * k; this.u.uMid.value.set(look.x, look.y + 3.7, look.z - 1); this.mesh.geometry.instanceCount = Math.min(N, Math.round(o.n * q)); }
}
export class Weather {
  constructor(eng, F, g) {
    this.eng = eng; this.F = F; this.g = g; this.cur = null; this.t = 0; this.gu = 0; this.ev = 6; const G = new THREE.InstancedBufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); G.setIndex([0, 1, 2, 0, 2, 3]); const R = n => { const a = new Float32Array(N * n); for (let i = 0; i < a.length; i++) a[i] = Math.random(); return new THREE.InstancedBufferAttribute(a, n); }; G.setAttribute('iS', R(4)); G.setAttribute('iR', R(4)); this.L = [[new Layer(F.tex, G, 0), new Layer(F.tex, G, 0)], [new Layer(F.tex, G, 1), new Layer(F.tex, G, 1)]]; for (const l of this.L.flat()) eng.scene.add(l.mesh);
  }
  set(k) { this.cur = k; const use = [0, 0]; for (const l of this.L.flat()) l.set(null); for (const o of K[k] || []) { const a = o.add ? 1 : 0; this.L[a][use[a]++].set(o); } }
  update(dt) {
    const g = this.g, w = g?.def?.weather || null; if (w !== this.cur) this.set(w); if (!w || g.paused) return; this.t += dt; const t = this.t; this.gu = Math.max(0, Math.sin(t * .31) * .6 + Math.sin(t * .83 + 1.3) * .5 + Math.sin(t * 1.9) * .15); const q = { low: .4, mid: .7, high: 1 }[this.eng.qName] || 1; for (const l of this.L.flat()) l.update(dt, this.eng.look, q, this.gu);
    if (g.fast || g.scene || !g.P) return; if ((this.ev -= dt) <= 0) { this.ev = rnd.range(5, 12); if (w === 'stardust') this.star(); else if (w === 'firefly') this.bubble(); }
  }
  /** 遠處落下一顆星 */
  star() { const F = this.F, L = this.eng.look, a = rnd.range(0, TAU), r = rnd.range(8, 15), x = L.x + Math.sin(a) * r, z = L.z + Math.cos(a) * r - 3, y = this.g.zone?.h?.(x, z) ?? 0; for (let i = 0; i < 16; i++) { const k = i / 16; F.p(x + 7 * (1 - k), y + 11 * (1 - k), z - 3 * (1 - k), -2, -3.4, .8, { c: i % 3 ? 0xd8c8ff : 0xffe6b0, k: 2.2, life: .55, s0: .13, s1: .02, delay: k * .42, tex: TEX.glow }); } F.after?.(.42, () => { if (!isFinite(y)) return; F.ring(x, y + .1, z, 1.5, 0xbfa8ff, { life: .5 }); for (let i = 0; i < 9; i++) { const b = i / 9 * TAU; F.p(x, y + .2, z, Math.sin(b) * 2.4, 2.4 + Math.random() * 2, Math.cos(b) * 2.4, { c: 0xe8dcff, k: 2, life: .7, s0: .12, s1: .01, g: 7, tex: TEX.star, rs: 3 }); } }); }
  /** 沼澤冒泡 */
  bubble() { const F = this.F, L = this.eng.look; for (let i = 0; i < 5; i++) { const x = L.x + rnd.range(-9, 9), z = L.z + rnd.range(-8, 6), y = this.g.zone?.h?.(x, z) ?? 0; F.p(x, y + .15, z, 0, .7, 0, { c: 0x9affd0, k: .9, life: 1.9, s0: .06, s1: .16, delay: i * .22, tex: TEX.bubble, sway: 1 }); } }
}
