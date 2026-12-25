// 裝備生成、詞綴、強化、分解、能力值計算
import { RNG, rnd, clamp, pct } from '../core/util.js';
import { AFFIX, FOODS, RAR, SETS, SLOTS, TIER_LV, TIER_NAMES, UNIQ, WICKS, WTYPE } from '../data/items.js';
import { SKILLS } from '../data/skills.js';

let uid = 1; export const setUid = v => { uid = Math.max(uid, v); }; export const nextUid = () => uid++;
export const tierOf = ilv => { let t = 1; TIER_LV.forEach((l, i) => { if (ilv >= l) t = i + 1; }); return t; };
const KEYS = Object.keys(AFFIX);
const affixVal = (k, ilv, q) => { const [a, b, g] = AFFIX[k].v; const v = (a + (b - a) * q) + g * (ilv - 1) * (.72 + .28 * q); return AFFIX[k].pct ? Math.round(v * 1000) / 1000 : Math.max(1, AFFIX[k].v[0] < 1.01 && k === 'regen' ? Math.round(v * 10) / 10 : Math.round(v)); };
export const affixText = a => { const A = AFFIX[a.k]; return `${A.n} +${A.pct ? pct(a.v, a.v < .1 ? 1 : 0) : a.v}`; };
export const canHave = (k, slot) => AFFIX[k].s === 'all' || AFFIX[k].s.includes(slot);

/** 部位主屬性 */
export function baseStat(it) {
  const L = it.ilv, m = RAR[it.rar].m * (1 + .08 * (it.enh || 0)); const d = v => Math.round(v * m * 10) / 10;
  switch (it.slot) { case 'weapon': return { dmg: Math.round(10 * Math.pow(1.1, L - 1) * m * 10) / 10 }; case 'head': return { def: d(3 + 1.3 * L), hp: d(6 + 2 * L) }; case 'body': return { def: d(6 + 2.4 * L), hp: d(12 + 4.4 * L) }; case 'hands': return { def: d(2 + 1.1 * L), basic: Math.round((.03 + .003 * L) * m * 1000) / 1000 }; case 'feet': return { def: d(2 + 1.1 * L), move: .03 }; case 'ring': return { all: Math.round((.02 + .0022 * L) * m * 1000) / 1000 }; case 'charm': return { hp: d(10 + 3.6 * L) }; default: return { oil: d(8 + 1.1 * L), skill: Math.round((.02 + .002 * L) * m * 1000) / 1000 }; }
}
export const baseText = it => { const b = baseStat(it), N = { dmg: '攻擊力', def: '防禦', hp: '生命', oil: '燈油上限', basic: '普攻傷害', move: '移動速度', all: '所有傷害', skill: '技能傷害' }; return Object.entries(b).map(([k, v]) => `${N[k]} ${k === 'dmg' ? '' : '+'}${['basic', 'move', 'all', 'skill'].includes(k) ? pct(v, 1) : k === 'dmg' ? v.toFixed(1) : Math.round(v)}`); };

