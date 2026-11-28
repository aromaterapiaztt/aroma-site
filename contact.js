/* Telegram: ссылка на личный контакт (не на канал) */
const TELEGRAM_LINK = "https://t.me/aromaterapiazt";

/* Иконка Telegram встроена сюда, чтобы не зависеть от site-data.js */
const TELEGRAM_SVG =
  '<svg class="ico" viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">' +
  '<path d="M21.9 4.3c.3-1.2-.9-2.2-2-1.7L2.6 9.9c-1.2.5-1.1 2.2.1 2.6l4.3 1.4 1.7 5.3c.3.9 1.4 1.2 2.1.5l2.4-2.3 4.4 3.2c.9.7 2.1.2 2.4-.9l2.9-14.4zM9 13.3l8.6-5.4c.4-.2.7.3.4.6l-7.1 6.4-.3 3-1.6-4.6z"/>' +
  "</svg>";

/* ╔══════════════ ДИЗАЙН: ПРАВЬТЕ ЗДЕСЬ ══════════════╗ */
const CONTACT_CSS = `
/* ===== кнопка связи: стиль Apple (стекло, мягкие тени, пружинные анимации) ===== */
.fab{
  --fab-ease:cubic-bezier(.2,.8,.2,1);
  --fab-spring:cubic-bezier(.34,1.56,.64,1);
  position:fixed;
  right:18px;
  bottom:calc(18px + env(safe-area-inset-bottom,0px));
  z-index:60;
  display:flex;
  flex-direction:column;
  align-items:flex-end;
  gap:14px;
  pointer-events:none;
}
.fab-btn, .fab-list{
  pointer-events:auto;
}

/* затемнение-размытие фона, когда меню открыто */
.fab-scrim{
  position:fixed;
  inset:0;
  z-index:59;
  background:rgba(0,0,0,.22);
  -webkit-backdrop-filter:blur(8px) saturate(140%);
  backdrop-filter:blur(8px) saturate(140%);
  opacity:0;
  pointer-events:none;
  transition:opacity .35s var(--fab-ease,ease);
}
.fab-scrim.on{ opacity:1; }

/* сама кнопка: «стеклянный» круг с золотым ободком */
.fab-btn{
  position:relative;
  width:58px;
  height:58px;
  padding:0;
  border-radius:50%;
  border:1px solid rgba(201,162,74,.7);
  background:var(--ink);
  background:color-mix(in srgb, var(--ink) 90%, transparent);
  -webkit-backdrop-filter:blur(22px) saturate(180%);
  backdrop-filter:blur(22px) saturate(180%);
  color:var(--bg);
  display:grid;
  place-items:center;
  cursor:pointer;
  -webkit-tap-highlight-color:transparent;
  box-shadow:
    inset 0 1px 0 rgba(255,255,255,.28),
    inset 0 -1px 0 rgba(0,0,0,.25),
    0 2px 6px rgba(0,0,0,.18),
    0 14px 34px -8px rgba(0,0,0,.45);
  transition:transform .45s var(--fab-spring), box-shadow .35s var(--fab-ease);
}
/* мягкое «дыхание» золотого кольца, пока меню закрыто */
.fab-btn::after{
  content:"";
  position:absolute;
  inset:-1px;
  border-radius:50%;
  border:1.5px solid rgba(201,162,74,.55);
  opacity:0;
  pointer-events:none;
  animation:fabPulse 3.6s ease-out 1.5s infinite;
}
.fab.open .fab-btn::after{ animation:none; }
@keyframes fabPulse{
  0%{ transform:scale(1); opacity:0; }
  12%{ opacity:.9; }
  70%,100%{ transform:scale(1.55); opacity:0; }
}
@media(hover:hover){
  .fab-btn:hover{
    transform:translateY(-2px) scale(1.05);
    box-shadow:
      inset 0 1px 0 rgba(255,255,255,.3),
      inset 0 -1px 0 rgba(0,0,0,.25),
      0 4px 10px rgba(0,0,0,.2),
      0 20px 40px -8px rgba(0,0,0,.5);
  }
}
.fab-btn:active{ transform:scale(.9); }
.fab-btn:focus-visible{ outline:2px solid var(--gold); outline-offset:3px; }

.fab-btn svg{
  grid-area:1/1;
  width:25px;
  height:25px;
  transition:transform .5s var(--fab-spring), opacity .3s var(--fab-ease), filter .3s;
}
.fab-btn .c2{
  opacity:0;
  transform:rotate(-80deg) scale(.5);
  filter:blur(3px);
}
.fab.open .c1{
  opacity:0;
  transform:rotate(80deg) scale(.5);
  filter:blur(3px);
}
.fab.open .c2{
  opacity:1;
  transform:none;
  filter:none;
}

/* список: стеклянные «таблетки» */
.fab-list{
  display:flex;
  flex-direction:column;
  align-items:stretch;
  gap:10px;
  visibility:hidden;
  transition:visibility 0s linear .35s;
}
.fab.open .fab-list{
  visibility:visible;
  transition-delay:0s;
}
.fi{
  display:flex;
  align-items:center;
  gap:12px;
  padding:6px 22px 6px 6px;
  border-radius:999px;
  white-space:nowrap;
  font-family:'Jost',sans-serif;
  font-weight:500;
  font-size:16px;
  letter-spacing:.2px;
  color:var(--text);
  text-decoration:none;
  background:rgba(255,255,255,.82);
  -webkit-backdrop-filter:blur(26px) saturate(180%);
  backdrop-filter:blur(26px) saturate(180%);
  border:1px solid rgba(60,60,67,.12);
  box-shadow:
    inset 0 1px 0 rgba(255,255,255,.7),
    0 2px 6px rgba(0,0,0,.06),
    0 14px 30px -12px rgba(0,0,0,.35);
  opacity:0;
  transform:translateY(16px) scale(.9);
  transform-origin:100% 100%;
  transition:opacity .3s var(--fab-ease), transform .5s var(--fab-spring), background .25s;
  -webkit-tap-highlight-color:transparent;
}
[data-theme="dark"] .fi{
  background:rgba(44,44,46,.78);
  border-color:rgba(255,255,255,.12);
  box-shadow:
    inset 0 1px 0 rgba(255,255,255,.08),
    0 14px 30px -12px rgba(0,0,0,.7);
}
.fab.open .fi{
  opacity:1;
  transform:none;
}
.fab.open .fi:nth-child(3){ transition-delay:0s; }
.fab.open .fi:nth-child(2){ transition-delay:.05s; }
.fab.open .fi:nth-child(1){ transition-delay:.1s; }
@media(hover:hover){
  .fab.open .fi:hover{ transform:translateX(-3px); }
}
.fab.open .fi:active{ transform:scale(.96); }

.fa{
  flex:none;
  width:42px;
  height:42px;
  border-radius:50%;
  display:grid;
  place-items:center;
  color:#fff;
  box-shadow:inset 0 1px 0 rgba(255,255,255,.35), 0 4px 10px -3px rgba(0,0,0,.35);
}
.fa svg{
  display:block;
  width:22px;
  height:22px;
}
.fa.ig{
  background:linear-gradient(45deg,#f9a03f,#e1306c,#833ab4);
}
.fa.wa{
  background:linear-gradient(160deg,#3be07c,#1fb855);
}
.fa.tg{
  background:linear-gradient(160deg,#35b6ee,#1d8fcb);
  color:#fff;
}
.fa.pn{
  background:var(--ink);
  color:var(--bg);
}
@media(prefers-reduced-motion:reduce){
  .fab-btn::after{ animation:none; }
  .fab-btn, .fab-btn svg, .fi, .fab-scrim{ transition:none; }
}
`;
/* ╚═══════════════════════════════════════════════════╝ */
if (!document.getElementById("site-contact-css")) {
  const st = document.createElement("style");
  st.id = "site-contact-css";
  st.textContent = CONTACT_CSS;
  document.head.appendChild(st);
}

