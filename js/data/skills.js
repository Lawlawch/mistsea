// 技能資料：三系 21 節點 ＋ 燈靈羈絆
const P = v => Math.round(v * 100) + '%';
export const TREES = {
  ember: { name: '薪火', el: 'fire', c: '#ff8a45', sub: '把記得的事燒成光', lore: '守燈人的第一課：火不是用來照亮別人的，火是用來撐到天亮的。' },
  tide: { name: '靜潮', el: 'frost', c: '#8fd4f7', sub: '讓霧停下來聽妳說話', lore: '潮水退去的時候，會把來不及說的話留在沙上。' },
  storm: { name: '星霆', el: 'storm', c: '#b7a6ff', sub: '墜落以前，先讓天空看見', lore: '荒原的星官說，雷是星星翻身時撞到的聲音。' },
};
export const SKILLS = {
  // ---------------- 薪火
  arc: { tree: 'ember', name: '焰弧斬', kind: 'active', lv: 1, x: 0, y: 0, el: 'fire', cost: 14, cd: 4, coef: [1.7, 1.95, 2.25, 2.55, 2.9], cast: 'slash', dur: .46, at: .5, range: 3.4, desc: r => `向前揮出一道火弧，造成 ${P(r.coef)} 攻擊力的火焰傷害，並使敵人燃燒 3 秒。`, m3: '同時射出一道會穿透敵人的焰刃。', m5: '立刻反手再揮一次。' },
  meteor: { tree: 'ember', name: '墜燼', kind: 'active', lv: 4, x: 0, y: 1, el: 'fire', cost: 22, cd: 7, coef: [2.5, 2.9, 3.35, 3.85, 4.4], cast: 'raise', dur: .5, at: .55, range: 11, desc: r => `讓一塊燒紅的餘燼墜落在目標處，對半徑 2.7 公尺內的敵人造成 ${P(r.coef)} 傷害。`, m3: '落點留下燃燒地面 4 秒。', m5: '額外墜落三塊小餘燼。' },
  wheel: { tree: 'ember', name: '薪火環', kind: 'active', lv: 9, x: 0, y: 2, el: 'fire', cost: 26, cd: 13, coef: [.5, .58, .66, .75, .85], cast: 'nova', dur: .4, at: .5, range: 3, self: 1, desc: r => `三簇火焰環繞自身 8 秒，每次碰觸造成 ${P(r.coef)} 傷害。`, m3: '火焰增加為五簇，環繞得更廣。', m5: '結束時所有火焰向外炸開，造成 220% 傷害。' },
  nightfire: { tree: 'ember', name: '焚夜', kind: 'active', lv: 16, x: 0, y: 3, el: 'fire', cost: 55, cd: 28, coef: [1.15, 1.35, 1.55, 1.8, 2.1], cast: 'channel', dur: .5, at: .6, range: 6, self: 1, ult: 1, desc: r => `召來持續 3 秒的火雨，籠罩周圍 6 公尺，共九波，每波 ${P(r.coef)} 傷害。`, m3: '被燒到的敵人 6 秒內承受傷害提高 20%。', m5: '火雨期間不會受傷，最後一波造成四倍傷害。' },
  cinder: { tree: 'ember', name: '餘燼', kind: 'passive', lv: 2, x: 1, y: 0, desc: r => `燃燒傷害提高 ${r.r * 22}%。`, m3: '燃燒時間延長 2 秒。', m5: '燃燒可以暴擊。' },
  wildfire: { tree: 'ember', name: '燎原', kind: 'passive', lv: 6, x: 1, y: 1, desc: r => `火焰傷害提高 ${r.r * 6}%。`, m3: '燃燒中的敵人死亡時，火會蔓延到附近敵人。', m5: '蔓延時附帶一次 120% 的爆炸。' },
  heart: { tree: 'ember', name: '灼心', kind: 'passive', lv: 12, x: 1, y: 2, desc: r => `生命低於一半時，造成的傷害提高 ${r.r * 6}%。`, m3: '普通攻擊吸取 1.5% 傷害為生命。', m5: '擊殺敵人回復 3% 生命。' },
  // ---------------- 靜潮
  shard: { tree: 'tide', name: '冰稜', kind: 'active', lv: 1, x: 0, y: 0, el: 'frost', cost: 12, cd: 3.2, coef: [.8, .92, 1.05, 1.2, 1.38], cast: 'thrust', dur: .4, at: .45, range: 10, desc: r => `射出三道會穿透的冰稜，每道造成 ${P(r.coef)} 傷害，並使敵人緩速 30%。`, m3: '冰稜增加為五道。', m5: '冰稜到達盡頭後會折返。' },
  bloom: { tree: 'tide', name: '霜華', kind: 'active', lv: 4, x: 0, y: 1, el: 'frost', cost: 24, cd: 10, coef: [1.4, 1.65, 1.95, 2.25, 2.6], cast: 'nova', dur: .45, at: .55, range: 4.4, self: 1, desc: r => `在腳下綻開一朵霜花，對 4.4 公尺內的敵人造成 ${P(r.coef)} 傷害並凍結 1.6 秒。`, m3: '凍結延長 0.7 秒，並留下霜地。', m5: '一秒後霜花碎裂，再造成 170% 傷害。' },
  mirror: { tree: 'tide', name: '凝鏡', kind: 'active', lv: 9, x: 0, y: 2, el: 'frost', cost: 26, cd: 16, coef: [.28, .34, .41, .48, .56], cast: 'raise', dur: .35, at: .5, range: 6, self: 1, desc: r => `凝出環身冰鏡，吸收相當於最大生命 ${P(r.coef)} 的傷害，持續 8 秒。`, m3: '受擊時反射冰稜。', m5: '冰鏡碎裂或結束時凍結周圍敵人。' },
  winter: { tree: 'tide', name: '凜冬之潮', kind: 'active', lv: 16, x: 0, y: 3, el: 'frost', cost: 50, cd: 26, coef: [4.6, 5.4, 6.3, 7.3, 8.5], cast: 'slash', dur: .6, at: .55, range: 14, ult: 1, desc: r => `喚來一道橫掃前方 15 公尺的冰潮，造成 ${P(r.coef)} 傷害並凍結 2 秒。`, m3: '冰潮到盡頭後會退回來，再造成一半傷害。', m5: '被凍結的敵人解凍時碎裂，造成 300% 傷害。' },
  shatter: { tree: 'tide', name: '碎冰', kind: 'passive', lv: 2, x: 1, y: 0, desc: r => `對緩速或凍結的敵人，傷害提高 ${r.r * 5}%。`, m3: '對凍結的敵人暴擊率提高 20%。', m5: '凍結的敵人死亡時炸開，造成 150% 傷害。' },
  coldbone: { tree: 'tide', name: '寒骨', kind: 'passive', lv: 6, x: 1, y: 1, desc: r => `冰霜傷害提高 ${r.r * 6}%，防禦提高 ${r.r * 5}%。`, m3: '被緩速的敵人造成的傷害降低 15%。', m5: '每 10 秒自動獲得一層抵擋一擊的薄冰。' },
  stillwater: { tree: 'tide', name: '靜水', kind: 'passive', lv: 12, x: 1, y: 2, desc: r => `燈油回復提高 ${r.r * 14}%。`, m3: '站著不動時燈油回復加倍。', m5: '所有技能冷卻縮短 12%。' },
  // ---------------- 星霆
  blink: { tree: 'storm', name: '躍雷步', kind: 'active', lv: 1, x: 0, y: 0, el: 'storm', cost: 12, cd: 5, coef: [1.1, 1.3, 1.5, 1.75, 2.0], cast: 'dash', dur: .18, at: .01, range: 5.5, desc: r => `化為雷光突進 5.5 公尺，對穿過的敵人造成 ${P(r.coef)} 傷害，期間無敵。`, m3: '可儲存兩次。', m5: '原地留下一道雷影，半秒後炸開造成 160% 傷害。' },
  chain: { tree: 'storm', name: '連環霆', kind: 'active', lv: 4, x: 0, y: 1, el: 'storm', cost: 18, cd: 5, coef: [1.5, 1.75, 2.0, 2.3, 2.6], cast: 'thrust', dur: .4, at: .45, range: 9, desc: r => `放出在敵人之間跳躍的閃電，最多跳 ${3 + r.r} 次，每次造成 ${P(r.coef)} 傷害。`, m3: '可以在同一個敵人身上來回跳。', m5: '每次命中暈眩 0.5 秒。' },
  nail: { tree: 'storm', name: '星釘', kind: 'active', lv: 9, x: 0, y: 2, el: 'storm', cost: 24, cd: 14, coef: [.55, .64, .74, .85, .98], cast: 'raise', dur: .4, at: .5, range: 9, desc: r => `釘下一枚星釘 8 秒，每 0.5 秒電擊 6.5 公尺內的敵人，造成 ${P(r.coef)} 傷害。`, m3: '一次釘下兩枚。', m5: '星釘與自己之間牽起雷線，碰到的敵人會受傷。' },
  myriad: { tree: 'storm', name: '萬霆', kind: 'active', lv: 16, x: 0, y: 3, el: 'storm', cost: 52, cd: 27, coef: [1.35, 1.58, 1.85, 2.15, 2.5], cast: 'channel', dur: .5, at: .5, range: 8, self: 1, ult: 1, desc: r => `召下十四道落雷，隨機劈向 8 公尺內的敵人，每道造成 ${P(r.coef)} 傷害。`, m3: '落雷增加為二十二道。', m5: '最後降下一道 600% 傷害的星雷。' },
  spark: { tree: 'storm', name: '靜電', kind: 'passive', lv: 2, x: 1, y: 0, desc: r => `每命中 ${9 - r.r} 次，向附近敵人放出一道 90% 傷害的電弧。`, m3: '電弧會跳向第二個敵人。', m5: '電弧必定暴擊。' },
  overload: { tree: 'storm', name: '過載', kind: 'passive', lv: 6, x: 1, y: 1, desc: r => `雷電傷害提高 ${r.r * 6}%，暴擊率提高 ${r.r * 1.5}%。`, m3: '被感電的敵人承受暴擊時，傷害再提高 25%。', m5: '暴擊縮短所有技能冷卻 0.3 秒。' },
  swift: { tree: 'storm', name: '疾星', kind: 'passive', lv: 12, x: 1, y: 2, desc: r => `移動速度提高 ${r.r * 2}%，攻擊速度提高 ${r.r * 3}%。`, m3: '閃避的冷卻縮短 25%。', m5: '閃避後 2.5 秒內攻擊速度提高 25%。' },
};
export const SKILL_ORDER = { ember: ['arc', 'meteor', 'wheel', 'nightfire', 'cinder', 'wildfire', 'heart'], tide: ['shard', 'bloom', 'mirror', 'winter', 'shatter', 'coldbone', 'stillwater'], storm: ['blink', 'chain', 'nail', 'myriad', 'spark', 'overload', 'swift'] };
/** 學習 r 階需要的等級 */
export const reqLv = (id, r) => SKILLS[id].lv + (r - 1) * 2;
export const skillAt = (id, r) => { const s = SKILLS[id]; return { r, coef: s.coef ? s.coef[Math.min(4, Math.max(0, r - 1))] : 0 }; };

export const LAMP_SKILLS = [
  { id: 'l1', name: '螢火', lamp: 1, desc: '螢會自己射出追蹤敵人的光點。每點亮一座燈，光點就更亮。' },
  { id: 'l2', name: '拾光', lamp: 2, desc: '自動拾取附近的掉落物；擊殺敵人時回復 2% 生命。' },
  { id: 'l3', name: '護燈', lamp: 3, desc: '生命低於四分之一時，燈火迸發：回復 30% 生命並震開敵人。每 90 秒一次。' },
  { id: 'l4', name: '長明', lamp: 4, desc: '戰鬥累積燈火。滿了之後可以釋放：八秒內時間變慢、技能冷卻歸零、傷害提高 40%。' },
];
