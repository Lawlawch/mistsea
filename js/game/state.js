// 存檔狀態：建立、存讀、升級
import { calcStats, makeItem, setUid } from './items.js';
export const MAXLV = 40, KEY = 'mistsea.save.v1', OPT = 'mistsea.opt.v1';
export const xpNeed = L => Math.round((7 + .9 * L) * xpOf(L)); export const xpOf = L => 10 * Math.pow(1.14, L - 1);
export function newState({ name = '阿燼', sex = 'm', hair = 0 } = {}) {
  const S = { v: 1, rid: Math.random().toString(36).slice(2, 10), name, sex, hair, lv: 1, xp: 0, sp: 1, ap: 0, attr: { str: 5, dex: 5, int: 5, vit: 5 }, skills: {}, bar: ['', '', '', ''], gear: {}, bag: [], bagMax: 60, gold: 30, dust: 0, pots: { hp: 5, oil: 3 }, lamps: [], flags: {}, main: 0, side: {}, bounty: null, lanterns: [], frags: [], chests: [], keys: [], codex: {}, uniqs: [], letters: [], zone: 'shore', at: null, hp: 0, oil: 0, ng: 0, time: 0, deaths: 0, kills: 0, abyss: { best: 0 }, gauge: 0, food: null, shop: null, auto: { spend: true }, seen: {} };
  S.gear.weapon = { ...makeItem({ slot: 'weapon', type: 'sword', ilv: 1, rar: 0 }), name: '撿來的補網刀', fresh: 0 }; S.gear.body = { ...makeItem({ slot: 'body', ilv: 1, rar: 0 }), name: '濕透的舊長衣', fresh: 0 }; const st = calcStats(S); S.hp = st.hp; S.oil = st.oil; return S;
}
export const pack = S => JSON.stringify(S);
export function unpack(s) { try { const S = typeof s === 'string' ? JSON.parse(s) : s; if (!S || S.v !== 1) return null; let m = 0; for (const i of [...S.bag, ...Object.values(S.gear)]) if (i) m = Math.max(m, i.id); for (const i of S.shop?.items || []) m = Math.max(m, i.id); setUid(m + 1); return { ...newStateLite(), ...S }; } catch { return null; } }
const newStateLite = () => ({ uniqs: [], letters: [], keys: [], codex: {}, seen: {}, abyss: { best: 0 }, auto: { spend: true }, side: {}, flags: {} });
export const peek = s => { try { const o = JSON.parse(s); return o && o.v === 1 ? o : null; } catch { return null; } };
const OLD = KEY + '.old', mem = { cur: null, old: null }, get = k => { try { return localStorage.getItem(k); } catch { return null; } }, set = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); return true; } catch { return false; } };
/** 存檔有兩格：cur 是目前的旅程，old 是重新開始時收起來的那一份。localStorage 不能用時留在記憶體 */
export const store = {
  onsave: null,
  raw() { return { cur: get(KEY) || mem.cur, old: get(OLD) || mem.old }; },
  put(r) { mem.cur = r.cur || null; mem.old = r.old || null; set(KEY, mem.cur); set(OLD, mem.old); },
  save(S) { S.stamp = Date.now(); mem.cur = pack(S); const ok = set(KEY, mem.cur); this.onsave?.(); return ok; },
  load() { const s = this.raw().cur; return s ? unpack(s) : null; },
  begin() { const r = this.raw(), p = peek(r.cur); this.put({ cur: null, old: p && p.time > 60 ? r.cur : r.old }); },
  swap() { const r = this.raw(), o = peek(r.old); if (!o) return false; o.stamp = Date.now(); this.put({ cur: JSON.stringify(o), old: r.cur }); this.onsave?.(); return true; },
  opt(o) { if (o) return set(OPT, JSON.stringify(o)); try { return JSON.parse(get(OPT) || 'null'); } catch { return null; } }
};
