// 輸入：鍵盤、滑鼠、觸控與手把，整理成每幀一份的輸入物件
import { clamp } from './util.js';
const MV = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
const NONE = () => ({ mx: 0, mz: 0, aim: null, atk: false, atkP: false, dodge: false, skill: -1, pot: null, ult: false, use: false });
export class Input {
  constructor(eng, ui) {
    this.eng = eng; this.ui = ui; this.k = new Set(); this.q = {}; this.m = { x: innerWidth / 2, y: innerHeight / 2, down: false }; this.j = { x: 0, y: 0, id: null }; this.tAtk = false; this.mode = 'mouse'; this.pad = {};
    const cv = eng.r.domElement; addEventListener('keydown', e => this._kd(e)); addEventListener('keyup', e => this.k.delete(e.code)); addEventListener('blur', () => this.reset()); addEventListener('pagehide', () => this.reset());
    cv.addEventListener('pointerdown', e => { ui.gesture(); if (e.pointerType === 'touch') { this.setTouch(true); return; } this._mm(e); this.mode = 'mouse'; cv.focus?.({ preventScroll: true }); if (e.button === 0) { this.m.down = true; this.q.atkP = true; } else if (e.button === 2) this.q.skill = 0; e.preventDefault(); });
    addEventListener('pointermove', e => { if (e.pointerType !== 'touch') { if (Math.abs(e.movementX) + Math.abs(e.movementY) > 1) { this.mode = 'mouse'; if (this.touch && matchMedia('(any-pointer:fine)').matches) this.setTouch(false); } this._mm(e); } });
    addEventListener('pointerup', e => { if (e.pointerType !== 'touch') this.m.down = false; }); addEventListener('pointercancel', () => (this.m.down = false)); addEventListener('contextmenu', e => { if (!/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) e.preventDefault(); });
    cv.addEventListener('wheel', e => { if (!ui.blocked) eng.zoom = clamp((eng.zoom || 1) * Math.exp(e.deltaY * .0008), .78, 1.3); }, { passive: true });
    addEventListener('pointerdown', e => { ui.gesture(); if (e.pointerType === 'touch') this.setTouch(true); }, true); if (matchMedia('(pointer:coarse)').matches && !matchMedia('(any-pointer:fine)').matches) this.setTouch(true);
  }
  reset() { this.k.clear(); this.m.down = false; this.tAtk = false; this.q = {}; this.j.x = this.j.y = 0; this.j.id = null; this.ui.hud?.joy(null); }
  setTouch(v) { if (this.touch === v) return; this.touch = v; this.ui.setTouch(v); if (v) this.mode = 'touch'; }
  _mm(e) { this.m.x = e.clientX; this.m.y = e.clientY; }
  _kd(e) {
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName) && e.target.type !== 'range') return; if (e.metaKey || e.ctrlKey || e.altKey) return; this.ui.gesture(); const c = e.code; if (MV[c] || c === 'Space' || c === 'Tab') e.preventDefault(); if (this.ui.key(c, e)) { e.preventDefault(); return; } if (this.ui.blocked) return;
    this.k.add(c); if (e.repeat) return; if (this.touch && MV[c]) this.setTouch(false); const n = /^(?:Digit|Numpad)([1-4])$/.exec(c); if (n) this.q.skill = n[1] - 1; else if (c === 'Space' || c === 'ShiftLeft' || c === 'ShiftRight') this.q.dodge = true; else if (c === 'KeyQ') this.q.pot = 'hp'; else if (c === 'KeyR') this.q.pot = 'oil'; else if (c === 'KeyV') this.q.ult = true; else if (c === 'KeyF' || c === 'KeyE' || c === 'Enter') this.q.use = true; else if (c === 'KeyJ') { this.mode = 'key'; this.q.atkP = true; }
  }
  // ---------- 觸控元件 ----------
  bindTouch(joy, btns) {
    const J = this.j, R = 48; const mv = e => { let x = e.clientX - J.cx, y = e.clientY - J.cy; const l = Math.hypot(x, y); if (l > R) { if (l > R * 1.7) { J.cx += x * (1 - R * 1.7 / l); J.cy += y * (1 - R * 1.7 / l); } x *= R / l; y *= R / l; } J.x = x / R; J.y = y / R; this.ui.hud.joy(J.cx, J.cy, x, y); };
    joy.addEventListener('pointerdown', e => { if (J.id != null) return; e.preventDefault(); J.id = e.pointerId; J.cx = e.clientX; J.cy = e.clientY; J.x = J.y = 0; try { joy.setPointerCapture(e.pointerId); } catch { /* */ } this.mode = 'touch'; this.ui.hud.joy(J.cx, J.cy, 0, 0); }); joy.addEventListener('pointermove', e => { if (e.pointerId === J.id) mv(e); }); const up = e => { if (e.pointerId !== J.id) return; J.id = null; J.x = J.y = 0; this.ui.hud.joy(null); }; joy.addEventListener('pointerup', up); joy.addEventListener('pointercancel', up); joy.addEventListener('lostpointercapture', up);
    for (const b of btns) { const k = b.dataset.b; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.mode = 'touch'; this.ui.gesture(); b.classList.add('pr'); if (k === 'atk') { this.tAtk = true; this.q.atkP = true; try { b.setPointerCapture(e.pointerId); } catch { /* */ } } else this.press(k); }); const off = () => { b.classList.remove('pr'); if (k === 'atk') this.tAtk = false; }; b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off); }
  }
  press(k) { if (k === 'dodge') this.q.dodge = true; else if (k === 'ult') this.q.ult = true; else if (k === 'hp' || k === 'oil') this.q.pot = k; else if (k === 'use') this.q.use = true; else if (/^s\d$/.test(k)) this.q.skill = +k[1]; }
  _pad(o) {
    const p = navigator.getGamepads?.().find?.(g => g?.connected && g.mapping === 'standard'); if (!p) return; const B = p.buttons, L = this.pad, hit = i => { const v = B[i]?.pressed, r = v && !L[i]; L[i] = v; return r; }, ax = v => (Math.abs(v) < .18 ? 0 : v); const x = ax(p.axes[0]), y = ax(p.axes[1]); if (x || y) { o.mx = x; o.mz = y; this.mode = 'pad'; }
    if (hit(9)) this.ui.key('KeyP'); if (hit(8)) this.ui.key('KeyB'); const a = hit(0), b = hit(1); if (this.ui.blocked) { if (a) this.ui.key('Enter'); if (b) this.ui.key('Escape'); hit(12) && this.ui.key('ArrowUp'); hit(13) && this.ui.key('ArrowDown'); return; } if (a) o.dodge = true; if (b) o.use = true; if (B[2]?.pressed) { o.atk = true; this.mode = 'pad'; } if (hit(3)) o.ult = true; [4, 5, 6, 7].forEach((k, i) => { if (hit(k)) { o.skill = i; this.mode = 'pad'; } }); if (hit(14)) o.pot = 'hp'; if (hit(15)) o.pot = 'oil';
  }
  /** 每幀取一次 */
  poll(P) {
    const o = NONE(); this._pad(o); if (this.ui.blocked) { this.q = {}; this.m.down = false; return NONE(); } for (const c of this.k) { const v = MV[c]; if (v) { o.mx += v[0]; o.mz += v[1]; } } if (this.j.id != null) { const l = Math.hypot(this.j.x, this.j.y); if (l > .16) { o.mx = this.j.x / l * Math.min(1, l * 1.25); o.mz = this.j.y / l * Math.min(1, l * 1.25); } } const y = this.eng.camBase.yaw || 0; if (y && (o.mx || o.mz)) { const c = Math.cos(y), s = Math.sin(y), a = o.mx * c + o.mz * s; o.mz = -o.mx * s + o.mz * c; o.mx = a; }
    if (this.m.down || this.k.has('KeyJ') || this.tAtk) o.atk = true; Object.assign(o, this.q); this.q = {}; if (this.mode === 'mouse' && P) o.aim = this.eng.pick(this.m.x, this.m.y, P.y + .5); return o;
  }
}
