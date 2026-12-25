// 聲音：即時編曲與混音。樂器與音效都由 synth.js 合成，曲譜在 data/music.js
import { TRACKS, compile } from '../data/music.js';
import { SFX, INST, baseOf, renderSfx, sample, ambLoop, SR } from './synth.js';

const { min, max, random, pow } = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v));
/** 環境：L 循環底噪 [名稱, 音量]，O 偶發的聲音 [名稱, 最短間隔, 最長間隔, 音量] */
const AMB = {
  sea: { L: [['sea', .85], ['wind', .25]], O: [['buoy', 14, 34, .7], ['gull', 25, 60, .5]] }, harbor: { L: [['sea', .5]], O: [['creak', 7, 20, .8], ['gull', 18, 45, .8], ['buoy', 20, 50, .6]] },
  swamp: { L: [['crick', .4], ['wind', .28]], O: [['frog', 4, 13, .7], ['cricket', 5, 14, .5]] }, wind: { L: [['wind', .75]], O: [['rustle', 4, 12, .9], ['creak', 20, 50, .4]] }, blizzard: { L: [['gale', .8]], O: [['buoy', 24, 60, .35]] },
  desert: { L: [['wind', .55]], O: [['glint', 6, 16, .8]] }, void: { L: [['drone', .75]], O: [['whisper', 8, 22, .9], ['glint', 25, 60, .4]] },
};
/** 說話聲：[音源, 音高, 音量]。沒有列出來的人用預設 */
const VOX = { ying: ['va', 1.72, .55], kid: ['va', 1.9, .5], granny: ['vo', 1.06, .62], smith: ['vo', .6, .85], scribe: ['va', .84, .62], helm: ['vo', .7, .75], trader: ['va', 1.02, .62], mother: ['va', 1.2, .55], quan: ['vo', .86, .66], qing: ['va', 1.34, .55], mo: ['vo', .76, .66], hero: ['vo', 1, .5], first: ['vo', .54, .85], tide: ['va', .5, .9], moss: ['vo', .5, .9], stag: ['vo', .54, .9], bell: ['vo', .46, 1], star: ['va', .72, .8] };
const HOT = 'ui open close step swing hit crit hitf hitz dodge die hurt coin pick eshot deny cast_ember cast_tide cast_storm bell staff splash fire ice zap boom puff thud guard growl potion va vo lantern quest level'.split(' ');