export function rollRarity(R, { lv = 1, luck = 0, min = 0, boost = 1 } = {}) { const w = [58, 28, 11 * boost, 2.2 * boost, .32 * boost]; const q = 1 + luck; const a = [w[0], w[1] * Math.sqrt(q), w[2] * q, w[3] * q, lv < 4 ? 0 : w[4] * q * (1 + lv * .02)]; for (let i = 0; i < min; i++) a[i] = 0; let t = 0; a.forEach(v => (t += v)); let r = R.next() * t; for (let i = 0; i < 5; i++) { r -= a[i]; if (r <= 0) return i; } return Math.max(min, 1); }
/** 產生裝備 */
export function makeItem(o = {}, R = rnd) {
  const ilv = clamp(Math.round(o.ilv || 1), 1, 60), rar = o.rar ?? rollRarity(R, { lv: ilv, luck: o.luck, min: o.min, boost: o.boost });
  if (o.wick) { const W = WICKS[o.wick]; return finish({ id: nextUid(), slot: 'wick', wick: o.wick, uniq: 'wick_' + o.wick, tier: 5, ilv: Math.max(ilv, W.lv), rar: 4, name: W.n, affix: fixAff(W.fix, Math.max(ilv, W.lv), R) }, R, 1); }
  if (o.uniq || (rar === 4 && !o.slot && R.chance(.62))) { const pool = Object.keys(UNIQ).filter(k => UNIQ[k].lv <= ilv + 1 && k !== 'paperlamp'); const k = o.uniq || (pool.length ? R.pick(pool) : null); if (k) { const U = UNIQ[k]; return finish({ id: nextUid(), slot: U.slot, type: U.type, uniq: k, tier: tierOf(ilv), ilv, rar: 4, name: U.n, affix: fixAff(U.fix, ilv, R) }, R, U.slot === 'weapon' ? 2 : 1); } }
  const slot = o.slot || R.weighted([['weapon', 2.2], ['head', 1.3], ['body', 1.3], ['hands', 1.3], ['feet', 1.3], ['ring', 1.1], ['charm', 1.1], ['wick', .55]].map(([s, w]) => ({ s, w }))).s; const tier = o.tier || tierOf(ilv);
  if (rar >= 3 && !o.type && ['head', 'body', 'hands', 'feet'].includes(slot) && R.chance(o.set ? 1 : .34)) { const ks = Object.keys(SETS).filter(k => SETS[k].lv <= ilv); const k = o.set || R.pick(ks), S = SETS[k]; return finish({ id: nextUid(), slot, set: k, tier, ilv, rar, name: S.names[S.slots.indexOf(slot)], affix: [] }, R, rar); }
  const type = slot === 'weapon' ? o.type || R.pick(Object.keys(WTYPE)) : undefined; const it = finish({ id: nextUid(), slot, type, tier, ilv, rar, affix: [] }, R, rar); const pre = it.affix.length ? AFFIX[it.affix[0].k].p : ''; const base = TIER_NAMES[type || slot][tier - 1]; it.name = (pre ? pre + (it.affix[1] ? AFFIX[it.affix[1].k].p : '') + '・' : '') + base; return it;
}
const fixAff = (fix, ilv, R) => Object.entries(fix).map(([k, v]) => ({ k, v: AFFIX[k].pct ? v : Math.max(1, Math.round(affixVal(k, ilv, .7) * v * 10) / 10 | 0 || Math.round(affixVal(k, ilv, .7) * v * 10) / 10), q: 1, fix: 1 }));
function finish(it, R, n) { const have = new Set(it.affix.map(a => a.k)); const main = it.type ? WTYPE[it.type].main : null; const pool = KEYS.filter(k => canHave(k, it.slot)); while (n-- > 0) { const c = pool.filter(k => !have.has(k) && !(main && ['str', 'dex', 'int'].includes(k) && !main.includes(k))); if (!c.length) break; const k = R.pick(c), q = Math.round(R.next() * 100) / 100; have.add(k); it.affix.push({ k, v: affixVal(k, it.ilv, q), q }); } it.enh = 0; it.fresh = 1; return it; }
export function rerollAffix(it, i, R = rnd) { const have = new Set(it.affix.map(a => a.k)); const main = it.type ? WTYPE[it.type].main : null; have.delete(it.affix[i].k); const c = KEYS.filter(k => canHave(k, it.slot) && !have.has(k) && !(main && ['str', 'dex', 'int'].includes(k) && !main.includes(k))); const k = R.pick(c), q = Math.round(R.next() * 100) / 100; return { k, v: affixVal(k, it.ilv, q), q, re: 1 }; }

export const sellPrice = it => Math.round((4 + it.ilv * 2.2) * [1, 2, 4.2, 9, 22][it.rar] * (1 + .15 * (it.enh || 0))); export const buyPrice = it => sellPrice(it) * 5;
export const dustOf = it => Math.round((1 + it.ilv * .12) * [1, 2, 5, 12, 30][it.rar] + (it.enh ? enhCostSum(it) * .5 : 0));
export const enhCost = it => ({ gold: Math.round((18 + it.ilv * 7) * Math.pow(1.38, it.enh) * (1 + it.rar * .22)), dust: Math.round((2 + it.ilv * .22) * Math.pow(1.3, it.enh) * (1 + it.rar * .15)) }); const enhCostSum = it => { let s = 0; for (let i = 0; i < it.enh; i++) s += enhCost({ ...it, enh: i }).dust; return s; };
export const rerollCost = it => ({ gold: Math.round((40 + it.ilv * 16) * (1 + it.rar * .5) * (1 + (it.re || 0) * .35)), dust: Math.round((3 + it.ilv * .4) * (1 + it.rar * .5) * (1 + (it.re || 0) * .3)) });

