# 字型子集：掃描所有程式文字，從 LXGW WenKai TC / Noto Serif TC 抽出用到的字
# 用法：<venv>/bin/python tools/fonts.py <含 wk/ 與 ns/ 的資料夾>
import sys, os, glob, io
from fontTools.ttLib import TTFont
from fontTools.subset import Subsetter, Options
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); src = sys.argv[1]
def chars(files):
    s = set()
    for f in files: s |= set(open(f, encoding='utf-8').read())
    return s
allf = glob.glob(root + '/js/**/*.js', recursive=True) + [root + '/index.html', root + '/css/ui.css']; allf = [f for f in allf if os.path.exists(f)]
base = set(map(chr, range(0x20, 0x7f))) | set('，。、；：？！「」『』（）《》〈〉—…・·／～＋－×÷％▇♪←→↑↓★☆●○◆◇■□▲△▼▽◎※　''""–•°')
C = {c for c in chars(allf) if ord(c) >= 0x20} | base
head = {c for c in chars([f for f in allf if '/data/story.js' not in f]) if ord(c) >= 0x20} | base
import re; st = open(root + '/js/data/story.js', encoding='utf-8').read(); head |= set(''.join(re.findall(r"(?:\bt|\bn): '([^']*)'", st)))
def sub(path, extra, cs, out):
    merged = None; have = set(); tried = [path] + extra
    f = TTFont(path); cm = set(f.getBestCmap()); need = {ord(c) for c in cs}; o = Options(); o.flavor = 'woff2'; o.layout_features = ['kern', 'liga', 'vert', 'palt', 'ccmp', 'locl', 'mark']; o.name_IDs = [0, 1, 2, 13, 14]; o.notdef_outline = True; o.hinting = False
    s = Subsetter(o); s.populate(unicodes=need & cm); s.subset(f); f.flavor = 'woff2'; f.save(out); miss = ''.join(sorted(chr(u) for u in need - cm)); print(os.path.basename(out), len(need & cm), 'glyphs', os.path.getsize(out) // 1024, 'KB', 'missing:', miss[:80]); return need - cm
def latin(pkg, fam, w, cs, out):
    p = f'{src}/{pkg}/package/files/{fam}-latin-{w}-normal.woff2'
    if os.path.exists(p): sub(p, [], cs, out)
def rest(pkg, fam, w, need, out):
    # 其餘字（全形標點、罕用字）散在編號分檔裡：各自子集後合併
    from fontTools.merge import Merger; import tempfile
    tmp = []; need = set(need)
    for p in sorted(glob.glob(f'{src}/{pkg}/package/files/{fam}-[0-9]*-{w}-normal.woff2')):
        f = TTFont(p); got = need & set(f.getBestCmap())
        if not got: continue
        o = Options(); o.layout_features = []; o.hinting = False; o.notdef_outline = True; s = Subsetter(o); s.populate(unicodes=got); s.subset(f); f.flavor = None
        for t in ('GPOS', 'GSUB', 'GDEF', 'vhea', 'vmtx', 'BASE', 'VORG'):
            if t in f: del f[t]
        t = tempfile.mktemp(suffix='.ttf'); f.save(t); tmp.append(t); need -= got
    if not tmp: return
    m = Merger().merge(tmp) if len(tmp) > 1 else TTFont(tmp[0]); m.flavor = 'woff2'; m.save(out); print(os.path.basename(out), len(m.getBestCmap()), 'glyphs', os.path.getsize(out) // 1024, 'KB; still missing', ''.join(sorted(map(chr, need)))); [os.remove(t) for t in tmp]
os.makedirs(root + '/fonts', exist_ok=True)
for w in (400, 700): rest('wk', 'lxgw-wenkai-tc', w, sub(f'{src}/wk/package/files/lxgw-wenkai-tc-chinese-traditional-{w}-normal.woff2', [], C, f'{root}/fonts/ui-{w}.woff2'), f'{root}/fonts/ui-x-{w}.woff2'); latin('wk', 'lxgw-wenkai-tc', w, set(map(chr, range(0x20, 0x7f))), f'{root}/fonts/ui-latin-{w}.woff2')
rest('ns', 'noto-serif-tc', 900, sub(f'{src}/ns/package/files/noto-serif-tc-chinese-traditional-900-normal.woff2', [], head, f'{root}/fonts/head-900.woff2'), f'{root}/fonts/head-x-900.woff2'); latin('ns', 'noto-serif-tc', 900, set(map(chr, range(0x20, 0x7f))), f'{root}/fonts/head-latin-900.woff2')
lic = open(f'{src}/wk/package/LICENSE', encoding='utf-8').read(); lic2 = open(f'{src}/ns/package/LICENSE', encoding='utf-8').read(); open(root + '/fonts/LICENSE.txt', 'w', encoding='utf-8').write('ui-*.woff2：LXGW WenKai TC 子集\nhead-*.woff2：Noto Serif TC 子集\n\n' + lic + '\n\n----\n\nNoto Serif TC: (c) 2017-2024 Adobe (http://www.adobe.com/).\n' + lic2)
