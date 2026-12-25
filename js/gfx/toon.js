// 卡通著色材質：共用 uniform、霧、烘焙光圖、提燈光、溶解、受擊閃白、風
import * as THREE from 'three';
import { RNG } from '../core/util.js';

// ---------- 可循環雜訊貼圖（RGBA：低頻、中頻、細、白噪） ----------
function tileNoise(size, cells, r) {
  const g = new Float32Array(cells * cells); for (let i = 0; i < g.length; i++) g[i] = r.next();
  const out = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const fx = x / size * cells, fy = y / size * cells, i = Math.floor(fx), j = Math.floor(fy);
    const u = fx - i, v = fy - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
    const q = (m, n) => g[((n % cells) * cells) + (m % cells)];
    out[y * size + x] = (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b;
  }
  return out;
}
function makeNoiseTex() {
  const S = 256, r = new RNG(77), d = new Uint8Array(S * S * 4);
  const mix = (cs, ws) => { const ls = cs.map(c => tileNoise(S, c, r)), o = new Float32Array(S * S); let mn = 9, mx = -9; for (let i = 0; i < o.length; i++) { let s = 0; ls.forEach((l, k) => (s += l[i] * ws[k])); o[i] = s; if (s < mn) mn = s; if (s > mx) mx = s; } for (let i = 0; i < o.length; i++) o[i] = (o[i] - mn) / (mx - mn); return o; };
  const A = mix([4, 8, 16, 32], [1, .5, .25, .12]), B = mix([8, 16, 32, 64], [1, .6, .35, .2]), C = mix([32, 64, 128], [1, .7, .5]);
  for (let i = 0; i < S * S; i++) { d[i * 4] = A[i] * 255; d[i * 4 + 1] = B[i] * 255; d[i * 4 + 2] = C[i] * 255; d[i * 4 + 3] = r.next() * 255; }
  const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
const blank = (r, g, b, a) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, a]), 1, 1, THREE.RGBAFormat); t.needsUpdate = true; return t; };

export const NOISE = makeNoiseTex();
export const NL = 4; // 動態特效光數量
export const U = {
  uTime: { value: 0 }, uNoise: { value: NOISE },
  uMistCol: { value: new THREE.Color(0x24344d) }, uMistY: { value: -4 }, uMistH: { value: 4 }, uHaze: { value: 0.3 }, uCamD: { value: 26 },
  uZone: { value: new THREE.Vector4(-50, -50, 0.01, 0.01) }, uZoneMap: { value: blank(0, 0, 0, 0) }, uLightMap: { value: blank(0, 0, 0, 255) }, uFlick: { value: 1 },
  uLamp: { value: new THREE.Vector4(0, 2, 0, 9) }, uLampCol: { value: new THREE.Color(1, 0.7, 0.4) },
  uVL: { value: Array.from({ length: NL }, () => new THREE.Vector4(0, -99, 0, 1)) }, uVC: { value: Array.from({ length: NL }, () => new THREE.Color(0, 0, 0)) },
  uWind: { value: 1 }, uPl: { value: new THREE.Vector3() }, uRimCol: { value: new THREE.Color(0.6, 0.7, 1) }, uMinL: { value: 0.0 },
};