export class Audio {
  constructor() {
    this.ctx = null; this.S = new Map(); this.wt = new Map(); this.q = []; this.V = { bgm: .7, sfx: .8 }; this.want = ''; this.cur = null; this.old = []; this.aw = ''; this.an = null; this.bat = 0; this.bt = 0; this.mel = 1; this.dk = { t: 0, v: 1, c: 1 }; this.last = {}; this.nv = 0; this.nid = 1; this.job = new Map(); this.on = true; this.hb = 0;
    try { this.W = new Worker(new URL('./synthworker.js', import.meta.url), { type: 'module' }); this.W.onmessage = e => { const d = e.data; if (d.up) { this.up = 1; return; } const j = this.job.get(d.id); this.job.delete(d.id); if (j) d.err ? this._fail(j, d.err) : this._got(j.key, d); this._pump(); }; this.W.onerror = () => this._noWorker(); setTimeout(() => this.up || this._noWorker(), 6000); } catch { this.W = null; }
    for (const k of HOT) this._need('s', k); for (const k in SFX) this._need('s', k);
  }
  // ---------- 取樣：背景算，算好才放 ----------
  _key(t, k, m) { return t + k + (m ?? ''); }
  _need(t, k, m, first) { const key = this._key(t, k, m); if (this.S.has(key)) return true; let j = this.wt.get(key); if (!j) { j = { key, t, k, m }; this.wt.set(key, j); first ? this.q.unshift(j) : this.q.push(j); this._pump(); } else if (first) { const i = this.q.indexOf(j); if (i > 0) { this.q.splice(i, 1); this.q.unshift(j); } } return false; }
  _pump() { if (this.W) { while (this.job.size < 3 && this.q.length) { const j = this.q.shift(), id = this.nid++; this.job.set(id, j); this.W.postMessage({ id, t: j.t, k: j.k, m: j.m }); } } }
  _noWorker() { if (!this.W) return; try { this.W.terminate(); } catch { /* 已經停了 */ } this.W = null; this.q.unshift(...this.job.values()); this.job.clear(); }
  _slow() { if (this.W || !this.q.length) return; const j = this.q.shift(); try { this._got(j.key, j.t === 's' ? { b: renderSfx(j.k), sr: SR } : j.t === 'n' ? sample(j.k, j.m) : ambLoop(j.k)); } catch (e) { this._fail(j, e); } }
  _fail(j, e) { console.warn('sound', j.key, String(e)); this.wt.delete(j.key); this.S.set(j.key, null); }
  _got(key, d) { this.wt.delete(key); let a = null; try { a = new AudioBuffer({ length: d.b.length, numberOfChannels: 1, sampleRate: d.sr }); a.copyToChannel(d.b, 0); } catch (e) { console.warn('buffer', e.message); } this.S.set(key, a && { a, loop: d.loop }); }
  // ---------- 開機：第一次點擊之後才允許出聲 ----------
  resume() { if (!this.ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; try { this.ctx = new C({ latencyHint: 'interactive' }); } catch { return; } this._graph(this.ctx); this.iv = setInterval(() => this._sched(), 60); } if (this.ctx.state !== 'running' && this.on) this.ctx.resume().catch(() => 0); }
  _graph(c, dest = c.destination) {
    const G = (v, to) => { const g = c.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }; const lim = c.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 8; lim.ratio.value = 9; lim.attack.value = .004; lim.release.value = .16; lim.connect(dest); this.out = G(1, lim);
    this.mlp = c.createBiquadFilter(); this.mlp.type = 'lowpass'; this.mlp.frequency.value = 18000; this.mlp.Q.value = .3; this.mv = G(this._mv(), this.out); this.mlp.connect(this.mv); this.mb = G(1, this.mlp); this.sv = G(this._sv(), this.out); this.sb = G(1, this.sv); this.ab = G(1, this.sv);
    const n = Math.floor(c.sampleRate * 2.7), ir = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let y = 0; for (let i = 0; i < n; i++) { const t = i / c.sampleRate, e = pow(10, -3 * t / 2.3) * min(1, t / .012), fc = 5200 * pow(10, -t / 2.6) + 500, a = 1 - Math.exp(-6.283 * fc / c.sampleRate); y += ((random() * 2 - 1) - y) * a; d[i] = y * e; } for (const [t, v] of [[.017, .5], [.029, .42], [.041, .34], [.057, .26]]) d[Math.floor((t + k * .004) * c.sampleRate)] += v * .35; }
    const cv = c.createConvolver(); cv.buffer = ir; const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 170; this.rvM = G(1, hp); this.rvMv = G(1); this.rvM.disconnect(); this.rvM.connect(this.rvMv); this.rvMv.connect(hp); this.rvS = G(1, hp); hp.connect(cv); const wet = G(.62, this.out); cv.connect(wet); this._vol();
  }
  _mv() { return pow(this.V.bgm, 1.6) * 1.15; } _sv() { return pow(this.V.sfx, 1.6) * 2.5; }
  _vol() { if (!this.ctx) return; const t = this.ctx.currentTime; this.mv.gain.setTargetAtTime(this._mv(), t, .05); this.rvMv.gain.setTargetAtTime(this._mv(), t, .05); this.sv.gain.setTargetAtTime(this._sv(), t, .05); this.rvS.gain.setTargetAtTime(this._sv(), t, .05); }
  vol(k, v) { this.V[k] = clamp(+v || 0); this._vol(); }
  // ---------- 音效 ----------
  p(k, o = {}) {
    const c = this.ctx; if (!c || c.state !== 'running' || !this.V.sfx) return; const D = SFX[k]; if (!D) { if (!this.last['?' + k]) { this.last['?' + k] = 1; console.warn('no sfx', k); } return; } const s = this.S.get('s' + k); if (!s) { this._need('s', k, undefined, true); return; }
    const t = c.currentTime + (o.d || 0), L = (this.last[k] = (this.last[k] || []).filter(q => t - q < .22)); if (L.length && t - L[L.length - 1] < .028) return; if (L.length > 5 || this.nv > 34) return; L.push(t); const v = (o.v ?? .5) * pow(.78, L.length - 1);
    const b = c.createBufferSource(), g = c.createGain(); b.buffer = s.a; b.playbackRate.value = (o.p || 1) * (1 + (random() * 2 - 1) * D[2]); g.gain.value = v; b.connect(g); let n = g; if (o.pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = clamp(o.pan, -.8, .8); g.connect(p); n = p; } n.connect(this.sb); let w = null; if (D[1]) { w = c.createGain(); w.gain.value = [0, .16, .42, .8][D[1]]; n.connect(w); w.connect(this.rvS); } this.nv++; b.onended = () => { this.nv--; b.disconnect(); g.disconnect(); n !== g && n.disconnect(); w?.disconnect(); }; b.start(t);
  }
  voice(id) { const [k, p, v] = VOX[id] || ['va', 1, .6]; this.p(k, { v: v * .5, p: p * (1 + (random() - .5) * .14) }); }
  // ---------- 音樂 ----------
  music(n) { n = n || ''; if (n && !TRACKS[n]) { console.warn('no track', n); n = ''; } if (n === this.want) return; this.want = n; if (n) this._load(n); }
  _load(n) { const T = (this.TC = this.TC || {})[n] || (this.TC[n] = compile(TRACKS[n])); if (!T.need) { const A = new Map(), B = new Map(); for (const e of T.ev) { const p = T.parts[e.k], b = baseOf(p.i, e.m); (p.l === 'bat' ? B : A).set(p.i + b, [p.i, b]); } T.need = [...A.values()]; T.nb = [...B.values()].filter(([i, b]) => !A.has(i + b)); } for (const [i, b] of T.nb.slice().reverse()) this._need('n', i, b, true); for (const [i, b] of T.need.slice().reverse()) this._need('n', i, b, true); return T; }
  _ready(T) { return T.need.every(([i, b]) => this.S.has('n' + i + b)); }
  _start(n) {
    const c = this.ctx, T = this.TC[n], G = (v, ...to) => { const g = c.createGain(); g.gain.value = v; to.forEach(q => g.connect(q)); return g; }, boss = n.startsWith('boss'), o = { n, T, i: 0, lp: 0, t0: c.currentTime + .08, dry: G(0, this.mb), wet: G(0, this.rvM), L: {}, P: [], nodes: new Set() }; const a = boss ? .05 : n === 'quiet' || n === 'day' ? 1.6 : 1; for (const g of [o.dry, o.wet]) { g.gain.setValueAtTime(0, c.currentTime); g.gain.linearRampToValueAtTime(TRACKS[n].g || 1, c.currentTime + a); }
    for (const l of ['', 'bat', 'mel']) o.L[l] = [G(l === 'bat' ? this.bt : l === 'mel' ? this.mel : 1, o.dry), G(l === 'bat' ? this.bt : l === 'mel' ? this.mel : 1, o.wet)]; for (const p of T.parts) { const I = INST[p.i], [d, w] = o.L[p.l || '']; let q; if (p.p && c.createStereoPanner) { q = c.createStereoPanner(); q.pan.value = p.p; } else q = c.createGain(); q.connect(d); const s = c.createGain(); s.gain.value = I.rv; q.connect(s); s.connect(w); o.P.push(q); } this.cur = o;
  }
  _stop(o, t = 1.1) { const c = this.ctx, n = c.currentTime; for (const g of [o.dry, o.wet]) { g.gain.cancelScheduledValues(n); g.gain.setValueAtTime(g.gain.value, n); g.gain.linearRampToValueAtTime(0, n + t); } setTimeout(() => { for (const s of o.nodes) try { s.stop(); } catch { /* 已經停了 */ } o.dry.disconnect(); o.wet.disconnect(); }, t * 1000 + 120); }
  note(o, e, t) {
    const c = this.ctx, p = o.T.parts[e.k], I = INST[p.i], base = baseOf(p.i, e.m), s = this.S.get('n' + p.i + base); if (!s) return; const b = c.createBufferSource(), g = c.createGain(), d = e.d * o.T.spu, v = I.g * e.v * (.94 + random() * .12); b.buffer = s.a; b.playbackRate.value = pow(2, (e.m - (I.dr ? 60 : base)) / 12); let end;
    if (I.sus) { b.loop = true; b.loopStart = s.loop[0]; b.loopEnd = s.loop[1]; const a = min(I.a, d * .5), r = I.rel; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setValueAtTime(v, max(t + a, t + d - .02)); g.gain.linearRampToValueAtTime(0, t + d + r); end = t + d + r + .02; }
    else if (I.dr) { g.gain.value = v; end = 0; } else { const h = max(d, I.hold || 0); g.gain.setValueAtTime(v, t); g.gain.setValueAtTime(v, t + h); g.gain.setTargetAtTime(0, t + h, I.rel / 3); end = t + h + I.rel * 1.6; } b.connect(g); g.connect(o.P[e.k]); o.nodes.add(b); b.onended = () => { o.nodes.delete(b); b.disconnect(); g.disconnect(); }; b.start(t); if (end) b.stop(end);
  }
  _sched(look = .38) {
    const c = this.ctx; if (!c || (c.state !== 'running' && !this.off)) return; const now = c.currentTime; if ((this.cur?.n || '') !== this.want) { if (this.cur) { this._stop(this.cur, this.want.startsWith('boss') ? .35 : 1.2); this.cur = null; } if (this.want) { const T = this._load(this.want); if (this._ready(T)) this._start(this.want); } } const o = this.cur; if (!o) return; const T = o.T, u = T.spu; let g = 0;
    while (g++ < 400) { const e = T.ev[o.i], t = o.t0 + (o.lp * T.L + e.t) * u; if (t > now + look) break; if (++o.i >= T.ev.length) { o.i = 0; o.lp++; } if (t < now - .04) continue; const l = T.parts[e.k].l; if (l === 'bat' && this.bt < .02 && !this.bat || l === 'mel' && !this.mel) continue; this.note(o, e, max(t, now) + (T.parts[e.k].q ? random() * .008 : 0)); }
  }
  layer(n, on) { if (n === 'melody') { if (this.mel === +on) return; this.mel = +on; this._lay('mel', this.mel, 1.2); } else { this.bat = +(n || 0) > 0 ? 1 : 0; } }
  _lay(l, v, k) { const o = this.cur; if (!o || !this.ctx) return; for (const g of o.L[l]) g.gain.setTargetAtTime(v, this.ctx.currentTime, k); }
  duck(v = .4, t = 2) { this.dk.v = v; this.dk.t = t; }
  // ---------- 環境音 ----------
  amb(n) { this.aw = n || ''; if (AMB[n]) for (const [k] of AMB[n].L) this._need('a', k); }
  _amb(dt, k) {
    const c = this.ctx, A = this.an; if ((A?.n || '') !== this.aw) { const D = AMB[this.aw]; if (A) { const n = c.currentTime; A.g.gain.cancelScheduledValues(n); A.g.gain.setTargetAtTime(0, n, .4); setTimeout(() => { A.src.forEach(s => s.stop()); A.g.disconnect(); }, 2200); this.an = null; } if (D && D.L.every(([q]) => this.S.has('a' + q))) { const g = c.createGain(); g.gain.value = 0; g.connect(this.ab); g.gain.setTargetAtTime(1, c.currentTime, .9); const src = []; for (const [q, v] of D.L) { const s = this.S.get('a' + q); if (!s) continue; for (const pn of [-.75, .75]) { const b = c.createBufferSource(), h = c.createGain(); b.buffer = s.a; b.loop = true; h.gain.value = v * .42; b.connect(h); if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pn; h.connect(p); p.connect(g); } else h.connect(g); b.start(0, pn > 0 ? s.a.duration * .47 : 0); src.push(b); } } this.an = { n: this.aw, g, src, O: D.O.map(o => [...o, o[1] * random() + 2]) }; } }
    if (this.an) for (const o of this.an.O) if ((o[4] -= dt) <= 0) { o[4] = o[1] + (o[2] - o[1]) * random(); this.p(o[0], { v: o[3] * k, pan: (random() * 2 - 1) * .8 }); }
  }
  // ---------- 每幀 ----------
  update(dt, g) {
    if (!this.W && this.q.length && (this._sl = (this._sl || 0) + 1) % 3 === 0) this._slow(); const c = this.ctx; if (!c || c.state !== 'running') return; const live = g?.def && g.S, sc = g?.scene, f = live && !sc && !g.def.safe && g.calm < 3.2 && g.P.alive ? 1 : 0; this.bat = f; const b0 = this.bt; this.bt += (f - this.bt) * min(1, dt * (f ? 3.2 : .55)); if (Math.abs(this.bt - b0) > .0004 && this.cur) for (const q of this.cur.L.bat) q.gain.setTargetAtTime(this.bt, c.currentTime, .05);
    const D = this.dk; if (D.t > 0) D.t -= dt; const tg = (D.t > 0 ? D.v : 1) * (sc ? .72 : 1), d0 = D.c; D.c += (tg - D.c) * min(1, dt * (tg < D.c ? 7 : 1.6)); if (Math.abs(D.c - d0) > .0005) this.mb.gain.setTargetAtTime(D.c, c.currentTime, .04); const fq = live && !g.P.alive ? 420 : g?.paused ? 1500 : 18000; if (fq !== this.fq) { this.fq = fq; this.mlp.frequency.setTargetAtTime(fq, c.currentTime, fq > 9000 ? .35 : .12); }
    this._amb(dt, sc ? .5 : 1); if (live && !sc && g.P.alive && !g.paused && g.S.hp < g.P.st.hp * .25) { if ((this.hb -= dt) <= 0) { this.hb = .7 + .9 * g.S.hp / (g.P.st.hp * .25); this.p('heart', { v: .7 }); } } else this.hb = 0;
  }
  sleep(v) { this.on = !v; if (this.ctx) v ? this.ctx.suspend().catch(() => 0) : this.ctx.resume().catch(() => 0); }
}
