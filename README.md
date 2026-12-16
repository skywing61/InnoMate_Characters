# InnoMate 角色展示網頁

純靜態網頁，不需要安裝或編譯，直接開啟 `index.html` 即可。

| 檔案 | 用途 |
|---|---|
| `characters.js` | 角色清單、大小（`scale`）、高低（`offsetY`）、預設角色、背景位置。平常只改這個檔案 |
| `app.js` | 排版計算、切換角色、影片播放 |
| `alpha-video.js` | iPhone／Safari 的透明影片（合成 `*-ios.mp4`） |
| `magic.js` | 切換角色時的虹彩特效 |
| `style.css` | 版面樣式，含手機直式與橫式 |
| `index.html` | 頁面結構與底座光圈 |
| `vote.js` | 「投我！」按鈕 |
| `results.html`、`results.js`、`results.css` | 開票頁：頭像賽跑式即時開票、歸零 |
| `vote-store.js` | 投票資料的存取（Firebase 或示範模式） |
| `firebase-config.js` | Firebase 連線設定，還沒設定時是 `null` |
| `database.rules.json` | 資料庫規則：每人每個角色只能投一次、只有管理裝置能歸零 |

## 影片
每個角色有兩個檔案，更換時要一起換：
- `xxx-action.webm`：透明 WebM（VP9 alpha），Chrome、Edge、Android 使用
- `xxx-action-ios.mp4`：左半為顏色、右半為透明度，iPhone／Safari 使用

在電腦上用網址加 `?ios` 可以預覽 iPhone 的播放方式（需透過網址開啟，不能直接點兩下檔案）。

網頁的背景與頭像載完後，會在背景依序下載所有角色的影片，之後切換角色幾乎不用等（手機開啟省流量模式時不會預先下載）。

新影片放進來前建議先壓縮，畫質幾乎看不出差別，檔案約小 3 倍：

```sh
ffmpeg -c:v libvpx-vp9 -i 原檔.webm -vf format=yuva420p -c:v libvpx-vp9 -pix_fmt yuva420p -b:v 0 -crf 35 -row-mt 1 -deadline good -cpu-used 1 -an xxx-action.webm
ffmpeg -i 原檔-ios.mp4 -c:v libx264 -preset veryslow -crf 26 -profile:v high -pix_fmt yuv420p -tune film -movflags +faststart -an xxx-action-ios.mp4
```
WebM 那行開頭的 `-c:v libvpx-vp9` 一定要放在 `-i` 前面，才會保留透明度。

## 手機版條件
直式且寬度 700px 以下。`style.css` 與 `app.js` 的條件必須相同。

## 投票與開票
- 首頁有「投我！」按鈕（浮在虛擬艙右下方木桌邊緣的圓形按鈕，選了角色才出現），投給目前選的角色。每位訪客對每個角色只能投一次，重新整理也不能重投，可以投多個角色。
- 開票頁是 `results.html`：每位角色一條跑道，頭像依票數往終點跑、名字在頭像左邊跟著跑，票數最高的跑在最前面。打開時大家從起點出發、票數從 0 開始往上跳，之後有人投票會即時往前跑。「重新開票」可以再播一次動畫。
- 「票數歸零」只有加入白名單的裝置能按，按下後還要再確認一次。
- 還沒設定後端時，首頁不會出現投票按鈕。網址加 `?demo`（例如 `index.html?demo`、`results.html?demo`）可以用示範模式試用，票數只存在這台電腦的瀏覽器。

訪客不用登入：Firebase 會給每個瀏覽器一組匿名 ID 並記住它，資料庫規則限定一個 ID 對一個角色只能寫入一次。清除瀏覽器資料或用無痕視窗會拿到新的 ID，這是不需要登入時的限制。

### 第一次設定（約 10 分鐘，用你現有的 Google 帳號）
1. 到 Firebase 主控台新增專案，可以直接選你現有的 Google Cloud 專案。
2. Authentication → Sign-in method：啟用「匿名」。
3. Realtime Database → 建立資料庫，地區建議選新加坡（asia-southeast1），以「鎖定模式」開始。
4. Realtime Database → 規則：把 `database.rules.json` 的內容整個貼上，按「發布」。
5. 專案設定 → 一般 → 新增「網頁」應用程式，把畫面上的 `firebaseConfig` 貼進 `firebase-config.js`（要包含 `databaseURL`）。
6. 在要負責歸零的電腦打開 `results.html`，展開「這台裝置還不能歸零」，複製裝置 ID。到 Realtime Database 的資料頁，在最上層新增 `admins`，底下新增一筆：名稱是那串 ID，值是 `true`。重新整理開票頁後就能歸零。

免費方案（Spark）同一時間最多約 100 個瀏覽器連線，展場人數更多時要改用依用量計費的 Blaze 方案。
