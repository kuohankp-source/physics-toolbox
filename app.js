'use strict';
const $ = id => document.getElementById(id), stage = $('stage'), cv = $('ink'), g = cv.getContext('2d');
const COLORS = ['#ff1717', '#fff176', '#90ee68', '#ff9800', '#ffffff'], KEEP = 4;
const open = new Map(); // id → {tool,frame,marks,undo}；回清單後教具只是停住藏起來，再打開還是調好的樣子
let now = null, marking = false, erasing = false, color = COLORS[0], stroke = null;

function toast(s, ms = 2400) { const t = $('toast'); t.textContent = s; t.style.display = 'block'; clearTimeout(toast.t); toast.t = setTimeout(() => t.style.display = 'none', ms); }

// ================= 開教具 =================
const texts = {};
const text = u => texts[u] || (texts[u] = fetch(u).then(r => { if (!r.ok) throw new Error('找不到 ' + u); return r.text(); }).catch(e => { delete texts[u]; throw e; }));
async function build(tool) {
  let [html, agent] = await Promise.all([text('tools/' + tool.file), text('agent.js')]);
  for (const [a, b] of tool.swap || []) { if (html.split(a).length !== 2) throw new Error(tool.name + ' 的設定對不上'); html = html.replace(a, () => b); }
  const head = '<style>html,body{touch-action:none}' + (tool.hide ? tool.hide + '{display:none!important}' : '') + '</style><script>' + agent + ';(' + kitAgent + ')(' + JSON.stringify(tool.clear || '') + ')<\/script>';
  const m = html.match(/<head(\s[^>]*)?>/i), at = m.index + m[0].length;
  return html.slice(0, at) + head + html.slice(at);
}
// 教具箱自己加的小程式：停住或回清單時聲音也停；按下 clear 指定的按鈕時，通知教具箱一起清掉筆跡
function kitAgent(clear) {
  const AC = window.AudioContext, all = [];
  if (AC) window.AudioContext = class extends AC { constructor(...a) { super(...a); all.push(this); } };
  addEventListener('message', e => { if (e.source !== parent || !e.data) return; if (e.data.wb === 'pause') all.forEach(a => a.suspend()); else if (e.data.wb === 'resume') all.forEach(a => a.resume()); });
  if (clear) addEventListener('click', e => { if (e.target.closest && e.target.closest(clear)) parent.postMessage({ kit: 'clear' }, '*'); }, true);
}
addEventListener('message', e => { if (e.data && e.data.kit === 'clear' && now && e.source === now.frame.contentWindow) clearInk(); });
const tell = (f, wb) => f.contentWindow && f.contentWindow.postMessage({ wb }, '*');
async function show(tool) {
  let s = open.get(tool.id);
  if (!s) {
    const html = await build(tool), f = document.createElement('iframe');
    f.setAttribute('sandbox', 'allow-scripts'); f.title = tool.name; f.srcdoc = html;
    s = { tool, frame: f, marks: [], undo: [] };
    f.addEventListener('load', () => { if (now !== s || marking) tell(f, 'pause'); });
    stage.insertBefore(f, cv);
  }
  open.delete(tool.id); open.set(tool.id, s);
  for (const [id, o] of open) { if (open.size <= KEEP) break; o.frame.remove(); open.delete(id); }
  now = s; s.frame.classList.remove('parked');
  $('home').hidden = true; $('view').classList.remove('off'); setMark(false); size();
}
function home() {
  if (now) { tell(now.frame, 'pause'); now.frame.classList.add('parked'); now = null; }
  stroke = null; $('view').classList.add('off'); $('home').hidden = false;
}
// 網址 # 後面是教具代號，所以平板的返回鍵會回清單，不會離開教具箱
let routing = 0;
async function route() {
  const n = ++routing, tool = CATALOG.find(t => t.id === location.hash.slice(1));
  if (now) home();
  if (!tool) return home();
  try { await show(tool); if (n !== routing) route(); } catch (e) { home(); toast('打不開：' + e.message, 4000); history.replaceState(null, '', './'); }
}
addEventListener('popstate', route);
for (const t of CATALOG) {
  const b = document.createElement('button'), i = document.createElement('img'), s = document.createElement('span');
  b.className = 'card'; i.src = `thumbs/${t.id}.png`; i.alt = ''; s.textContent = t.name; b.append(i, s);
  b.onclick = () => { history.pushState({ kit: 1 }, '', '#' + t.id); route(); }; $('grid').append(b);
}
$('bHome').onclick = () => { if (history.state && history.state.kit) history.back(); else { history.replaceState(null, '', './'); route(); } };
$('bReset').onclick = () => { const s = now; if (!s) return; s.frame.remove(); open.delete(s.tool.id); now = null; route(); };

