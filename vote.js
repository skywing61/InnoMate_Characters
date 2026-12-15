/* 首頁的「投我！」按鈕：投給目前選的角色。
 * 每位訪客對每個角色只能投一次（重新整理也一樣），可以投多個角色。 */
import { createStore } from "./vote-store.js";

const settings = window.SETTINGS.vote ?? {};
const $ = (id) => document.getElementById(id);

if (settings.enabled !== false) init();

async function init() {
  const store = await createStore();
  if (!store) return; // 還沒設定後端：不顯示按鈕

  const box = $("vote");
  const button = $("voteButton");
  const label = $("voteLabel");
  const note = $("voteNote");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  let current = null;  // 目前選的角色
  let voted = false;   // 這位訪客是否已投給目前的角色
  let busy = false;
  let stopWatching = () => {};
  let noteTimer = 0;

  const render = () => {
    const canVote = Boolean(current?.video); // 空虛擬艙不能投
    box.classList.toggle("idle", !canVote);
    label.textContent = voted ? settings.votedLabel ?? "已投票 ✓" : settings.label ?? "投我！";
    button.classList.toggle("voted", voted);
    button.disabled = !canVote || voted || busy;
    button.setAttribute("aria-label", current ? `${voted ? "已投票給" : "投票給"} ${current.name}` : "");
  };

  const say = (text) => {
    note.textContent = text;
    note.classList.add("on");
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => note.classList.remove("on"), 2200);
  };

  const follow = (c) => {
    stopWatching();
    current = c;
    voted = false;
    render();
    if (!c?.video) return;
    stopWatching = store.watchMine(c.id, (mine) => {
      if (current !== c) return;
      voted = mine;
      render();
    });
  };

  button.addEventListener("click", async () => {
    const c = current;
    if (!c || busy || voted) return;
    busy = true;
    render();
    try {
      await store.vote(c.id);
      if (current === c) { voted = true; celebrate(); say(`謝謝！已投給 ${c.name}`); }
    } catch (e) {
      console.warn(e);
      say("投票沒有送出，請再試一次");
    } finally {
      busy = false;
      render();
    }
  });

  // 投票成功：按鈕彈一下，冒出幾顆彩色星光
  function celebrate() {
    button.classList.remove("pop");
    void button.offsetWidth;
    button.classList.add("pop");
    if (reduceMotion) return;
    for (let i = 0; i < 14; i++) {
      const s = document.createElement("i");
      s.className = "spark";
      s.style.setProperty("--dx", `${(Math.random() - 0.5) * button.offsetWidth * 0.9}px`);
      s.style.setProperty("--dy", `${-20 - Math.random() * button.offsetHeight * 1.6}px`);
      s.style.setProperty("--h", `${[182, 225, 285, 325, 45, 155][i % 6]}`);
      s.style.animationDelay = `${Math.random() * 120}ms`;
      box.append(s);
      s.addEventListener("animationend", () => s.remove());
    }
  }

  addEventListener("characterchange", (e) => follow(e.detail));
  follow(window.currentCharacter ?? null);
  box.hidden = false;
  dispatchEvent(new Event("resize")); // 手機版：按鈕出現後重新安排虛擬艙的位置
}
