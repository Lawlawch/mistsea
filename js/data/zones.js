// 地圖資料：版面、色盤、光線、植被、怪物、寶箱、石燈籠、記憶殘片
const n = (id, x, z, r, h = 0, o = {}) => ({ id, x, z, r, h, ...o });
const l = (a, b, w = 4.5, o = {}) => ({ a, b, w, ...o });
const br = (a, b, w = 3.2, o = {}) => ({ a, b, w, type: 'bridge', ...o });

export const ZONES = {
  // ============================================================ 序章
  shore: {
    id: 'shore', name: '霧岸', sub: '沒有人記得的沙灘', lv: [1, 2], music: 'shore', weather: 'mote', amb: 'sea',
    pal: { ga: 0x3f5862, gb: 0x506e74, gc: 0x34505c, pa: 0x6c747a, pb: 0x8b9092, ec: 0xa3b0b0, cl: [0x4d5c6a, 0x3b4856, 0x232c3a], m1: 0x16253a, m2: 0x54748f, m3: 0xa6c8da, mist: 0x2b4260 },
    light: { sun: [0xa8c4f4, 2.5], dir: [-.5, 1, .3], hemi: [0x7898c8, 0x28323f, 1.9], rim: 0x9fc4ff }, post: { exposure: 1.08, wisp: .16, gain: 0xf4f8ff, lift: 0x00040c },
    mist: { y: -2.3, h: 3 }, grass: { n: 2.6, h: .4, tip: 0x86b8ae, th: .42 }, islets: 12,
    nodes: [n('beach', 0, 0, 8), n('reef', 7, -17, 6.5, .2), n('ruin', -6, -34, 9, .8), n('side', -24, -30, 5, .4), n('gate', 8, -52, 8.5, 1.2), n('dock', 24, -60, 5, .6)],
    links: [l('beach', 'reef', 5), l('reef', 'ruin', 5, { curve: 3 }), l('ruin', 'side', 3.6), l('ruin', 'gate', 5, { curve: -3 }), br('gate', 'dock', 3)],
    fixed: [{ p: 'boat', x: -4.5, z: 3, ry: 2.2 }, { p: 'crate', x: -5.6, z: -1.2 }, { p: 'barrel', x: 4.8, z: 3.6 }, { p: 'pillarB', x: -11, z: -37, ry: .4 }, { p: 'gate', x: 2.6, z: -44.5, ry: -.6 }, { p: 'stele', x: -10.5, z: -31, ry: .5 }, { p: 'stele', x: -12, z: -33.4, ry: .7 }, { p: 'boat', x: 28.5, z: -61.5, ry: .3 }, { p: 'lamp', x: 22, z: -57.4, ry: .6 }, { p: 'sign', x: 4.2, z: -47.6, ry: -.4 }],
    scatter: [{ p: 'rockB', n: .035, where: 'edge', p2: .5 }, { p: 'rockA', n: .06, where: 'edge', p2: .6 }, { p: 'drytree', n: .02, where: 'edge', p2: .7, s: [.8, 1.1] }, { p: 'rockS', n: .1, p2: .4 }, { p: 'reed', n: .22, where: 'edge', p2: .5 }, { p: 'stele', n: .01, where: 'open', p2: .5 }],
    start: { x: 0, z: 2, a: Math.PI }, lanterns: [{ id: 'shore1', x: -4, z: -31, name: '霧岸殘亭' }],
    spawns: [{ at: 'reef', lv: 1, pack: { slime: 3 }, id: 's1' }, { at: 'ruin', lv: 1, pack: { slime: 5 }, id: 's2', dx: 2, dz: -3 }, { at: 'side', lv: 1, pack: { slime: 2 } }, { at: 'gate', lv: 2, pack: { bigslime: 1, slime: 3 }, id: 'boss0' }],
    chests: [{ id: 'sh1', x: -25, z: -31.5, tier: 0 }], npcs: [{ id: 'helm', x: 25.2, z: -57.6, a: -1.2 }],
  },
  // ============================================================ 據點
  hub: {
    id: 'hub', name: '燼港', sub: '最後一座還有燈火的港口', safe: true, music: 'hub', weather: 'ember', amb: 'harbor',
    pal: { ga: 0x5c6650, gb: 0x727858, gc: 0x4c5a4c, pa: 0x7c7472, pb: 0xaaa096, cob: 1, ec: 0x8f8868, cl: [0x625a66, 0x4a4452, 0x2a2636], m1: 0x2a2850, m2: 0x82699c, m3: 0xf2b094, mist: 0x4a4070 },
    light: { sun: [0xffb488, 3.0], dir: [-.85, .8, .35], hemi: [0x9486cc, 0x43303f, 1.8], rim: 0xffb890 }, post: { exposure: 1.04, sat: 1.12, gain: 0xfff6ee, lift: 0x060010 },
    mist: { y: -2.9, h: 2.4 }, grass: { n: 3.2, h: .36, tip: 0xb4b878, th: .4 }, islets: 12,
    nodes: [n('plaza', 0, 0, 12.5, 0, { plaza: 8.5 }), n('north', 0, -21, 10.5, 1.5, { plaza: 4 }), n('light', 3, -41, 9.5, 3.4, { plaza: 3 }), n('east', 22, -4, 10, .5, { plaza: 4 }), n('west', -22, -3, 10, .3, { plaza: 4 }), n('south', 0, 18, 8.5, -.2, { plaza: 4 }), n('pier', 0, 41, 5, -.3), n('nook', 20, 17, 6.5, 0), n('well', -20, 18, 6, -.2), n('stones', 23, -26, 7, 2.2)],
    links: [l('plaza', 'north', 6, { path: 1.8 }), l('north', 'light', 5, { path: 1.6 }), l('plaza', 'east', 6, { path: 1.8 }), l('plaza', 'west', 6, { path: 1.8 }), l('plaza', 'south', 6, { path: 1.8 }), br('south', 'pier', 3.6), l('south', 'nook', 4, { curve: 2 }), l('south', 'well', 4, { curve: -2 }), l('north', 'stones', 4, { curve: -2 })],
    fixed: [{ p: 'well', x: 0, z: -1.5 }, { p: 'abwell', x: -21.5, z: 19.5 }, { p: 'houseInn', x: -23, z: -8.5, ry: .12 }, { p: 'houseSmith', x: 25, z: -10, ry: -.16 }, { p: 'forge', x: 20.5, z: -4.6, ry: -.4 }, { p: 'houseBook', x: -5.6, z: -27.4, ry: .1 }, { p: 'houseS', x: 7.6, z: -27, ry: -.2 }, { p: 'houseS', x: 28.5, z: 2.5, ry: -1.1 }, { p: 'houseS', x: -29, z: 2.2, ry: 1.0 }, { p: 'stall', x: 8.2, z: -6.6, ry: -.55 },
      ...[[-6.5, 6.8, 0], [6.8, 6.4, 3.1], [-7.4, -6.4, 0], [3.8, -11.6, 3.1], [-3.6, 13.2, 0], [4.6, 20, 3.1], [-14.5, -1.4, 0], [14.4, -.8, 3.1], [-5, -17, 0], [6, -33.4, 3.1], [-3.2, -36.6, 0], [2.8, 38, 3.1], [17.6, 13.8, 0], [19.4, -22.6, 0], [-18, 14.8, 3.1]].map(([x, z, ry]) => ({ p: 'lamp', x, z, ry })),
      { p: 'boat', x: 4.8, z: 43, ry: .2, y: -.7 }, { p: 'boat', x: 25.4, z: 21, ry: 2.4 }, { p: 'net', x: 22.4, z: 13.2, ry: -.5 }, { p: 'net', x: 24.6, z: 15.4, ry: -.9 }, { p: 'crate', x: -3.6, z: 20.6 }, { p: 'crate', x: -4.6, z: 21.4 }, { p: 'barrel', x: -3.5, z: 22.2 }, { p: 'barrel', x: 17.4, z: -7.6 }, { p: 'crate', x: 27.6, z: -5.6 }, { p: 'barrel', x: -18.2, z: -9.4 }, { p: 'cat', x: -17.4, z: -5.4, ry: 2 }, { p: 'fence', x: -26, z: 5.6, ry: .5 }, { p: 'fence', x: 9, z: 9.6, ry: .8 }, { p: 'sign', x: 3.4, z: 14.6, ry: -.3 },
      ...[[20, -28.6], [22, -30], [24.4, -30.2], [26.6, -28.8], [21, -25.8], [23.4, -27], [25.8, -25.8], [27.8, -26]].map(([x, z], i) => ({ p: 'stele', x, z, ry: (i % 3 - 1) * .16 }))],
    scatter: [{ p: 'pineS', n: .03, where: 'edge', p2: .55, s: [.9, 1.5], tint: 0 }, { p: 'rockA', n: .04, where: 'edge', p2: .5 }, { p: 'rockS', n: .08, p2: .3 }, { p: 'mapleY', n: .012, where: 'edge', p2: .8, s: [.8, 1] }],
    start: { x: 0, z: 37, a: Math.PI }, lanterns: [{ id: 'hub', x: -3.4, z: 3.4, name: '燼港廣場' }], lighthouse: { x: 3, z: -44.5, lit: true, h: 9 },
    npcs: [{ id: 'granny', x: -19.2, z: -5.2, a: .3 }, { id: 'smith', x: 22.2, z: -5.6, a: -.5 }, { id: 'scribe', x: -2.4, z: -23.6, a: .2 }, { id: 'kid', x: 3.2, z: 4.4, a: .4 }, { id: 'helm', x: 2, z: 38.6, a: -2.6 }, { id: 'trader', x: 6.6, z: -8.6, a: -.4 }],
    abyss: { x: -21.5, z: 19.5 },
  },
  // ============================================================ 一章
  marsh: {
    id: 'marsh', name: '螢草濕原', sub: '光會長出來的地方', ch: 1, lv: [2, 6], music: 'marsh', weather: 'firefly', amb: 'swamp',
    pal: { ga: 0x1f4c4a, gb: 0x2e665a, gc: 0x193e48, pa: 0x4d564b, pb: 0x6b7661, ec: 0x63b098, cl: [0x2e4e4e, 0x223a40, 0x12222a], m1: 0x0b222e, m2: 0x2c7a7e, m3: 0x90f4d6, mist: 0x16404a, plank: [0x3a3630, 0x6b5f4c] },
    light: { sun: [0x98d8e8, 1.9], dir: [-.4, 1, .4], hemi: [0x55a8b0, 0x182e32, 1.9], rim: 0x7ff0e0 }, post: { exposure: 1.08, sat: 1.15, bloom: .75, wisp: .16, gain: 0xf0fffa, lift: 0x00060a },
    mist: { y: -2.1, h: 2.8 }, grass: { n: 3.6, h: .5, tip: 0x74e4b4, glow: .1, th: .34 }, water: { y: -.42, c: 0x0c4450, c2: 0x3fb4a4 }, bump: .8, islets: 16,
    ponds: [{ x: -4, z: 12, r: 6, d: 1.1 }, { x: -30, z: 32, r: 4.5, d: 1 }, { x: 17, z: 3, r: 4.4, d: 1.1 }, { x: -46, z: 5, r: 4, d: 1.2 }, { x: 12, z: 37, r: 4, d: .9 }, { x: 35, z: 11, r: 3.6, d: 1.2 }],
    nodes: [n('dock', -60, 42, 7.5), n('a1', -42, 29, 9.5), n('a2', -23, 40, 8.5), n('b1', -26, 11, 10.5, .3), n('b2', -47, 1, 8.5, .5), n('c1', -3, 16, 10.5), n('c2', 13, 35, 9), n('d1', 17, 1, 10.5, .5), n('d2', 3, -17, 8.5, 1), n('e1', 37, 9, 8.5, .4), n('e2', 34, -17, 9, 1), n('f1', 57, -4, 7, .6), n('boss', 38, -46, 15.5, 1.5, { clear: 12.5 }), n('light', 38, -69, 9.5, 2.6, { clear: 4 })],
    links: [l('dock', 'a1', 5), l('a1', 'a2', 4), l('a1', 'b1', 5, { curve: 3 }), l('b1', 'b2', 4), l('b1', 'c1', 5, { curve: -3 }), l('c1', 'c2', 4), l('c1', 'd1', 5), l('c1', 'd2', 4, { curve: 2 }), l('d1', 'd2', 4), l('d1', 'e1', 4.5), l('d1', 'e2', 5, { curve: 2 }), br('e1', 'f1', 3), l('e2', 'boss', 5, { curve: 2 }), l('boss', 'light', 5)],
    fixed: [{ p: 'boat', x: -65.6, z: 45, ry: .5 }, { p: 'lamp', x: -57, z: 45.4, ry: 2 }, { p: 'log', x: -38.6, z: 34, ry: .6 }, { p: 'log', x: 20, z: -5.6, ry: 1.9 }, { p: 'mushA', x: 31, z: -60, s: 1.4 }, { p: 'mushA', x: 45.6, z: -61, s: 1.3, ry: 2 }, { p: 'mushA', x: 5.6, z: -21, s: 1.25 }],
    scatter: [{ p: 'mushA', n: .022, where: 'edge', s: [.7, 1.35] }, { p: 'mangrove', n: .03, where: 'edge', p2: .7, s: [.85, 1.25] }, { p: 'mushB', n: .04, where: 'edge', p2: .55 }, { p: 'glowf', n: .16, clump: .12, th: .6, p2: .6, s: [.8, 1.4] }, { p: 'reed', n: .3, where: 'edge', p2: .45 }, { p: 'mushC', n: .06, p2: .35 }, { p: 'rockA', n: .03, where: 'edge', p2: .4 }],
    start: { x: -60, z: 43, a: 2.4 }, lighthouse: { x: 38, z: -72.5, h: 8, style: { wall: 0x7d8f86, wall2: 0xb8c8b4, band: 0x2f7a72, roof: 0x24504e, trim: 0x6f8a5c } },
    lanterns: [{ id: 'marsh1', x: -58, z: 38, name: '濕原渡口' }, { id: 'marsh2', x: 2.6, z: 19.6, name: '螢沼棧道' }, { id: 'marsh3', x: 30.4, z: -14.6, name: '蕈林外緣' }],
    spawns: [{ at: 'a1', lv: 2, pack: { slime: 5 } }, { at: 'a2', lv: 2, pack: { slime: 3, shroom: 1 } }, { at: 'b1', lv: 3, pack: { shroom: 3, slime: 2 } }, { at: 'b2', lv: 3, pack: { moth: 3 } }, { at: 'c1', lv: 4, pack: { shroom: 2, moth: 2 }, dx: -3, dz: -2 }, { at: 'c2', lv: 4, pack: { shroom: 3 }, elite: 1 }, { at: 'd1', lv: 4, pack: { shroom: 3, moth: 2 } }, { at: 'd2', lv: 4, pack: { moth: 4 }, id: 'kidmoths' }, { at: 'e1', lv: 5, pack: { slime: 4, moth: 2 } }, { at: 'e2', lv: 5, pack: { shroom: 4, moth: 1 }, dz: -2, dx: 3 }, { at: 'f1', lv: 5, pack: { shroom: 2 }, elite: 1 }],
    chests: [{ id: 'ma1', x: -20, z: 44.4, tier: 0 }, { id: 'ma2', x: 16.6, z: 39.6, tier: 1 }, { id: 'ma3', x: 59.6, z: -7, tier: 1 }, { id: 'ma4', x: -51, z: -2.6, tier: 0 }, { id: 'ma5', x: 38.8, z: 14.2, tier: 0 }],
    frags: [{ id: 'm1', x: -50.6, z: 4.4 }, { id: 'm2', x: 41.6, z: 10.6 }, { id: 'm3', x: 60.6, z: -2 }],
    npcs: [{ id: 'kid', x: 2.6, z: -19.4, a: .2, when: 'kidlost' }], boss: { id: 'moss', x: 38, z: -50, lv: 6 },
  },
  // ============================================================ 二章
  maple: {
    id: 'maple', name: '鏽楓林', sub: '落不完的葉子', ch: 2, lv: [7, 11], music: 'maple', weather: 'leaf', amb: 'wind',
    pal: { ga: 0x6e4c35, gb: 0x835d3a, gc: 0x944530, pa: 0x8c7c6a, pb: 0xb4a48e, ec: 0xd08a42, cl: [0x62463b, 0x4a342f, 0x2c1c20], m1: 0x431c2c, m2: 0xc46848, m3: 0xffd698, mist: 0x7a3a38 },
    light: { sun: [0xffc880, 3.3], dir: [.75, .85, .35], hemi: [0xf0b088, 0x50303a, 1.5], rim: 0xffd090 }, post: { exposure: .98, sat: 1.1, gain: 0xfffaf0, lift: 0x080004 },
    mist: { y: -2.6, h: 3 }, grass: { n: 3.2, h: .44, tip: 0xe6a848, th: .4 }, islets: 15,
    nodes: [n('start', 0, 52, 8), n('a1', -16, 37, 9.5, .5), n('a2', -37, 46, 8.5, .3), n('a3', -35, 24, 9.5, 1), n('b1', -12, 14, 10.5, 1.5), n('b2', 13, 25, 9.5, 1.2), n('b3', 34, 35, 8.5, .8), n('c1', 8, -6, 10.5, 2.2, { plaza: 4 }), n('c2', 31, 4, 9.5, 2), n('c3', 52, 13, 7.5, 1.6), n('d1', -14, -21, 10.5, 3), n('d2', -37, -11, 9, 2.6), n('d3', -41, -34, 7, 3), n('e1', 8, -37, 9, 3.6), n('boss', 8, -64, 15.5, 4.4, { clear: 12.5, plaza: 6 }), n('light', 8, -88, 9.5, 5.4, { clear: 4 })],
    links: [l('start', 'a1', 5), l('a1', 'a2', 4, { curve: 2 }), l('a1', 'a3', 4.5), l('a3', 'b1', 5, { curve: 2 }), l('a1', 'b1', 4.5, { curve: -2 }), l('b1', 'b2', 4.5), l('b2', 'b3', 4), l('b1', 'c1', 5), l('b2', 'c1', 4.5, { curve: 2 }), l('c1', 'c2', 4.5), br('c2', 'c3', 3), l('c1', 'd1', 5, { curve: -2 }), l('d1', 'd2', 4), l('d2', 'd3', 3.8, { curve: 2 }), l('d1', 'e1', 5, { curve: 3 }), l('e1', 'boss', 5), l('boss', 'light', 5)],
    fixed: [{ p: 'gate', x: -7.6, z: 44.6, ry: .8 }, { p: 'gate', x: -1.4, z: 3.8, ry: -.76 }, { p: 'gate', x: 8, z: -46, ry: 0, s: 1.15 }, { p: 'deer', x: 2.6, z: -43, ry: .4 }, { p: 'deer', x: 13.4, z: -43, ry: -.4 }, { p: 'deer', x: 12.4, z: -11.4, ry: -.6 }, { p: 'ribbon', x: 2, z: -12.4, ry: .3 }, { p: 'ribbon', x: 4.6, z: -14, ry: .1 }, { p: 'ribbon', x: 0, z: -78.6, ry: .2 }, { p: 'ribbon', x: 16, z: -78.6, ry: -.2 }, { p: 'ribbon', x: -5, z: -66, ry: 1.2 }, { p: 'ribbon', x: 21, z: -66, ry: -1.2 }, { p: 'boat', x: -6, z: 56, ry: 2.3 }, { p: 'lamp', x: 3.6, z: 48, ry: 2 }],
    scatter: [{ p: 'maple', n: .034, where: 'edge', s: [.85, 1.3] }, { p: 'mapleY', n: .02, where: 'edge', p2: .8 }, { p: 'mapleR', n: .03, where: 'edge', p2: .7, s: [.85, 1.25] }, { p: 'ribbon', n: .012, where: 'edge', p2: .6 }, { p: 'leafpile', n: .12, p2: .5, s: [.8, 1.6] }, { p: 'stump', n: .016, p2: .4 }, { p: 'rockA', n: .03, where: 'edge', p2: .5 }, { p: 'rockS', n: .06, p2: .3 }],
    start: { x: 0, z: 53, a: 2.6 }, lighthouse: { x: 8, z: -91.5, h: 9, style: { wall: 0xc8a888, wall2: 0xf0dcc0, band: 0xa8382a, roof: 0x5c2c2a, trim: 0xc08a40 } },
    lanterns: [{ id: 'maple1', x: 3.2, z: 50.6, name: '楓林渡口' }, { id: 'maple2', x: 11.6, z: -3.4, name: '半山祭亭' }, { id: 'maple3', x: 4.4, z: -34, name: '落葉門前' }],
    spawns: [{ at: 'a1', lv: 7, pack: { wolf: 4 } }, { at: 'a2', lv: 7, pack: { wolf: 3, puppet: 1 } }, { at: 'a3', lv: 8, pack: { wolf: 3, puppet: 2 } }, { at: 'b1', lv: 8, pack: { puppet: 4 } }, { at: 'b2', lv: 8, pack: { puppet: 2, wolf: 3 } }, { at: 'b3', lv: 9, pack: { puppet: 3 }, elite: 1 }, { at: 'c2', lv: 9, pack: { shaman: 2, wolf: 3 } }, { at: 'c3', lv: 9, pack: { puppet: 2, shaman: 1 } }, { at: 'd1', lv: 10, pack: { puppet: 3, shaman: 1, wolf: 2 } }, { at: 'd2', lv: 10, pack: { wolf: 4, shaman: 1 }, elite: 1 }, { at: 'd3', lv: 10, pack: { puppet: 3 } }, { at: 'e1', lv: 11, pack: { wolf: 3, puppet: 2, shaman: 1 }, dx: 2, dz: -2 }],
    chests: [{ id: 'mp1', x: -41, z: 49.4, tier: 0 }, { id: 'mp2', x: 38, z: 38, tier: 1 }, { id: 'mp3', x: -41.4, z: -8, tier: 1 }, { id: 'mp4', x: 55, z: 9.4, tier: 0 }, { id: 'mp5', x: -39.6, z: 20, tier: 0 }],
    frags: [{ id: 'p1', x: 17.6, z: 28 }, { id: 'p2', x: 55.6, z: 15 }, { id: 'p3', x: -44, z: -36 }], boss: { id: 'stag', x: 8, z: -68, lv: 11 },
  },
  // ============================================================ 三章
  frost: {
    id: 'frost', name: '霜鐘山道', sub: '聽不見的鐘聲', ch: 3, lv: [12, 16], music: 'frost', weather: 'snow', amb: 'blizzard',
    pal: { ga: 0x9db4cc, gb: 0xc4d4e4, gc: 0x86a2c0, pa: 0x74859c, pb: 0x93a5ba, ec: 0xe6f2fc, cl: [0x5c7294, 0x46587c, 0x283654], m1: 0x22335c, m2: 0x7c9fce, m3: 0xeef8ff, mist: 0x5474a6 },
    light: { sun: [0xd4e4ff, 2.3], dir: [-.6, .9, .4], hemi: [0x8cb0f0, 0x56688e, 1.25], rim: 0xc8e4ff }, post: { exposure: .92, sat: 1.08, con: 1.08, bloom: .5, gain: 0xf6faff, lift: 0x000612 },
    mist: { y: -2.6, h: 3.2 }, grass: { n: 1.1, h: .34, tip: 0xe4f2fb, th: .5 }, islets: 16,
    nodes: [n('start', -60, 32, 8), n('a1', -41, 21, 9.5, .8), n('a2', -47, -3, 8.5, 1.2), n('a3', -20, 30, 9.5, 1), n('b1', -12, 7, 10.5, 2), n('b2', -27, -17, 8.5, 2.6), n('b3', 9, 27, 8.5, 1.6), n('c1', 16, 0, 9.5, 3, { plaza: 3.5 }), n('c2', 36, 15, 9.5, 3), n('c3', 57, 24, 7.5, 2.6), n('d1', 31, -17, 10.5, 4), n('d2', 8, -28, 9, 4.4), n('d3', 54, -13, 8, 4.2), n('e1', 34, -41, 8.5, 5), n('boss', 34, -67, 15.5, 6, { clear: 12.5, plaza: 5 }), n('light', 34, -91, 9.5, 7, { clear: 4 })],
    links: [l('start', 'a1', 5), l('a1', 'a2', 4), l('a1', 'a3', 4.5), l('a1', 'b1', 5, { curve: 3 }), l('a3', 'b1', 4.5), l('b1', 'b2', 4), l('a3', 'b3', 4, { curve: 2 }), br('b1', 'c1', 3.4), l('b3', 'c1', 4, { curve: 2 }), l('c1', 'c2', 4.5), l('c2', 'c3', 3.8), l('c1', 'd1', 5), l('d1', 'd2', 4), br('d1', 'd3', 3), l('d1', 'e1', 5), l('e1', 'boss', 5), l('boss', 'light', 5)],
    fixed: [{ p: 'bell', x: -15.6, z: 1.6, ry: .3 }, { p: 'bell', x: 20.4, z: -4.4, ry: -.4 }, { p: 'bell', x: 26, z: -81.4, ry: .4, s: 1.2 }, { p: 'bell', x: 42, z: -81.4, ry: -.4, s: 1.2 }, { p: 'torch', x: 31, z: -47.6 }, { p: 'torch', x: 37, z: -47.6 }, { p: 'torch', x: 12.8, z: 3.4 }, { p: 'torch', x: -56.6, z: 36 }, { p: 'boat', x: -65, z: 36, ry: .6 }, { p: 'kneel', x: 10, z: -32, ry: .3 }],
    scatter: [{ p: 'pine', n: .034, where: 'edge', s: [.85, 1.35] }, { p: 'pineS', n: .03, where: 'edge', p2: .6 }, { p: 'snowrock', n: .02, where: 'edge', p2: .6 }, { p: 'ice', n: .014, where: 'edge', p2: .8, s: [.7, 1.2] }, { p: 'iceS', n: .035, p2: .4 }, { p: 'snowmound', n: .05, p2: .5, s: [.7, 1.4] }, { p: 'rockA', n: .02, where: 'edge', p2: .4 }],
    start: { x: -60, z: 33, a: 2.1 }, lighthouse: { x: 34, z: -94.5, h: 10, style: { wall: 0x8496ae, wall2: 0xdce8f4, band: 0x3f6690, roof: 0x2c4262, trim: 0xb0945a } },
    lanterns: [{ id: 'frost1', x: -57, z: 29, name: '山腳渡口' }, { id: 'frost2', x: 19.4, z: 3, name: '半途鐘亭' }, { id: 'frost3', x: 30.6, z: -38.4, name: '鐘門之下' }],
    spawns: [{ at: 'a1', lv: 12, pack: { beetle: 4 } }, { at: 'a2', lv: 12, pack: { beetle: 2, ape: 1 } }, { at: 'a3', lv: 13, pack: { beetle: 3, ape: 1 } }, { at: 'b1', lv: 13, pack: { ape: 2, beetle: 2 } }, { at: 'b2', lv: 13, pack: { bellghost: 3 } }, { at: 'b3', lv: 14, pack: { ape: 2 }, elite: 1 }, { at: 'c2', lv: 14, pack: { bellghost: 3, beetle: 2 } }, { at: 'c3', lv: 14, pack: { ape: 2, bellghost: 1 } }, { at: 'd1', lv: 15, pack: { ape: 2, bellghost: 2, beetle: 2 } }, { at: 'd2', lv: 15, pack: { bellghost: 3 }, elite: 1 }, { at: 'd3', lv: 15, pack: { beetle: 5 } }, { at: 'e1', lv: 16, pack: { ape: 2, bellghost: 2 }, dz: -2, dx: 2 }],
    chests: [{ id: 'fr1', x: -51, z: -5.6, tier: 0 }, { id: 'fr2', x: 12.6, z: 30.6, tier: 1 }, { id: 'fr3', x: 4.4, z: -31, tier: 1 }, { id: 'fr4', x: 60, z: 27, tier: 0 }, { id: 'fr5', x: -23.4, z: 34, tier: 0 }],
    frags: [{ id: 'f1', x: -30.6, z: -20 }, { id: 'f2', x: 61, z: 22.6 }, { id: 'f3', x: 57.6, z: -15 }], boss: { id: 'bell', x: 34, z: -71, lv: 16 },
  },
  // ============================================================ 四章
  desert: {
    id: 'desert', name: '墜星荒原', sub: '寄不到的信', ch: 4, lv: [17, 21], music: 'desert', weather: 'stardust', amb: 'desert',
    pal: { ga: 0x6c527c, gb: 0x8a6890, gc: 0x5a4274, pa: 0x9c7c94, pb: 0xbc98a6, ec: 0xe8bc94, cl: [0x5e446e, 0x46325a, 0x281c3c], m1: 0x1a123c, m2: 0x644498, m3: 0xf4a8e4, mist: 0x3a2868 },
    light: { sun: [0xdcc0ff, 2.4], dir: [.5, 1, .45], hemi: [0x9474da, 0x40284e, 1.75], rim: 0xf0b8ff }, post: { exposure: 1.04, sat: 1.12, bloom: .7, gain: 0xfff6ff, lift: 0x05000c },
    mist: { y: -2.6, h: 3 }, grass: { n: 1.2, h: .4, tip: 0xc894d8, glow: .06, th: .52 }, islets: 16,
    nodes: [n('start', 58, 46, 8), n('a1', 37, 38, 11, .3), n('a2', 42, 14, 9, .6), n('a3', 12, 44, 10, 0), n('b1', 11, 20, 12, .8), n('b2', -14, 38, 9, .3), n('b3', -36, 28, 9, .5), n('c1', -12, 6, 10.5, 1.4, { plaza: 4 }), n('c2', -37, -1, 10.5, 1.2), n('c3', -60, 8, 7.5, 1), n('d1', 11, -13, 11.5, 2), n('d2', 36, -8, 9, 1.8), n('d3', 58, -20, 7.5, 2), n('e1', 0, -36, 9, 2.8), n('boss', 0, -64, 16.5, 3.4, { clear: 13.5, plaza: 7 }), n('light', 0, -89, 9.5, 4.4, { clear: 4 })],
    links: [l('start', 'a1', 5.5), l('a1', 'a2', 4.5), l('a1', 'a3', 5, { curve: 2 }), l('a1', 'b1', 5.5, { curve: -2 }), l('a3', 'b1', 5), l('a3', 'b2', 4.5), l('b2', 'b3', 4), l('b1', 'c1', 5.5), l('b2', 'c1', 4.5), l('c1', 'c2', 5), br('c2', 'c3', 3), l('b1', 'd1', 5), l('c1', 'd1', 5, { curve: 2 }), l('d1', 'd2', 4.5), br('d2', 'd3', 3), l('d1', 'e1', 5, { curve: 2 }), l('e1', 'boss', 5.5), l('boss', 'light', 5)],
    fixed: [{ p: 'armil', x: -16.4, z: .8 }, { p: 'arch', x: 0, z: -45.6 }, { p: 'arch', x: 25, z: 30, ry: 1.1 }, { p: 'armil', x: -11.6, z: -78, s: .9 }, { p: 'armil', x: 11.6, z: -78, s: .9 }, { p: 'meteor', x: 6, z: 24.6, s: 1.3 }, { p: 'bones', x: 41, z: 42, ry: .7, s: 1.3 }, { p: 'boat', x: 63.4, z: 49.6, ry: 2.6 }, { p: 'lamp', x: 55, z: 50, ry: .3 }],
    scatter: [{ p: 'star', n: .016, where: 'edge', s: [.7, 1.3] }, { p: 'starG', n: .014, where: 'edge', p2: .8 }, { p: 'starS', n: .05, p2: .4 }, { p: 'pillarB', n: .012, where: 'edge', p2: .7 }, { p: 'drytree', n: .016, where: 'edge', p2: .7 }, { p: 'meteor', n: .006, p2: .7, s: [.6, 1.1] }, { p: 'rockB', n: .02, where: 'edge', p2: .5, tint: 0 }, { p: 'bones', n: .005, p2: .7 }],
    start: { x: 58, z: 47, a: -2.2 }, lighthouse: { x: 0, z: -92.5, h: 10, style: { wall: 0x7a6490, wall2: 0xc8b0d4, band: 0xd0a040, roof: 0x3a2860, trim: 0xe0b860 } },
    lanterns: [{ id: 'desert1', x: 54.6, z: 43, name: '荒原渡口' }, { id: 'desert2', x: -8, z: 9.6, name: '渾天舊臺' }, { id: 'desert3', x: -3.8, z: -33, name: '觀星階下' }],
    spawns: [{ at: 'a1', lv: 17, pack: { scorp: 4 } }, { at: 'a2', lv: 17, pack: { scorp: 2, golem: 1 } }, { at: 'a3', lv: 18, pack: { scorp: 3, shade: 1 } }, { at: 'b1', lv: 18, pack: { golem: 2, scorp: 3 } }, { at: 'b2', lv: 18, pack: { shade: 3 } }, { at: 'b3', lv: 19, pack: { golem: 2 }, elite: 1 }, { at: 'c2', lv: 19, pack: { shade: 3, golem: 1 } }, { at: 'c3', lv: 19, pack: { shade: 2, scorp: 2 } }, { at: 'd1', lv: 20, pack: { golem: 2, shade: 2, scorp: 2 } }, { at: 'd2', lv: 20, pack: { shade: 3 }, elite: 1 }, { at: 'd3', lv: 20, pack: { scorp: 5 } }, { at: 'e1', lv: 21, pack: { golem: 2, shade: 3 }, dz: -2, dx: 3 }],
    chests: [{ id: 'de1', x: 46, z: 11, tier: 0 }, { id: 'de2', x: -40, z: 31.6, tier: 1 }, { id: 'de3', x: 39.6, z: -11.4, tier: 1 }, { id: 'de4', x: -63, z: 5, tier: 0 }, { id: 'de5', x: 8.4, z: 48.6, tier: 0 }],
    frags: [{ id: 'd1', x: -17.6, z: 42 }, { id: 'd2', x: -63.4, z: 11 }, { id: 'd3', x: 61.4, z: -22 }], boss: { id: 'star', x: 0, z: -69, lv: 21 },
  },
  // ============================================================ 五章
  tower: {
    id: 'tower', name: '白燼塔', sub: '第一盞燈', ch: 5, lv: [22, 26], music: 'tower', weather: 'ash', amb: 'void',
    pal: { ga: 0x96929a, gb: 0xb2aeb2, gc: 0x7f7b84, pa: 0xb8b2ae, pb: 0xd8d2cc, cob: 1, ec: 0xe8e4de, cl: [0x7e7a84, 0x5c5862, 0x34303a], m1: 0x1c181e, m2: 0x6e6872, m3: 0xf0c8a8, mist: 0x544e58, plank: [0x5a5458, 0x9a9496] },
    light: { sun: [0xffeedd, 2.3], dir: [-.5, .95, .4], hemi: [0xa8a8bc, 0x4c4450, 1.3], rim: 0xffd8c0 }, post: { exposure: .92, sat: .92, con: 1.1, bloom: .7, vig: .55, gain: 0xfff8f2, lift: 0x040204 },
    mist: { y: -2.6, h: 3.4 }, grass: { n: .7, h: .36, tip: 0xe8e2dc, th: .55 }, islets: 18,
    nodes: [n('start', 0, 62, 8), n('a1', 0, 43, 9.5, .6), n('a2', -23, 41, 8.5, .6), n('a3', 23, 41, 8.5, .6), n('b1', -32, 20, 9.5, 1.4), n('b2', 32, 20, 9.5, 1.4), n('b3', 0, 22, 9.5, 1.4), n('c1', 0, 1, 10.5, 2.4, { plaza: 5 }), n('c2', -26, -2, 9, 2.2), n('c3', 26, -2, 9, 2.2), n('d1', 0, -22, 9.5, 3.4), n('d2', -24, -25, 7.5, 3.6), n('e1', 0, -41, 8.5, 4.4), n('boss', 0, -68, 16.5, 5.2, { clear: 14, plaza: 9 }), n('light', 0, -94, 11, 6.4, { clear: 5, plaza: 4 })],
    links: [l('start', 'a1', 5, { path: 1.6 }), l('a1', 'a2', 4.5), l('a1', 'a3', 4.5), l('a2', 'b1', 4.5), l('a3', 'b2', 4.5), l('a1', 'b3', 5, { path: 1.6 }), l('b3', 'c1', 5, { path: 1.6 }), l('b1', 'c2', 4.5), l('b2', 'c3', 4.5), l('c1', 'c2', 4.5), l('c1', 'c3', 4.5), l('c1', 'd1', 5, { path: 1.6 }), br('d1', 'd2', 3), l('d1', 'e1', 5, { path: 1.6 }), l('e1', 'boss', 5.5, { path: 1.8 }), l('boss', 'light', 5.5, { path: 1.8 })],
    fixed: [...[-1, 1].flatMap(s => [[4.6, 52], [5, 32], [5, 12], [5, -12], [4.6, -31.5], [5.2, -50]].map(([x, z]) => ({ p: 'wpillar', x: x * s, z }))), ...[-1, 1].flatMap(s => [[6.4, 25], [6.6, -2], [6.2, -24], [7, -86]].map(([x, z]) => ({ p: 'kneel', x: x * s, z, ry: -s * .9 }))), { p: 'boat', x: -5.6, z: 66, ry: .8 }],
    scatter: [{ p: 'ashtree', n: .022, where: 'edge', p2: .8, s: [.85, 1.25] }, { p: 'wpillarB', n: .014, where: 'edge', p2: .7 }, { p: 'stele', n: .06, where: 'edge', p2: .55, s: [.8, 1.4] }, { p: 'candles', n: .04, where: 'edge', p2: .5 }, { p: 'kneel', n: .01, where: 'edge', p2: .7 }, { p: 'chainp', n: .01, where: 'edge', p2: .7 }, { p: 'rockS', n: .05, p2: .3, tint: 0 }],
    start: { x: 0, z: 63, a: Math.PI }, lighthouse: { x: 0, z: -98, h: 14, s: 1.25, style: { wall: 0xb4b0b0, wall2: 0xfaf6f0, band: 0x8a2a22, roof: 0x3a3438, trim: 0xc08a50 } },
    lanterns: [{ id: 'tower1', x: -3.6, z: 59.6, name: '白燼碼頭' }, { id: 'tower2', x: 3.6, z: 4.6, name: '中庭' }, { id: 'tower3', x: -3.4, z: -39, name: '第一盞燈下' }],
    spawns: [{ at: 'a1', lv: 22, pack: { warden: 2, choir: 1 } }, { at: 'a2', lv: 22, pack: { warden: 2, echo: 1 } }, { at: 'a3', lv: 22, pack: { echo: 3 } }, { at: 'b1', lv: 23, pack: { choir: 2, warden: 2 } }, { at: 'b2', lv: 23, pack: { echo: 2, warden: 2 } }, { at: 'b3', lv: 23, pack: { warden: 3, choir: 1 } }, { at: 'c2', lv: 24, pack: { warden: 2, choir: 1 }, elite: 1 }, { at: 'c3', lv: 24, pack: { echo: 3 }, elite: 1 }, { at: 'd1', lv: 25, pack: { warden: 2, choir: 2, echo: 1 } }, { at: 'd2', lv: 25, pack: { echo: 3 } }, { at: 'e1', lv: 26, pack: { warden: 3, choir: 1 }, dz: -2, dx: 2 }],
    chests: [{ id: 'to1', x: -27, z: 44.4, tier: 1 }, { id: 'to2', x: 27, z: 44.4, tier: 1 }, { id: 'to3', x: -30, z: -4.6, tier: 2 }, { id: 'to4', x: 30, z: -4.6, tier: 2 }],
    frags: [{ id: 't1', x: -36, z: 22.6 }, { id: 't2', x: 36, z: 22.6 }, { id: 't3', x: -26.4, z: -28 }], boss: { id: 'first', x: 0, z: -72, lv: 26 },
  },
};

/** 白天的燼港（天亮／歸名結局後） */
export const HUB_DAY = {
  pal: { ga: 0x6f9a54, gb: 0x8db565, gc: 0x5a8a50, pa: 0xa09a92, pb: 0xd0c8ba, ec: 0xe6d6a0, m1: 0x1f7fb0, m2: 0x4fb4d4, m3: 0xa8ecec, mist: 0xa8d8ea }, light: { sun: [0xfff2d0, 3.6], dir: [-.55, 1, .4], hemi: [0xa8d8ff, 0x8a9a70, 1.6], rim: 0xffffff },
  post: { exposure: .95, sat: 1.12, bloom: .35, wisp: .03, vig: .25, gain: 0xfffff6, lift: 0x000000 }, mist: { sea: true, y: -6, h: 2, haze: .15 }, grass: { n: 3.4, h: .38, tip: 0xd8e888, th: .34 }, weather: 'petal', music: 'day', name: '晨港', sub: '天早就亮了', amb: 'harbor',
};