const ZERO = () => ({ str: 0, dex: 0, int: 0, vit: 0, hp: 0, oil: 0, def: 0, crit: 0, cdmg: 0, aspd: 0, cdr: 0, move: 0, fire: 0, frost: 0, storm: 0, all: 0, basic: 0, skill: 0, leech: 0, regen: 0, oreg: 0, dr: 0, gold: 0, luck: 0, pot: 0, hpP: 0, defP: 0, xpP: 0, dmg: 0 });
/** 由存檔狀態計算最終能力值 */
export function calcStats(S, extra) {
  const T = ZERO(), add = (o, m = 1) => { for (const k in o) if (k in T) T[k] += o[k] * m; }; const uq = {}, sets = {};
  for (const s in S.gear) { const it = S.gear[s]; if (!it) continue; add(baseStat(it)); for (const a of it.affix) T[a.k] += a.v; if (it.uniq) uq[it.uniq.startsWith('wick_') ? it.uniq : it.uniq] = 1; if (it.set) sets[it.set] = (sets[it.set] || 0) + 1; }
  for (const k in sets) { if (sets[k] >= 2) add(SETS[k].b2.s); if (sets[k] >= 4) uq['set_' + k] = 1; } const lamps = S.lamps.length; if (sets.keeper >= 2) T.hpP += .03 * lamps; if (S.food) { const f = FOODS.find(f => f.id === S.food.id); if (f) add(f.s); } if (extra) add(extra);
  const R = k => S.skills[k] || 0; T.fire += R('wildfire') * .06; T.frost += R('coldbone') * .06; T.defP += R('coldbone') * .05; T.oreg += R('stillwater') * .14; if (R('stillwater') >= 5) T.cdr += .12; T.storm += R('overload') * .06; T.crit += R('overload') * .015; T.move += R('swift') * .02; T.aspd += R('swift') * .03; if (uq.sleepless) { T.cdr += .18; T.hpP -= .15; } if (uq.three) T.all += .05 * lamps;
  const A = { str: S.attr.str + T.str, dex: S.attr.dex + T.dex, int: S.attr.int + T.int, vit: S.attr.vit + T.vit }; const w = S.gear.weapon, wt = w ? w.type : 'sword'; const mainP = wt === 'sword' ? A.str * .55 + A.dex * .55 : wt === 'twin' ? A.dex : wt === 'scythe' ? A.str : A.int; const L = S.lv;
  const o = { A, T, uq, sets, wt, L, hp: Math.round((90 + 14 * (L - 1) + 7 * A.vit + T.hp) * (1 + T.hpP)), oil: Math.round(60 + 2 * (L - 1) + 1.5 * A.int + T.oil), def: Math.round((A.str + T.def) * (1 + T.defP)), power: (T.dmg || 4) * (1 + mainP * .01), crit: clamp(.05 + A.dex * .0015 + T.crit, 0, .75), cdmg: 1.5 + T.cdmg, aspd: 1 + A.dex * .001 + T.aspd, cdr: clamp(T.cdr, 0, .5), move: 1 + Math.min(.5, T.move), el: { fire: T.fire, frost: T.frost, storm: T.storm, soul: 0, phys: 0 }, all: T.all, basic: T.basic, skill: T.skill + A.int * .006, leech: T.leech, regen: T.regen + A.vit * .06, oreg: 1 + T.oreg, dr: clamp(T.dr, 0, .4), gold: T.gold, luck: T.luck, pot: T.pot, xpP: T.xpP };
  o.dps = o.power * WTYPE[wt].coef.reduce((a, b) => a + b) / WTYPE[wt].t.reduce((a, b) => a + b) * o.aspd * (1 + o.crit * (o.cdmg - 1)) * (1 + o.all + o.basic); o.score = Math.round(o.dps * 2.2 + o.hp * .35 + o.def * 1.6); return o;
}
export const drOf = (def, lv) => Math.min(.75, def / (def + 60 + 12 * lv));
/** 評估裝備價值（一鍵裝備／綠色箭頭） */
export function gearScore(S, it) { const g = { ...S.gear, [it.slot]: it }, s = calcStats({ ...S, gear: g }); let sk = 0; for (const k of S.bar) if (k && SKILLS[k]?.el) sk += s.el[SKILLS[k].el]; const U = it.uniq ? (it.slot === 'weapon' ? 1.1 : 1.06) : 1; return (s.power * (1 + s.crit * (s.cdmg - 1)) * (1 + s.all + (s.basic * .5 + s.skill * .5) + sk * .25) * (s.aspd * .5 + .5) * (1 + s.cdr * .4) * Math.pow(s.hp * (1 / (1 - drOf(s.def, S.lv) * .9)) / (1 - s.dr), .55) * (1 + (s.move - 1) * .4) * (1 + (s.oreg - 1) * .12 + s.leech * .002)) * U; }
