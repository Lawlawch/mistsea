// 在背景執行緒裡把聲音算好，主畫面不會卡
import { renderSfx, sample, ambLoop, SR } from './synth.js';
onmessage = e => { const { id, t, k, m } = e.data; try { const r = t === 's' ? { b: renderSfx(k), sr: SR } : t === 'n' ? sample(k, m) : ambLoop(k); const b = new Float32Array(r.b); postMessage({ id, b, sr: r.sr, loop: r.loop }, [b.buffer]); } catch (x) { postMessage({ id, err: String(x) }); } };
postMessage({ up: 1 });
