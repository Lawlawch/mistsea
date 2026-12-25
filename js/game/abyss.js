// 霧淵：無盡地城。每一層由兩個地方拼成（拼錯了），送走大部分忘形，井就會開
import { angDiff, angTo, clamp, dist, hashStr, noise2, PI, RNG, rnd, TAU } from '../core/util.js';
import { BD } from '../data/enemies.js';
import { ZONES } from '../data/zones.js';
import { dmgOf } from './ai.js';

const TH = ['marsh', 'maple', 'frost', 'desert', 'tower'];
/** 各地的忘形：[種類, 權重, 佔用額度] */
const MOB = { marsh: [['slime', 3, .8], ['shroom', 2.4, 1.1], ['moth', 2, 1]], maple: [['wolf', 3, 1], ['puppet', 2.4, 1.1], ['shaman', 1, 1.5]], frost: [['beetle', 2.6, 1.1], ['ape', 1.4, 2], ['bellghost', 1.8, 1.3]], desert: [['scorp', 2.8, 1], ['golem', 1.2, 2.2], ['shade', 2, 1.3]], tower: [['warden', 1.6, 2], ['choir', 1.2, 1.5], ['echo', 2, 1.6]] };
/** 被錯放到別處的地標 */
const LAND = { marsh: [['mushA', 1.5], ['log', 1.1], ['mushA', 1.2]], maple: [['gate', 1], ['deer', 1], ['ribbon', 1.1]], frost: [['bell', 1], ['torch', 1], ['bell', 1.15]], desert: [['armil', .9], ['meteor', 1], ['arch', .9]], tower: [['wpillar', 1], ['kneel', 1.1], ['chainp', 1]], hub: [['houseS', 1], ['stall', 1], ['net', 1], ['boat', 1], ['lamp', 1]] };
const NM = { marsh: '濕原', maple: '楓林', frost: '山道', desert: '荒原', tower: '塔裡' }, BIT = { marsh: ['棧道', '蕈圈', '渡口'], maple: ['祭亭', '戲臺', '落葉門'], frost: ['鐘亭', '石牆', '山門'], desert: ['觀星階', '商隊道', '渾天臺'], tower: ['中庭', '長階', '名牆'], hub: ['客棧', '碼頭', '巷子', '水井', '晒網場'] };
/** 霧象：每層的變化 */
export const MODS = {
  star: { n: '星墜', d: '不時有星星掉下來' }, ember: { n: '餘燼', d: '忘形散掉之後會再炸一次' }, fog: { n: '濃霧', d: '燈照不遠，但比較容易找到好東西', luck: .7, lamp: .58 }, thick: { n: '重影', d: '忘形更耐打，經驗也更多', hp: 1.45, xp: 1.45 },
  swift: { n: '急潮', d: '忘形的腳步變快了', spd: 1.22 }, elite: { n: '記得很深', d: '每一群都有精英' }, oil: { n: '滿油', d: '燈油回復加倍', oil: 2 }, gold: { n: '燭淚', d: '燭幣加倍', gold: 2 },
};
const WELL = { x: -21.5, z: 22.3 };
/** 井壁上的字：每十層一段 */
const CARVE = { 10: ['井壁上有刻字，很淺。', '「別往下了。下面沒有人。」', '「不過看得到這行字的人，大概也不會聽。我就沒有聽。」'], 20: ['井壁上有刻字，比上面那段深一點。', '「這層有一張桌子，擺了兩副碗筷。」', '「我坐了一下。湯是熱的。不知道是誰煮的。」'], 30: ['井壁上有刻字。', '「這裡的霧不咬人，它只是想找人說話。我陪它說了三天。」', '「出去以後，想不起來自己以前怕什麼。」'], 40: ['井壁上有刻字，一筆一筆刻得很慢。', '「最底下有一盞燈，沒有點過。我帶了火，坐在旁邊想了很久。」', '「後來我沒有點。這大概是我做過最好的決定。」', '（這字跡，跟{你}的一模一樣。）'] };
const BARK = { 1: '好多地方拼在一起。拼錯了，也沒有人發現。', 6: '這棟房子我看過。……不對，是{你}看過，然後跟我講的。', 11: '越往下，聲音越清楚。他們在叫名字，一個一個叫。', 16: '欸。如果我說我們上去吧，{你}會聽嗎？……問問而已。', 26: '這裡連我都沒來過。也許來過。' };
const mixH = (a, b, t) => { let o = 0; for (const s of [16, 8, 0]) { const p = (a >> s) & 255, q = (b >> s) & 255; o |= Math.round(p + (q - p) * t) << s; } return o; };

