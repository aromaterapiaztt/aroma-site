/* =====================================================================
   AROMATERAPIA — NOTIFY v2  (сповіщення зверху, як на iPhone + дзвіночок 🔔)
   ---------------------------------------------------------------------
   Тексти більше НЕ зашиті тут. Усе налаштовується в адмінці
   (admin.html → вкладка «Сповіщення»), зберігається в Firestore:
        settings/notifications  →  { items: [ ... ] }

   Кожне сповіщення має:
     kind    "hot"  — пуш зверху + запис у дзвіночку
             "cold" — тільки дзвіночок (лічильник «пропущених»), без пуша
     trigger "reg"  — через N після реєстрації (дрип-ланцюжок)
             "buy"  — через N після того, як у кабінеті з'явилась оплачена покупка (колекція orders)
             "date" — у задану дату й час (для всіх)
             "stay" — після N активного часу на сайті
             "pin"  — закріплене: висить у дзвіночку, поки людина не видалить ✕
     delay   секунди (для reg / buy / stay),   at — мілісекунди (для date)
   Покупки беремо з Firestore: orders де uid == поточний користувач і status paid/done/shipped
   (той самий запит, що в lk.html). Кожне замовлення дає одне сповіщення на правило.
   Діагностика: у консолі браузера  Notify.debug()
   Видалені ✕ сповіщення більше не повертаються.
     title, text, href, on, created, old

   Дзвіночок стоїть біля лупи (#bellBtn). Якщо його немає в HTML —
   скрипт сам вставить його після #searchBtn.

   Підключати: <script src="notify.js?v=2" defer></script> (після welcome.js)
   Вручну з консолі:  Notify.show({title:"…", text:"…", href:"…"})
   ===================================================================== */
