// 標題畫面與創角：背景是真正的燼港
import { clamp, esc, PI, TAU } from '../core/util.js';
import { HAIRS } from '../models/hero.js';
import { CH, MAIN } from '../data/story.js';
import { ZONES } from '../data/zones.js';
import { newState, pack, peek, store, unpack } from '../game/state.js';
import { cloud } from '../core/cloud.js';
import { ico } from './icons.js';
import { mk } from './hud.js';

const HN = ['墨黑', '栗褐', '灰白', '赤紅', '青藍', '蜜金'];
export class Title {
  constructor(ui) { this.ui = ui; this.on = false; this.t = 0; }
  // ---------- 標題 ----------
  show() {
    const ui = this.ui, g = ui.g, S = (this.S = store.load()); this.on = true; this.t = 0; ui.root.classList.add('hid'); const B = S ? unpack(pack(S)) : newState({}); B.flags.hub = 1; if (!S) B.lamps = []; B.zone = 'hub'; g.scene = 1; g.paused = false; g.start(B); g.load('hub', { at: { x: 1.2, z: 33.2, a: .35 } }); g.scene = 1; g.eng.P.gray.value = 0; g.eng.P.wipe.value = 0; g.W.ying.on = !B.flags.noying; g.P.pose = null; this.cam(true); ui.au.music(B.flags.day ? 'day' : 'title');
    this.el?.remove(); const e = (this.el = mk('ttl')); e.innerHTML = `<div class="logo"><h1>霧海殘燈</h1><p>往亮的地方走</p></div><div class="tm"></div>`; ui.root.append(e); this.menu();
  }
  menu() {
    const ui = this.ui, S = this.S, O = peek(store.raw().old), m = this.el.querySelector('.tm'); m.innerHTML = '';
    const say = S => { const s = MAIN[Math.min(S.main, MAIN.length - 1)], h = Math.floor(S.time / 3600), n = Math.floor(S.time % 3600 / 60); return `${S.name}　等級 ${S.lv}　${ZONES[S.zone]?.name || '霧海'}\n${CH[s.ch].n}「${CH[s.ch].t}」　${h ? h + ' 小時 ' : ''}${n} 分`; };
    const add = (t, f, c = '', to = m) => { const b = mk((c === 'lk' ? '' : 'btn ') + c, '', 'button'); b.textContent = t; b.addEventListener('click', () => { ui.au.p('ui', { v: .35 }); f(); }); to.append(b); return b; }, note = t => { const i = mk('', '', 'small'); i.textContent = t; m.append(i); return i; }, opts = () => { ui.g.paused = true; this.opts(); };
    if (S) { add('繼續旅程', () => this.go(), 'pri'); note(say(S)); const r = mk('r2'); m.append(r); add('重新開始', () => this.create(), '', r); add('設定', opts, '', r); } else { add('點亮燈火', () => this.create(), 'pri'); add('設定', opts); }
    if (O) add(`換回上一份紀錄：${O.name}　等級 ${O.lv}`, () => { store.swap(); this.show(); }, 'lk'); this.sv = note(''); this.saveNote(); (this.fb = m.querySelector('button')).focus({ preventScroll: true, focusVisible: false });
  }
  saveNote() { if (this.on && this.sv) this.sv.textContent = { wait: '正在找雲端的紀錄……', on: '進度會存在這台裝置與雲端', off: '進度會存在這台裝置' }[cloud.state]; }
  /** 雲端比本機晚到：在標題就重畫，正在創角就只記下來 */
  cloudNew() { if (this.ngE) this.S = store.load(); else if (this.on) this.show(); }
  opts() { // 標題上的簡易設定
    const ui = this.ui, m = mk('modal', ''), O = ui.opt; const sg = (k, L) => `<div class="sg">${L.map(([a, n]) => `<button data-k="${k}" data-v="${a}" class="${String(O[k]) === String(a) ? 'on' : ''}">${n}</button>`).join('')}</div>`; const draw = () => { m.innerHTML = `<div class="pn" style="max-width:520px;text-align:left"><div class="or"><b>畫質</b>${sg('q', [['auto', '自動'], ['low', '低'], ['mid', '中'], ['high', '高']])}</div><div class="or"><b>音樂</b><input type="range" min="0" max="1" step=".05" value="${O.bgm}" data-r="bgm" aria-label="音樂音量"></div><div class="or"><b>音效</b><input type="range" min="0" max="1" step=".05" value="${O.sfx}" data-r="sfx" aria-label="音效音量"></div><div class="rw"><button class="btn" data-f="1">全螢幕</button><button class="btn pri" data-x="1">好</button></div></div>`; }; draw(); m.addEventListener('input', e => { const k = e.target.dataset.r; if (k) { O[k] = +e.target.value; ui.applyOpt(k); } }); const done = () => { ui.mod = null; m.remove(); ui.g.paused = false; }; m.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.k) { O[b.dataset.k] = b.dataset.v; ui.applyOpt(b.dataset.k); draw(); } else if (b.dataset.x) done(); else if (b.dataset.f) ui.pan.x_full(); }); ui.mod = done; ui.root.append(m);
  }
  // ---------- 創角 ----------
  async create(keep) {
    const ui = this.ui; if (!keep && this.S && !(await ui.confirm(`重新開始，會再一次在霧岸醒來。\n現在的紀錄（${this.S.name}　等級 ${this.S.lv}）會先收好，之後可以在標題換回。${(o => (o ? `\n更早收著的那份（${o.name}　等級 ${o.lv}）就留不住了。` : ''))(peek(store.raw().old))}`, '重新開始'))) return; this.el.querySelector('.tm').style.display = 'none'; this.el.style.zIndex = 41; const N = (this.N = { name: '阿燼', sex: 'm', hair: 0, ...keep }); const e = (this.ngE = mk('ng', `<div class="dv" style="align-self:stretch;min-height:0"></div><div class="pn"><h2>還記得自己是誰嗎？</h2><label for="nm">名字</label><input id="nm" maxlength="6" autocomplete="off" spellcheck="false" enterkeyhint="done"><label>身形</label><div class="sg" data-k="sex"><button data-v="m">少年</button><button data-v="f">少女</button></div><label>髮色</label><div class="sw" role="group"></div><div class="rw" style="margin-top:22px"><button class="btn" data-b="back">返回</button><button class="btn pri" data-b="ok">醒來</button></div></div>`));
    const I = e.querySelector('input'); I.value = N.name; I.addEventListener('input', () => (N.name = I.value)); I.addEventListener('keydown', q => { if (q.key === 'Enter' && !q.isComposing) I.blur(); }); const sw = e.querySelector('.sw'); HAIRS.forEach((h, i) => { const b = mk('', '', 'button'); b.style.background = '#' + h.toString(16).padStart(6, '0'); b.title = HN[i] || ''; b.setAttribute('aria-label', '髮色 ' + (HN[i] || i + 1)); b.addEventListener('click', () => { N.hair = i; upd(); }); sw.append(b); }); const upd = () => { e.querySelectorAll('[data-k=sex] button').forEach(b => b.classList.toggle('on', b.dataset.v === N.sex)); [...sw.children].forEach((b, i) => b.classList.toggle('on', i === N.hair)); this.doll(); ui.au.p('ui', { v: .2 }); }; for (const b of e.querySelectorAll('[data-k=sex] button')) b.addEventListener('click', () => { N.sex = b.dataset.v; upd(); });
    const v = e.querySelector('.dv'); this.yaw = -.35; v.style.touchAction = 'none'; v.addEventListener('pointerdown', q => { let x = q.clientX; v.setPointerCapture(q.pointerId); v.onpointermove = p => { this.yaw += (p.clientX - x) * .012; x = p.clientX; const d = ui.stage.views.get('doll'); if (d) d.yaw = this.yaw; }; v.onpointerup = v.onpointercancel = () => (v.onpointermove = null); });
    e.querySelector('[data-b=back]').addEventListener('click', () => this.back()); e.querySelector('[data-b=ok]').addEventListener('click', () => this.begin()); ui.root.append(e); this.el.querySelector('.logo').style.visibility = 'hidden'; upd();
  }
  doll() { const N = this.N, g = this.ui.g, o = g.S, t = newState({ ...N, name: 'x' }); g.S = t; const L = Object.getPrototypeOf(g.P).look.call({ S: t }); g.S = o; const v = this.ngE.querySelector('.dv'); this.ui.stage.show('doll', { key: 'doll', look: L, rect: () => { const r = v.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }, yaw: this.yaw, y: .88, h: 2.15, fb: 0, slide: 0 }); }
  back() { if (!this.ngE) return; this.ngE.remove(); this.ngE = null; this.ui.stage.hide('doll', true); this.el.querySelector('.tm').style.display = ''; this.el.querySelector('.logo').style.visibility = ''; this.el.style.zIndex = ''; this.fb?.focus({ preventScroll: true }); }
  begin() { const N = this.N, name = [...(N.name || '').trim()].slice(0, 6).join('') || '阿燼'; this.leave(() => { const S = newState({ name, sex: N.sex, hair: N.hair }); store.begin(); this.enter(S, true); }); }
  go() { this.leave(() => this.enter(this.S, false)); }
  leave(f) { if (this.busy) return; this.busy = true; const ui = this.ui; ui.au.p('lantern', { v: .5 }); this.el.classList.add('out'); if (this.ngE) { this.ngE.style.transition = 'opacity .5s'; this.ngE.style.opacity = 0; } ui.stage.hide('doll'); ui.dlg.fade(1, .8).then(() => { ui.stage.clear(); this.ngE?.remove(); this.ngE = null; this.el.remove(); this.on = false; this.busy = false; f(); }); }
  /** 真正進入遊戲 */
  enter(S, fresh) {
    const ui = this.ui, g = ui.g; g.scene = 0; g.eng.cine = null; g.story._w = []; g.story.bq = []; g.story.busy = false; g.story.camT = null; g.grayT = undefined; g.lampT = 1; g.lampK = 1; g.W.ying.at = null; ui.hud.fog.v.clear(); g.start(S); g.W.ying.on = !S.flags.noying; ui.live = true; ui.root.classList.remove('hid'); const z = ZONES[S.zone] ? S.zone : 'hub'; g.load(z, S.at && S.at.zone === z ? { at: { x: S.at.x, z: S.at.z, a: 0 } } : {}); ui.hud.skills(); ui.hud.quest(); g.eng.snap();
    if (fresh) g.story.intro(); else { ui.dlg.fade(0, 1.1); g.story.zoneTitle(); } ui.onEnter?.(S);
  }
  // ---------- 鏡頭 ----------
  cam(snap) { const g = this.ui.g, P = g.P, E = g.eng, t = this.t, w = E.w < E.h; const c = this.ngE; E.cine = { dist: c ? 15 : w ? 27 : 24, pitch: c ? .16 : .3 + Math.sin(t * .11) * .03, yaw: (c ? -.18 : .42) + Math.sin(t * .07) * (c ? .05 : .12) }; P.visible = !c; g.W.ying.on = !c && !g.S.flags.noying; E.lookT.set(P.x + (c ? -2 : w ? -.6 : -1.6), P.y + (c ? 2 : w ? .2 : 2.6), P.z - (c ? 6 : w ? .5 : 6.2)); if (snap) E.snap(); }
  update(dt) { if (!this.on) return; this.t += dt; this.cam(false); }
  key(c, e) { if (this.ngE) { if (c === 'Escape') this.back(); return c === 'Escape'; } const B = [...this.el.querySelectorAll('.tm button')], i = B.indexOf(document.activeElement); if (c === 'ArrowDown' || c === 'KeyS') { B[(i + 1) % B.length].focus(); return true; } if (c === 'ArrowUp' || c === 'KeyW') { B[(i - 1 + B.length) % B.length].focus(); return true; } if ((c === 'Enter' || c === 'KeyF' || c === 'Space') && i < 0) { B[0].click(); return true; } return false; }
}