const rampTex = (() => {
  const n = 64, d = new Uint8Array(n * 4), s = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let i = 0; i < n; i++) { const x = i / (n - 1); const v = 0.06 + 0.5 * s(0.42, 0.56, x) + 0.44 * s(0.66, 0.86, x); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v * 255; d[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, n, 1, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
})();

export const GLSL_COMMON = /* glsl */`
uniform float uTime,uMistY,uMistH,uHaze,uCamD,uFlick,uMinL; uniform vec3 uMistCol,uLampCol,uRimCol; uniform vec4 uZone,uLamp; uniform sampler2D uNoise,uZoneMap,uLightMap;
uniform vec4 uVL[${NL}]; uniform vec3 uVC[${NL}];
vec3 bakedL(vec3 p){ vec2 q=(p.xz-uZone.xy)*uZone.zw; vec3 c=texture2D(uLightMap,q).rgb*uFlick; return c*c*4.0; }
vec3 dynL(vec3 p,vec3 n){
  vec3 c=bakedL(p)*(0.75+0.25*n.y);
  vec3 L=uLamp.xyz-p; float d=length(L); float a=clamp(1.0-d/uLamp.w,0.,1.); c+=uLampCol*a*a*(0.4+0.6*max(dot(n,L/max(d,.01)),0.));
  for(int i=0;i<${NL};i++){ vec3 M=uVL[i].xyz-p; float e=length(M); float b=clamp(1.0-e/uVL[i].w,0.,1.); c+=uVC[i]*b*b*(0.35+0.65*max(dot(n,M/max(e,.01)),0.)); }
  return c; }
vec3 applyMist(vec3 c,vec3 p,float vz){
  float n=texture2D(uNoise,p.xz*.035+vec2(uTime*.008,uTime*.005)).r*.6+texture2D(uNoise,p.xz*.09-vec2(uTime*.013,0.)).g*.4;
  float f=smoothstep(uMistY+uMistH,uMistY,p.y+(n-.5)*uMistH*.9);
  float h=smoothstep(uCamD*1.05,uCamD*1.9,vz)*uHaze;
  vec3 m=uMistCol*(.8+.4*n)+bakedL(p)*.12;
  return mix(mix(c,m,f),uMistCol*1.05,h); }
`;

function patch(shader) {
  const m = this, o = m.userData.o;
  Object.assign(shader.uniforms, U, m.userData.u || {});
  let v = shader.vertexShader, f = shader.fragmentShader;
  v = v.replace('#include <common>', `#include <common>
varying vec3 vWP; varying float vGlow; attribute float aGlow; uniform float uTime,uWind; uniform vec3 uPl; ${o.actor ? 'varying vec3 vOP;' : ''}
${o.wind ? 'attribute float aWind;' : ''} ${o.vHead || ''}`);
  let begin = '#include <begin_vertex>\n vGlow=aGlow;' + (o.actor ? 'vOP=position;' : '');
  if (o.wind) begin += `
  { vec3 rp=vec3(0.);
   #ifdef USE_INSTANCING
    rp=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
   #else
    rp=(modelMatrix*vec4(position,1.)).xyz;
   #endif
   float ph=rp.x*.35+rp.z*.27; float w=aWind*uWind;
   float g=sin(uTime*1.1+ph)*.6+sin(uTime*2.7+ph*2.3+position.y*.8)*.3+sin(uTime*5.3+position.x*3.+ph)*.1;
   transformed.x+=g*w*${(o.wind).toFixed(3)}; transformed.z+=cos(uTime*1.3+ph*1.3+position.x)*w*${(o.wind * .6).toFixed(3)}; }`;
  if (o.vBegin) begin += o.vBegin;
  v = v.replace('#include <begin_vertex>', begin);
  if (o.vNormal) v = v.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + o.vNormal);
  v = v.replace('#include <project_vertex>', `#include <project_vertex>
  { vec4 wp_=vec4(transformed,1.);
  #ifdef USE_INSTANCING
   wp_=instanceMatrix*wp_;
  #endif
   wp_=modelMatrix*wp_; vWP=wp_.xyz; }`);
  f = f.replace('#include <common>', `#include <common>
varying vec3 vWP; varying float vGlow; ${GLSL_COMMON} ${o.actor ? 'varying vec3 vOP; uniform float uFlash,uDissolve,uAlphaK; uniform vec3 uFlashCol,uTint,uEdgeCol; uniform float uFrost;' : ''} ${o.fade ? 'uniform vec3 uPl;' : ''} ${o.fHead || ''}`);
  if (o.fColor) f = f.replace('#include <color_fragment>', '#include <color_fragment>\n' + o.fColor);
  if (o.keepN) f = f.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal=normalize(vNormal);');
  if (o.fade) f = f.replace('#include <map_fragment>', `#include <map_fragment>
  { vec3 pv=(viewMatrix*vec4(uPl+vec3(0.,.7,0.),1.)).xyz; vec3 mv=-vViewPosition; if(mv.z>pv.z+1.1&&vWP.y>uPl.y+.5){ float r_=length((mv.xy/mv.z-pv.xy/pv.z)*pv.z); float k_=smoothstep(1.1,2.9,r_)*.92+.08; if(k_<fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))) discard; } }`);
  if (o.actor) f = f.replace('#include <map_fragment>', `#include <map_fragment>
  float dsv=1.; if(uDissolve>0.){ dsv=texture2D(uNoise,vOP.xy*.55+vOP.z*.35).g*.7+texture2D(uNoise,vOP.xy*1.7).b*.3; if(dsv<uDissolve) discard; }`);
  f = f.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  vec3 wN=inverseTransformDirection(normal,viewMatrix);
  ${o.actor ? 'diffuseColor.rgb*=uTint; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.8,1.)*(.5+.5*dot(diffuseColor.rgb,vec3(.33))),uFrost*.75);' : ''}
  totalEmissiveRadiance+=diffuseColor.rgb*(vGlow*${(o.glowK ?? 3.2).toFixed(2)}+dynL(vWP,wN)+uMinL${o.actor ? '+.11' : ''});`);
  f = f.replace('#include <opaque_fragment>', `
  ${o.rim ? `{ float r_=1.-saturate(dot(normal,normalize(vViewPosition))); r_=smoothstep(.55,.95,r_)*(.35+.65*saturate(wN.y+.4)); outgoingLight+=uRimCol*r_*${o.rim.toFixed(2)}*(.25+diffuseColor.rgb); }` : ''}
  ${o.actor ? `outgoingLight=mix(outgoingLight,uFlashCol,uFlash*.58); if(uDissolve>0.) outgoingLight+=uEdgeCol*smoothstep(uDissolve+.14,uDissolve,dsv)*3.5; diffuseColor.a*=uAlphaK;` : ''}
  ${o.fEnd || ''}
  ${o.noMist ? '' : 'outgoingLight=applyMist(outgoingLight,vWP,vViewPosition.z);'}
  #include <opaque_fragment>`);
  shader.vertexShader = v; shader.fragmentShader = f;
}

