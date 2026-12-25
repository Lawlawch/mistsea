// 端到端：主迴圈全開，用真正的鍵盤、滑鼠與多指觸控操作
// node tools/e2e.mjs [pc|touch] [觸控畫面大小，例如 390x780]   （需要 Playwright）
import { createRequire } from 'module';
import { serve } from './serve.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const port = 9000 + Math.floor(Math.random() * 900), srv = await serve(port);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
const Z = ms => new Promise(r => setTimeout(r, ms)), R = [], want = process.argv[2];

async function flow(name, opt, f) {
  const ctx = await b.newContext(opt), p = await ctx.newPage(), err = [];
  p.on('pageerror', e => err.push('錯誤 ' + e.message));
  p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') err.push(m.type() + ' ' + m.text().slice(0, 160)); });
  await p.addInitScript(() => { if (!localStorage.getItem('mistsea.opt.v1')) localStorage.setItem('mistsea.opt.v1', JSON.stringify({ q: 'low' })); });
  await p.goto(`http://localhost:${port}/index.html`);
  await p.waitForFunction('window.READY', null, { timeout: 30000 });
  const t0 = Date.now(), ok = (t, v, x = '') => console.log(((Date.now() - t0) / 1000).toFixed(1) + 's ' + `[${name}] ${v ? 'OK' : 'NG'} ${t} ${x}`), q = e => p.evaluate(e);
  const until = async (e, T = 9000) => { const t = Date.now(); while (Date.now() - t < T) { if (await q(e)) return true; await Z(60); } return false; };
  try { await f({ p, ok, q, until, ctx }); } catch (e) { console.log(`[${name}] 中斷 ${e.message.slice(0, 160)}`); console.log(await q('JSON.stringify([MS.g.scene, MS.ui.dlg.active, MS.ui.dlg.tx?.textContent || document.querySelector(".dlg .tx")?.textContent, !!MS.ui.dlg.modal, MS.ui.pan.id, !!MS.ui.dedE, MS.ui.live, MS.g.P.alive, MS.ui.root.className])')); }
  console.log(`[${name}] 主控台：${[...new Set(err)].slice(0, 6).join(' ｜ ') || '乾淨'}`);
  await ctx.close();
}

const STATE = `(() => { const D = MS.ui.dlg; if (D.modal) return 'm'; if (D.ch) return 'c'; if (D.sk.offsetParent && !D.quick) return 's'; return D.active ? 't' : 'w'; })()`;
const skip = async ({ q, p }, touch) => {
  for (let i = 0; i < 90; i++) {
    if (!(await q('MS.g.scene || MS.ui.dlg.active'))) return true;
    const s = await q(STATE);
    if (s === 's') await p[touch ? 'tap' : 'click']('.dlg .sk', { timeout: 1500 }).catch(() => {});
    else if (s === 't' || s === 'm') { if (touch) await p.touchscreen.tap(200, 100); else await p.keyboard.press('Space'); }
    else if (s === 'c') { if (touch) await p.tap('.ch').catch(() => {}); else await p.keyboard.press('Digit1'); }
    await Z(140);
  }
  return false;
};
const calm = async (c, t) => { for (let i = 0; i < 12; i++) { await skip(c, t); await Z(600); if (!(await c.q('MS.g.scene || MS.ui.dlg.active'))) return; } };
const gap = (a, c) => Math.hypot(a[0] - c[0], a[1] - c[1]), POS = '[MS.g.P.x, MS.g.P.z]';

