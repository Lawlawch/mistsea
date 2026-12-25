// 渲染器、2.5D 鏡頭、後製（bloom、移軸景深、調色、霧幕轉場）
import * as THREE from 'three';
import { clamp, damp, lerp } from '../core/util.js';
import { U, NOISE, OUTLINE_RES } from './toon.js';

const FS = `varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }`;
const pass = (frag, uniforms) => new THREE.ShaderMaterial({ vertexShader: FS, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, toneMapped: false });

export const QUALITY = {
  low: { dpr: 1, msaa: 0, shadow: 1024, dof: 0, grass: 0.3, outline: false, bloom: 1 },
  mid: { dpr: 1.35, msaa: 2, shadow: 1536, dof: 1, grass: 0.6, outline: true, bloom: 1 },
  high: { dpr: 2, msaa: 4, shadow: 2048, dof: 1, grass: 1, outline: true, bloom: 1 },
};

export class Engine {
  constructor(canvas, quality = 'high') {
    this.canvas = canvas;
    this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false });
    this.r.toneMapping = THREE.NoToneMapping; this.r.autoClear = true; this.r.info.autoReset = false;
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color(0x0d1424);
    this.cam = new THREE.PerspectiveCamera(30, 1, 1, 140);
    this.camBase = { dist: 23.5, pitch: 0.79, yaw: 0 }; this.camCur = { ...this.camBase }; this.zoom = 1;
    this.look = new THREE.Vector3(); this.lookT = new THREE.Vector3(); this.camOff = new THREE.Vector3();
    this.shakeV = 0; this.shakeT = 0; this.cine = null;
    // 光
    this.hemi = new THREE.HemisphereLight(0x8fb0ff, 0x2a2030, 1.2); this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xffffff, 2.4); this.sun.castShadow = true; this.sun.shadow.bias = -0.0008; this.sun.shadow.normalBias = 0.035; this.sun.shadow.radius = 2.5;
    const sc = this.sun.shadow.camera; sc.near = 1; sc.far = 90; this.scene.add(this.sun, this.sun.target); this.sunDir = new THREE.Vector3(-0.45, 1, 0.35).normalize();
    this.vl = []; // 動態光
    // 後製
    this.fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.fsScene = new THREE.Scene();
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
    this.fs = new THREE.Mesh(g, null); this.fs.frustumCulled = false; this.fsScene.add(this.fs);
    const t = { value: null }, px = { value: new THREE.Vector2() };
    this.mDown = pass(`uniform sampler2D t; uniform vec2 px; uniform float th; varying vec2 v; vec3 s(vec2 o){ return min(texture2D(t,v+o*px).rgb,vec3(14.)); }
      void main(){ vec3 c=s(vec2(0.))*4.+s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)); c/=8.; if(th>0.){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(th*.55,th*1.6,l); } gl_FragColor=vec4(c,1.); }`, { t: { ...t }, px: { value: new THREE.Vector2() }, th: { value: 0 } });
    this.mUp = pass(`uniform sampler2D t,t2; uniform vec2 px; uniform float k; varying vec2 v; vec3 s(float x,float y){ return texture2D(t,v+vec2(x,y)*px).rgb; }
      void main(){ vec3 c=s(-2.,0.)+s(2.,0.)+s(0.,2.)+s(0.,-2.)+2.*(s(-1.,1.)+s(1.,1.)+s(-1.,-1.)+s(1.,-1.)); gl_FragColor=vec4(c/12.*k+texture2D(t2,v).rgb,1.); }`, { t: { ...t }, t2: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 1 } });
    this.P = {
      t: { value: null }, tb: { value: null }, h: { value: null }, q: { value: null }, uNoise: { value: NOISE }, uTime: U.uTime, px: { value: new THREE.Vector2() },
      bloom: { value: 0.55 }, exposure: { value: 1.0 }, sat: { value: 1.08 }, con: { value: 1.04 }, vig: { value: 0.42 }, dof: { value: 1 }, focus: { value: 0.5 }, band: { value: 0.23 },
      lift: { value: new THREE.Color(0.0, 0.0, 0.02) }, gain: { value: new THREE.Color(1, 1, 1) }, wipe: { value: 0 }, wipeC: { value: new THREE.Color(0x9fb2c8) }, gray: { value: 0 }, hurt: { value: 0 }, burn: { value: 0 }, flash: { value: 0 }, ab: { value: 0 }, dim: { value: 0 }, wisp: { value: 0.12 }, mist: U.uMistCol, cam: { value: new THREE.Vector2() }, asp: { value: 1 },
    };
    this.mComp = pass(`uniform sampler2D t,tb,h,q,uNoise; uniform float uTime,bloom,exposure,sat,con,vig,dof,focus,band,wipe,gray,hurt,burn,flash,ab,dim,wisp,asp; uniform vec2 px,cam; uniform vec3 lift,gain,wipeC,mist; varying vec2 v;
      vec3 aces(vec3 x){ x*=.82; return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      vec3 blurQ(vec2 u){ vec2 o=px*3.; return (texture2D(q,u+vec2(o.x,o.y)).rgb+texture2D(q,u+vec2(-o.x,o.y)).rgb+texture2D(q,u+vec2(o.x,-o.y)).rgb+texture2D(q,u-o).rgb)*.25; }
      void main(){ vec2 u=v; vec2 cc=v-.5;
        vec3 c; if(ab>0.001){ vec2 o=cc*ab*.03; c=vec3(texture2D(t,u+o).r,texture2D(t,u).g,texture2D(t,u-o).b); } else c=texture2D(t,u).rgb;
        if(dof>0.){ float d=abs(v.y-focus)-band; float k=smoothstep(0.,.34,d)*dof; vec3 b1=texture2D(h,u).rgb; vec3 b2=blurQ(u); c=mix(c,b1,smoothstep(0.,.45,k)); c=mix(c,b2,smoothstep(.35,1.,k)); }
        if(dim>0.) c=mix(c,blurQ(u),min(1.,dim*1.4));
        c+=texture2D(tb,u).rgb*bloom*(1.-.5*dim);
        if(wisp>0.){ vec2 w=(cc*vec2(asp,1.)*1.1+vec2(cam.x,-cam.y)*.055); float n=texture2D(uNoise,w*.22+vec2(uTime*.012,uTime*.004)).r*texture2D(uNoise,w*.5-vec2(uTime*.02,0.)).g; c=mix(c,mist*1.7+.02,smoothstep(.22,.75,n)*wisp*(.5+.9*abs(cc.y)*2.)); }
        c*=exposure; c=aces(c); c=pow(c,vec3(1./2.2));
        float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,sat*(1.-gray)); c=(c-.5)*con+.5; c=c*gain+lift*(1.-l);
        float r=length(cc*vec2(mix(1.,asp,.35),1.)); c*=1.-vig*smoothstep(.35,.95,r);
        c=mix(c,vec3(.55,.03,.03),hurt*smoothstep(.25,.85,r));
        c*=mix(vec3(1.),vec3(.34,.29,.33),dim);
        c+=flash;
        if(burn>0.){ float n=texture2D(uNoise,v*vec2(asp,1.)*.8).g*.65+texture2D(uNoise,v*vec2(asp,1.)*2.6).b*.35; float e=burn*1.25; float m=smoothstep(e-.02,e+.02,n+r*.18); float g=smoothstep(e+.16,e,n+r*.18)*m; c=mix(vec3(.02,.012,.01),c,m)+vec3(1.,.42,.1)*g*1.4; }
        if(wipe>0.){ float n=texture2D(uNoise,v*vec2(asp,1.)*.6+vec2(uTime*.03,0.)).r*.6+texture2D(uNoise,v*vec2(asp,1.)*1.7-vec2(uTime*.05,0.)).g*.4; float e=wipe*1.7-.35; float m=smoothstep(e-.35,e+.1,n+ (1.-r)*.25); c=mix(wipeC*(.75+.35*n),c,m); }
        c+=(texture2D(uNoise,v*vec2(asp,1.)*3.1+fract(uTime*7.)).a-.5)*.022;
        gl_FragColor=vec4(c,1.); }`, this.P);
    this.setQuality(quality); this.resize();
  }
  setQuality(q) {
    this.qName = q; this.q = QUALITY[q]; const s = this.sun.shadow; if (s.mapSize.x !== this.q.shadow) { s.mapSize.set(this.q.shadow, this.q.shadow); if (s.map) { s.map.dispose(); s.map = null; } }
    this.scaleDyn = 1; this.resize(true);
  }
  _rt(w, h, o = {}) { return new THREE.WebGLRenderTarget(Math.max(2, w | 0), Math.max(2, h | 0), { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, stencilBuffer: false, ...o }); }
  resize(force) {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight;
    let d = Math.min(devicePixelRatio || 1, this.q.dpr) * (this.scaleDyn || 1);
    const maxPx = this.qName === 'high' ? 5.2e6 : 3e6; if (w * h * d * d > maxPx) d = Math.sqrt(maxPx / (w * h));
    if (!force && this.w === w && this.h === h && this.d === d) return;
    this.w = w; this.h = h; this.d = d; const W = Math.round(w * d), H = Math.round(h * d); this.W = W; this.H = H;
    this.r.setPixelRatio(1); this.r.setSize(W, H, false);
    for (const k of ['rt', 'L0', 'L1', 'B1', 'B2', 'B3', 'B4', 'C1', 'C2', 'C3']) if (this[k]) this[k].dispose();
    this.rt = this._rt(W, H, { depthBuffer: true, samples: this.q.msaa });
    this.L0 = this._rt(W / 2, H / 2); this.L1 = this._rt(W / 4, H / 4);
    this.B1 = this._rt(W / 4, H / 4); this.B2 = this._rt(W / 8, H / 8); this.B3 = this._rt(W / 16, H / 16); this.B4 = this._rt(W / 32, H / 32);
    this.C3 = this._rt(W / 16, H / 16); this.C2 = this._rt(W / 8, H / 8); this.C1 = this._rt(W / 4, H / 4);
    this.P.asp.value = w / h; this.P.px.value.set(1 / W, 1 / H); OUTLINE_RES.value.set(W, H).multiplyScalar(1 / Math.max(0.6, d));
    this.cam.aspect = w / h; this._fit(); this.cam.updateProjectionMatrix();
  }
  _fit() { // 直式螢幕把鏡頭拉遠，確保左右視野
    const a = this.w / this.h; this.fitK = a < 1.25 ? clamp(1.25 / a, 1, 1.75) : 1;
  }
  shake(v) { this.shakeV = Math.min(1.2, Math.max(this.shakeV, v * (this.shakeK ?? 1))); }
  /** 動態閃光（技能、爆炸） */
  light(x, y, z, col, r = 6, life = 0.35, k = 1) { if (this.vl.length > 10) this.vl.shift(); const c = new THREE.Color(col); this.vl.push({ x, y, z, c, r, life, t: 0, k }); }
  snap() { this.look.copy(this.lookT); this.updateCam(0, true); }
  updateCam(dt, snap) {
    const T = this.cine || this.camBase, c = this.camCur, k = this.cine ? 1.6 : 3;
    for (const n of ['dist', 'pitch', 'yaw']) c[n] = snap ? T[n] : damp(c[n], T[n], k, dt);
    if (snap) this.look.copy(this.lookT); else { const f = this.cine ? 2.2 : 7; this.look.x = damp(this.look.x, this.lookT.x, f, dt); this.look.y = damp(this.look.y, this.lookT.y, 4, dt); this.look.z = damp(this.look.z, this.lookT.z, f, dt); }
    this.shakeT += dt * 38; this.shakeV = Math.max(0, this.shakeV - dt * (1.2 + this.shakeV * 3));
    const s = this.shakeV * this.shakeV * 0.9, sx = Math.sin(this.shakeT * 1.1) * s, sy = Math.cos(this.shakeT * 1.37) * s;
    const D = c.dist * this.zoom * (this.cine ? Math.sqrt(this.fitK) : this.fitK), cp = Math.cos(c.pitch), sp = Math.sin(c.pitch);
    this.cam.position.set(this.look.x + Math.sin(c.yaw) * cp * D + sx, this.look.y + sp * D + sy, this.look.z + Math.cos(c.yaw) * cp * D);
    this.cam.lookAt(this.look.x + sx, this.look.y + sy * 0.6, this.look.z);
    U.uCamD.value = D; this.P.cam.value.set(this.look.x, this.look.z);
    // 陰影跟隨（對齊 texel 避免抖動）
    const R = Math.min(26, D * 0.62), sc = this.sun.shadow.camera; if (this._R !== R) { this._R = R; sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R; sc.updateProjectionMatrix(); }
    const tx = R * 2 / this.q.shadow * 4, fx = Math.round(this.look.x / tx) * tx, fz = Math.round((this.look.z - 1) / tx) * tx, fy = Math.round(this.look.y);
    this.sun.target.position.set(fx, fy, fz); this.sun.position.set(fx + this.sunDir.x * 42, fy + this.sunDir.y * 42, fz + this.sunDir.z * 42);
  }
  updateLights(dt) {
    for (const l of this.vl) l.t += dt; this.vl = this.vl.filter(l => l.t < l.life);
    const L = this.vl.slice(-4); for (let i = 0; i < 4; i++) { const l = L[i], p = U.uVL.value[i], c = U.uVC.value[i]; if (l) { const a = (1 - l.t / l.life); p.set(l.x, l.y, l.z, l.r); c.copy(l.c).multiplyScalar(a * a * l.k); } else { p.set(0, -99, 0, 1); c.setRGB(0, 0, 0); } }
  }
  /** 先編好場景裡所有材質（包含還沒出現的特效），第一次出招時才不會頓一下 */
  warm(...extra) { const r = this.r, t = r.getRenderTarget(); for (const o of extra) this.scene.add(o); r.setRenderTarget(this.rt); try { r.compile(this.scene, this.cam); } catch (e) { console.warn(e); } r.setRenderTarget(t); for (const o of extra) this.scene.remove(o); }
  _blit(mat, rt) { this.fs.material = mat; this.r.setRenderTarget(rt); this.r.render(this.fsScene, this.fsCam); }
  render() {
    const r = this.r; r.info.reset();
    r.setRenderTarget(this.rt); r.render(this.scene, this.cam);
    const D = this.mDown.uniforms, Up = this.mUp.uniforms;
    const down = (src, dst, th = 0) => { D.t.value = src.texture; D.px.value.set(0.5 / dst.width, 0.5 / dst.height); D.th.value = th; this._blit(this.mDown, dst); };
    const up = (src, add, dst, k) => { Up.t.value = src.texture; Up.t2.value = add.texture; Up.px.value.set(0.5 / src.width, 0.5 / src.height); Up.k.value = k; this._blit(this.mUp, dst); };
    down(this.rt, this.L0); down(this.L0, this.L1); down(this.L0, this.B1, 1.0); down(this.B1, this.B2); down(this.B2, this.B3); down(this.B3, this.B4);
    up(this.B4, this.B3, this.C3, 1.1); up(this.C3, this.B2, this.C2, 1.0); up(this.C2, this.B1, this.C1, 0.9);
    const P = this.P; P.t.value = this.rt.texture; P.h.value = this.L0.texture; P.q.value = this.L1.texture; P.tb.value = this.C1.texture; P.dof.value = this.q.dof ? this.dofK ?? 1 : 0;
    this._blit(this.mComp, null);
    if (this.over) this.over(r);
  }
  project(x, y, z, out = {}) { const v = this._pv || (this._pv = new THREE.Vector3()); v.set(x, y, z).project(this.cam); out.x = (v.x * 0.5 + 0.5) * this.w; out.y = (-v.y * 0.5 + 0.5) * this.h; out.vis = v.z < 1 && Math.abs(v.x) < 1.15 && Math.abs(v.y) < 1.15; return out; }
  /** 螢幕座標 → 地面平面 y */
  pick(sx, sy, y = 0) { const v = this._pk || (this._pk = new THREE.Vector3()); v.set(sx / this.w * 2 - 1, -(sy / this.h) * 2 + 1, 0.5).unproject(this.cam).sub(this.cam.position).normalize(); const t = (y - this.cam.position.y) / v.y; return { x: this.cam.position.x + v.x * t, z: this.cam.position.z + v.z * t }; }
  /** 動態解析度 */
  adapt(ms) { this._ms = lerp(this._ms || 16, ms, 0.05); this._ac = (this._ac || 0) + 1; if (this._ac < 90) return; this._ac = 0; if (this._ms > 23 && this.scaleDyn > 0.62) { this.scaleDyn -= 0.1; this.resize(); } else if (this._ms < 14.5 && this.scaleDyn < 1) { this.scaleDyn = Math.min(1, this.scaleDyn + 0.05); this.resize(); } }
}
