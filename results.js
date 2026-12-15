/* 開票頁：即時顯示每個角色的票數。
 * 每位角色一條跑道，頭像依票數往終點跑，票數最高的跑在最前面。
 * 開啟時所有人從起點出發、票數從 0 往上跳（開票動畫），之後有人投票會即時往前跑。 */
import { createStore } from "./vote-store.js";

const $ = (id) => document.getElementById(id);
const characters = window.CHARACTERS.filter((c) => c.video); // 空虛擬艙不列入
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

const OPEN_TIME = 2200; // 開票動畫：票數從 0 跳到目前票數的時間（毫秒）
const STAGGER = 140;    // 每一列錯開開始的時間
const UPDATE_TIME = 700; // 之後票數變動的動畫時間

// ---- 建立每一列 ----
const rows = characters.map((c) => {
  const li = document.createElement("li");
  li.className = "row";
  li.innerHTML = `
    <span class="rank"></span>
    <span class="lane">
      <span class="track"><span class="fill"></span></span>
      <span class="finish"></span>
      <span class="runner">
        <span class="ring"></span>
        <span class="face"></span>
        <span class="name"></span>
        <span class="tag">領先</span>
      </span>
    </span>
    <span class="count">0</span>`;
  li.querySelector(".name").textContent = c.name;
  if (c.avatar) {
    const img = new Image();
    img.alt = "";
    img.src = c.avatar;
    if (c.avatarY != null) img.style.objectPosition = `50% ${c.avatarY}%`;
    li.querySelector(".face").append(img);
  }
  $("rows").append(li);
  return {
    id: c.id, li,
    lane: li.querySelector(".lane"),
    fill: li.querySelector(".fill"),
    count: li.querySelector(".count"),
    rank: li.querySelector(".rank"),
    shown: 0, from: 0, target: 0, start: 0, duration: 0,
  };
});

let latest = {};     // 資料庫目前的票數
let opened = false;  // 開票動畫是否已開始
let running = false;

const ease = (t) => 1 - (1 - t) ** 3;
const maxTarget = () => Math.max(1, ...rows.map((r) => r.target));

function tweenTo(counts, { duration, stagger = 0 }) {
  const now = performance.now();
  rows.forEach((r, i) => {
    const next = counts[r.id] ?? 0;
    if (next === r.target && r.shown === next) return;
    if (next > r.target && opened) bump(r);
    r.from = r.shown;
    r.target = next;
    r.start = now + i * stagger;
    r.duration = reduceMotion ? 0 : duration;
  });
  if (!running) { running = true; requestAnimationFrame(frame); }
}

function frame(now) {
  const max = maxTarget();
  let busy = false;
  let total = 0;
  for (const r of rows) {
    const t = r.duration ? Math.min(1, Math.max(0, (now - r.start) / r.duration)) : 1;
    r.shown = r.from + (r.target - r.from) * ease(t);
    if (t < 1) busy = true;
    const n = Math.round(r.shown);
    const p = r.shown / max; // 0 = 起點，1 = 終點
    r.count.textContent = n.toLocaleString();
    r.lane.style.setProperty("--p", p.toFixed(4));
    r.fill.style.transform = `scaleX(${p})`;
    r.li.classList.toggle("running", t < 1 && r.from !== r.target); // 跑動中頭像會蹦跳
    r.li.classList.toggle("far", p > 0.55); // 跑過半場後名字改放頭像左邊
    total += n;
  }
  $("total").textContent = total.toLocaleString();
  if (busy) requestAnimationFrame(frame);
  else { running = false; leaders(); }
}

// 名次依目前票數，同票同名次
function ranks() {
  const sorted = rows.map((r) => r.target).sort((a, b) => b - a);
  for (const r of rows) r.rank.textContent = r.target ? sorted.indexOf(r.target) + 1 : "";
}

// 動畫結束後才標出名次與領先者，避免開票途中就劇透
function leaders() {
  ranks();
  const top = Math.max(...rows.map((r) => r.target));
  for (const r of rows) r.li.classList.toggle("lead", top > 0 && r.target === top);
}

function bump(r) {
  r.li.classList.remove("bump");
  void r.li.offsetWidth;
  r.li.classList.add("bump");
}

function openBallots() {
  opened = true;
  for (const r of rows) {
    r.shown = 0; r.target = 0; r.rank.textContent = "";
    r.li.classList.remove("lead", "far");
    r.lane.style.setProperty("--p", 0);
    r.fill.style.transform = "scaleX(0)";
  }
  tweenTo(latest, { duration: OPEN_TIME, stagger: STAGGER });
}

// 頁面內的確認視窗（有些展場瀏覽器會擋掉系統的確認對話框）
function ask() {
  const dialog = $("confirm");
  return new Promise((resolve) => {
    dialog.addEventListener("close", () => resolve(dialog.returnValue === "ok"), { once: true });
    dialog.returnValue = "";
    dialog.showModal();
  });
}

let toastTimer = 0;
function toast(text) {
  $("toast").textContent = text;
  $("toast").classList.add("on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $("toast").classList.remove("on"), 2600);
}

// ---- 連上投票資料 ----
const store = await createStore();
// 設定說明區塊改成顯示問題原因
function problem(title, text) {
  $("setup").querySelector("h2").textContent = title;
  $("setup").querySelectorAll("p").forEach((p, i) => { p.hidden = i > 0; if (i === 0) p.textContent = text; });
  $("setup").hidden = false;
  $("live").hidden = true;
}

if (!store) {
  if (window.FIREBASE_CONFIG) problem("連不上投票資料庫", "請確認網路連線後重新整理。如果一直這樣，請確認 Firebase 的匿名登入已經啟用。");
  else { $("setup").hidden = false; $("live").hidden = true; }
} else {
  $("tools").hidden = false;
  if (store.mode === "demo") {
    $("live").textContent = "示範模式";
    $("demoAdd").hidden = false;
    $("demoAdd").addEventListener("click", () => store.addRandom(characters.map((c) => c.id), 10));
  }

  store.watchCounts((counts) => {
    latest = counts;
    if (!opened) openBallots(); // 第一次拿到資料：從 0 開始開票
    else tweenTo(latest, { duration: UPDATE_TIME });
  }, (e) => {
    console.warn(e);
    problem("讀不到票數", "請確認 Firebase Realtime Database 的「規則」已經換成 database.rules.json 的內容並按下發布。");
  });

  $("replay").addEventListener("click", openBallots);

  // 歸零：只有白名單裡的裝置可以（資料庫規則也會擋），按下後還要再確認一次
  const admin = await store.isAdmin();
  if (!admin) {
    $("reset").disabled = true;
    $("admin").hidden = false;
    $("uid").textContent = store.uid;
    $("copyUid").addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(store.uid); toast("已複製裝置 ID"); } catch { toast("請手動選取複製"); }
    });
  }
  $("reset").addEventListener("click", async () => {
    if (!(await ask())) return;
    try {
      await store.reset();
      toast("票數已歸零");
    } catch (e) {
      console.warn(e);
      toast("歸零失敗：這台裝置沒有權限");
    }
  });
}