export class Abyss {
  constructor(g, ui) { this.g = g; this.ui = ui; this.f = 0; this.open = 0; this.mods = []; g.on((n, a, b) => this.ev(n, a, b)); }
  lvOf(f) { return Math.min(60, 5 + f); }
  /** 可以選的起點：走到過的，或明顯低於自己等級的 */
  starts() { const S = this.g.S, m = Math.max(1, Math.floor((S.abyss.best || 0) / 5) * 5 + 1, Math.floor((S.lv - 10) / 5) * 5 + 1), L = []; for (let i = 1; i <= m; i += 5) L.push(i); return L; }
  get mod() { return this.mods.map(k => MODS[k]); }
  // ============================================================ 產生樓層
  gen(f) {
    const S = this.g.S, id = `ab${f}_${Math.floor(Math.random() * 1e9).toString(36)}`, R = new RNG(hashStr(id)), boss = f % 5 === 0, lv = this.lvOf(f), A = f <= 25 ? TH[Math.floor((f - 1) / 5)] : R.pick(TH), B = R.pick([...TH, 'hub', 'hub', 'hub'].filter(k => k !== A)), a = ZONES[A], b = ZONES[B];
    // ---- 變化 ----
    const M = (this.mods = []); { const n = boss ? (f > 25 ? 1 : 0) : f < 3 ? 0 : f < 26 ? 1 : f < 41 ? 2 : 3; if (f % 5 === 3) M.push('elite'); const pool = Object.keys(MODS).filter(k => k !== 'elite' && !(boss && (k === 'ember' || k === 'gold' || k === 'star'))); while (M.length < n) { const k = R.pick(pool); if (!M.includes(k)) M.push(k); } } const K = k => this.mod.reduce((v, m) => v * (m[k] || 1), 1);
    // ---- 版面：一路往北走，旁邊長出幾個岔路 ----
    const N = [], L = [], free = (x, z, r) => N.every(n => dist(x, z, n.x, n.z) > r + n.r + 3.2); N.push({ id: 'n0', x: 0, z: 0, r: 7, h: 0 }); const main = boss ? 1 : clamp(3 + Math.floor(f / 7), 3, 6); let h = 0;
    const grow = (p, r, spread, id, o = {}) => { for (let k = 0; k < 60; k++) { const an = PI + R.range(-spread, spread) * (k > 30 ? 1.6 : 1), gap = R.range(2.2, 6), d = p.r + r + gap, x = p.x + Math.sin(an) * d, z = p.z + Math.cos(an) * d; if (!free(x, z, r)) continue; const n = { id, x: Math.round(x * 2) / 2, z: Math.round(z * 2) / 2, r, ...o }; N.push(n); L.push(gap > 4.6 && R.chance(.6) ? { a: p.id, b: id, w: 3.4, type: 'bridge' } : { a: p.id, b: id, w: R.range(4.2, 5.2), curve: R.range(-1.6, 1.6) }); return n; } return null; };
    let p = N[0]; for (let i = 1; i <= main; i++) { h += R.range(.2, .8) * (R.chance(.8) ? 1 : -1); p = grow(p, R.range(9, 11), 1.05, 'n' + i, { h }) || p; } const last = p; let bn = null; if (boss) bn = p = grow(p, 15.5, .3, 'boss', { h: h + .8, clear: 12.5, plaza: 5 }) || p; const ex = grow(p, 7, boss ? .15 : .9, 'exit', { h: h + (boss ? 1.5 : .6), clear: 2.6, plaza: 2.6 }) || last;
    const side = []; for (let i = 0, k = 0; k < 14 && i < (boss ? 1 : 1 + (f > 6 ? 1 : 0) + (f > 14 ? 1 : 0)); k++) { const q = R.pick(N.filter(n => /^n[1-9]/.test(n.id))); if (!q) break; const n = grow(q, R.range(6, 7.5), 2.2, 's' + i, { h: q.h + R.range(-.3, .5) }); if (n) { side.push(n); i++; } }
    // ---- 忘形 ----
    const mob = [...MOB[A], ...(B !== 'hub' && TH.indexOf(B) <= TH.indexOf(A) + 1 ? MOB[B].map(m => [m[0], m[1] * .4, m[2]]) : [])], spawns = []; for (const n of N) { if (n.id === 'n0' || n.id === 'boss' || n.id === 'exit') continue; let q = (n.id[0] === 's' ? 2.6 : 3.4) + Math.min(3, f * .09); const pack = {}; for (let t = 0; t < 9 && q > .4; t++) { const m = R.weighted(mob.map(m => ({ m, w: m[1] }))).m; if (m[2] > q + .5) continue; pack[m[0]] = (pack[m[0]] || 0) + 1; q -= m[2]; } spawns.push({ at: n.id, id: 'ab_' + n.id, lv, pack, elite: M.includes('elite') || n.id[0] === 's' && f > 3 || R.chance(.1 + f * .006) ? 1 : 0 }); }
    // ---- 地標、寶箱 ----
    const fixed = [{ p: 'abwell', x: ex.x, z: ex.z }, { p: 'lamp', x: 2.4, z: 3.6, ry: 2 }], ld = R.shuffle(LAND[B].slice()); for (const [i, n] of N.filter(n => /^[ns][1-9]|^s0/.test(n.id)).entries()) { if (i && !R.chance(.7)) continue; const [k, s] = ld[i % ld.length], dirs = L.filter(l => l.a === n.id || l.b === n.id).map(l => { const o = N.find(q => q.id === (l.a === n.id ? l.b : l.a)); return angTo(n.x, n.z, o.x, o.z); }); let ba = 0, bd = -1; for (let j = 0; j < 12; j++) { const an = j / 12 * TAU, d = Math.min(...dirs.map(q => Math.abs(angDiff(q, an)))); if (d > bd) { bd = d; ba = an; } } const q = n.r * (k === 'houseS' ? .56 : .66); fixed.push({ p: k, x: n.x + Math.sin(ba) * q, z: n.z + Math.cos(ba) * q, ry: k === 'houseS' ? clamp(angDiff(0, ba + PI), -.6, .6) : R.range(-.6, .6), s }); }
    const chests = side.map((n, i) => ({ id: `${id}c${i}`, x: n.x + R.range(-1.5, 1.5), z: n.z - n.r * .34, tier: f > 10 && R.chance(.4) ? 1 : 0 }));
    // ---- 色調：兩地混合，往下越偏深紫 ----
    const deep = clamp(.2 + f * .008, .2, .5), pal = { ...a.pal }; for (const [k, c] of [['m1', 0x140a2e], ['m2', 0x4a3a8c], ['m3', 0xb8a4ff], ['mist', 0x2a1c58]]) pal[k] = mixH(mixH(a.pal[k], b.pal[k], .25), c, deep); const post = { ...a.post, exposure: (a.post?.exposure ?? 1) * .96, vig: .52, wisp: .2 };
    const dk = A === 'frost' ? .7 : A === 'tower' ? .8 : .88, sx = R.range(-90, 90), mask = (x, z, s) => (noise2(x * .05 + sx, z * .05 + 7) > .5) === !!s.alt; const lm = B === 'marsh' || A === 'marsh' ? ZONES.marsh.water : undefined;
    const def = { id, key: id, name: `${NM[A]}的${R.pick(BIT[B])}`, sub: `霧淵　第 ${f} 層`, abyssF: f, ch: 1 + Math.min(3, Math.floor(f / 9)), lv: [lv, lv], music: boss ? '' : 'abyss', amb: 'void', weather: b.weather, pal, light: { ...a.light, sun: [a.light.sun[0], a.light.sun[1] * dk], hemi: [a.light.hemi[0], a.light.hemi[1], a.light.hemi[2] * dk] }, post, mist: a.mist, grass: a.grass, water: A === 'marsh' ? lm : undefined, bump: .9, islets: 14, nodes: N, links: L, fixed, chests, spawns, scatter: [...a.scatter, ...b.scatter.slice(0, 6).map(s => ({ ...s, alt: 1 }))], mask, start: { x: 0, z: 1.5, a: PI }, ponds: A === 'marsh' ? N.filter(n => /^n[1-9]/.test(n.id) && n.h < .5).slice(0, 2).map(n => ({ x: n.x - n.r * .4, z: n.z + n.r * .3, r: 3.6, d: 1.1 + n.h })) : [], lights: [{ x: ex.x, z: ex.z, r: 5, c: 0x7a68e0, k: .5 }], eo: { hpK: K('hp') * (f > 55 ? Math.pow(1.1, f - 55) : 1), spdK: K('spd'), xpK: K('xp') }, luck: this.mod.reduce((v, m) => v + (m.luck || 0), 0), goldK: K('gold'), oilK: K('oil') };
    if (boss && bn) { const Q = TH.map((_, i) => ['moss', 'stag', 'bell', 'star', 'first'][i]).filter(k => k === 'moss' || S.flags['boss_' + k] || (k === 'first' && S.flags.ending)), k = Q[(f / 5 - 1) % Q.length], cy = Math.floor((f / 5 - 1) / 5); def.boss = { id: k, x: bn.x, z: bn.z - 4, lv, o: { name: BD[k].n + '的回音', hpK: (1 + .2 * cy) * K('hp'), dmgK: 1 + .08 * cy } }; }
    this.ex = { x: ex.x, z: ex.z }; return def;
  }
  // ============================================================ 進出
  build(f) {
    const g = this.g, S = g.S, st = g.story; this.clean(); const d = this.gen(f); this.f = f; this.open = 0; this.n = 0; this.need = 1; this.sT = 3; g.lampT = this.mod.reduce((v, m) => v * (m.lamp || 1), 1); g.load('abyss', { def: d }); S.zone = 'hub'; S.at = { zone: 'hub', id: 'well', ...WELL };
    this.need = Math.max(1, Math.ceil(g.en.filter(e => !e.isBoss).length * .7)); g.W.addIx({ x: 2.4, z: 3.6, r: 2.2, label: '抓住井繩回燼港', kind: 'rope', fn: () => this.askLeave() }); const m = st.potMax(); if (f % 5 === 1) st.refill(); else { S.pots.hp = Math.min(Math.max(m.hp, S.pots.hp), S.pots.hp + 1); S.pots.oil = Math.min(Math.max(m.oil, S.pots.oil), S.pots.oil + 1); } g.ev('quest');
  }
  async enter(f) { const g = this.g, st = g.story, B = BARK[f]; if (st.busy) return; await st.run(async () => { g.au.p('warp', { v: .55 }); await st.fade(1, .55); this.build(f); await st.wait(.35); await st.fade(0, .75); }); this.ui.zone?.(g.def.name, this.mod.length ? `第 ${f} 層　${this.mod.map(m => m.n).join('、')}` : `第 ${f} 層`); if (B && !g.S.seen['ab_' + f]) { g.S.seen['ab_' + f] = 1; g.after(2.6, () => st.bark(B)); } g.save(); }
  async askLeave() { const st = this.g.story; let c = 0; if (!st.skip) await st.run(async () => { c = await this.ui.menu({ id: '', name: '井繩', text: '往上看，只剩一個亮點。', opts: ['爬上去（東西都會留著）', '再待一下'] }); }); if (c === 0) this.leave(); }
  clean() { const g = this.g, S = g.S; S.chests = S.chests.filter(c => !/^ab\d/.test(c)); g.lampT = 1; }
  async leave(silent) { const g = this.g, st = g.story; if (!this.f) return; this.f = 0; this.mods = []; this.clean(); if (silent) return; await st.run(async () => { await st.fade(1, .5); g.load('hub', { at: { x: WELL.x, z: WELL.z, a: 0 } }); st.refill(); g.save(); await st.wait(.3); await st.fade(0, .7); }); st.zoneTitle(); g.ev('quest'); }
  /** 井開了 */
  openWell() {
    const g = this.g, S = g.S, W = g.W, F = g.F, e = this.ex, f = this.f; if (this.open) return; this.open = 1; const y = g.zone.h(e.x, e.z); W.pt = { x: e.x, z: e.z, y }; g.zone.addLight({ x: e.x, z: e.z, r: 7, c: 0x9080ff, k: .9 }); W.addIx({ x: e.x, z: e.z, r: 2.6, label: `往下走　第 ${f + 1} 層`, kind: 'abyss', fn: () => this.enter(f + 1) }); const rec = f > (S.abyss.best || 0); S.abyss.best = Math.max(S.abyss.best || 0, f); const p = g.zone.spot(e.x + 3, e.z + 2.2, .8, .6); W.addChest({ id: `ab${f}r`, x: p.x, z: p.z, tier: f % 5 === 0 ? 2 : f % 5 === 3 || f > 20 ? 1 : 0 });
    if (CARVE[f]) W.addIx({ x: e.x - 2.6, z: e.z + 1, r: 1.7, label: '看井壁上的字', kind: 'side', fn: () => g.story.run(async () => { for (const l of CARVE[f]) await g.story.say('me', l[0] === '（' ? l : l[0] === '「' ? l : `（${l}）`); }) });
    F.ring(e.x, y, e.z, 5, 0x9a88ff, { life: .9, k: 1.5 }); g.eng.light(e.x, y + 1.5, e.z, 0x9a88ff, 10, 1.2, 1.8); g.au.p('warp', { v: .45, p: .8 }); this.ui.toast?.(rec ? `井開了。最深紀錄：第 ${f} 層` : '井開了，可以往下走。', 'orange'); g.ev('quest'); g.save();
  }
  // ============================================================ 目標與變化
  goalText() { const g = this.g, m = this.mod.map(q => `${q.n}：${q.d}`).join('\n'); if (!this.f) return ''; const t = this.open ? '井開了。往下走，或抓井繩回去。' : g.def.boss ? '走到井邊的路上，有人在等。' : `送走忘形　${Math.min(this.n, this.need)}／${this.need}`; return m ? t + '\n' + m : t; }
  goal() { const g = this.g, P = g.P; if (!this.f) return null; if (this.open) return { zone: g.zid, x: this.ex.x, z: this.ex.z }; const b = g.W.bossE; if (b) return { zone: g.zid, x: b.x, z: b.z }; let o = null, bd = 1e9; for (const e of g.en) { if (e.dead) continue; const d = dist(P.x, P.z, e.x, e.z); if (d < bd) { bd = d; o = e; } } return o ? { zone: g.zid, x: o.x, z: o.z } : null; }
  ev(n, a, b) {
    if (!this.f) return; const g = this.g; if (n === 'abyssdead') return void this.leave(); if (n === 'bossdead') { g.au.music('abyss'); g.after(2.2, () => this.openWell()); return; }
    if (n === 'kill' && !b.isBoss) { if (!b.noLoot) this.n++; if (this.mods.includes('ember') && !b.master) { const x = b.x, z = b.z, r = 1.5 + b.r * .6, src = b; g.after(.12, () => { const T = g.tele(null, 'circle', { x, z, r, T: 1.05, c: 0xff7a30 }); g.after(1.05, () => { if (T.off) return; g.strikeP(T, dmgOf(b.lv) * 1.15, { src, lv: b.lv, el: 'fire', kb: 3 }); if (g.fast) return; g.F.ring(x, T.d ? b.y : b.y, z, r, 0xff8a40, { life: .35 }); g.F.burst(x, b.y + .3, z, { n: 16, sp: 5, c: [0xff8a30, 0xffc050], k: 1.5, s0: .22, life: .5, drag: 2 }); g.au.p('boom', { v: .22, p: 1.3, d: .05 }); }); }); } if (!this.open && !g.def.boss && this.n >= this.need) this.openWell(); else g.ev('quest'); }
  }
  update(dt) {
    const g = this.g, P = g.P; if (!this.f || g.scene || !P.alive || !this.mods.includes('star')) return; if (g.calm > 5 && !g.en.some(e => e.aggro && !e.dead)) return; if ((this.sT -= dt) > 0) return; this.sT = rnd.range(1.5, 2.6); const lv = g.def.lv[1], a = rnd.next() * TAU, d = rnd.chance(.45) ? .4 : rnd.range(1.5, 4.5), x = P.x + Math.sin(a) * d + P.vx * .5, z = P.z + Math.cos(a) * d + P.vz * .5; if (g.zone.walkable(x, z, .3)) g.fall(x, z, { team: 'e', T: 1.15, r: 1.6, kind: 'star', c: 0xe0a8ff, tc: 0xc070ff, dmg: dmgOf(lv) * 1.2, lv, el: 'storm', kb: 3 });
  }
}
