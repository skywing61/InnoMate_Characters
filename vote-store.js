/* 投票資料的存取，首頁（vote.js）與開票頁（results.js）共用。
 *
 * createStore() 依情況回傳其中一種，沒有可用的後端時回傳 null：
 *   - 網址有 ?demo：示範模式，票數只存在這台電腦的瀏覽器，用來預覽畫面
 *   - firebase-config.js 有設定：Firebase Realtime Database
 *
 * 每位訪客用 Firebase 匿名登入取得一組固定的 ID，存在瀏覽器裡，重新整理也不會變。
 * 資料庫規則（database.rules.json）只允許每個 ID 對每個角色寫入一次，所以重新整理不能重投，
 * 但可以投多個角色。清除瀏覽器資料或改用無痕視窗會拿到新的 ID，這是不需要登入帳號時的限制。
 */
const FIREBASE_VERSION = "13.5.1";

export async function createStore() {
  if (window.VOTE_DEMO || new URLSearchParams(location.search).has("demo")) return demoStore();
  if (!window.FIREBASE_CONFIG) return null;
  try {
    return await firebaseStore(window.FIREBASE_CONFIG);
  } catch (e) {
    console.warn("投票後端連線失敗：", e);
    return null;
  }
}

async function firebaseStore(config) {
  const base = `https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}`;
  const [{ initializeApp }, fa, fd] = await Promise.all([
    import(`${base}/firebase-app.js`),
    import(`${base}/firebase-auth.js`),
    import(`${base}/firebase-database.js`),
  ]);
  const app = initializeApp(config);
  const auth = fa.getAuth(app);
  const db = fd.getDatabase(app);
  await auth.authStateReady();
  const user = auth.currentUser ?? (await fa.signInAnonymously(auth)).user;
  const uid = user.uid;

  return {
    mode: "firebase",
    uid,
    watchMine(id, callback) {
      return fd.onValue(fd.ref(db, `votes/${id}/${uid}`), (snap) => callback(snap.exists()));
    },
    async vote(id) {
      try {
        await fd.set(fd.ref(db, `votes/${id}/${uid}`), fd.serverTimestamp());
      } catch (e) {
        // 已經投過時規則會拒絕寫入，當作已投票
        if (String(e?.code ?? e?.message).toUpperCase().includes("PERMISSION_DENIED")) return;
        throw e;
      }
    },
    watchCounts(callback, onError) {
      return fd.onValue(fd.ref(db, "votes"), (snap) => {
        const counts = {};
        snap.forEach((child) => { counts[child.key] = child.size; });
        callback(counts);
      }, onError);
    },
    async isAdmin() {
      try {
        return (await fd.get(fd.ref(db, `admins/${uid}`))).val() === true;
      } catch {
        return false;
      }
    },
    reset: () => fd.remove(fd.ref(db, "votes")),
  };
}

// 示範模式：票數只存在這台電腦的瀏覽器（localStorage），同一台電腦的其他分頁會即時同步。
// 放在預覽頁的框架裡時，改由外層頁面轉傳，讓首頁與開票頁兩個框架同步。
function demoStore() {
  const KEY = "innomate-vote-demo";
  const empty = () => ({ votes: {}, mine: {} });
  let state = empty();
  try { state = JSON.parse(localStorage.getItem(KEY)) ?? state; } catch {}
  const listeners = new Set();
  const notify = () => listeners.forEach((fn) => fn());
  const framed = window.parent !== window;

  let channel = null;
  try {
    channel = new BroadcastChannel(KEY);
    channel.onmessage = (e) => { state = e.data; notify(); };
  } catch {}
  addEventListener("storage", (e) => {
    if (e.key !== KEY) return;
    try { state = JSON.parse(e.newValue) ?? empty(); notify(); } catch {}
  });
  addEventListener("message", (e) => {
    if (e.data?.innomateDemo) { state = e.data.innomateDemo; notify(); }
  });
  if (framed) parent.postMessage({ innomateDemoHello: true }, "*");

  const save = (next) => {
    state = next;
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
    try { channel?.postMessage(next); } catch {}
    if (framed) parent.postMessage({ innomateDemo: next }, "*");
    notify();
  };
  const copy = () => JSON.parse(JSON.stringify(state));
  const watch = (read, callback) => {
    const run = () => callback(read(state));
    listeners.add(run);
    run();
    return () => listeners.delete(run);
  };

  return {
    mode: "demo",
    uid: "demo",
    watchMine: (id, callback) => watch((s) => Boolean(s.mine[id]), callback),
    async vote(id) {
      await new Promise((r) => setTimeout(r, 250)); // 模擬網路延遲
      const s = copy();
      if (s.mine[id]) return;
      s.mine[id] = true;
      s.votes[id] = (s.votes[id] ?? 0) + 1;
      save(s);
    },
    watchCounts: (callback) => watch((s) => ({ ...s.votes }), callback),
    isAdmin: async () => true,
    async reset() { save(empty()); },
    // 示範用：一次加幾票，看即時開票
    async addRandom(ids, n) {
      const s = copy();
      for (let i = 0; i < n; i++) {
        const id = ids[(Math.random() * ids.length) | 0];
        s.votes[id] = (s.votes[id] ?? 0) + 1;
      }
      save(s);
    },
  };
}
