// 雲端存檔：在 claude.ai 上開啟時，進度另存一份在只有本人讀得到的位置；沒有雲端就只存這台裝置
import { peek, store } from '../game/state.js';

/** 合併兩邊的紀錄：同一趟旅程取走得比較遠的；不同旅程以最近玩的當目前，另一份收著 */
export function merge(L, C) {
  const P = [L.cur, L.old, C.cur, C.old].map(s => { const o = s && peek(s); return o ? { s, rid: o.rid || '', time: o.time || 0, stamp: o.stamp || 0 } : null; }), best = new Map();
  for (const p of P) { if (!p) continue; const q = best.get(p.rid); if (!q || p.time > q.time || (p.time === q.time && p.stamp > q.stamp)) best.set(p.rid, p); }
  const a = P[0], b = P[2], top = a && b ? (b.stamp > a.stamp ? b : a) : a || b || P[1] || P[3], cur = top && best.get(top.rid), rest = [...best.values()].filter(p => p !== cur).sort((x, y) => y.time - x.time)[0];
  return { cur: cur?.s || null, old: rest?.s || null };
}
/** 等到伺服器確認過的內容；快取的不算數，免得拿舊的蓋掉新的 */
const settled = ref => new Promise((ok, no) => { let off = null, done = false; const end = (f, v) => { if (done) return; done = true; off?.(); f(v); }; off = ref.onSnapshot(s => { if (!s.metadata.fromCache) end(ok, s); }, e => end(no, e)); if (done) off(); });
const key = r => `${r.cur || ''}\n${r.old || ''}`, FATAL = ['invalid_argument', 'quota_exceeded', 'revoked', 'not_granted', 'capability_disabled', 'capability_removed', 'transform_error'], GAP = 20000;
let ref = null, sent = '', busy = false, again = false, tm = 0, last = 0, fails = 0;

export const cloud = {
  state: 'wait', onchange: null,
  /** 讀一次雲端紀錄並合併。playing()：已經在玩了嗎。結果：'' 沒有變化、'new' 本機紀錄換成較新的、'late' 玩到一半才連上，雲端那份先收著 */
  async open(playing) {
    try {
      const c = window.claude; if (!c?.use) return this._st('off'); const [db, user] = await Promise.all([c.use('db'), c.use('user')]), id = db && user ? await user.id() : null; if (!id) return this._st('off');
      ref = db.doc(`data/users/${id}/save`); const snap = await settled(ref), d = snap.exists ? snap.data() : {}, C = { cur: d.cur || null, old: d.old || null }, L = store.raw(); sent = key(C); let M = merge(L, C), r = '';
      if (playing?.()) { const l = peek(L.cur), q = peek(C.cur), far = q && (!l || q.rid !== l.rid || (q.time || 0) > (l.time || 0)); M = { cur: L.cur, old: far ? C.cur : L.old || C.old }; if (far) r = 'late'; } else if (key(M) !== key(L)) r = 'new';
      if (key(M) !== key(L)) store.put(M); this._st('on'); if (M.cur && key(M) !== sent) this.push(); return r;
    } catch (e) { console.warn('雲端存檔無法使用', e?.code || e); return this._st('off'); }
  },
  _st(s) { this.state = s; this.onchange?.(s); return ''; },
  /** 有新進度：最快每 20 秒寫一次；now 代表馬上寫（離開頁面時） */
  push(now) { if (this.state !== 'on') return; clearTimeout(tm); if (now) this._send(); else tm = setTimeout(() => this._send(), Math.max(0, last + GAP - Date.now())); },
  async _send() {
    if (busy) { again = true; return; } const r = store.raw(), k = key(r); if (!r.cur || k === sent) return; busy = true; last = Date.now();
    try { await ref.set({ v: 1, cur: r.cur, old: r.old || null, at: last }); sent = k; fails = 0; } catch (e) { if (FATAL.includes(e?.code) || ++fails > 5) this._st('off'); else { last = Date.now() + GAP * fails; again = true; } } finally { busy = false; if (again) { again = false; this.push(); } }
  }
};
