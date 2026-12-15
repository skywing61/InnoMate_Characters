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

## 影片
每個角色有兩個檔案，更換時要一起換：
- `xxx-action.webm`：透明 WebM（VP9 alpha），Chrome、Edge、Android 使用
- `xxx-action-ios.mp4`：左半為顏色、右半為透明度，iPhone／Safari 使用

在電腦上用網址加 `?ios` 可以預覽 iPhone 的播放方式（需透過網址開啟，不能直接點兩下檔案）。

## 手機版條件
直式且寬度 700px 以下。`style.css` 與 `app.js` 的條件必須相同。
