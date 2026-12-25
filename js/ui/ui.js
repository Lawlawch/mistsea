// 介面總管：把 HUD、對話、面板、標題接到遊戲核心
import { clamp, esc, fmt } from '../core/util.js';
import { BD, ED } from '../data/enemies.js';
import { HINT } from '../data/story.js';
import { UNIQ } from '../data/items.js';
import { Autopilot, autoEquip, autoSpend } from '../game/autopilot.js';
import { buyPrice, dustOf } from '../game/items.js';
import { store } from '../game/state.js';
import { Input } from '../core/input.js';
import { Dialog } from './dialog.js';
import { Hud, mk } from './hud.js';
import { Panels } from './panels.js';
import './npcpanels.js';
import { Title } from './title.js';

const NOAU = { p() {}, music() {}, amb() {}, duck() {}, layer() {}, voice() {}, resume() {}, vol() {} };
const OPT0 = { q: 'auto', bgm: .7, sfx: .8, shake: 1, num: 1 };

export class UI {
  constructor({ root, eng, stage, au }) {
    this.root = root; this.eng = eng; this.stage = stage; this.au = au || NOAU; this.opt = { ...OPT0, ...(store.opt() || {}) }; this.live = false; this.auto = false; this.touch = false; this.extra = []; this.death = true; this.pq = []; this.hintT = 40; this.autoT = 0; this.yieldT = 0;
    this.hud = new Hud(this); this.hud.mount(root); this.dlg = new Dialog(this); this.dlg.mount(root); this.pan = new Panels(this); this.title = new Title(this); this.input = new Input(eng, this); this.input.bindTouch(this.hud.$('.joy'), [...this.hud.root.querySelectorAll('.tb')]);
  }
  attach(g) { this.g = g; g.on((n, ...a) => this.ev(n, ...a)); for (const k of ['q', 'bgm', 'sfx', 'shake', 'num']) this.applyOpt(k, true); this.ap = new Autopilot(g, { quest: 1, side: 1, react: .2 }); }
  get blocked() { return !this.live || !!this.pan.id || !!this.mod || !!this.dedE || this.dlg.active; }
  gesture() { this.au.resume(); }
  setTouch(v) { this.touch = v; this.root.classList.toggle('touch', v); if (this.pan?.id) this.pan.render(); }
  // ---------- 按鍵分派 ----------
  key(c, e) {
    if (this.mod) { if (c === 'Enter' || c === 'Space') this.mod(true); else if (c === 'Escape') this.mod(false); return c !== 'Tab'; } if (this.dedE) { if (['Enter', 'Space', 'KeyF', 'KeyE'].includes(c)) this.dedE.go(); return true; }
    if (this.title.on) return this.title.key(c, e); if (this.dlg.active) { if (c === 'KeyX' && this.dlg.on && !this.dlg.ch) { this.dlg.sk.click(); return true; } return this.dlg.key(c); } if (this.pan.id) return this.pan.key(c); if (!this.live) return false;
    const K = { KeyB: 'bag', KeyK: 'skill', KeyL: 'quest', KeyM: 'map', KeyN: 'codex', Escape: 'set', KeyP: 'set' }[c]; if (K) { if (!e?.repeat) this.open(K); return true; } if (c === 'KeyT') { if (!e?.repeat) this.toggleAuto(); return true; } return false;
  }
  open(p, o) { if (!this.live || this.g.scene || this.dedE || !this.g.P.alive) return; if (this.dlg.active) return; this.pan.open(p, o); }
  // ---------- 圖示延遲繪製 ----------
  paint(e) { const st = this.stage, set = (im, f, k) => { const u = k && st.cache.get(k); if (u) im.src = u; else this.pq.push([im, f]); }; for (const im of e.querySelectorAll('img[data-i]')) { const k = im.dataset.i, S = im.clientWidth > 90 ? 192 : 128; if (/^\d+$/.test(k)) { const it = this.pan.byId(k); if (it) set(im, () => st.item(it, S), st.keyOf(it, S)); } else set(im, () => st.item(k, S), st.keyOf(k, S)); } for (const im of e.querySelectorAll('img[data-mob]')) { const k = im.dataset.mob, D = ED[k] || BD[k], t = ED[k] ? 'enemy' : 'boss', S = im.clientWidth > 120 ? 256 : 160; set(im, () => st.mob(t, D.m, S), t + D.m + S); } for (const im of e.querySelectorAll('img[data-u]')) { const k = im.dataset.u, w = k.startsWith('wick_'), U = UNIQ[k], it = w ? { slot: 'wick', wick: k.slice(5), tier: 5, rar: 4, uniq: k } : { slot: U.slot, type: U.type, tier: Math.min(5, 1 + Math.floor(U.lv / 6)), rar: 4, uniq: k }; set(im, () => st.item(it), st.keyOf(it, 128)); } }
  _icons() { if (!this.pq.length) return; const t = performance.now(); while (this.pq.length && performance.now() - t < 7) { const [im, f] = this.pq.shift(); if (!im.isConnected) continue; try { im.src = f(); } catch (e) { console.warn('icon', e.message); } } }
  // ---------- 每幀 ----------
  poll(dt) { const g = this.g, o = this.input.poll(g.P); if (!this.auto || g.scene || this.blocked) return o; const act = o.mx || o.mz || o.atk || o.atkP || o.dodge || o.skill >= 0 || o.pot || o.ult || o.use; if (act) this.yieldT = 1.4; if (this.yieldT > 0) { this.yieldT -= dt; return o; } const q = this.ap.think(dt); if ((this.autoT -= dt) <= 0) { this.autoT = 3; const S = g.S; if (g.calm > 2 && autoEquip(g)) this.hud.badge(); if (S.sp > 0 || S.ap > 0) { autoSpend(S); g.P.refresh(false); this.hud.skills(); } if (S.bag.length >= S.bagMax - 4) this.tidy(); } return q; }
  tidy() { const S = this.g.S, L = S.bag.filter(i => i.rar <= 1 && !i.uniq && !i.set && !i.lock); if (!L.length) return; const d = L.reduce((a, i) => a + dustOf(i), 0); S.bag = S.bag.filter(i => !L.includes(i)); S.dust += d; this.toast(`代行途中拆了 ${L.length} 件凡品與良品，得到 ${fmt(d)} 燈灰`); }
  update(dt) { this._icons(); this.stage.update(dt); this.title.update(dt); if (!this.live) return; this.dlg.update(dt); if (!this.pan.id) this.hud.update(dt); this.au.voiceTick?.(dt); const D = this.g.eng.P.dim, t = this.pan.id ? 1 : 0; D.value += (t - D.value) * Math.min(1, dt * 14); if (D.value < .003) D.value = 0; if (!this.g.scene && !this.blocked && this.g.calm > 5 && !this.auto && (this.hintT -= dt) <= 0) this.hint(); }
  hint() { const g = this.g, S = g.S; this.hintT = 90; let k = null; if (S.bag.length > S.bagMax * .85) k = 'bag'; else if (S.sp >= 2) k = 'sp'; else if (g.zid === 'hub' && S.bag.length > 14 && S.gold < 200 && !S.seen.h_shop) { k = 'shop'; S.seen.h_shop = 1; } if (!k || S.flags.noying) return; this.hintT = 240; g.story.bark(HINT[k]); }
  // ---------- 遊戲事件 ----------
  ev(n, a, b) {
    if (!this.live) return; const h = this.hud, g = this.g; switch (n) {
      case 'zone': h.zone(); this.extra = []; break; case 'quest': case 'names': h.quest(); break; case 'item': h.loot(a); h.badge(); break; case 'gold': case 'dust': h.gain(n, a); break; case 'level': h.quest(); h.badge(); if (this.auto || !g.S.sp) break; if (a > 2 && !(this._lvT > g.t)) { this._lvT = g.t + 60; this.toast(`等級 ${a}　有 ${g.S.sp} 點技能點可以用`, 'orange'); } break;
      case 'autoattr': this.autoAttr(); break; case 'dead': this.dead(); break; case 'respawn': if (a > 0) this.toast(`霧裡掉了 ${fmt(a)} 燭幣`, 'warn'); break; case 'saved': this.onSaved?.(); break; case 'gauge': this.toast('長明已經蓄滿' + (this.touch ? '' : '，按 V 點亮'), 'orange', 2.4); break; case 'rest': h.quest(); if (g.S.shop) g.S.shop.t = -9999; break; case 'dodge': case 'cast': break; case 'stats': h.skills(); break;
    }
  }
  autoAttr() { const S = this.g.S, m = { sword: 'str', twin: 'dex', scythe: 'str', staff: 'int' }[S.gear.weapon?.type || 'sword']; while (S.ap > 0) { const n = S.lv * 3 - S.ap; S.attr[n % 5 < 3 ? m : 'vit']++; S.ap--; } }
  toggleAuto(v, quiet) { v = v ?? !this.auto; if (v === this.auto) return; this.auto = v; this.ap.reset(); this.yieldT = 0; if (v) this.toast('燈靈代行：螢來帶路。隨時可以自己動手，停手一下她就會接回去。', '', 3.6); else if (!quiet) this.toast('燈靈代行：關'); this.hud.slowT = 0; }
  dead() { const g = this.g, ab = g.def.abyssF; setTimeout(() => { if (this.dedE || !this.live) return; const e = (this.dedE = mk('ded', `<h2>燈火熄滅</h2><p></p><button class="btn pri">${ab ? '回到井口' : '再點一次'}</button>`)); e.querySelector('p').textContent = ab ? `停在第 ${ab} 層。拿到的東西都還在。` : g.S.flags.noying ? g.story.T('你躺了很久，才想起來自己要去哪裡。') : g.S.deaths <= 1 ? '「沒事，我記得路。上一座石燈籠在那邊。」' : '「欸，醒醒。燈還有一點點。」'; this.root.classList.add('isded'); e.go = () => { if (!this.dedE) return; this.dedE = null; e.remove(); this.root.classList.remove('isded'); this.input.reset(); g.eng.P.gray.value = 0; g.respawn(); }; e.querySelector('button').addEventListener('click', e.go); this.root.append(e); if (this.auto) setTimeout(() => this.dedE === e && e.go(), 2600); }, 1700); }
  // ---------- 劇情導演要的介面 ----------
  scene(on) { this.dlg.scene(on); if (on) { this.input.reset(); if (this.pan.id) this.pan.close(); } else this.root.classList.toggle('hid', !!this.pan.id); }
  say(o) { return this.dlg.say(o); } choice(q, L) { return this.dlg.choice(q, L); } menu({ id, name, text, opts }) { return this.dlg.choice(text, opts, { id, name }); }
  black(L, o) { return this.dlg.black(L, o); } burn(L) { return this.dlg.burn(L); } fade(k, t) { return this.dlg.fade(k, t); } fadeSet(k) { this.dlg.fadeSet(k); } memory(o) { return this.dlg.memory(o); } letter(t) { return this.dlg.letter(t); } credits(t, l) { return this.dlg.credits(t, l); } lamp(c, t) { this.dlg.lamp(c, t); }
  get quick() { return this.dlg.quick; }
  toast(t, c, h) { if (this.live || this.title.on) this.hud.toast(t, c, h); } tut(k) { this.hud.tut(k); } bark(b) { this.hud.bark(b); } zone(n, s) { this.hud.zoneTitle(n, s); } boss(n, t) { this.hud.zoneTitle(n, t); } deny(k, i) { this.hud.deny(k, i); } whisper(e, t) { this.hud.whisper(e, t); } alert(e) { this.hud.whisper(e, '！', 1); } newState() { this.hud.fog.v.clear(); this.hud.zone(); }
  confirm(t, ok = '好', no = '取消') { return new Promise(res => { const m = mk('modal', `<div class="pn"><p></p><div class="rw"><button class="btn">${esc(no)}</button><button class="btn pri">${esc(ok)}</button></div></div>`); m.querySelector('p').textContent = t; const done = v => { if (!this.mod) return; this.mod = null; m.remove(); this.au.p('ui', { v: .3 }); res(v); }; this.mod = done; const [a, b] = m.querySelectorAll('button'); a.addEventListener('click', () => done(false)); b.addEventListener('click', () => done(true)); this.root.append(m); b.focus({ preventScroll: true }); }); }
  // ---------- 設定 ----------
  applyOpt(k, init) { const O = this.opt, e = this.eng; if (k === 'q') { const q = O.q === 'auto' ? (this.autoQ = this.autoQ || (matchMedia('(pointer:coarse)').matches || innerWidth < 900 ? 'mid' : 'high')) : O.q; if (e.qName !== q) e.setQuality(q); } else if (k === 'bgm' || k === 'sfx') this.au.vol(k, O[k]); else if (k === 'shake') e.shakeK = O.shake; else if (k === 'num') this.g.F.T.off = !O.num; if (!init) store.opt(O); }
  /** 畫質自動：動態解析度到底了還是慢，就降一級 */
  adapt(ms) { const e = this.eng; e.adapt(ms); if (this.opt.q !== 'auto' || e.qName === 'low') return; if (e.scaleDyn < .66 && e._ms > 25) { if ((this._sl = (this._sl || 0) + 1) > 150) { this._sl = 0; this.autoQ = e.qName === 'high' ? 'mid' : 'low'; e.setQuality(this.autoQ); } } else this._sl = 0; }
  toTitle() { const H = this.hud; this.live = false; this.toggleAuto(false, true); this.dlg.close(); this.stage.clear(); this.root.classList.add('hid'); H.ztE.classList.remove('on'); H.tutE.style.opacity = H.tutT = 0; this.title.show(); }
}
