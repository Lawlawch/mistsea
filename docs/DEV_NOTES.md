# 開發筆記

瀏覽器遊戲《霧海殘燈》。沒有打包步驟，原始碼就是發佈的檔案。

## 發佈需要的檔案
`index.html`、`css/`、`js/`、`vendor/`、`fonts/`。`tools/` 與 `docs/` 只給開發用，不必發佈。

## 本機執行
```bash
node tools/serve.mjs 8080
```
再打開 `http://localhost:8080/index.html`。`tools/play.html` 是開發用的測試頁：可用網址參數指定區域、等級、武器與技能樹，並讓電腦自動戰鬥。

## 結構
| 位置 | 內容 |
|---|---|
| `js/core/` | 輸入、數學、音源合成（在背景執行緒算）、雲端存檔 |
| `js/gfx/` | 卡通材質、骨架、特效、後製、立繪、天氣 |
| `js/models/` | 角色、敵人、首領、NPC、場景物件、裝備模型，全部用程式產生 |
| `js/world/zone.js` | 由地圖資料產生地形、霧海與可走範圍 |
| `js/data/` | 地圖、技能、裝備、敵人、劇情、音樂的資料 |
| `js/game/` | 規則：狀態與存檔、技能、玩家、戰鬥、敵人與首領行為、劇情、代行、霧淵 |
| `js/ui/` | HUD、對話、行囊與各種面板、標題 |

## 常改的地方
- 數值：`js/data/enemies.js`、`js/data/skills.js`、`js/data/items.js`，公式說明在 `docs/GDD.md`。
- 對白：`js/data/story.js`（資料）與 `js/game/story.js`（演出）。`{你}` 會依身形換成「你／妳」，`{我}` 是玩家取的名字，`{某人}` 會隨劇情變成被遺忘的樣子。
- 地圖：`js/data/zones.js`。

改了任何會顯示的文字後，要重做字型子集，否則新字會退回系統字型：
```bash
python3 tools/fonts.py <字型來源資料夾>
```
字型來源是 npm 套件 `@fontsource/lxgw-wenkai-tc` 與 `@fontsource/noto-serif-tc`（5.3.2），分別解開到來源資料夾的 `wk/` 與 `ns/`。另外需要 Python 套件 `fonttools[woff]`。

## 測試
| 工具 | 用途 |
|---|---|
| `tools/e2e.mjs` | 用真正的鍵盤、滑鼠與多指觸控走一遍：創角、移動、攻擊、面板、技能、代行、存檔後繼續 |
| `tools/play.html`、`tools/play.js` | 戰鬥測試場，可讓電腦高速打完主線或霧淵，用來調數值 |
| `tools/shot.mjs` | 開頁面、執行一段程式、截圖 |
| `tools/view.html`、`items.html`、`icons.html`、`audio.html` | 分別檢視模型、裝備、圖示、音樂 |

`e2e.mjs` 與 `shot.mjs` 需要另外安裝 Playwright。

## 存檔
- 瀏覽器：`mistsea.save.v1`（目前）、`mistsea.save.v1.old`（上一份）、`mistsea.opt.v1`（設定）。
- 雲端（只有在 claude.ai 上開啟時）：每位玩家自己的 `data/users/<id>/save`。兩邊都有時，同一趟旅程取玩得比較久的；不同旅程取比較新的，另一份收成「上一份」。
- 欄位改動時要能讀舊檔：`js/game/state.js` 的讀檔會補上缺的欄位。