let keyId = 0;
/** 建立 toon 材質。opts: actor（受擊/溶解）、wind（強度）、rim、glowK、color、side、transparent … */
export function toon(opts = {}) {
  const { actor, wind, fade, keepN, rim = 0.5, glowK, noMist, vHead, vBegin, vNormal, fHead, fColor, fEnd, key, uniforms, ...rest } = opts;
  const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: rampTex, ...rest });
  m.userData.o = { actor, wind, fade, keepN, rim, glowK, noMist, vHead, vBegin, vNormal, fHead, fColor, fEnd };
  if (actor) m.userData.u = { uFlash: { value: 0 }, uFlashCol: { value: new THREE.Color(1.35, 1.2, 1.08) }, uDissolve: { value: 0 }, uAlphaK: { value: 1 }, uTint: { value: new THREE.Color(1, 1, 1) }, uEdgeCol: { value: new THREE.Color(1, 0.6, 0.25) }, uFrost: { value: 0 } };
  if (uniforms) m.userData.u = { ...(m.userData.u || {}), ...uniforms };
  m.onBeforeCompile = patch;
  const k = key || (vHead || vBegin || fHead || fColor || fEnd ? 'c' + keyId++ : ''); const ck = `toon|${!!actor}|${wind || 0}|${!!fade}|${!!keepN}|${rim}|${glowK || ''}|${!!noMist}|${k}`;
  m.customProgramCacheKey = () => ck;
  return m;
}

// 外框線（反轉外殼）
export function outlineMat({ width = 2.2, color = 0x140c12, glow = 0 } = {}) {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, uniforms: { ...U, uW: { value: width }, uC: { value: new THREE.Color(color) }, uG: { value: glow }, uRes: OUTLINE_RES, uDissolve: { value: 0 } },
    vertexShader: `#include <common>
#include <skinning_pars_vertex>
attribute vec3 aON; uniform float uW; uniform vec2 uRes; varying vec3 vWP; varying float vz; varying vec3 vOP;
void main(){ vOP=position; vec3 objectNormal=aON;
#include <skinbase_vertex>
#include <skinnormal_vertex>
 vec3 transformed=position;
#include <skinning_vertex>
 vec4 w=modelMatrix*vec4(transformed,1.); vWP=w.xyz; vec4 mv=viewMatrix*w; vz=-mv.z; gl_Position=projectionMatrix*mv;
 vec4 cn=projectionMatrix*vec4((viewMatrix*vec4(mat3(modelMatrix)*objectNormal,0.)).xyz,0.); vec2 d=cn.xy; float l=length(d); if(l>1e-4) gl_Position.xy+=d/l*uW*2./uRes*gl_Position.w; }`,
    fragmentShader: `${GLSL_COMMON} uniform vec3 uC; uniform float uG,uDissolve; varying vec3 vWP; varying float vz; varying vec3 vOP;
void main(){ if(uDissolve>0.){ float d=texture2D(uNoise,vOP.xy*.55+vOP.z*.35).g*.7+texture2D(uNoise,vOP.xy*1.7).b*.3; if(d<uDissolve+.03) discard; } vec3 c=uC*(1.+uG*4.)+uC*bakedL(vWP)*.3; gl_FragColor=vec4(applyMist(c,vWP,vz),1.); }`,
  });
  return m;
}
export const OUTLINE_RES = { value: new THREE.Vector2(1280, 720) };

export const lin = hex => new THREE.Color(hex);