const pc = async c => {
  const { p, ok, q, until } = c;
  await p.keyboard.press('Enter'); ok('Enter 開始創角', await until(`!!document.querySelector('.ng')`));
  await p.fill('#nm', '小霧'); await p.click('.ng [data-v=f]'); await p.click('.ng [data-b=ok]');
  ok('進入開場', await until('MS.ui.live')); ok('開場可略過', await skip(c));
  const nm = await q('MS.g.S.name + MS.g.S.sex'); ok('名字與身形', nm === '小霧f', nm);
  const a = await q(POS); await p.keyboard.down('KeyW'); await Z(1500); await p.keyboard.up('KeyW'); const d = await q(POS); ok('W 往上走', d[1] < a[1] - .6, (a[1] - d[1]).toFixed(1));
  await p.mouse.move(420, 120); await p.mouse.down(); ok('滑鼠攻擊', await until('!!MS.g.P.act', 3000), String(await q('MS.g.P.act && MS.g.P.act.type'))); await p.mouse.up(); await Z(900);
  const e = await q(POS); await p.keyboard.down('KeyD'); await p.keyboard.press('Space'); await Z(700); await p.keyboard.up('KeyD'); const f = await q(POS); ok('空白鍵翻滾', gap(e, f) > 1.2, gap(e, f).toFixed(1));
  for (const [k, id] of [['KeyB', 'bag'], ['KeyK', 'skill'], ['KeyL', 'quest'], ['KeyM', 'map'], ['KeyN', 'codex']]) {
    await p.keyboard.press(k); const o = await until(`MS.ui.pan.id === '${id}'`, 3000); await p.keyboard.press('Escape'); const cl = await until('!MS.ui.pan.id', 3000); ok(`${k} 開關 ${id}`, o && cl);
  }
  await p.keyboard.press('KeyK'); await until(`MS.ui.pan.id === 'skill'`); await p.click('.sn'); await Z(200);
  const btn = await p.$$eval('.p-skill button.btn', L => L.map(x => x.textContent + (x.disabled ? '×' : ''))); await p.click('.p-skill .btn.pri').catch(() => {}); await Z(200);
  const sk = await q('JSON.stringify([MS.g.S.skills, MS.g.S.bar, MS.g.S.sp])'); ok('學第一個技能', !/^\[\{\}/.test(sk), sk + ' ' + btn.join('/'));
  await p.keyboard.press('Escape'); await until('!MS.ui.pan.id'); await Z(200); const oil = await q('MS.g.S.oil'); await p.keyboard.press('Digit1'); ok('1 放技能', await until(`MS.g.S.oil < ${oil} - 1`, 3000), `${Math.round(oil)}→${Math.round(await q('MS.g.S.oil'))}`);
  await skip(c); await p.keyboard.press('KeyT'); ok('T 代行開', await until('MS.ui.auto === true', 2000)); const g0 = await q('MS.g.S.main');
  await Z(5000); await skip(c); ok('代行自己走', await until(`Math.hypot(MS.g.P.x - ${f[0]}, MS.g.P.z - ${f[1]}) > 6 || MS.g.S.main > ${g0}`, 14000), JSON.stringify(await q('[MS.g.P.x|0,MS.g.P.z|0,MS.g.scene,MS.ui.dlg.active,MS.ui.pan.id,!!MS.ui.mod,MS.ui.blocked,MS.ui.yieldT,MS.g.paused,MS.g.S.main,MS.g.t|0]'))); await skip(c); await p.keyboard.press('KeyT'); await Z(200); ok('代行關', !(await q('MS.ui.auto')));
  ok('音訊啟動', await q(`MS.au.ctx?.state === 'running'`), await q('String(MS.au.cur?.n)'));
  await q('MS.g.save()'); await p.reload(); await p.waitForFunction('window.READY', null, { timeout: 30000 });
  const T = await q(`document.querySelector('.tm').innerText`); ok('重新整理後可繼續', /繼續旅程/.test(T) && /小霧/.test(T), T.replace(/\n/g, ' ').slice(0, 60)); await p.click('.tm .pri'); ok('繼續進入', await until('MS.ui.live && !MS.ui.title.on'));
};

const touch = async c => {
  const { p, ok, q, until, ctx } = c, cdp = await ctx.newCDPSession(p);
  const T = (type, L) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: L.map(([x, y, id]) => ({ x, y, id })) });
  await p.tap('.tm .btn'); ok('點開創角', await until(`!!document.querySelector('.ng')`)); await p.tap('.ng [data-b=ok]'); ok('進入開場', await until('MS.ui.live')); ok('開場可略過', await skip(c, 1));
  ok('觸控介面', await q(`MS.ui.touch && !!document.querySelector('.tc')?.offsetParent`));
  const a = await q(POS); await T('touchStart', [[70, p.viewportSize().height - 80, 1]]); for (let i = 1; i <= 6; i++) { await T('touchMove', [[70, p.viewportSize().height - 80 - i * 9, 1]]); await Z(30); } await Z(1200); const m = await q(POS); ok('搖桿往上走', m[1] < a[1] - .5, (a[1] - m[1]).toFixed(1));
  const VH = p.viewportSize().height; const box = await (await p.$('.tc [data-b=atk]')).boundingBox(), ax = box.x + box.width / 2, ay = box.y + box.height / 2;
  await T('touchStart', [[70, VH - 134, 1], [ax, ay, 2]]); ok('邊走邊打（雙指）', await until('!!MS.g.P.act', 2500)); await T('touchEnd', [[70, VH - 134, 1]]); await Z(100); await T('touchEnd', []); await Z(700);
  const e = await q(POS); await p.tap('.tc [data-b=dodge]'); await Z(700); const f = await q(POS); ok('翻滾鈕', gap(e, f) > 1, gap(e, f).toFixed(1));
  await calm(c, 1); const vis = []; for (const x of await p.$$('.menu .mb')) if (await x.isVisible()) vis.push(x); ok('選單鈕', vis.length > 3, String(vis.length)); await vis[1].tap(); ok('點開面板', await until('!!MS.ui.pan.id', 3000), await q('String(MS.ui.pan.id)')); await p.tap('header .x'); ok('關面板', await until('!MS.ui.pan.id', 3000));
  await calm(c, 1); await q('MS.g.S.hp = 20'); const h = await q('MS.g.S.pots.hp'); await p.tap('.tc [data-b=hp]'); ok('喝藥', await until(`MS.g.S.pots.hp < ${h}`, 2500), '血 ' + Math.round(await q('MS.g.S.hp')));
  await q('MS.g.P.inv = 0; MS.g.P.damage(99999, {})'); ok('倒下畫面', await until(`!!document.querySelector('.ded')`, 6000)); await Z(1500); await p.tap('.ded .btn'); ok('重新點燈', await until('MS.g.P.alive && !MS.ui.dedE', 5000), await q('MS.g.zid'));
};

const J = [];
if (!want || want === 'pc') J.push(flow('鍵鼠', { viewport: { width: 640, height: 360 } }, pc));
if (!want || want === 'touch') { const [w, h] = (process.argv[3] || '640x320').split('x').map(Number); J.push(flow('觸控', { viewport: { width: w, height: h }, hasTouch: true, isMobile: true }, touch)); }
await Promise.all(J); await b.close(); srv.close(); process.exit(0);
