// 對話與過場：立繪對話框、選項、黑場敘述、燒名字、殘片、信件、結局字幕
import { clamp, rnd } from '../core/util.js';
import { NPC_MODELS } from '../models/npcs.js';
import { ico, skillIcon } from './icons.js';
import { mk } from './hud.js';

const LZ = '▇', wait = t => new Promise(r => setTimeout(r, t * 1000));
/** 逐字拆成 span；被忘記的名字會變成一團霧 */
export function spans(e, text) { e.textContent = ''; const L = []; for (const c of text) { if (c === '\n') { e.append(document.createElement('br')); continue; } const s = document.createElement('span'); s.textContent = c; if (c === LZ) s.className = 'lz'; e.append(s); L.push(s); } return L; }

export class Dialog {
  constructor(ui) {
    this.ui = ui; const e = (this.el = mk('dlg pn', `<div class="nm"></div><button class="btn sm sk">略過${ico('skip')}</button><div class="tx"></div><div class="chs"></div><div class="nx"></div>`)); this.nm = e.querySelector('.nm'); this.tx = e.querySelector('.tx'); this.chs = e.querySelector('.chs'); this.sk = e.querySelector('.sk');
    this.blk = mk('blk'); this.nar = mk('nar'); this.emb = mk('emb', '', 'canvas'); this.quick = false; this.cur = null; this.ch = null; this.fk = 0; e.addEventListener('click', () => this.tap()); this.nar.addEventListener('click', () => this.skipW?.()); this.sk.addEventListener('click', ev => { ev.stopPropagation(); this.quick = true; this.finish(); }); this.modal = null; this.lit = '';
  }
  mount(root) { root.append(this.el, this.blk, this.nar, this.emb); }
  get active() { return !!(this.on || this.cur || this.ch || this.modal || this.nar.classList.contains('on')); }
  scene(on) { this.on = on; this.quick = false; this.ui.root.classList.toggle('hid', on || !!this.ui.pan.id); if (!on) { this.close(); this.ui.stage.hide('L'); this.ui.stage.hide('R'); this.lid = null; } }
  // ---------- 立繪 ----------
  _rect(side) {
    const w = this.ui.g.eng.w, h = this.ui.g.eng.h, b = this.el.getBoundingClientRect(), low = h < 481, nar = w < 761 && !low; const H = nar ? Math.min(w * .82, h * .42) : Math.min(h - b.height - (low ? 6 : 40), low ? 280 : h * .56), W = H * .86, y = b.top + (low ? 12 : 22) - H, bx = Math.max(nar ? -14 : 6, b.left - (nar ? 6 : W * .16)); return { x: side === 'L' ? bx : w - bx - W, y, w: W, h: H };
  }
  bust(id, mood) {
    const st = this.ui.stage, g = this.ui.g; if (id === 'me') { st.show('R', { key: 'hero', look: { ...g.P.look(), weapon: null, lamp: false }, rect: () => this._rect('R'), yaw: -.42, side: -1, dim: 0, state: 'idle' }); const L = st.views.get('L'); if (L) L.dim = 1; return; }
    if (id && NPC_MODELS[id]) { const lost = g.story.lost(id), gh = !!g.W.npc(id)?.side || (g.W.npc(id) && g.W.npc(id).alpha < .9 && id !== 'ying'); st.show('L', { key: 'npc:' + id, rect: () => this._rect('L'), yaw: .42, side: 1, dim: 0, state: mood || 'talk', veil: lost ? 1 : 0, ghost: gh ? 1 : 0 }); this.lid = id; const R = st.views.get('R'); if (R) R.dim = 1; return; }
    const L = st.views.get('L'), R = st.views.get('R'); if (id) { st.hide('L'); if (R) R.dim = 1; } else { if (L) L.dim = .6; if (R) R.dim = .6; }
  }
  // ---------- 對話 ----------
  say(o) { if (this.quick) return Promise.resolve(); return new Promise(res => { clearTimeout(this.ct); this.open(o); this.cur = { res, L: spans(this.tx, o.text), n: 0, t: 0, id: o.id }; this.vt = 0; }); }
  open(o) { const e = this.el; e.classList.add('on'); e.classList.remove('end'); e.classList.toggle('me', o.id === 'me'); this.nm.textContent = o.name || ''; this.nm.classList.toggle('ls', (o.name || '').includes(LZ)); this.chs.innerHTML = ''; this.sk.style.display = this.on ? '' : 'none'; this.bust(o.id, o.mood); }
  close() { this.el.classList.remove('on'); this.cur = null; this.ch = null; }
  finish() { const c = this.cur; if (!c) return; for (; c.n < c.L.length; c.n++) c.L[c.n].classList.add('v'); this.cur = null; c.res(); clearTimeout(this.ct); this.ct = setTimeout(() => { if (!this.cur && !this.ch) { this.close(); } }, 90); }
  tap() { const c = this.cur; if (!c) return; if (c.n < c.L.length) { for (; c.n < c.L.length; c.n++) c.L[c.n].classList.add('v'); this.el.classList.add('end'); c.wt = 0; } else { this.ui.au.p('ui', { v: .2 }); this.finish(); } }
  choice(q, opts, o = {}) {
    this.quick = false; return new Promise(res => { clearTimeout(this.ct); this.open({ id: '', name: '', ...o }); for (const s of spans(this.tx, q || '')) s.classList.add('v'); this.tx.style.minHeight = q ? '' : '0'; this.sk.style.display = 'none'; const L = opts.map((t, i) => { const [a, b] = String(t).split('　'); const c = mk('ch', '<b></b><small></small>', 'button'); c.children[0].textContent = a; c.children[1].textContent = b || ''; c.addEventListener('click', ev => { ev.stopPropagation(); this.pick(i); }); c.addEventListener('pointerenter', () => this.focus(i)); return c; }); this.chs.append(...L); this.ch = { res, L, i: 0, t: performance.now() }; this.focus(0); this.tx.style.minHeight = ''; });
  }
  focus(i) { const c = this.ch; if (!c) return; c.i = (i + c.L.length) % c.L.length; c.L.forEach((e, k) => e.classList.toggle('f', k === c.i && !this.ui.touch)); }
  pick(i) { const c = this.ch; if (!c || performance.now() - c.t < 180) return; this.ch = null; this.ui.au.p('ui', { v: .3 }); this.chs.innerHTML = ''; c.res(i); clearTimeout(this.ct); this.ct = setTimeout(() => { if (!this.cur && !this.ch) this.close(); }, 90); }
  key(c) {
    if (this.modal) { if (['Space', 'Enter', 'KeyF', 'KeyE', 'Escape'].includes(c)) this.modal(); return true; } if (this.nar.classList.contains('on')) { if (['Space', 'Enter', 'KeyF', 'KeyE'].includes(c)) this.skipW?.(); return true; }
    if (this.ch) { const n = /^(?:Digit|Numpad)(\d)$/.exec(c); if (n && +n[1] >= 1 && +n[1] <= this.ch.L.length) this.pick(n[1] - 1); else if (c === 'ArrowDown' || c === 'KeyS' || c === 'ArrowRight' || c === 'KeyD') this.focus(this.ch.i + 1); else if (c === 'ArrowUp' || c === 'KeyW' || c === 'ArrowLeft' || c === 'KeyA') this.focus(this.ch.i - 1); else if (['Space', 'Enter', 'KeyF', 'KeyE'].includes(c)) this.pick(this.ch.i); return true; }
    if (this.cur) { if (['Space', 'Enter', 'KeyF', 'KeyE'].includes(c)) this.tap(); return true; } return !!this.on;
  }
  update(dt) {
    const c = this.cur; if (c) { if (c.n < c.L.length) { c.t += dt; const sp = .034; while (c.t > 0 && c.n < c.L.length) { const s = c.L[c.n++]; s.classList.add('v'); const q = s.textContent; c.t -= /[。！？…—]/.test(q) ? sp * 5 : /[，、；：]/.test(q) ? sp * 3 : sp; if (c.n % 3 === 1 && !/[。，……]/.test(q)) this.ui.au.voice?.(c.id); } if (c.n >= c.L.length) { this.el.classList.add('end'); c.wt = 0; } } else { c.wt = (c.wt || 0) + dt; if (this.ui.auto && c.wt > 1.1 + c.L.length * .07) this.finish(); } } this._embers(dt);
  }
  // ---------- 黑場 ----------
  fadeSet(k) { this.fk = k; this.ui.g.eng.P.wipeC.value.setHex(0x0b111b); this.ui.g.eng.P.wipe.value = k; }
  fade(k, t = .6) { if (this.quick) t = Math.min(t, .25); const a = this.fk, t0 = performance.now(); this.ui.g.eng.P.wipeC.value.setHex(0x0b111b); if (this.cur == null && k > a) this.close(); if (k > a) { this.ui.stage.hide('L'); this.ui.stage.hide('R'); } return new Promise(res => { const f = () => { const u = clamp((performance.now() - t0) / 1000 / Math.max(t, .01)); this.fk = a + (k - a) * u; this.ui.g.eng.P.wipe.value = this.fk; if (u < 1) requestAnimationFrame(f); else res(); }; f(); }); }
  _pause(t) { return new Promise(r => { const h = setTimeout(() => { this.skipW = null; r(); }, t * 1000); this.skipW = () => { clearTimeout(h); this.skipW = null; r(); }; }); }
  _line(l) { const p = mk('', '', 'p'); if (Array.isArray(l)) { const [a, n, b] = l; p.append(a); const s = mk('bn', '', 'span'); for (const c of n) { const i = document.createElement('i'); i.textContent = c === ' ' ? '\u00a0' : c; s.append(i); } p.append(s, b || ''); p.bn = s; } else for (const s of spans(p, l)) s.style.opacity = 1; return p; }
  async black(L, { hold = 1.8 } = {}) {
    if (this.quick) return; this.close(); const N = this.nar; N.innerHTML = ''; N.classList.add('on'); this.blk.style.transition = 'opacity .8s'; this.blk.style.opacity = .82; for (const l of L) { const p = this._line(l), n = p.textContent.length; N.append(p); void p.offsetWidth; p.classList.add('v'); await this._pause(Math.max(hold, 1 + n * .115)); p.classList.add('o'); await wait(.55); p.remove(); } N.classList.remove('on'); this.blk.style.opacity = 0; await wait(.3);
  }
  /** 點燈代價：把一個名字燒掉 */
  async burn(L) {
    if (this.quick) return; this.close(); const N = this.nar, au = this.ui.au; N.innerHTML = ''; N.classList.add('on'); this.blk.style.transition = 'opacity 1s'; this.blk.style.opacity = .9; for (const l of L) { const p = this._line(l); N.append(p); void p.offsetWidth; p.classList.add('v'); await this._pause(1.3 + p.textContent.length * .09); if (p.bn) { au.p('ignite', { v: .35 }); const I = [...p.bn.children]; for (const i of I) { const r = i.getBoundingClientRect(); this.spark(r.left + r.width / 2, r.top + r.height / 2, r.width); i.style.animationDelay = '0s'; i.className = 'bb'; await wait(.28); } await this._pause(1.5); } } await this._pause(1.6); for (const p of N.children) p.classList.add('o'); await wait(.9); N.innerHTML = ''; N.classList.remove('on'); this.blk.style.opacity = 0; await wait(.4);
  }
  spark(x, y, w) { this.ps = this.ps || []; for (let i = 0; i < 26; i++) this.ps.push({ x: x + rnd.range(-w, w) * .5, y: y + rnd.range(-10, 14), vx: rnd.range(-16, 16), vy: rnd.range(-70, -18), t: rnd.range(-.25, 0), l: rnd.range(1, 2.6), s: rnd.range(1, 2.8), k: rnd.range(0, 6) }); }
  _embers(dt) { const c = this.emb, L = this.ps; if (!L?.length) { if (c._on) { c._on = 0; c.width = 1; } return; } const d = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight; if (!c._on || c.width !== Math.round(W * d)) { c._on = 1; c.width = W * d; c.height = H * d; } const x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, H); x.globalCompositeOperation = 'lighter'; for (const p of L) { p.t += dt; if (p.t < 0) continue; const u = p.t / p.l; p.x += (p.vx + Math.sin(p.t * 5 + p.k) * 22) * dt; p.y += p.vy * dt; p.vy -= 14 * dt; const a = (1 - u) * (.7 + .3 * Math.sin(p.t * 24 + p.k)); x.fillStyle = `rgba(255,${Math.round(190 - 130 * u)},${Math.round(90 - 80 * u)},${a.toFixed(2)})`; x.beginPath(); x.arc(p.x, p.y, p.s * (1 - u * .5), 0, 7); x.fill(); x.fillStyle = `rgba(255,120,40,${(a * .16).toFixed(3)})`; x.beginPath(); x.arc(p.x, p.y, p.s * 5, 0, 7); x.fill(); } this.ps = L.filter(p => p.t < p.l); }
  // ---------- 殘片、信件、結局 ----------
  _modal(e, sel, min = .5) { this.close(); this.ui.root.append(e); return new Promise(res => { const t0 = performance.now(), q = e.querySelector('.in'), more = () => q && q.scrollTop + q.clientHeight < q.scrollHeight - 10; const see = () => e.classList.toggle('more', !!more()); q?.addEventListener('scroll', see); see(); const done = all => { if (performance.now() - t0 < min * 1000) return; if (all !== true && more()) { q.scrollBy({ top: q.clientHeight * .78, behavior: 'smooth' }); return; } this.modal = null; e.style.transition = 'opacity .3s'; e.style.opacity = 0; setTimeout(() => e.remove(), 320); res(); }; this.modal = done; (sel ? e.querySelector(sel) : e).addEventListener('click', done); if (this.ui.auto) setTimeout(() => this.modal === done && done(true), 6000 + e.textContent.length * 60); }); }
  memory({ t, text, i, n }) { if (this.quick) return Promise.resolve(); const e = mk('mem', `<div class="in"><img alt="" src="${this.ui.stage.item('shard', 192)}"><h3></h3><p></p><small></small></div>`); e.querySelector('h3').textContent = t; e.querySelector('p').textContent = text; e.querySelector('small').textContent = `記憶殘片　${n}／15　　${this.ui.touch ? '點一下' : '按空白鍵'}繼續`; return this._modal(e, null, .8); }
  letter(text) { if (this.quick) return Promise.resolve(); const e = mk('mem let', `<div class="in"><p></p><small></small></div><i class="mr">往下還有</i>`); e.querySelector('p').textContent = text; e.querySelector('small').textContent = `${this.ui.touch ? '點一下' : '按空白鍵'}把信摺好`; return this._modal(e, null, 1.2); }
  credits(title, line) { const e = mk('crd', `<h2></h2><p></p><hr class="pearl" style="width:220px"><small></small>`), S = this.ui.g.S, h = Math.floor(S.time / 3600), m = Math.floor(S.time % 3600 / 60); e.children[0].textContent = title; e.children[1].textContent = line; e.children[3].innerHTML = `霧海殘燈<br><span class="nb">走了 ${h ? h + ' 小時 ' : ''}${m} 分鐘，</span><span class="nb">送走 ${S.kills} 個忘形，</span><span class="nb">倒下 ${S.deaths} 次</span><br>找回 ${S.frags.length}／15 枚記憶殘片<br><br>${this.ui.touch ? '點一下' : '按空白鍵'}繼續`; this.quick = false; this.ui.root.querySelector('.zt')?.classList.remove('on'); this.blk.style.opacity = title === '長明' ? .9 : .42; return this._modal(e, null, 2.5).then(() => { this.blk.style.opacity = 0; }); }
  lamp(ch, text) { const [a, b] = text.split('：'), e = mk('lmp pn', `<div class="b">${skillIcon('l' + ch, 'lamp')}</div><div><small>燈靈羈絆</small><b></b><span></span></div>`); e.querySelector('b').textContent = a; e.querySelector('span').textContent = b || ''; this.ui.root.append(e); setTimeout(() => (e.style.opacity = 0), 7000); setTimeout(() => e.remove(), 7600); }
}