(function () {
  if (window.Notify) return;

  const CFG = {
    ICON: "logo1.jpg",       // іконка «додатку»
    TITLE: "AROMATERAPIA",   // заголовок за замовчуванням
    NOW: "зараз",            // підпис часу у пуші
    SHOW_MS: 7000,           // скільки висить пуш
    BUY_LIVE_MS: 600000,     // для реєстрації/покупки пуш можна показати протягом 10 хв (поки закрита модалка тощо)
    LIVE_MS: 90000,          // якщо подія настала не більше 90 с тому і людина на сайті — це пуш; інакше тихо в дзвіночок
    KEEP_DAYS: 14,           // «датові» сповіщення старші за N днів не показуємо
    MAX: 30                  // скільки сповіщень тримає дзвіночок
  };

  const ls = {
    get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} },
    del: k => { try { localStorage.removeItem(k); } catch (e) {} }
  };
  const jget = (k, d) => { try { const v = ls.get(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const jset = (k, v) => ls.set(k, JSON.stringify(v));
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ---------- стилі (дизайн пуша без змін + дзвіночок і список) ---------- */
  const css = `
.ntf{position:fixed;left:50%;top:calc(10px + env(safe-area-inset-top,0px));z-index:140;width:min(calc(100% - 20px),400px);
  display:flex;align-items:flex-start;gap:12px;padding:12px 14px 13px 12px;border-radius:22px;
  background:rgba(255,255,255,.74);color:#141414;
  -webkit-backdrop-filter:saturate(180%) blur(24px);backdrop-filter:saturate(180%) blur(24px);
  border:1px solid rgba(255,255,255,.6);
  box-shadow:0 18px 44px -14px rgba(0,0,0,.38),0 2px 8px rgba(0,0,0,.08);
  transform:translate(-50%,-150%) scale(.94);opacity:0;pointer-events:none;cursor:pointer;
  transition:transform .65s cubic-bezier(.2,1.15,.3,1),opacity .35s ease;touch-action:pan-x;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}
.ntf.on{transform:translate(-50%,0) scale(1);opacity:1;pointer-events:auto}
.ntf.drag{transition:none}
.ntf.out{transform:translate(-50%,-160%) scale(.96);opacity:0;transition:transform .45s cubic-bezier(.5,0,.8,.4),opacity .3s ease}
[data-theme="dark"] .ntf{background:rgba(44,44,46,.72);color:#f5f5f5;border-color:rgba(255,255,255,.1);box-shadow:0 18px 44px -14px rgba(0,0,0,.7),0 2px 8px rgba(0,0,0,.3)}
.ntf-ic{flex:none;width:40px;height:40px;border-radius:11px;background:#121212;display:grid;place-items:center;overflow:hidden;box-shadow:inset 0 0 0 1px rgba(217,181,86,.45)}
.ntf-ic img{width:100%;height:100%;object-fit:contain;padding:4px}
.ntf-b{flex:1;min-width:0;line-height:1.25}
.ntf-h{display:flex;align-items:baseline;justify-content:space-between;gap:10px}
.ntf-t{font-family:'Oswald',sans-serif;font-weight:500;font-size:13px;letter-spacing:1.6px;text-transform:uppercase}
.ntf-n{flex:none;font-family:'Jost',sans-serif;font-size:12px;opacity:.55}
.ntf-x{margin-top:2px;font-family:'Jost',sans-serif;font-size:15px;line-height:1.3;font-weight:400;word-wrap:break-word}
.ntf::after{content:"";position:absolute;left:50%;bottom:5px;width:36px;height:4px;margin-left:-18px;border-radius:4px;background:currentColor;opacity:.16}

/* ===== дзвіночок ===== */
.nbell .ico{transform-origin:50% 12%}
.nbell.ring .ico{animation:ntfRing 1.1s ease 2}
@keyframes ntfRing{0%,100%{transform:rotate(0)}12%{transform:rotate(16deg)}28%{transform:rotate(-14deg)}44%{transform:rotate(10deg)}60%{transform:rotate(-7deg)}76%{transform:rotate(3deg)}}

/* ===== список сповіщень ===== */
.nl{position:fixed;z-index:139;display:flex;flex-direction:column;max-height:min(72vh,540px);border-radius:22px;
  background:rgba(255,255,255,.88);color:#141414;
  -webkit-backdrop-filter:saturate(180%) blur(24px);backdrop-filter:saturate(180%) blur(24px);
  border:1px solid rgba(255,255,255,.6);
  box-shadow:0 18px 44px -14px rgba(0,0,0,.38),0 2px 8px rgba(0,0,0,.08);
  opacity:0;transform:translateY(-8px) scale(.97);transform-origin:top left;pointer-events:none;
  transition:transform .35s cubic-bezier(.2,1.1,.3,1),opacity .25s ease;-webkit-tap-highlight-color:transparent}
.nl.on{opacity:1;transform:none;pointer-events:auto}
[data-theme="dark"] .nl{background:rgba(44,44,46,.86);color:#f5f5f5;border-color:rgba(255,255,255,.1);box-shadow:0 18px 44px -14px rgba(0,0,0,.7),0 2px 8px rgba(0,0,0,.3)}
.nl-h{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 18px 6px}
.nl-ht{font-family:'Oswald',sans-serif;font-weight:500;font-size:13px;letter-spacing:1.6px;text-transform:uppercase}
.nl-x{border:0;background:none;color:inherit;opacity:.55;cursor:pointer;font-family:'Jost',sans-serif;font-size:20px;line-height:1;padding:2px 4px}
.nl-x:hover{opacity:1}
.nl-list{overflow-y:auto;overscroll-behavior:contain;padding:4px 8px 10px;-webkit-overflow-scrolling:touch}
.nl-it{position:relative;display:flex;align-items:flex-start;gap:12px;padding:10px 10px;border-radius:16px;cursor:pointer;transition:background .2s}
.nl-it:hover{background:rgba(128,128,128,.12)}
.nl-it.new::after{content:"";position:absolute;right:12px;top:40px;width:9px;height:9px;border-radius:50%;background:#d9b556;box-shadow:0 0 0 3px rgba(217,181,86,.25)}
.nl-it.new .ntf-x{padding-right:18px}
.nl-r{display:flex;align-items:center;gap:4px;flex:none}
.nl-d{flex:none;width:26px;height:26px;margin:-4px -6px -4px 0;border:0;border-radius:50%;background:none;color:inherit;opacity:.4;font-size:19px;line-height:1;cursor:pointer;display:grid;place-items:center;transition:opacity .2s,background .2s}
.nl-d:hover{opacity:1;background:rgba(128,128,128,.18)}
.nl-pin{font-size:12px;opacity:.75}
.nl-empty{padding:30px 18px 34px;text-align:center;font-family:'Jost',sans-serif;font-size:14px;opacity:.55}
@media(prefers-reduced-motion:reduce){.ntf,.ntf.out{transition:opacity .2s}.nl{transition:opacity .2s}.nbell.ring .ico{animation:none}}
`;
  const st = document.createElement("style");
  st.id = "notify-css";
  st.textContent = css;
  document.head.appendChild(st);

  /* ---------- показ одного пуша (дизайн без змін) ---------- */
  let cur = null, queue = [];

  function show(o) {
    if (cur) { queue.push(o); return; }
    o = o || {};
    const el = document.createElement("div");
    el.className = "ntf";
    el.setAttribute("role", "status");
    el.innerHTML =
      '<div class="ntf-ic"><img src="' + esc(CFG.ICON) + '" alt=""></div>' +
      '<div class="ntf-b"><div class="ntf-h"><span class="ntf-t">' + esc(o.title || CFG.TITLE) + '</span><span class="ntf-n">' + esc(o.time || CFG.NOW) + '</span></div>' +
      '<div class="ntf-x">' + esc(o.text) + "</div></div>";
    document.body.appendChild(el);
    cur = el;
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add("on")));
    try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) {}

    let timer = null, closed = false, sy = null, dy = 0;
    const ms = o.ms || CFG.SHOW_MS;
    function arm() { clearTimeout(timer); timer = setTimeout(close, ms); }
    function close() {
      if (closed) return; closed = true; clearTimeout(timer);
      el.style.transform = ""; el.classList.remove("drag", "on"); el.classList.add("out");
      setTimeout(() => { el.remove(); cur = null; const n = queue.shift(); if (n) setTimeout(() => show(n), 400); }, 500);
    }
    arm();

    /* тап → перехід; свайп вгору → закрити */
    el.addEventListener("pointerdown", e => { sy = e.clientY; dy = 0; clearTimeout(timer); el.classList.add("drag"); try { el.setPointerCapture(e.pointerId); } catch (x) {} });
    el.addEventListener("pointermove", e => {
      if (sy == null) return;
      dy = Math.min(0, e.clientY - sy);
      el.style.transform = "translate(-50%," + dy + "px) scale(1)";
    });
    function up() {
      if (sy == null) return;
      const moved = dy; sy = null; el.classList.remove("drag");
      if (moved < -28) { close(); return; }
      el.style.transform = "";
      if (moved > -6) { // це був тап
        go(o.href);
        close();
      } else arm();
    }
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", () => { sy = null; el.classList.remove("drag"); el.style.transform = ""; arm(); });
    el.addEventListener("mouseenter", () => clearTimeout(timer));
    el.addEventListener("mouseleave", () => { if (!closed && sy == null) arm(); });
  }

  function go(href) {
    if (!href) return;
    if (/^https?:/i.test(href) && !href.startsWith(location.origin)) window.open(href, "_blank", "noopener");
    else location.href = href;
  }

  /* ---------- чи можна зараз показувати пуш ---------- */
  const busy = () => !!document.querySelector(".layer.on,.modal.on,.search-layer.on,#wlOv.on,.wl-ok.on");

  /* ---------- стан ---------- */
  const K_BUYS = "ntf2_buys", K_INBOX = "ntf2_inbox", K_ACT = "ntf2_active", K_BASE = "ntf2_base", K_CFG = "ntf2_cfg";
  let items = jget(K_CFG, []);          // сповіщення з адмінки
  let inbox = jget(K_INBOX, {});        // що вже «прийшло»: key → {id,u,due,read}
  let bases = jget(K_BASE, {});         // для «stay»: скільки активного часу було на момент появи правила
  let act = +ls.get(K_ACT) || 0;        // загальний активний час на сайті, мс
  let orderBuys = [];                   // оплачені замовлення з бази [{o,t}]
  let user = null;                      // {uid, created}
  let cfgLive = false;                  // чи вже отримали актуальні налаштування з Firestore

  const visible = () => document.visibilityState === "visible";
  const itemOf = id => items.find(x => x && x.id === id);

  /* ---------- дзвіночок ---------- */
  const BELL = '<svg class="ico" viewBox="0 0 24 24"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg><span class="n" id="bellN">0</span>';
  let bell = null, badge = null, panel = null, listEl = null;

  function ensureBell() {
    bell = document.getElementById("bellBtn");
    if (!bell) {
      const s = document.getElementById("searchBtn");
      if (!s) return false;
      bell = document.createElement("button");
      bell.className = "ib nbell"; bell.id = "bellBtn";
      bell.setAttribute("aria-label", "Сповіщення");
      bell.innerHTML = BELL;
      s.after(bell);
    }
    bell.classList.add("nbell");
    badge = bell.querySelector(".n");
    if (!badge) { badge = document.createElement("span"); badge.className = "n"; bell.appendChild(badge); }
    return true;
  }

  function entries() {
    const out = [];
    Object.keys(inbox).forEach(k => {
      const e = inbox[k], it = itemOf(e.id);
      if (!it || !it.on || e.del) return;
      if (e.u && (!user || user.uid !== e.u)) return;
      out.push({ key: k, e, it });
    });
    out.sort((a, b) => {
      const pa = a.it.trigger === "pin" ? 1 : 0, pb = b.it.trigger === "pin" ? 1 : 0;
      return pb - pa || b.e.due - a.e.due;
    });
    return out.slice(0, CFG.MAX);
  }

  function rel(ts) {
    const s = Math.max(0, (Date.now() - ts) / 1000);
    if (s < 60) return "щойно";
    if (s < 3600) return Math.floor(s / 60) + " хв";
    if (s < 86400) return Math.floor(s / 3600) + " год";
    if (s < 7 * 86400) return Math.floor(s / 86400) + " дн";
    const d = new Date(ts);
    return String(d.getDate()).padStart(2, "0") + "." + String(d.getMonth() + 1).padStart(2, "0");
  }

  let lastUnread = 0;
  function renderBadge() {
    if (!bell && !ensureBell()) return;
    const n = entries().filter(x => !x.e.read).length;
    badge.textContent = n > 9 ? "9+" : String(n);
    badge.classList.toggle("show", n > 0);
    bell.setAttribute("aria-label", n > 0 ? "Сповіщення: " + n + " нових" : "Сповіщення");
    if (n > lastUnread) { bell.classList.remove("ring"); void bell.offsetWidth; bell.classList.add("ring"); }
    lastUnread = n;
  }

  function place() {
    if (!bell || !panel) return;
    const b = bell.getBoundingClientRect();
    const w = Math.min(innerWidth - 20, 400);
    const narrow = innerWidth <= 900;
    let left = narrow ? (innerWidth - w) / 2 : Math.max(10, Math.min(b.left + b.width / 2 - 28, innerWidth - w - 10));
    panel.style.width = w + "px";
    panel.style.left = left + "px";
    panel.style.top = (b.bottom + 8) + "px";
    panel.style.maxHeight = Math.max(200, innerHeight - b.bottom - 24) + "px";
  }

  function rowHtml(x, fresh) {
    const pin = x.it.trigger === "pin";
    return '<div class="nl-it' + (fresh ? " new" : "") + '" data-k="' + esc(x.key) + '">' +
      '<div class="ntf-ic"><img src="' + esc(CFG.ICON) + '" alt=""></div>' +
      '<div class="ntf-b"><div class="ntf-h"><span class="ntf-t">' + esc(x.it.title || CFG.TITLE) + '</span>' +
      '<span class="nl-r"><span class="ntf-n' + (pin ? " nl-pin" : "") + '">' + (pin ? "📌" : esc(rel(x.e.due))) + '</span>' +
      '<button type="button" class="nl-d" data-d aria-label="Видалити">&times;</button></span></div>' +
      '<div class="ntf-x">' + esc(x.it.text) + "</div></div></div>";
  }
  const EMPTY = '<div class="nl-empty">Поки що немає сповіщень</div>';

  function openPanel() {
    if (!panel) return;
    const arr = entries();
    listEl.innerHTML = arr.length ? arr.map(x => rowHtml(x, !x.e.read)).join("") : EMPTY;
    place();
    panel.classList.add("on");
    bell.setAttribute("aria-expanded", "true");
    let ch = false;
    arr.forEach(x => { if (!x.e.read) { x.e.read = true; ch = true; } });
    if (ch) { jset(K_INBOX, inbox); renderBadge(); }
  }
  function closePanel() {
    if (!panel || !panel.classList.contains("on")) return;
    panel.classList.remove("on");
    if (bell) bell.setAttribute("aria-expanded", "false");
  }
  const isOpen = () => !!(panel && panel.classList.contains("on"));

  function mountPanel() {
    panel = document.createElement("div");
    panel.className = "nl"; panel.id = "ntfPanel";
    panel.setAttribute("role", "dialog"); panel.setAttribute("aria-label", "Сповіщення");
    panel.innerHTML = '<div class="nl-h"><span class="nl-ht">Сповіщення</span><button type="button" class="nl-x" aria-label="Закрити">&times;</button></div><div class="nl-list"></div>';
    document.body.appendChild(panel);
    listEl = panel.querySelector(".nl-list");
    panel.querySelector(".nl-x").addEventListener("click", closePanel);
    listEl.addEventListener("click", ev => {
      const row = ev.target.closest(".nl-it"); if (!row) return;
      if (ev.target.closest("[data-d]")) {
        ev.stopPropagation();
        const de = inbox[row.dataset.k];
        if (de) { de.del = true; jset(K_INBOX, inbox); }
        row.remove();
        if (!listEl.querySelector(".nl-it")) listEl.innerHTML = EMPTY;
        renderBadge();
        return;
      }
      const e = inbox[row.dataset.k], it = e && itemOf(e.id);
      closePanel();
      if (it && it.href) go(it.href);
    });
    bell.addEventListener("click", ev => { ev.preventDefault(); ev.stopPropagation(); isOpen() ? closePanel() : openPanel(); });
    document.addEventListener("click", ev => { if (isOpen() && !panel.contains(ev.target) && !bell.contains(ev.target)) closePanel(); });
    document.addEventListener("keydown", ev => { if (ev.key === "Escape") closePanel(); });
    addEventListener("resize", () => { if (isOpen()) place(); });
  }

  /* ---------- логіка: що і коли «приходить» ---------- */
  function evaluate() {
    if (!items.length) return;
    const t = Date.now();
    let changed = false;
    const add = (it, key, u, due, liveMs) => {
      if (inbox[key] || t < due) return;
      const hot = it.kind !== "cold";
      const live = visible() && t - due < liveMs;
      if (hot && live && busy()) return;   // зачекаємо, поки закриється вікно
      inbox[key] = { id: it.id, u, due, read: hot && live };
      changed = true;
      if (hot && live) show({ title: it.title, text: it.text, href: it.href });
    };
    const buys = jget(K_BUYS, []);
    items.forEach(it => { try {
      if (!it || !it.on || !it.id || !it.text) return;
      const dl = (+it.delay || 0) * 1000;
      if (it.trigger === "reg") {
        if (!user || !user.created) return;
        const key = it.id + ":" + user.uid;
        if (inbox[key]) return;
        if (it.onlyNew && user.created < (+it.created || 0)) return;   // галочка «тільки новим»
        add(it, key, user.uid, user.created + dl, CFG.BUY_LIVE_MS);
      } else if (it.trigger === "buy") {
        /* останні 3 оплачені замовлення (з бази + локально зафіксовані) */
        const seen = {}, all = [];
        orderBuys.concat(buys).forEach(b => { if (b && b.o && !seen[b.o]) { seen[b.o] = 1; all.push(b); } });
        all.sort((x, y) => y.t - x.t).slice(0, 3).forEach(b =>
          add(it, it.id + ":b" + b.o, user ? user.uid : "", b.t + dl, CFG.BUY_LIVE_MS));
      } else if (it.trigger === "stay") {
        if (inbox[it.id]) return;
        if (!(it.id in bases)) { bases[it.id] = act; jset(K_BASE, bases); }
        if (act - bases[it.id] < dl) return;
        add(it, it.id, "", t, CFG.LIVE_MS);
      } else if (it.trigger === "pin") {
        add(it, it.id, "", +it.created || t, CFG.LIVE_MS);
      } else {   // date
        const due = +it.at || +it.created || 0;
        if (!due || due > t || t - due > CFG.KEEP_DAYS * 86400000) return;
        add(it, it.id, "", due, CFG.LIVE_MS);
      }
    } catch (e) { console.warn("notify rule error:", it && it.id, e); } });
    if (changed) { jset(K_INBOX, inbox); renderBadge(); if (isOpen()) openPanel(); }
  }

  function purge() {
    if (!cfgLive) return;
    let ch = false;
    Object.keys(inbox).forEach(k => { const it = itemOf(inbox[k].id); if (!it) { delete inbox[k]; ch = true; } });
    Object.keys(bases).forEach(id => { if (!itemOf(id)) { delete bases[id]; ch = true; } });
    if (ch) { jset(K_INBOX, inbox); jset(K_BASE, bases); }
  }

  /* ---------- запуск ---------- */
  function init() {
    if (ensureBell()) { mountPanel(); renderBadge(); }
    setInterval(() => {
      if (visible()) { act += 1000; ls.set(K_ACT, String(act)); }
      evaluate();
    }, 1000);
    addEventListener("storage", ev => {
      if (ev.key === K_INBOX) { inbox = jget(K_INBOX, {}); renderBadge(); if (isOpen()) openPanel(); }
    });
    document.addEventListener("visibilitychange", () => { if (visible()) { renderBadge(); evaluate(); } });
    watchFirebase();
  }

  async function watchFirebase() {
    try {
      const A = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js");
      let n = 0; while (!A.getApps().length && n++ < 80) await new Promise(r => setTimeout(r, 100));
      if (!A.getApps().length) return;
      const app = A.getApp();
      const { getAuth, onAuthStateChanged } = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js");
      const { getFirestore, doc, onSnapshot, collection, query, where } = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js");
      const auth = getAuth(app), db = getFirestore(app);
      const tsMs = v => !v ? 0 : typeof v.toMillis === "function" ? v.toMillis() : v.seconds ? v.seconds * 1000 : (typeof v === "number" ? v : Date.parse(v) || 0);
      let offOrders = null;
      onAuthStateChanged(auth, u => {
        user = u ? { uid: u.uid, created: Date.parse(u.metadata && u.metadata.creationTime) || 0 } : null;
        if (offOrders) { offOrders(); offOrders = null; }
        orderBuys = [];
        if (u) {
          let first = true;
          const paidSeen = {};
          try {
            offOrders = onSnapshot(query(collection(db, "orders"), where("uid", "==", u.uid)), snap => {
              const nowMs = Date.now();
              orderBuys = snap.docs.map(d => ({ d: d.data(), id: d.id }))
                .filter(x => ["paid", "done", "shipped"].includes(x.d.status))
                .map(x => {
                  const oid = String(x.d.orderId || x.id);
                  const idT = /^\d{13}/.test(oid) ? +oid.slice(0, 13) : 0;          // orderId починається з часу створення (мс)
                  let t = (!first && !paidSeen[oid]) ? nowMs                           // оплата «зʼявилась» просто зараз
                        : (idT || tsMs(x.d.paidAt) || tsMs(x.d.createdAt) || 0);
                  if (t > nowMs) t = nowMs;                                            // дати з майбутнього не бувають
                  paidSeen[oid] = 1;
                  return { o: oid, t };
                });
              first = false;
              evaluate(); renderBadge();
            }, e => console.warn("notify orders:", e));
          } catch (e) { console.warn("notify orders:", e); }
        }
        evaluate(); renderBadge();
      });
      onSnapshot(doc(db, "settings", "notifications"), s => {
        const d = s.exists() ? s.data() : {};
        items = Array.isArray(d.items) ? d.items : [];
        jset(K_CFG, items);
        cfgLive = true;
        purge(); evaluate(); renderBadge(); if (isOpen()) openPanel();
      }, e => console.warn("notify:", e));
    } catch (e) { console.warn("notify:", e); }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  function buy(orderId) {
    if (!orderId) return;
    const a = jget(K_BUYS, []);
    if (!a.some(x => x && x.o === orderId)) { a.push({ o: String(orderId), t: Date.now() }); jset(K_BUYS, a.slice(-20)); }
    evaluate();
  }

  /* Notify.why() — таблиця в консолі: що з кожним правилом і чому воно (не) прийшло */
  function why() {
    const t = Date.now(), rows = [];
    items.forEach(it => {
      let r = "";
      const k = (key) => inbox[key] ? (inbox[key].del ? "видалено хрестиком" : "вже прийшло") : "";
      if (!it.id) r = "НЕМАЄ id у правила — пересбережіть його в адмінці";
      else if (!it.on) r = "ВИМКНЕНО";
      else if (!it.text) r = "немає тексту";
      else if (it.trigger === "reg") {
        if (!user) r = "не залогінений";
        else if (it.onlyNew && user.created < (+it.created || 0)) r = "стоїть галочка «тільки новим», а акаунт старший за правило";
        else r = k(it.id + ":" + user.uid) || "чекає: реєстрація " + new Date(user.created).toLocaleString() + " + " + (+it.delay || 0) + " с; зараз " + new Date(t).toLocaleString() + (user.created + (+it.delay || 0) * 1000 > t ? " → строк ще НЕ настав (дата реєстрації в майбутньому?)" : " → строк настав, але не додано");
      } else if (it.trigger === "buy") {
        if (!user) r = "не залогінений";
        else if (!orderBuys.length) r = "у базі НЕМАЄ оплачених замовлень (status paid/done/shipped) для цього uid";
        else r = orderBuys.map(b => b.o + ": t=" + (b.t ? new Date(b.t).toLocaleString() : "нема дати") + " → " + (k(it.id + ":b" + b.o) || "ще не прийшло")).join("; ");
      } else if (it.trigger === "stay") r = k(it.id) || "чекає: пробуто " + Math.round((act - (bases[it.id] || act)) / 1000) + " з " + (+it.delay || 0) + " с";
      else if (it.trigger === "pin") r = k(it.id) || "ще не додано";
      else r = k(it.id) || (+it.at > t ? "чекає дати" : "ще не додано");
      rows.push({ trigger: it.trigger, kind: it.kind, text: String(it.text || "").slice(0, 28), created: it.created ? new Date(it.created).toLocaleString() : "—", стан: r });
    });
    console.table(rows);
    return rows;
  }

  function debug() {
    const info = { items, user, orderBuys, inbox, cfgLive, busy: busy(), visible: visible(), activeSec: Math.round(act / 1000) };
    console.log("Notify.debug", info); return info;
  }

  window.Notify = { why, debug, buy, show, open: () => bell && openPanel(), close: closePanel };
})();