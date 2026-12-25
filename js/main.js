// 進入點：載入、主迴圈
import { Engine } from './gfx/engine.js';
import { FX } from './gfx/vfx.js';
import { Stage } from './gfx/portrait.js';
import { Game, ZERO } from './game/game.js';
import { Story } from './game/story.js';
import { Abyss } from './game/abyss.js';
import { Weather } from './gfx/weather.js';
import { Audio } from './core/audio.js';
import { store } from './game/state.js';
import { cloud } from './core/cloud.js';
import { UI } from './ui/ui.js';

const $ = s => document.querySelector(s), ld = $('.ld'), bar = $('.ld .l i'), prog = k => (bar.style.transform = `scaleX(${k})`), tick = () => new Promise(r => requestAnimationFrame(() => setTimeout(r)));
const fail = t => { ld.classList.remove('out'); ld.innerHTML = ''; const p = document.createElement('p'); p.textContent = t; p.style.cssText = 'max-width:26em;font-size:17px;white-space:pre-line'; ld.append(p); };

async function boot(d) {
  prog(.08); const F1 = ['400 16px MistUI', '700 16px MistUI', '900 24px MistNum', '400 16px MistLat', '900 24px MistNL', '400 16px MistUX', '900 24px MistNX']; await Promise.race([Promise.all(F1.map(f => document.fonts.load(f, '霧海殘燈0123')).map(p => p.catch(() => 0))), new Promise(r => setTimeout(r, 6000))]); prog(.3); await tick();
  const cv = $('#gl'); let eng; try { eng = new Engine(cv, matchMedia('(pointer:coarse)').matches || innerWidth < 900 ? 'mid' : 'high'); } catch (e) { console.error(e); return fail('這個瀏覽器沒有開啟 WebGL2，畫面畫不出來。\n換一個瀏覽器，或在設定裡打開硬體加速再試。'); }
  prog(.4); await tick(); const F = new FX(eng), stage = new Stage(eng), au = new Audio(), ui = new UI({ root: $('#ui'), eng, stage, au }), g = new Game({ eng, F, au, ui }), st = new Story(g, ui); g.abyss = new Abyss(g, ui); const wx = new Weather(eng, F, g); ui.attach(g); F.T.draw?.(); prog(.55); await tick();
  Object.assign(window, { MS: { g, ui, eng, F, st, stage, au, wx, store } }); store.onsave = () => cloud.push(); cloud.onchange = () => ui.title.saveNote(); ui.title.show(); cloud.open(() => ui.live || ui.title.busy).then(r => { if (r === 'new') ui.title.cloudNew(); else if (r === 'late') ui.toast('雲端還有另一份進度，已經收好。回標題可以換回。', 'orange'); }); prog(.85); await tick(); eng.updateCam(0, true); g.draw(0); eng.render(); prog(1); await tick(); ld.classList.add('out'); setTimeout(() => ld.remove(), 900);
  let last = performance.now(), acc = 0; const loop = t => {
    requestAnimationFrame(loop); if (window.MSTOP) return; const raw = t - last; last = t; if (raw <= 0) return; const dt = Math.min(raw / 1000, .05); try { g.update(dt, ui.live ? ui.poll(dt) : ZERO); ui.update(dt); wx.update(dt); eng.updateCam(dt); eng.updateLights(dt); g.draw(g.paused ? dt * .35 : dt); eng.render(); au.update(dt, g); } catch (e) { if (acc++ < 5) console.error(e); } if (raw < 200) ui.adapt(raw);
  }; requestAnimationFrame(loop); addEventListener('resize', () => eng.resize()); addEventListener('orientationchange', () => setTimeout(() => eng.resize(), 250));
  const bye = () => { if (ui.live && g.S && !g.scene) g.save(); cloud.push(true); }; window.claude?.hot?.snapshot?.(() => { bye(); return { live: ui.live ? 1 : 0, make: ui.title.ngE ? { ...ui.title.N } : null }; }); if (d?.live && ui.title.S) ui.title.go(); else if (d?.make) ui.title.create(d.make); document.addEventListener('visibilitychange', () => { if (document.hidden) { bye(); au.sleep(true); } else { last = performance.now(); au.sleep(false); } }); addEventListener('pagehide', bye); cv.addEventListener('webglcontextlost', e => { e.preventDefault(); bye(); fail('畫面被系統收回去了。\n進度已經存好，重新整理就能繼續。'); }); window.READY = true;
}
// 頁面更新時接著上一次的地方繼續；其他時候從標題開始
let begun = false; const start = d => { if (begun) return; begun = true; boot(d || {}).catch(e => { console.error(e); fail('載入的時候出了點問題。重新整理再試一次。'); }); }, hot = window.claude?.hot;
if (hot?.ready) { hot.ready(start); setTimeout(start, 4000); } else start(hot?.data);