// ================= 標記 =================
// 按「標記」教具停住、可以畫；按「操作」教具繼續、標記留著，要按「清除標記」才會清掉
function setMark(on) {
  marking = on; stroke = null; if (!on) erasing = false;
  $('view').classList.toggle('mark', on); if (now) tell(now.frame, on ? 'pause' : 'resume'); ui();
}
function ui() {
  $('bOp').classList.toggle('on', !marking); $('bMark').classList.toggle('on', marking); $('bErase').classList.toggle('on', erasing);
  document.querySelectorAll('.c').forEach(b => b.classList.toggle('on', !erasing && b.dataset.c === color));
  $('bClear').disabled = !now || !now.marks.length; $('bUndo').disabled = !now || !now.undo.length;
}
COLORS.forEach(c => { const b = document.createElement('button'); b.className = 'c'; b.dataset.c = c; b.style.background = c; b.setAttribute('aria-label', '筆色'); b.onclick = () => { color = c; erasing = false; ui(); }; $('pens').insertBefore(b, $('bErase')); });
$('bOp').onclick = () => setMark(false); $('bMark').onclick = () => setMark(true);
$('bErase').onclick = () => { erasing = !erasing; ui(); };
$('bUndo').onclick = () => { if (now && now.undo.length) { now.marks = now.undo.pop(); draw(); } };
const clearInk = () => { if (now && now.marks.length) { save(); now.marks = []; draw(); } };
$('bClear').onclick = clearInk;
const save = () => { now.undo.push(now.marks.slice()); if (now.undo.length > 50) now.undo.shift(); };
let W = 1, H = 1;
function size() { const d = Math.min(devicePixelRatio || 1, 2); W = stage.clientWidth || 1; H = stage.clientHeight || 1; cv.width = W * d; cv.height = H * d; draw(); }
addEventListener('resize', () => { if (now) size(); });
function paint(c, w, h) { // 筆跡以畫面比例存，換視窗大小仍在同一處
  c.lineCap = c.lineJoin = 'round';
  for (const s of now.marks) { c.strokeStyle = s.c; c.lineWidth = h * .0075; c.beginPath(); s.p.forEach(p => c.lineTo(p[0] * w, p[1] * h)); if (s.p.length === 1) c.lineTo(s.p[0][0] * w + .1, s.p[0][1] * h); c.stroke(); }
}
function draw() { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); if (now) paint(g, cv.width, cv.height); ui(); }
const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
function rub(p) {
  const d = (a, b) => { const px = p[0] * W, py = p[1] * H, ax = a[0] * W, ay = a[1] * H, bx = b[0] * W, by = b[1] * H, l = (bx - ax) ** 2 + (by - ay) ** 2, t = l ? Math.max(0, Math.min(1, ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / l)) : 0; return Math.hypot(px - ax - t * (bx - ax), py - ay - t * (by - ay)); };
  const left = now.marks.filter(s => !s.p.some((q, i) => d(q, s.p[i + 1] || q) < 18));
  if (left.length !== now.marks.length) { if (!stroke.saved) { save(); stroke.saved = true; } now.marks = left; draw(); }
}
cv.addEventListener('pointerdown', e => {
  if (!marking || !now || stroke || e.button) return; // 只認第一個接觸點，手掌不算
  e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (_) {}
  stroke = { id: e.pointerId, saved: false };
  if (erasing) return rub(at(e));
  save(); stroke.s = { c: color, p: [at(e)] }; now.marks = [...now.marks, stroke.s]; draw();
});
cv.addEventListener('pointermove', e => {
  if (!stroke || e.pointerId !== stroke.id) return;
  if (!stroke.s) return rub(at(e));
  for (const q of (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e])) stroke.s.p.push(at(q)); draw();
});
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(t, e => { if (stroke && e.pointerId === stroke.id) stroke = null; });

