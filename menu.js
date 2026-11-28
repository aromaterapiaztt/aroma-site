/* =====================================================================
   AROMATERAPIA — ГАМБУРГ-МЕНЮ (разметка + ДИЗАЙН в одном файле)
   ---------------------------------------------------------------------
   Хотите изменить вид меню на ВСЕХ страницах — правьте блок MENU_CSS ниже.
   Пункты меню (названия, ссылки) — в site-data.js.
   Подключать: site-data.js → menu.js, обычным <script> без defer,
   перед первым <script type="module">.
   ===================================================================== */

/* ╔══════════════ ДИЗАЙН: ПРАВЬТЕ ЗДЕСЬ ══════════════╗ */
const MENU_CSS = `
/* ── Кнопка-гамбург в шапке (на ПК скрыта, на телефоне видна) ── */
.burger{
  position:relative;
  flex:none;
  width:44px;
  height:44px;
  border-radius:50%;
  display:none;
  place-items:center;
  transition:background .2s,color .2s;
}
.burger:hover{
  background:var(--soft);
  color:var(--gold-d);
}
.burger svg{
  width:22px;
  height:22px;
  fill:none;
  stroke:currentColor;
  stroke-width:2;
  stroke-linecap:round;
  stroke-linejoin:round;
}
@media(max-width:900px){
  .burger{
    display:grid;
    width:44px;
    height:44px;
  }
  .burger svg{
    width:26px;
    height:26px;
    stroke-width:2;
  }
}

/* ── Выезжающая панель: компактная плавающая карточка ── */
#menuL{
  --menu-width:min(80vw,300px);        /* ширина панели */
  --menu-bg:var(--bg);                 /* фон панели */
  --menu-overlay:rgba(20,20,20,.38);   /* затемнение за панелью */
}
#menuL .bg{
  background:var(--menu-overlay);
  -webkit-backdrop-filter:blur(3px);
  backdrop-filter:blur(3px);
}
#menuL .panel{
  width:var(--menu-width);
  background:var(--menu-bg);
  padding:18px 14px 14px;
  overflow-y:auto;
}
#menuL .panel.l{
  left:10px;
  top:10px;
  bottom:10px;
  height:auto;
  max-height:calc(100% - 20px);
  border:1px solid var(--line);
  border-radius:22px;
  box-shadow:0 14px 40px rgba(0,0,0,.22);
  transform:translateX(-115%);
}
#menuL.on .panel.l{transform:none}

/* ── Шапка панели: название и крестик ── */
#menuL .m-head{
  display:flex;
  align-items:center;
  justify-content:space-between;
  margin:2px 2px 14px 6px;
}
#menuL .m-brand{
  font-family:'Oswald',sans-serif;
  font-weight:700;
  font-size:16px;
  letter-spacing:2.5px;
  text-transform:uppercase;
  color:var(--text);
}
.m-close{
  width:34px;
  height:34px;
  border-radius:50%;
  background:var(--soft);
  font-size:22px;
  line-height:1;
  flex:none;
  color:var(--text);
}

/* ── Пункты меню и кнопка «Профіль» ── */
.m-link{
  display:flex;
  align-items:center;
  justify-content:space-between;
  padding:13px 14px;
  margin-bottom:6px;
  border-radius:14px;
  border:1px solid transparent;
  font-family:'Oswald',sans-serif;
  font-weight:400;
  font-size:16px;
  transition:.2s;
  width:100%;
  text-align:left;
  color:var(--text);
  text-transform:uppercase;
  letter-spacing:1.2px;
}
.m-link:hover,
.m-link:active{
  background:var(--gg);
  border-color:transparent;
  color:#141414;
}
.m-link .ico{
  width:15px;
  height:15px;
  color:var(--gold-d);
  opacity:.8;
}
.m-foot{
  margin-top:auto;
  padding-top:14px;
}
.m-btn{
  display:block;
  width:100%;
  text-align:center;
  padding:14px 12px;
  border-radius:14px;
  background:var(--ink);
  color:var(--bg);
  font-weight:500;
  font-size:13px;
  transition:.2s;
  text-transform:uppercase;
  letter-spacing:1px;
}
.m-btn:hover{
  background:var(--gg);
  color:#141414;
}
`;
/* ╚═══════════════════════════════════════════════════╝ */
if (!document.getElementById("site-menu-css")) {
  const st = document.createElement("style");
  st.id = "site-menu-css";
  st.textContent = MENU_CSS;
  document.head.appendChild(st);
}

