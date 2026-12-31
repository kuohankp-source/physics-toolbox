# 郭志雄物理教具箱

物理課用的互動教具，可安裝到主畫面（PWA）、可離線。和「郭志雄物理白板」（physics-whiteboard）各自安裝，互不影響。

## 使用
- 點一個教具就全螢幕打開。**操作**：動手玩。**標記**：教具停住，用筆畫。再按操作會繼續，筆跡留著，按**清除標記**才清掉。
- **截圖**：把現在的畫面和筆跡複製起來，到白板連點兩下「選取」→ 貼上。剪貼簿不能用時改存成圖片檔。
- **重來**：教具回到最初的樣子。回清單再打開，會保留調好的樣子（最近 4 個，關掉 App 就沒了）。

## 新增教具
1. 單一離線 HTML 放 `tools/`，縮圖（640×360 PNG）放 `thumbs/<id>.png`，在 `catalog.js` 加一行。
2. 改 `version.js`，白板連網打開後清單頁會出現「有新版本」。

教具的寫法（在白板裡也用同一份檔）：
- 動畫用 `requestAnimationFrame`；圖片內嵌；不用網路、不用 localStorage（跑在隔離的 iframe）。
- 改視窗大小時不可重設狀態。重要按鈕不放右上角（放進白板時會被擋住）。
- 截圖時 `button` 會隱藏；`data-wb-keep` 保留、`data-wb-hide` 隱藏。
- 教具自己的畫筆、截圖按鈕用 `catalog.js` 的 `hide` 藏起來，不必改教具。

`agent.js` 取自白板 v1.12.0 的 `mediaAgent`；`tools/multimeter.html` 的來源是 physics-whiteboard 的 `multimeter.html`。

這個 repo 是公開的，不要放學生資料、上課檔或金鑰。