// ================= 截圖 =================
let shotId = 0;
async function grab(s) {
  const f = s.frame, id = ++shotId;
  const buf = await new Promise((ok, no) => {
    const end = (fn, x) => { removeEventListener('message', on); clearTimeout(t); fn(x); };
    const on = e => { if (e.source === f.contentWindow && e.data && e.data.wb === 'shot' && e.data.id === id) e.data.buf ? end(ok, e.data.buf) : end(no, new Error(e.data.err || '沒有畫面')); };
    const t = setTimeout(() => end(no, new Error('教具沒有回應')), 4500); addEventListener('message', on); f.contentWindow.postMessage({ wb: 'shot', id }, '*');
  });
  const im = await createImageBitmap(new Blob([buf], { type: 'image/png' })), c = document.createElement('canvas');
  c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); if (now === s) paint(x, c.width, c.height);
  return new Promise(r => c.toBlob(r, 'image/png'));
}
let busy = false;
$('bShot').onclick = async () => {
  if (busy || !now) return; busy = true; const s = now;
  try {
    const p = grab(s); p.catch(() => {});
    try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': p })]); await p; toast('已複製'); }
    catch (_) { // 系統不給用剪貼簿時改存圖片檔，白板可以用「插入圖片」放進來
      const a = document.createElement('a'); a.href = URL.createObjectURL(await p); a.download = s.tool.name + '.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); toast('已存成圖片檔'); }
  } catch (e) { toast('截圖失敗：' + e.message, 3500); } finally { busy = false; }
};

// ================= 全螢幕、防誤觸、不休眠、更新 =================
const isFs = () => document.fullscreenElement || matchMedia('(display-mode: fullscreen)').matches;
const fsUi = () => { $('bFull').hidden = !!isFs(); };
$('bFull').onclick = () => document.documentElement.requestFullscreen().catch(() => {});
document.addEventListener('fullscreenchange', fsUi); fsUi();
for (const t of ['contextmenu', 'selectstart', 'dragstart', 'gesturestart']) document.addEventListener(t, e => e.preventDefault());
document.addEventListener('touchmove', e => { if (e.touches.length > 1 && e.cancelable) e.preventDefault(); }, { passive: false });
let lock = null;
async function awake() { if (!navigator.wakeLock || document.visibilityState !== 'visible' || lock) return; try { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } catch (_) {} }
document.addEventListener('visibilitychange', awake); document.addEventListener('pointerdown', awake, { passive: true }); awake();
if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) {
  let waiting = null, go = false; // 更新鍵只放在清單頁，上課操作教具時不會跳出來
  const offer = w => { waiting = w; $('upd').hidden = false; };
  $('upd').onclick = () => { go = true; $('upd').textContent = '更新中…'; waiting.postMessage('SKIP_WAITING'); };
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (go) { go = false; location.reload(); } });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => {
    if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
    reg.addEventListener('updatefound', () => { const w = reg.installing; if (w) w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w); }); });
    setInterval(() => reg.update().catch(() => {}), 18e5);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
  }).catch(e => console.warn('service worker', e));
}
if (location.hash) { const h = location.hash; history.replaceState(null, '', './'); if (CATALOG.some(t => '#' + t.id === h)) { history.pushState({ kit: 1 }, '', h); route(); } }