(function () {
  const D = window.SITE;
  if (!D) { console.warn("menu.js: сначала подключите site-data.js"); return; }

  const $ = s => document.querySelector(s);
  const isLk = /(^|\/)lk(\.html)?$/.test(location.pathname);

  /* ---------- кнопка-гамбург (первой в левой части шапки) ---------- */
  const oldBurger = document.getElementById("burger");
  if (oldBurger) oldBurger.remove();
  const side = $("header .side");
  const burger = document.createElement("button");
  burger.className = "burger";
  burger.id = "burger";
  burger.type = "button";
  burger.setAttribute("aria-label", "Меню");
  burger.setAttribute("aria-controls", "menuL");
  burger.innerHTML = D.icon("burger");
  if (side) side.prepend(burger);

  /* ---------- панель меню ---------- */
  const oldLayer = document.getElementById("menuL");
  if (oldLayer) oldLayer.remove();
  const layer = document.createElement("div");
  layer.className = "layer";
  layer.id = "menuL";
  layer.innerHTML =
    '<div class="bg"></div>' +
    '<aside class="panel l" aria-label="Меню">' +
      '<div class="m-head">' +
        '<span class="m-brand">AROMATERAPIA</span>' +
        '<button class="m-close" data-close type="button" aria-label="Закрити">&times;</button>' +
      "</div>" +
      '<div id="mLinks">' +
        '<a class="m-link" href="index.html">Головна' + D.icon("ar") + "</a>" +
        '<button class="m-link" id="mFav" type="button">Обране' + D.icon("ar") + "</button>" +
        D.nav.filter(([t, h]) => !/^(\.\/|\/)?(index(\.html)?)?$/.test(String(h)) && !/^головна$/i.test(String(t).trim())).map(([t, h]) => '<a class="m-link" href="' + D.esc(h) + '">' + D.esc(t) + D.icon("ar") + "</a>").join("") +
      "</div>" +
      '<div class="m-foot"><button class="m-btn" id="mProf" type="button">' + (isLk ? "Мій профіль" : "Увійти або створити профіль") + "</button></div>" +
    "</aside>";
  document.body.appendChild(layer);

  /* ---------- открыть / закрыть ---------- */
  function open() {
    layer.classList.add("on");
    document.body.style.overflow = "hidden";
    burger.setAttribute("aria-expanded", "true");
  }
  function close() {
    layer.classList.remove("on");
    burger.setAttribute("aria-expanded", "false");
    if (!document.querySelectorAll(".layer.on,.modal.on").length) document.body.style.overflow = "";
  }

  /* onclick (а не addEventListener): если в странице остался старый код с тем же
     обработчиком, он просто заменит этот — действия не задвоятся */
  burger.onclick = open;
  layer.querySelector(".bg").onclick = close;
  layer.querySelector("[data-close]").onclick = close;
  document.addEventListener("keydown", e => { if (e.key === "Escape" && layer.classList.contains("on")) close(); });

  /* «Обране» и «Профіль» используют кнопки шапки — их логика остаётся в странице */
  layer.querySelector("#mFav").onclick = () => {
    close();
    const b = document.getElementById("favBtn");
    if (b) b.click();
  };
  layer.querySelector("#mProf").onclick = () => {
    close();
    if (isLk) return;
    const b = document.getElementById("profBtn");
    if (b) b.click();
  };
  /* при возврате «назад» из кэша меню не должно блокировать скролл */
  window.addEventListener("pageshow", () => { if (layer.classList.contains("on")) close(); });

  window.SiteMenu = { open, close };
})();