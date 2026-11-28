/* AROMATERAPIA — минималистичная 3D-вітрина: 5 новинок, скрол выкатывает флаконы с края экрана */
(function () {
  const S = window.__shop;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const PEEK = .72;   // телефон: відстань між флаконами (частка ширини екрана). Менше → сусід видно більше
  const cut = (t, n) => { t = String(t || "").replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n).replace(/\s+\S*$/, "") + "…" : t; };

  const css = document.createElement("style");
  css.textContent = `
#showcase{position:relative}
#showcase .sc-pin{position:sticky;top:calc(var(--bar,104px) + env(safe-area-inset-top,0px));height:calc(100svh - var(--bar,104px) - env(safe-area-inset-top,0px));overflow:hidden;perspective:1700px;background:var(--bg);color:var(--text)}
#showcase .sc-stage{position:absolute;left:50%;top:47%;width:0;height:0;transform-style:preserve-3d}
#showcase .sc-b{position:absolute;left:0;top:0;width:var(--bw);height:var(--bh);margin:calc(var(--bh)/-2) 0 0 calc(var(--bw)/-2);will-change:transform,opacity}
#showcase .sc-b img{width:100%;height:100%;object-fit:contain;display:block;mix-blend-mode:multiply;pointer-events:none;user-select:none}
[data-theme="dark"] #showcase .sc-b img{mix-blend-mode:normal}
#showcase .sc-shadow{position:absolute;left:50%;width:calc(var(--bw)*.7);height:26px;margin-left:calc(var(--bw)*-.35);background:radial-gradient(ellipse,rgba(0,0,0,.28),transparent 70%);filter:blur(9px)}
#showcase .sc-glass{position:absolute;z-index:5;display:flex;align-items:center;gap:14px;border-radius:999px;background:var(--card-bg);border:1px solid var(--line);box-shadow:0 12px 34px -18px rgba(0,0,0,.35);font-family:'Jost',sans-serif}
#showcase .sc-pill{left:28px;top:50%;transform:translateY(-50%);padding:8px 22px 8px 8px}
#showcase .sc-pill span.th{width:44px;height:44px;border-radius:50%;background:#fff;overflow:hidden;flex:none;border:1px solid var(--line)}
#showcase .sc-pill img{width:100%;height:100%;object-fit:contain}
#showcase .sc-pill small{display:block;font-size:11px;color:var(--text-muted)}
#showcase .sc-pill b{display:block;font-size:14px;font-weight:500;max-width:210px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#showcase .sc-shop{right:28px;top:50%;transform:translateY(-50%);padding:7px 7px 7px 22px;font-size:14px;font-weight:500;transition:.3s}
#showcase .sc-shop i{width:38px;height:38px;border-radius:50%;background:var(--ink);color:var(--bg);display:grid;place-items:center;transition:transform .35s}
#showcase .sc-shop:hover i{transform:translateX(4px)}
#showcase .sc-shop svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
#showcase .sc-t{position:absolute;z-index:4;left:28px;bottom:30px;width:min(400px,36vw);will-change:transform,opacity}
#showcase .sc-t small{font-family:'Jost',sans-serif;font-size:11.5px;letter-spacing:3px;text-transform:uppercase;color:var(--text-muted)}
#showcase .sc-t h2{font-family:'Oswald',sans-serif;font-weight:500;font-size:clamp(26px,3vw,44px);line-height:1.05;text-transform:uppercase;margin:6px 0 10px}
#showcase .sc-t p{font-family:'Jost',sans-serif;font-size:13.5px;line-height:1.55;color:var(--text-muted)}
#showcase .sc-prw{position:absolute;z-index:4;left:calc(50% + var(--bw)/2 + 28px);top:47%;transform:translateY(-50%);pointer-events:none}
#showcase .sc-pr{display:flex;flex-direction:column;align-items:flex-start;gap:6px;font-family:'Jost',sans-serif;will-change:transform,opacity}
#showcase .sc-pr .sc-d{display:flex;align-items:center;gap:10px}
#showcase .sc-from{font-size:12px;letter-spacing:2.4px;text-transform:uppercase;color:var(--text-muted)}
#showcase .sc-now{font-family:'Oswald',sans-serif;font-weight:500;font-size:clamp(30px,3vw,42px);line-height:1;color:var(--text)}
#showcase .sc-now em{font-style:normal;font-size:.5em;letter-spacing:1px;margin-left:2px;color:var(--text-muted)}
#showcase .sc-now.is-d{color:#e53935}
#showcase .sc-now.is-d em{color:#e53935}
#showcase .sc-pr s{font-size:15px;color:var(--text-muted)}
#showcase .sc-pr b{font-size:11px;font-weight:500;letter-spacing:1.2px;padding:4px 10px;border-radius:999px;background:#e53935;color:#fff;align-self:center}
#showcase .sc-ml{font-size:13px;color:var(--text-muted)}
@media(max-width:900px){
  #showcase .sc-prw{left:0;right:0;top:var(--py,56%);transform:none}
  #showcase .sc-pr{flex-direction:row;flex-wrap:wrap;justify-content:center;align-items:baseline;gap:4px 10px}
  #showcase .sc-now{font-size:30px}
  #showcase .sc-t p{-webkit-line-clamp:2}
}
#showcase .sc-n{position:absolute;z-index:5;right:28px;bottom:30px;font-family:'Oswald',sans-serif;letter-spacing:2px;display:flex;align-items:center;gap:12px}
#showcase .sc-n i{display:block;width:60px;height:2px;background:var(--line);position:relative;overflow:hidden}
#showcase .sc-n i::after{content:"";position:absolute;inset:0;background:var(--gold);transform-origin:left;transform:scaleX(var(--p,0))}
@media(max-width:900px){
  #showcase .sc-pill{display:none}
  #showcase .sc-shop{right:auto;left:50%;top:auto;bottom:calc(22px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);padding:6px 6px 6px 20px;font-size:13px}
  #showcase .sc-shop i{width:34px;height:34px}
  #showcase .sc-t{left:20px;right:20px;width:auto;bottom:calc(92px + env(safe-area-inset-bottom,0px));text-align:center}
  #showcase .sc-t p{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
  #showcase .sc-n{display:none}
}
/* скелетон: місце під вітрину резервується одразу, щоб сторінка не «стрибала», коли прийдуть дані */
#showcase .sc-skel{position:relative;height:calc(100svh - var(--bar,104px) - env(safe-area-inset-top,0px));overflow:hidden;background:var(--bg)}
#showcase .sc-skel i{position:absolute;display:block;border-radius:18px;background:linear-gradient(100deg,var(--soft) 30%,var(--card-bg) 50%,var(--soft) 70%);background-size:220% 100%;animation:scSk 1.5s ease-in-out infinite}
#showcase .sk-b{left:50%;top:47%;height:min(calc((100svh - var(--bar,104px) - env(safe-area-inset-top,0px))*.76),660px);aspect-ratio:4/5;transform:translate(-50%,-50%);border-radius:28px!important}
#showcase .sk-t1{left:28px;bottom:92px;width:min(220px,40vw);height:34px}
#showcase .sk-t2{left:28px;bottom:58px;width:min(340px,60vw);height:14px;border-radius:8px!important}
#showcase .sk-t3{left:28px;bottom:34px;width:min(280px,50vw);height:14px;border-radius:8px!important}
@keyframes scSk{from{background-position:120% 0}to{background-position:-120% 0}}
@media(max-width:900px){
  #showcase .sk-b{top:26%;height:min(calc((100svh - var(--bar,104px) - env(safe-area-inset-top,0px))*.44),660px)}
  #showcase .sk-t1{left:50%;bottom:calc(150px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);width:200px}
  #showcase .sk-t2{left:50%;bottom:calc(118px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);width:min(300px,76vw)}
  #showcase .sk-t3{left:50%;bottom:calc(92px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);width:min(240px,62vw)}
}
/* ТЕЛЕФОН: без закрепления и без «вертикального» скрола внутри витрины — флаконы листаются пальцем вбок */
#showcase .sc-dots{display:none;position:absolute;z-index:5;left:0;right:0;bottom:calc(78px + env(safe-area-inset-bottom,0px));justify-content:center;align-items:center;gap:7px;pointer-events:none}
#showcase .sc-dots i{display:block;width:6px;height:6px;border-radius:50%;background:var(--text-muted);opacity:.35;transition:width .3s,opacity .3s,background .3s}
#showcase .sc-dots i.on{width:22px;border-radius:4px;background:var(--gold);opacity:1}
#showcase .sc-shadow{display:none}
#showcase .sc-mpr{display:none}
@media(max-width:900px){
  #showcase .sc-pin{position:relative;top:auto;touch-action:pan-y;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}
  #showcase .sc-dots{display:flex}
  /* текст і ціна — одним стовпчиком під фото, щоб нічого не наїжджало */
  #showcase .sc-prw{display:none}
  #showcase .sc-t{top:var(--py,52%);bottom:auto}
  #showcase .sc-t small{display:block;font-size:10.5px;letter-spacing:2.4px}
  #showcase .sc-t h2{font-size:23px;line-height:1.15;margin:4px 0 8px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
  #showcase .sc-t p{font-size:13px;line-height:1.5;-webkit-line-clamp:2;margin:8px 0 0}
  #showcase .sc-mpr{display:block}
  #showcase .sc-mpr .sc-pr{flex-direction:row;flex-wrap:wrap;justify-content:center;align-items:center;gap:4px 10px}
  #showcase .sc-mpr .sc-now{font-size:28px}
  #showcase .sc-mpr .sc-ml:empty{display:none}
}
@media(max-width:900px) and (max-height:700px){
  #showcase .sc-t p{display:none}
}`;
  document.head.appendChild(css);

  /* не даємо браузеру відновлювати старий скрол: вітрина вантажиться асинхронно і висота змінюється — сторінка «пливла» вниз */
  try { history.scrollRestoration = "manual"; } catch (e) {}
  const toTop = () => { if (!location.hash) window.scrollTo({ top: 0, left: 0, behavior: "instant" }); };
  toTop();

  const old = $("#banners"); if (old) old.remove();
  let root = $("#showcase");
  if (!root) { root = document.createElement("section"); root.id = "showcase"; ($("main") || document.body).prepend(root); }
  root.hidden = true;

  /* найнижча ціна серед усіх обʼємів (з урахуванням знижки) */
  function priceHtml(p) {
    const sz = ((S.PR[p.id] || {}).sizes || []).filter(s => s.price > 0);
    if (!sz.length) return "";
    let best = null;
    sz.forEach(s => {
      const d = +s.discount || 0, fin = d > 0 ? Math.round(s.price * (1 - d / 100)) : s.price;
      if (!best || fin < best.fin) best = { fin, old: s.price, d, ml: s.ml };
    });
    const ml = /^\d+([.,]\d+)?$/.test(String(best.ml).trim()) ? `${esc(best.ml)} мл` : "";
    return `<div class="sc-pr"><span class="sc-from">від</span>
      <span class="sc-now${best.d ? " is-d" : ""}">${best.fin} <em>грн</em></span>
      ${best.d ? `<span class="sc-d"><s>${best.old} грн</s><b>−${best.d}%</b></span>` : ""}<span class="sc-ml">${ml}</span></div>`;
  }

  const picOf = p => (Array.isArray(p.gallery) && p.gallery[0]) || p.image;
  const prep = arr => (arr || []).map(p => ({ ...p, pic: picOf(p) })).filter(p => p.pic).slice(0, 5);

  /* свіжі дані: спершу ранній запит із <head> (window.__hp.pre), і лише якщо його немає — Firebase SDK */
  async function load() {
    const HP = window.__hp || {};
    for (const key of ["isNew", "isBest"]) {
      let arr = null;
      try { arr = await (HP.pre && HP.pre[key]); } catch (e) {}
      const items = prep(arr);
      if (items.length >= 2) return items;
    }
    const { collection, query, where, limit, getDocs } = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js");
    const col = collection(S.db, "products");
    let items = prep((await getDocs(query(col, where("isNew", "==", true), limit(5)))).docs.map(d => ({ id: d.id, ...d.data() })));
    if (items.length < 2) items = prep((await getDocs(query(col, where("isBest", "==", true), limit(5)))).docs.map(d => ({ id: d.id, ...d.data() })));
    return items;
  }

  /* скелетон одразу, пока вантажаться дані */
  const skelOn = () => { root.innerHTML = '<div class="sc-skel" aria-hidden="true"><i class="sk-b"></i><i class="sk-t1"></i><i class="sk-t2"></i><i class="sk-t3"></i></div>'; root.classList.add("sc-loading"); root.style.height = ""; root.hidden = false; };
  const sig = items => items.map(p => p.id + "|" + p.pic).join(",");

  (function () {
    if (!S) { root.hidden = true; console.warn("showcase: нет window.__shop"); return; }
    let destroy = null, shownSig = "";
    function show(items) {
      const k = sig(items); if (k === shownSig) return;
      if (destroy) destroy();
      shownSig = k; destroy = mount(items);
    }
    const cached = prep((window.__hp && window.__hp.cache && window.__hp.cache.isNew) || []);
    if (cached.length >= 2) show(cached); else skelOn();      // кеш → миттєво; інакше скелетон
    load().then(items => {
      if (items.length) show(items);
      else if (!destroy) { root.hidden = true; root.classList.remove("sc-loading"); root.innerHTML = ""; }
    }).catch(e => {
      console.warn("showcase", e);
      if (!destroy) { root.hidden = true; root.classList.remove("sc-loading"); root.innerHTML = ""; }
    });

  function mount(items) {
    const ac = new AbortController(); let alive = true;
    items.forEach(p => { S.PR[p.id] = S.norm(p); });
    const n = items.length;
    const arrow = '<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

    root.innerHTML = `<div class="sc-pin">
      <div class="sc-shadow"></div>
      <div class="sc-stage">${items.map((p, i) => `<div class="sc-b"><img src="${esc(p.pic)}" alt="${esc(p.name)}" draggable="false" decoding="async"${i === 0 ? ' fetchpriority="high"' : ''}></div>`).join("")}</div>
      <div class="sc-glass sc-pill"><span class="th"><img id="scTh" alt=""></span><div><small>Обраний аромат</small><b id="scNm"></b></div></div>
      <a class="sc-glass sc-shop" href="new.html"><span>Переглянути</span><i>${arrow}</i></a>
      ${items.map(p => `<div class="sc-t"><small>${esc(p.brand || "")}</small><h2>${esc(p.name)}</h2><div class="sc-mpr">${priceHtml(p)}</div><p>${esc(cut(p.about || p.notes, 240))}</p></div>`).join("")}
      ${items.map(p => `<div class="sc-prw">${priceHtml(p)}</div>`).join("")}
      <div class="sc-dots">${items.map(() => "<i></i>").join("")}</div>
      <div class="sc-n"><span id="scNum">01</span><i></i><span>${String(n).padStart(2, "0")}</span></div>
    </div>`;
    root.classList.remove("sc-loading"); root.hidden = false;

    const pin = $(".sc-pin", root), bs = [...root.querySelectorAll(".sc-b")], ts = [...root.querySelectorAll(".sc-t")], prs = [...root.querySelectorAll(".sc-prw .sc-pr")];
    const shadow = $(".sc-shadow", root), num = $("#scNum"), nm = $("#scNm"), th = $("#scTh"), bar = $(".sc-n i", root), shop = $(".sc-shop", root);
    let cur = 0, mx = 0, my = 0, tx = 0, ty = 0, vis = true, shown = -1;
    const mm = matchMedia("(max-width:900px)");
    const dots = [...root.querySelectorAll(".sc-dots i")];
    let swipeT = 0, dragging = false, blockClickUntil = 0;

    const size = () => {
      const mob = mm.matches, ph = pin.clientHeight;
      const bh = Math.min(ph * (mob ? .44 : .76), 660), cy = mob ? .26 : .47;   // на телефоне флакон прижат к шапке
      pin.style.setProperty("--bh", bh + "px"); pin.style.setProperty("--bw", bh * .8 + "px");
      $(".sc-stage", root).style.top = (cy * 100) + "%";
      shadow.style.top = (ph * cy + bh / 2 - 4) + "px";
      pin.style.setProperty("--py", (ph * cy + bh / 2 + 6) + "px");
      // телефон: висота = один екран, далі одразу звичайний скрол сайту. ПК: як було (скрол крутить флакони)
      root.style.height = mob ? pin.offsetHeight + "px" : (pin.offsetHeight + (n - 1) * Math.max(innerHeight * .8, 520)) + "px";
    };
    size(); addEventListener("resize", size, { signal: ac.signal });
    toTop(); requestAnimationFrame(toTop); addEventListener("load", toTop);
    pin.addEventListener("pointermove", e => { tx = (e.clientX / innerWidth - .5) * 2; ty = (e.clientY / innerHeight - .5) * 2; });
    const io = new IntersectionObserver(e => vis = e[0].isIntersecting); io.observe(root);

    /* ===== ТЕЛЕФОН: горизонтальний свайп (справа → вліво). Вертикальний рух пальця браузер віддає сторінці (touch-action:pan-y) ===== */
    const STEP = () => innerWidth * PEEK;                    // скільки пікселів = один флакон
    const drag = { id: null, sx: 0, sy: 0, base: 0, start: 0, on: false, pts: [] };
    let hinted = false;
    pin.addEventListener("pointerdown", e => {
      if (!mm.matches || (e.pointerType === "mouse" && e.button !== 0)) return;
      drag.id = e.pointerId; drag.sx = e.clientX; drag.sy = e.clientY;
      drag.base = cur; drag.start = clamp(Math.round(cur), 0, n - 1); drag.on = false;
      drag.pts = [{ x: e.clientX, t: e.timeStamp }];
    });
    pin.addEventListener("pointermove", e => {
      if (e.pointerId !== drag.id || !mm.matches) return;
      const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
      if (!drag.on) {
        if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.2) {
          drag.on = true; dragging = true;
          try { pin.setPointerCapture(e.pointerId); } catch (_) {}
          if (!hinted) { hinted = true; window.dispatchEvent(new Event("sc:swiped")); }   // підказка «гортайте вбік» зникає
        } else return;
      }
      let raw = drag.base - dx / STEP();
      if (raw < 0) raw *= .35; else if (raw > n - 1) raw = n - 1 + (raw - (n - 1)) * .35;   // «гумка» на краях
      swipeT = clamp(raw, -.4, n - 1 + .4);
      drag.pts.push({ x: e.clientX, t: e.timeStamp }); if (drag.pts.length > 8) drag.pts.shift();
    });
    const endDrag = e => {
      if (e.pointerId !== drag.id) return;
      const was = drag.on; drag.id = null; drag.on = false; dragging = false;
      if (!was) return;
      blockClickUntil = performance.now() + 350;
      const p = drag.pts, last = p[p.length - 1], first = p.find(q => last.t - q.t < 120) || last;
      const vx = last.t > first.t ? (last.x - first.x) / (last.t - first.t) : 0;   // px/ms, вліво < 0
      const proj = swipeT - vx * 220 / STEP();
      swipeT = clamp(clamp(Math.round(proj), drag.start - 1, drag.start + 1), 0, n - 1);   // не більше одного флакона за свайп
    };
    pin.addEventListener("pointerup", endDrag);
    pin.addEventListener("pointercancel", endDrag);
    pin.addEventListener("click", e => { if (performance.now() < blockClickUntil) { e.preventDefault(); e.stopPropagation(); } }, true);
    addEventListener("resize", () => { if (mm.matches) swipeT = clamp(Math.round(swipeT), 0, n - 1); }, { signal: ac.signal });

    shop.addEventListener("click", e => { e.preventDefault(); const it = items[Math.round(cur)]; S.openProduct ? S.openProduct(it.id) : (location.href = "new.html"); });

    (function tick(now) {
      if (!alive) return;
      requestAnimationFrame(tick);
      if (!vis || document.body.style.overflow === "hidden") return;
      const t = now / 1000, W = innerWidth, mob = mm.matches;
      let target;
      if (mob) target = swipeT;                                   // телефон: керує свайп
      else {                                                      // ПК: як було — керує скрол
        const hd = parseFloat(getComputedStyle(pin).top) || 0, max = root.offsetHeight - pin.offsetHeight;
        target = max > 0 ? clamp((hd - root.getBoundingClientRect().top) / max, 0, 1) * (n - 1) : 0;
      }
      cur += (target - cur) * (dragging ? .32 : mob ? .15 : .09); mx += (tx - mx) * .06; my += (ty - my) * .06;

      bs.forEach((el, i) => {
        const d = i - cur, a = Math.abs(d);
        const x = d * W * (mob ? PEEK : .62);                     // вылетает с правого края, уходит за левый; на телефоне сусідній флакон трохи видно з-за краю
        const y = Math.sin(t + i) * 6 * (1 - Math.min(a, 1));
        const ry = -d * 55 + mx * 10, rz = -13 + d * 16 + Math.sin(t * .8 + i) * 2, rx = my * -5;
        el.style.transform = `translate3d(${x}px,${y}px,${-a * 160}px) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg) scale(${1 - Math.min(a, 1) * .12})`;
        el.style.opacity = clamp(1.6 - a * 1.2, 0, 1);
        el.style.visibility = a > 1.4 ? "hidden" : "visible";
      });
      ts.forEach((el, i) => {
        const d = i - cur, o = clamp(1 - Math.abs(d) * 2.4, 0, 1);
        el.style.opacity = o; el.style.transform = `translateY(${d * 50}px)`; el.style.visibility = o ? "visible" : "hidden";
      });
      prs.forEach((el, i) => {
        const d = i - cur, o = clamp(1 - Math.abs(d) * 2.4, 0, 1);
        el.style.opacity = o; el.style.transform = `translateX(${d * 60}px)`; el.style.visibility = o ? "visible" : "hidden";
      });
      shadow.style.opacity = 1 - Math.min(1, Math.abs(cur - Math.round(cur)) * 2);
      bar.style.setProperty("--p", n > 1 ? cur / (n - 1) : 1);

      const r = clamp(Math.round(cur), 0, n - 1);
      if (r !== shown) {
        dots.forEach((d, k) => d.classList.toggle("on", k === r));
        shown = r; num.textContent = String(r + 1).padStart(2, "0");
        th.src = items[r].pic; nm.textContent = (items[r].brand ? items[r].brand + " · " : "") + items[r].name;
      }
    })(0);
    return () => { alive = false; ac.abort(); io.disconnect(); };
  }
  })();
})();