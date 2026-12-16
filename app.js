(() => {
  const { title, phoneTitle, background, chamberScale = 1, backgroundShift = 0, defaultId, removeBlack, magic: useMagic } = window.SETTINGS;
  const characters = window.CHARACTERS;

  const $ = (id) => document.getElementById(id);
  const grid = $("grid");
  const empty = $("empty");
  const still = $("still");
  const videos = [...document.querySelectorAll("#stage video")];
  // 實際顯示的元素：一般是影片本身，iPhone／Safari 則是合成透明度後的畫布
  const canvases = window.needsAlphaView ? videos.map(window.createAlphaView) : [];
  const alphaView = canvases.length > 0 && canvases.every(Boolean);
  const views = alphaView ? canvases : videos;
  const phone = matchMedia("(orientation: portrait) and (max-width: 700px)"); // 與 style.css 的手機版條件相同

  let front = 0;   // 目前顯示中的影片
  let request = 0; // 連續快速點選時，只採用最後一次

  document.title = title;
  // 手機直式的標題可以另外設定（例如加上品牌名）
  const setTitle = () => { $("title").textContent = (phone.matches && phoneTitle) || title; };
  setTitle();
  phone.addEventListener("change", () => { setTitle(); layout(); });

  // ---- 背景與虛擬艙定位 ----
  const scene = $("scene");
  const { screen: box, product } = background;
  const setBackground = () => {
    const image = (phone.matches && background.phoneImage) || background.image;
    $("bg").src = image;
    $("bleed").style.borderImageSource = `url("${image}")`;
  };
  setBackground();
  phone.addEventListener("change", setBackground);
  document.body.style.background = background.color;

  const stage = $("stage").style;
  stage.left = `${(box.x / background.width) * 100}%`;
  stage.top = `${(box.y / background.height) * 100}%`;
  stage.width = `${(box.width / background.width) * 100}%`;
  stage.height = `${(box.height / background.height) * 100}%`;

  // 底座光圈
  const lights = [$("lightSpill"), $("lightRing")];
  if (background.ringLight) {
    for (const svg of lights) {
      svg.setAttribute("viewBox", `0 0 ${background.width} ${background.height}`);
      svg.style.cssText = "left:0;top:0;width:100%;height:100%";
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) svg.pauseAnimations();
    }
  } else {
    lights.forEach((svg) => svg.remove());
  }

  function place(w, h, x, y) {
    // 對齊整數像素，避免背景邊緣出現細線
    scene.style.width = `${Math.round(w)}px`;
    scene.style.height = `${Math.round(h)}px`;
    scene.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  }

  // 背景圖座標：木桌、艙體的左緣到整台中心的距離，以及投票按鈕中心的高度
  const TABLE_HALF = 435;
  const CABIN_HALF = 325;
  const VOTE_Y = 1200;       // 左側有空間時的高度：數字越小越高
  const VOTE_Y_TABLE = 1475; // 手機直式：壓在木桌上，不蓋到底座光圈
  const TABLE_BOTTOM = 1555; // 木桌前緣的最低點

  // 投票按鈕：有空間時放在虛擬艙左邊較高、容易看見的位置；左側放不下時改到木桌下方，
  // 手機直式沒有空間才壓在木桌上。不佔頭像欄的空間，出現時版面不會跳動
  // center：整台中心的螢幕 x；y：背景圖上緣；s：背景縮放；left、bottom：按鈕左緣與下緣的界線
  function placeVote(center, y, s, left, bottom) {
    const { offsetWidth: w, offsetHeight: h } = $("vote"); // 還沒顯示時是 0；顯示後 vote.js 會觸發重新計算
    const cabin = center - CABIN_HALF * s;
    const fits = cabin - left >= w + 8;
    let cx = left + w / 2;
    let cy = y + TABLE_BOTTOM * s + h * 0.6;
    if (fits) {
      // 盡量對齊木桌左緣外側；空間較窄時在頭像與艙體之間置中
      cx = Math.max(center - TABLE_HALF * s - h * 0.35 - w / 2, (left + cabin) / 2);
      cx = Math.min(cx, cabin - 8 - w / 2);
      cy = y + VOTE_Y * s;
    } else if (phone.matches) cy = y + VOTE_Y_TABLE * s;
    const root = document.documentElement.style;
    root.setProperty("--vote-x", `${cx}px`);
    root.setProperty("--vote-y", `${Math.min(cy, bottom - h / 2)}px`);
  }

  function layout() {
    const vw = innerWidth;
    const vh = innerHeight;

    // 手機直式：虛擬艙放在標題與下方頭像之間，盡量放大
    if (phone.matches) {
      const top = $("title").getBoundingClientRect().bottom + Math.max(20, vh * 0.03); // 與標題保留一點距離
      const bottom = $("picks").getBoundingClientRect().top - 10; // 頭像的上緣
      const s = Math.min((vw * 0.96) / product.width, (bottom - top) / product.height);
      const y = (top + bottom) / 2 - (product.y + product.height / 2) * s;
      placeVote(vw / 2, y, s, 16, bottom + 6); // 不壓到下方頭像
      return place(background.width * s, background.height * s,
        vw / 2 - (product.x + product.width / 2) * s, y);
    }

    const free = document.querySelector(".picker").getBoundingClientRect().right; // 頭像右側開始的可用區

    // 背景盡量鋪滿；會切到虛擬艙或被頭像擋住時，縮小到剛好放得下
    const cover = Math.max(vw / background.width, vh / background.height);
    const fitW = (vw - free) / product.width;
    const fitH = vh / product.height;
    const fit = Math.min(fitW, fitH);
    const narrow = fitW < Math.min(cover, fitH); // 左右空間不足（例如直式螢幕）
    const full = Math.min(cover, fit);
    const s = full * chamberScale;
    const w = background.width * s;
    const h = background.height * s;

    // 水平：以虛擬艙中心為準縮放，再移動到虛擬艙完整落在可用區內
    const center = product.x + product.width / 2;
    let x = narrow
      ? (free + vw) / 2 - center * s // 空間較窄（例如直式）：在頭像右側的空間置中
      : (vw - background.width * full) / 2 + center * (full - s);
    if (!narrow && background.textLeft) {
      x = Math.max(x, free + vw * 0.015 - background.textLeft * s); // 讓背景文字避開頭像欄
    }
    if (!narrow) x += (vw * backgroundShift) / 100;
    x = Math.max(x, free - product.x * s);
    x = Math.min(x, vw - (product.x + product.width) * s);
    // 垂直：橫式時虛擬艙（含桌面）上下置中，桌腳由背景延伸接到畫面底部；直式時靠下
    const y = narrow ? vh - h : vh / 2 - (product.y + product.height / 2) * s;

    placeVote(x + center * s, y, s, free + 12, vh - 16); // 不壓到左側頭像
    place(w, h, x, y);
  }

  if (removeBlack?.enabled) {
    // 透明度 = (RGB 平均 - threshold) / softness
    const softness = Math.max(1, removeBlack.softness);
    const k = 255 / softness / 3;
    const offset = -removeBlack.threshold / softness;
    $("keyMatrix").setAttribute("values", `1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  ${k} ${k} ${k} 0 ${offset}`);
    scene.classList.add("key");
  }

  for (const c of characters) {
    const card = document.createElement("label");
    card.className = "card";

    const input = document.createElement("input");
    input.type = "radio";
    input.name = "character";
    input.value = c.id;
    input.setAttribute("aria-label", c.name);
    input.addEventListener("change", () => select(c));

    const face = document.createElement("div");
    face.className = "face";
    if (c.avatar) { // 沒有設定頭像的格子只留灰底
      const label = document.createElement("span");
      label.textContent = c.id;
      const img = new Image();
      img.alt = "";
      img.draggable = false;
      img.decoding = "async";
      if (c.avatarY != null) img.style.setProperty("--face-y", `${c.avatarY}%`);
      img.onload = () => label.remove(); // 透明頭像不要透出編號
      img.onerror = () => img.remove(); // 頭像讀取失敗時顯示編號
      img.src = c.avatar;
      face.append(label, img);
    }

    card.append(input, face);
    grid.append(card);
  }

  layout();
  addEventListener("resize", layout);

  // 第一次顯示、關閉特效，或系統設定為減少動態時，只做淡入淡出
  const magic = useMagic && !matchMedia("(prefers-reduced-motion: reduce)").matches
    ? window.createMagic($("magic"))
    : null;

  // ---- 預先載入 ----
  // 第一位角色開始播放後（一開始是空虛擬艙時則是網頁開啟後），在背景依序下載各角色的影片，之後切換幾乎不用等。
  // 下載好的影片存成網頁內的暫存網址；省流量模式下不預先下載。
  const sourceOf = (c) => (alphaView ? c.video.replace(/\.webm$/, "-ios.mp4") : c.video);
  const preloaded = new Map(); // 影片網址 → 已下載好的暫存網址
  let preloadStarted = false;
  async function preloadAll() {
    if (preloadStarted || navigator.connection?.saveData) return;
    preloadStarted = true;
    // 等頁面的背景與頭像都載完才開始下載影片，第一次開網站時圖片不會被影片搶頻寬
    if (document.readyState !== "complete") await new Promise((done) => addEventListener("load", done, { once: true }));
    for (const c of characters) {
      const url = c.video && sourceOf(c);
      if (!url || preloaded.has(url)) continue;
      try {
        const res = await fetch(url);
        if (res.ok) preloaded.set(url, URL.createObjectURL(await res.blob()));
      } catch { /* 下載失敗就維持一般載入 */ }
    }
  }

  function select(c) {
    const id = ++request;
    // 通知投票按鈕：目前選的是哪一位
    window.currentCharacter = c;
    dispatchEvent(new CustomEvent("characterchange", { detail: c }));
    const animate = magic && id > 1;
    const next = videos[1 - front];
    const nextView = views[1 - front];
    const transform = `translate(-50%, ${-50 + (c.offsetY ?? 0)}%) scale(${c.scale ?? 1})`;

    $("stage").classList.toggle("quick", Boolean(animate));
    if (animate) magic.charge();

    // 素材準備好後呼叫：有特效時等到閃光最亮才真正換角
    const reveal = (swap) => {
      if (id !== request) return;
      if (animate) magic.release(() => { if (id === request) swap(); });
      else swap();
    };

    const clear = () => {
      views.forEach((v) => v.classList.remove("on"));
      videos.forEach((v) => v.pause());
      still.classList.remove("on");
      empty.classList.remove("on");
    };

    const showStill = () => {
      still.style.transform = transform;
      still.classList.toggle("transparent", Boolean(c.transparent));
      still.src = c.still;
      still.classList.add("on");
    };

    // 沒有影片的項目：只展示空的虛擬艙
    if (!c.video) {
      if (id === 1) preloadAll();
      next.onplaying = next.onerror = null;
      next.pause();
      return reveal(clear);
    }

    next.onplaying = () => {
      next.onplaying = null;
      preloadAll();
      if (id !== request) return;
      if (animate) next.pause(); // 停在開頭，換角時才開始播放
      reveal(() => {
        const previous = videos[front];
        views[front].classList.remove("on");
        front = 1 - front;
        next.play().catch(() => {});
        nextView.classList.add("on");
        empty.classList.remove("on");
        still.classList.remove("on");
        // 淡出結束後停下舊影片，節省效能
        setTimeout(() => { if (previous !== videos[front] && id === request) previous.pause(); }, 500);
      });
    };
    next.onerror = () => {
      if (id !== request) return;
      const showHint = () => reveal(() => {
        clear();
        $("emptyText").textContent = `${c.name}：請放入影片 ${c.video}`;
        empty.classList.add("on");
      });
      if (!c.still) return showHint();
      // 影片還沒放入：先顯示靜態圖
      const picture = new Image();
      picture.onerror = showHint;
      picture.onload = () => reveal(() => { clear(); showStill(); });
      picture.src = c.still;
    };

    // 剛開啟網頁時先顯示靜態圖，影片載入後無縫接上
    if (id === 1 && c.still) showStill();

    nextView.classList.remove("on");
    nextView.style.transform = transform;
    if (!alphaView) nextView.classList.toggle("transparent", Boolean(c.transparent)); // 已去背的影片不再套用去黑
    next.src = preloaded.get(sourceOf(c)) ?? sourceOf(c);
    // 載入失敗由 onerror 處理；被下一次點選中斷屬正常情況
    next.play().catch((e) => {
      // 手機省電模式會禁止自動播放：先停在靜態圖，碰一下畫面就開始
      if (e.name !== "NotAllowedError" || id !== request) return;
      if (c.still) reveal(() => { clear(); showStill(); });
      addEventListener("click", () => { if (id === request) select(c); }, { once: true });
    });
  }

  // 螢幕休眠或切換分頁回來後，確保影片繼續播放
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && views[front].classList.contains("on")) {
      videos[front].play().catch(() => {});
    }
  });

  // defaultId 留空時一開始不選任何角色，虛擬艙維持空的，同時在背景先下載影片
  const first = defaultId ? characters.find((c) => c.id === defaultId) : null;
  if (first) {
    grid.querySelector(`input[value="${CSS.escape(first.id)}"]`).checked = true;
    select(first);
  } else {
    request = 1; // 之後的第一次點選也照常播放換角特效
    preloadAll();
  }
})();
