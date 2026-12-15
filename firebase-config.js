/* 投票後端（Firebase Realtime Database）的連線設定。
 *
 * 還沒設定時保持 null：首頁不顯示投票按鈕，開票頁顯示設定說明。
 * 設定步驟見 README 的「投票與開票」。設定好後把 Firebase 主控台給的 firebaseConfig 貼在這裡，例如：
 *
 * window.FIREBASE_CONFIG = {
 *   apiKey: "…",
 *   authDomain: "…",
 *   databaseURL: "https://….firebasedatabase.app",
 *   projectId: "…",
 *   appId: "…",
 * };
 *
 * 這些值本來就會出現在網頁上，不是密碼；誰能投票、誰能歸零由 database.rules.json 的規則決定。
 */
window.FIREBASE_CONFIG = null;
