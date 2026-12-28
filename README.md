# 數學學習網

國小、國中數學放在同一個網站，用 Google 帳號登入一次就好。

| 路徑 | 內容 |
|---|---|
| `index.html` | 登入後選國小或國中 |
| `junior/` | 國中版（白板家教）。由 `tools/build-junior.py` 產生，不要直接改 |
| `elementary/` | 國小版（白板家教，四上到六下）。由 `tools/build-elementary.py` 產生，不要直接改 |
| `google.js`、`google.css` | 登入畫面、帳號列、雲端存檔，兩版共用。新的一版要提供什麼，寫在 `google.js` 開頭 |
| `search.js`、`search-board.js` | 首頁的關鍵字搜尋，兩版共用，由 `tools/build-*.py` 加進頁面。內容直接取自課程資料，新增課程不用另外設定；題目不比對答案和解說 |
| `icon/` | 瀏覽器分頁和手機主畫面的小圖示（「數」，Noto Serif TC Black，和地理、國文 APP 同字體） |
| `config.js` | Firebase 網頁設定，本來就是公開的 |
| `firestore-math.rules` | 要加進 Firestore 的一段規則。Firebase 專案和其他學習網共用，只能加這一段，不要整份覆蓋 |
| `test/ui.js` | 用假的登入和資料庫走一遍：`NODE_PATH=$(npm root -g) node test/ui.js` |

紀錄存在 Firestore `mathRecords/{uid}`，只有本人能讀寫；`junior` 和 `elementary` 在同一份文件裡分開放，存檔時互不影響。

## 上線時要設定

- 網址 `https://kuohappiness.github.io/math-site/` 要加進 Google Cloud「OAuth 2.0 用戶端」的「已授權的重新導向 URI」，iPhone、iPad 才能登入（Firebase 的登入視窗在 iPhone 會失敗，做法比照歷史 APP）。只要登記首頁，國小、國中共用。
- `firestore-math.rules` 加進 Firestore 規則。
