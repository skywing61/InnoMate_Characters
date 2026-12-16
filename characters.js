/* 角色設定檔：平常只需要改這個檔案。
 *
 * 1. 頭像放到 assets/avatars/（建議直式 3:4，例如 300×400 的 WebP，檔案小、第一次開網站比較快）
 * 2. 影片放到 assets/videos/（MP4 或 WebM，頭尾相接，約 10 秒）
 *    影片 16:9 或 9:16 都可以，黑底、角色放在畫面正中央；會完整置中在虛擬艙，不裁切
 * 3. 在 CHARACTERS 增減角色，畫面會依序排列，數量不限
 *
 * 個別角色大小或高低不合時，可在該角色加上（皆可省略）：
 *   scale: 1.1    放大 1.1 倍，以虛擬艙中心為基準
 *   offsetY: 3    往下移 3%（負數往上）
 *   still: "..."  影片還沒放入或讀取失敗時，先在艙內顯示的靜態圖（構圖與影片相同）
 *   transparent: true  影片本身已去背（透明 WebM），不再套用去黑，黑色瞳孔才不會破洞
 */
window.SETTINGS = {
  title: "角色選擇",
  // 手機直式左上角的標題（沒填就用 title）
  phoneTitle: "角色選擇·INNOMATE",

  // 投票：每位訪客對每個角色只能投一次，可以投多個角色
  // 後端設定在 firebase-config.js；還沒設定時按鈕不會出現（網址加 ?demo 可在本機試用）
  vote: { enabled: true, label: "投我！", votedLabel: "已投票 ✓" },

  // 虛擬艙（連同影片）的大小，1 = 原始大小
  chamberScale: 0.9,

  // 橫式螢幕時，背景連同虛擬艙往右移多少（螢幕寬度的 %，負數往左）
  backgroundShift: 1,

  // 背景圖與虛擬艙位置，單位是「背景圖的像素」。換背景圖時才需要重量
  background: {
    image: "assets/web_bg.webp",
    phoneImage: "assets/web_bg_phone.webp", // 手機直式用：沒有 InnoMate 字樣，避免被切斷
    width: 2560,
    height: 1600,
    color: "#7d7d7d", // 背景圖載入前的底色
    // 虛擬艙玻璃內側：影片中心對準這裡的中心，影片高度等於這裡的高度
    screen: { x: 1448, y: 268, width: 550, height: 978 },
    // 背景文字「InnoMate」的左緣；空間足夠時，頭像欄不會蓋到它
    textLeft: 718,
    // 底座光圈的變色與呼吸效果，false = 維持背景圖原樣
    ringLight: true,
    // 整台虛擬艙（含桌面）的範圍，任何螢幕比例都會保持完整可見
    product: { x: 1290, y: 130, width: 870, height: 1420 },
  },

  // 切換角色時的虹彩變身特效，false = 只做淡入淡出
  magic: true,

  // 黑底影片即時去背。影片已去背或要保留背景時，把 enabled 改成 false
  // threshold：比這更暗的變透明（0–255）。黑底沒去乾淨就調高，角色深色處破洞就調低
  // softness ：邊緣柔化範圍。邊緣鋸齒就調高，角色深色處變半透明就調低
  removeBlack: { enabled: true, threshold: 16, softness: 24 },

  // 開啟網頁時先顯示哪一位（填 id）；留空 "" 表示一開始不選任何角色，虛擬艙維持空的
  defaultId: "",
};

window.CHARACTERS = [
  // 每一項是頭像格裡的一位角色。沒有 video 的項目會展示空的虛擬艙；沒有 avatar 時格子只留灰底
  {
    id: "01",
    name: "狐狸",
    avatar: "assets/avatars/fox_avatar.webp",
    still: "assets/avatars/fox_still.webp",
    video: "assets/videos/fox-action.webm",
    transparent: true,
    scale: 1.15,
    offsetY: 3,
  },
  {
    id: "02",
    name: "貓頭鷹",
    avatar: "assets/avatars/owl_avatar.webp",
    still: "assets/avatars/owl_still.webp",
    video: "assets/videos/owl-action.webm",
    transparent: true,
    scale: 1,
    offsetY: 3,
  },
  {
    id: "03",
    name: "兔子",
    avatar: "assets/avatars/rabbit_avatar.webp",
    still: "assets/avatars/rabbit_still.webp",
    video: "assets/videos/rabbit-action.webm",
    transparent: true,
    scale: 1.08,
    offsetY: 3,
  },
  {
    id: "04",
    name: "企鵝",
    avatar: "assets/avatars/penguin_avatar.webp",
    still: "assets/avatars/penguin_still.webp",
    video: "assets/videos/penguin-action.webm",
    transparent: true,
    scale: 1.08,
    offsetY: 3,
  },
  {
    id: "05",
    name: "猴子",
    avatar: "assets/avatars/monkey_avatar.webp",
    still: "assets/avatars/monkey_still.webp",
    video: "assets/videos/monkey-action.webm",
    transparent: true,
    scale: 1,
    offsetY: 6,
  },
  {
    id: "06",
    name: "猴子 2",
    avatar: "assets/avatars/monkey2_avatar.webp",
    still: "assets/avatars/monkey2_still.webp",
    video: "assets/videos/monkey2-action.webm",
    transparent: true,
    scale: 1,
    offsetY: 6,
  },
  {
    id: "07",
    name: "精靈",
    avatar: "assets/avatars/fairy_avatar.webp",
    still: "assets/avatars/fairy_still.webp",
    avatarY: 75, // 手機方形頭像的取景高低（0 = 最上、100 = 最下）
    video: "assets/videos/fairy-action.webm",
    transparent: true,
    scale: 1,
    offsetY: 3,
  },
  {
    id: "08",
    name: "松鼠",
    avatar: "assets/avatars/squirrel_avatar.webp",
    still: "assets/avatars/squirrel_still.webp",
    avatarY: 30,
    video: "assets/videos/squirrel-action.webm",
    transparent: true,
    scale: 1.08,
    offsetY: 3,
  },
];
