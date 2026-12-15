/* 投票後端（Firebase Realtime Database）的連線設定，專案 innomate-bab20。
 *
 * 改成 null 可以關閉投票：首頁不顯示投票按鈕，開票頁顯示設定說明。
 * 這些值本來就會出現在網頁上，不是密碼；誰能投票、誰能歸零由 database.rules.json 的規則決定。
 */
window.FIREBASE_CONFIG = {
  apiKey: "AIzaSyD-sZRuATGLD3i4RtlCe_sOL0bSFBkyYXI",
  authDomain: "innomate-bab20.firebaseapp.com",
  databaseURL: "https://innomate-bab20-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "innomate-bab20",
  storageBucket: "innomate-bab20.firebasestorage.app",
  messagingSenderId: "968119260000",
  appId: "1:968119260000:web:baadc7741597f316338405",
};