(function () {
  const D = window.SITE;
  if (!D) { console.warn("contact.js: сначала подключите site-data.js"); return; }

  const old = document.getElementById("fab");
  if (old) old.remove();

  /* Определяем пункт Telegram по иконке, классу, тексту или ссылке
     и принудительно задаём ему класс tg, свою иконку и ссылку на контакт */
  const isTelegram = ([icon, cls, text, href]) =>
    /tg|tl|telegram/i.test(String(icon) + " " + String(cls)) ||
    /telegram/i.test(String(text)) ||
    /t\.me|telegram/i.test(String(href));

  const items = D.fab.map(item => {
    const [icon, cls, text, href] = item;
    if (isTelegram(item)) return { tg: true, cls: "tg", text: text, href: TELEGRAM_LINK };
    return { tg: false, icon: icon, cls: cls, text: text, href: href };
  });

  const fab = document.createElement("div");
  fab.className = "fab";
  fab.id = "fab";
  fab.innerHTML =
    '<div class="fab-list" id="fabList">' +
      items.map(it =>
        '<a class="fi" href="' + D.esc(it.href) + '" target="_blank" rel="noopener">' +
          '<span class="fa ' + D.esc(it.cls) + '">' +
            (it.tg ? TELEGRAM_SVG : D.icon(it.icon)) +
          "</span>" + D.esc(it.text) +
        "</a>").join("") +
    "</div>" +
    '<button class="fab-btn" id="fabBtn" type="button" aria-label="Зв\'язатися з нами" aria-expanded="false">' +
      D.icon("chat", "ico c1") + D.icon("close", "ico c2") +
    "</button>";
  document.body.appendChild(fab);

  const scrim = document.createElement("div");
  scrim.className = "fab-scrim";
  document.body.insertBefore(scrim, fab);

  const btn = fab.querySelector("#fabBtn");
  const set = on => {
    fab.classList.toggle("open", on);
    scrim.classList.toggle("on", on);
    btn.setAttribute("aria-expanded", on ? "true" : "false");
  };

  /* onclick (а не addEventListener): старый обработчик из страницы, если остался,
     заменит этот — иначе два toggle подряд сразу закрывали бы кнопку */
  btn.onclick = e => { e.stopPropagation(); set(!fab.classList.contains("open")); };
  document.addEventListener("click", e => { if (!fab.contains(e.target)) set(false); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") set(false); });

  window.SiteContact = { open: () => set(true), close: () => set(false) };
})();