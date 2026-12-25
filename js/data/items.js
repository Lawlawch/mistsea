// 裝備資料：部位、稀有度、基底、詞綴、傳說、套裝、燈芯
export const SLOTS = [['weapon', '武器'], ['head', '頭冠'], ['body', '衣甲'], ['hands', '護手'], ['feet', '戰靴'], ['ring', '戒指'], ['charm', '護符'], ['wick', '燈芯']];
export const SLOT_NAME = Object.fromEntries(SLOTS);
export const RAR = [{ n: '凡品', c: '#b9b0a6', x: 0xb9b0a6, m: 1 }, { n: '良品', c: '#8fd08a', x: 0x7fd07a, m: 1.08 }, { n: '珍品', c: '#7fb8f5', x: 0x5fa8ff, m: 1.17 }, { n: '絕品', c: '#cf9cf5', x: 0xb974f5, m: 1.27 }, { n: '傳說', c: '#ffb04a', x: 0xff9a30, m: 1.4 }];
export const WTYPE = {
  sword: { n: '劍', main: ['str', 'dex'], t: [.42, .42, .54], coef: [1, 1, 1.6], reach: 2.35, arc: 1.25, oil: 4, spd: 1, desc: '均衡，第三擊跳劈範圍較大' },
  twin: { n: '雙刃', main: ['dex'], t: [.29, .29, .44], coef: [.66, .66, 1.4], reach: 2.05, arc: 1.1, oil: 2.6, spd: 1.06, desc: '出手極快，第三擊雙刃交斬' },
  scythe: { n: '鐮', main: ['str'], t: [.6, .6, .82], coef: [1.45, 1.45, 2.3], reach: 2.9, arc: 1.75, oil: 5.5, spd: .97, desc: '範圍廣、單下重，第三擊迴旋' },
  staff: { n: '法杖', main: ['int'], t: [.46, .46, .62], coef: [.95, .95, 1.7], reach: 9.5, arc: 0, oil: 4, spd: 1, desc: '遠程光彈，第三擊會炸開' },
};
export const TIER_NAMES = {
  sword: ['補網刀', '港衛劍', '霜紋劍', '觀星長劍', '白燼劍'], twin: ['剖魚雙刀', '楓葉雙刃', '薄冰雙刃', '流星雙刃', '灰羽雙刃'], scythe: ['蘆葦鐮', '收穫鐮', '寒月鐮', '蝕星鐮', '無燈鐮'], staff: ['漂流木杖', '祭鹿杖', '冰鐘杖', '渾天杖', '燼心杖'],
  head: ['粗布額帶', '擺渡斗笠', '霜角盔', '星冠', '餘燼冠'], body: ['舊長衣', '獵戶皮衣', '霜紋重衣', '星官長袍', '守燈白衣'], hands: ['纏手布', '皮護手', '鱗甲護手', '星紋手套', '灰鋼手甲'], feet: ['草鞋', '鹿皮靴', '踏雪靴', '輕星履', '燼步靴'],
  ring: ['銅指環', '楓木戒', '霜銀戒', '星砂戒', '白金戒'], charm: ['貝殼護符', '鹿骨護符', '小鐘護符', '星盤護符', '名牌護符'], wick: ['棉燈芯', '松脂燈芯', '冰絲燈芯', '星砂燈芯', '骨白燈芯'],
};
export const TIER_LV = [1, 6, 11, 16, 21];
// 詞綴：min/max 為 iLv 的函式；pct 顯示百分比
const r = (a, b, k = 0) => [a, b, k];
export const AFFIX = {
  str: { n: '力量', p: '勇', v: r(2, 4, .42), s: 'all' }, dex: { n: '靈巧', p: '巧', v: r(2, 4, .42), s: 'all' }, int: { n: '靈思', p: '慧', v: r(2, 4, .42), s: 'all' }, vit: { n: '體魄', p: '韌', v: r(2, 4, .42), s: 'all' },
  hp: { n: '生命', p: '厚', v: r(10, 18, 3), s: ['head', 'body', 'hands', 'feet', 'ring', 'charm'] }, oil: { n: '燈油上限', p: '盈', v: r(5, 10, .7), s: ['head', 'body', 'ring', 'charm', 'wick'] }, def: { n: '防禦', p: '堅', v: r(3, 6, .95), s: ['head', 'body', 'hands', 'feet', 'charm'] },
  crit: { n: '暴擊率', p: '銳', pct: 1, v: r(.02, .055), s: ['weapon', 'hands', 'ring', 'head', 'charm'] }, cdmg: { n: '暴擊傷害', p: '裂', pct: 1, v: r(.1, .28), s: ['weapon', 'hands', 'ring', 'charm'] }, aspd: { n: '攻擊速度', p: '疾', pct: 1, v: r(.03, .08), s: ['weapon', 'hands', 'ring'] }, cdr: { n: '冷卻縮減', p: '流', pct: 1, v: r(.03, .075), s: ['head', 'ring', 'charm', 'wick'] }, move: { n: '移動速度', p: '風', pct: 1, v: r(.03, .08), s: ['feet'] },
  fire: { n: '火焰傷害', p: '熾', pct: 1, v: r(.06, .18), s: ['weapon', 'ring', 'charm', 'wick', 'hands'] }, frost: { n: '冰霜傷害', p: '凜', pct: 1, v: r(.06, .18), s: ['weapon', 'ring', 'charm', 'wick', 'hands'] }, storm: { n: '雷電傷害', p: '霆', pct: 1, v: r(.06, .18), s: ['weapon', 'ring', 'charm', 'wick', 'hands'] },
  all: { n: '所有傷害', p: '絕', pct: 1, v: r(.04, .1), s: ['weapon', 'ring', 'charm', 'wick'] }, basic: { n: '普攻傷害', p: '武', pct: 1, v: r(.08, .22), s: ['weapon', 'hands', 'ring'] }, skill: { n: '技能傷害', p: '靈', pct: 1, v: r(.06, .16), s: ['weapon', 'head', 'charm', 'wick'] },
  leech: { n: '擊中回復生命', p: '渴', v: r(1, 2, .22), s: ['weapon', 'hands', 'ring'] }, regen: { n: '每秒回復生命', p: '息', v: r(.6, 1.4, .2), s: ['body', 'charm', 'feet'] }, oreg: { n: '燈油回復', p: '泉', pct: 1, v: r(.08, .22), s: ['head', 'wick', 'charm', 'body'] }, dr: { n: '傷害減免', p: '護', pct: 1, v: r(.02, .045), s: ['body', 'head', 'feet'] }, gold: { n: '燭幣獲得', p: '富', pct: 1, v: r(.1, .3), s: ['ring', 'feet', 'charm'] }, luck: { n: '尋寶機率', p: '幸', pct: 1, v: r(.08, .24), s: ['ring', 'charm', 'head', 'feet'] }, pot: { n: '藥效', p: '藥', pct: 1, v: r(.12, .35), s: ['body', 'charm'] },
};
export const SETS = {
  keeper: { n: '守燈人遺裝', c: '#ffb070', slots: ['head', 'body', 'hands', 'feet'], names: ['守燈人的燈帽', '守燈人的長衣', '守燈人的手套', '守燈人的木履'], b2: { t: '生命 +15%，每點亮一座燈塔再 +3%', s: { hpP: .15 } }, b4: { t: '螢火傷害加倍；護燈冷卻縮短為 40 秒' }, lv: 1 },
  bell: { n: '霜鐘誓約', c: '#9fdcff', slots: ['head', 'body', 'hands', 'feet'], names: ['誓約鐘盔', '誓約鐘甲', '誓約手甲', '誓約重靴'], b2: { t: '冰霜傷害 +20%，防禦 +20%', s: { frost: .2, defP: .2 } }, b4: { t: '凍結敵人時，敲響一圈 140% 傷害的鐘聲（每 2 秒一次）' }, lv: 11 },
  meteor: { n: '墜星觀測', c: '#d3a8ff', slots: ['head', 'body', 'hands', 'feet'], names: ['觀測者星冠', '觀測者長袍', '觀測者指套', '觀測者軟靴'], b2: { t: '技能傷害 +15%，冷卻縮減 +8%', s: { skill: .15, cdr: .08 } }, b4: { t: '施放技能後，下一次普攻降下三顆墜星，各造成 110% 傷害' }, lv: 16 },
};
// 傳說：eff 為效果代號
export const UNIQ = {
  returntide: { n: '歸潮', slot: 'weapon', type: 'sword', lv: 5, glow: 0x7fd8ff, eff: '第四次命中時斬出一道 130% 傷害的潮刃。', lore: '刀身上刻著一行小字：「潮水會回來，人也會。」後半句被磨掉了一半。', fix: { crit: .06, str: 1 } },
  silence: { n: '無聲', slot: 'weapon', type: 'scythe', lv: 12, glow: 0xb8c8e8, eff: '對生命低於 25% 的敵人造成雙倍傷害。', lore: '揮下去的時候聽不見風。聽見的人都已經不在了。', fix: { str: 1.4, cdmg: .25 } },
  twinfly: { n: '雙生螢', slot: 'weapon', type: 'twin', lv: 7, glow: 0xfff08a, eff: '閃避後三秒內，攻擊速度提高 35%。', lore: '兩把刀是同一對姊妹打的。她們約好，誰先忘記，另一個就把刀送回來。', fix: { dex: 1.4, aspd: .06 } },
  starfall: { n: '觀隕之杖', slot: 'weapon', type: 'staff', lv: 17, glow: 0xffb8ff, eff: '普攻命中有 20% 機率墜下一顆 150% 傷害的星。', lore: '杖頭的鏡片裡，永遠停在天空掉下來的那一刻。', fix: { int: 1.5, all: .08 } },
  apron: { n: '苔姑的圍裙', slot: 'body', lv: 6, eff: '站著不動時，每秒回復 3% 生命。', lore: '口袋裡有一截紅線、半塊糖，還有一張摺得很小的紙：「買鞋底」。', fix: { hp: 1.5, vit: 1.2 } },
  branch: { n: '銜枝之冠', slot: 'head', lv: 10, eff: '閃避時留下落葉幻影，吸引敵人並在 1.5 秒後炸開，造成 160% 傷害。', lore: '楓枝還是綠的。他說過，等葉子落完就回家。', fix: { dex: 1.2, crit: .05 } },
  snowhear: { n: '聽雪', slot: 'ring', lv: 13, eff: '對凍結的敵人必定暴擊。', lore: '戴上它就聽不見別人說話，只聽得見雪。', fix: { frost: .18, cdmg: .2 } },
  ferry: { n: '擺渡人之靴', slot: 'feet', lv: 5, eff: '移動會累積水紋，滿了之後下一次普攻傷害提高 150%。', lore: '鞋底磨得很平。他走過的路大多不是路。', fix: { move: .1, dex: 1 } },
  sleepless: { n: '不眠', slot: 'charm', lv: 14, eff: '冷卻縮減 +18%，但最大生命 −15%。', lore: '「只要不睡著，就不會忘記。」紙條背面寫滿了同一個名字，最後幾個字已經不成形。', fix: { cdr: .06, int: 1.4 } },
  burntag: { n: '燒盡的名牌', slot: 'charm', lv: 20, eff: '受到致命傷害時，改為回復 40% 生命並燃燒四周。每 120 秒一次。', lore: '名字的地方燒出了一個洞。從洞裡看出去，天空是亮的。', fix: { vit: 1.5, fire: .15 } },
  three: { n: '三百年', slot: 'ring', lv: 18, eff: '每點亮一座燈塔，所有傷害提高 5%。', lore: '戒圈內側刻著三百道刻痕。第一道刻得很用力，後來就只是習慣了。', fix: { all: .08, str: 1, int: 1 } },
  paperlamp: { n: '小滿的紙燈籠', slot: 'charm', lv: 4, eff: '光照範圍變大；尋寶機率 +25%。', lore: '糊得歪歪的，燈面上畫了兩個手牽手的人。大的那個沒有畫臉。', fix: { luck: .25, vit: 1.2 } },
  gauntlet: { n: '岑家手甲', slot: 'hands', lv: 15, eff: '暈眩、凍結中的敵人承受的傷害提高 25%。', lore: '內襯縫過很多次。最小的那排針腳，看起來是孩子的手藝。', fix: { str: 1.3, basic: .2 } },
  spoon: { n: '餘溫', slot: 'hands', lv: 9, eff: '使用藥水後六秒內，傷害提高 25%。', lore: '木匙的柄纏成的護手，握久了會燙。', fix: { pot: .35, hp: 1.2 } },
};
export const WICKS = {
  moss: { n: '苔芯', lv: 6, c: 0x9dff90, eff: '普攻命中有 25% 機率放出兩顆追蹤孢子，各造成 45% 傷害。', lore: '燒起來有雨後泥土的味道。', fix: { vit: 1.2, regen: 1.2 } },
  maple: { n: '楓芯', lv: 11, c: 0xff9a4a, eff: '閃避時捲起落葉旋風，造成 110% 傷害。', lore: '火光裡看得見葉子在落，一直落。', fix: { dex: 1.3, move: .05 } },
  bell: { n: '鐘芯', lv: 16, c: 0x9fe4ff, eff: '每 8 秒敲響一圈鐘聲，造成 120% 傷害並暈眩 0.8 秒。', lore: '它有聲音，只是要很安靜才聽得到。', fix: { frost: .16, def: 1.3 } },
  star: { n: '星芯', lv: 21, c: 0xe0a8ff, eff: '施放技能有 18% 機率不進入冷卻。', lore: '燈焰的影子投在牆上，是一張很舊的星圖。', fix: { int: 1.3, cdr: .06 } },
  ember: { n: '燼芯', lv: 26, c: 0xff6a3a, eff: '普攻附加 30% 火焰傷害；生命越低，傷害越高，最多 +35%。', lore: '燒的是誰的事，已經沒有人說得出來。', fix: { all: .1, str: 1.2, int: 1.2 } },
};
export const FOODS = [
  { id: 'soup', n: '魚骨豆腐湯', d: '最大生命 +12%', s: { hpP: .12 }, g: 20 }, { id: 'stew', n: '紅楓燉肉', d: '所有傷害 +8%', s: { all: .08 }, g: 30 }, { id: 'tea', n: '螢草茶', d: '燈油回復 +35%', s: { oreg: .35 }, g: 25 }, { id: 'cake', n: '桂花糕', d: '獲得經驗 +12%', s: { xpP: .12 }, g: 40 },
];
