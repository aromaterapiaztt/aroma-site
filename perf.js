/* =====================================================================
   AROMATERAPIA — perf.js  (оптимізація швидкості, ДИЗАЙН НЕ ЗМІНЮЄ)
   ---------------------------------------------------------------------
   Підключається ОДНИМ рядком у <head> кожної сторінки:
   <script src="perf.js?v=1"></script>

   Що робить:
   1) Завжди (непомітно): вимикає «скляне» розмиття у закритих панелях
      і модалках, ставить на паузу анімації, коли вкладка неактивна.
   2) Режим «lite» — тільки на слабких пристроях (або коли сайт реально
      гальмує при скролі): прибирає найважчі ефекти (backdrop-filter,
      нескінченні декоративні анімації, блюр відео). Вигляд залишається
      тим самим: плашки просто трохи щільніші замість «скла».
   Перевірити вручну:  index.html?lite=1  (увімкнути)
                       index.html?lite=0  (вимкнути і забути)
   Щоб видалити — просто прибрати рядок <script src="perf.js">.
   ===================================================================== */
(function () {
  "use strict";
  var root = document.documentElement;
  var KEY = "aroma-lite";
  var ls = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) {} }
  };

  /* ---------- CSS ---------- */
  var CSS = "\n" +
  /* 1. ЗАВЖДИ: закриті шари не мають витрачати ресурси на розмиття */
  ".layer:not(.on) *,.modal:not(.on) *{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}\n" +
  ".fab-scrim:not(.on){-webkit-backdrop-filter:none!important;backdrop-filter:none!important}\n" +
  ".fab:not(.open) .fi{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}\n" +
  /* вкладка неактивна — анімації стоять */
  "html.tab-hidden *,html.tab-hidden *::before,html.tab-hidden *::after{animation-play-state:paused!important}\n" +

  /* 2. LITE: тільки слабкі пристрої */
  "html.lite *,html.lite *::before,html.lite *::after{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}\n" +
  /* щоб без «скла» плашки лишались читабельними й виглядали так само дорого */
  "html.lite #cartL,html.lite #favL,html.lite #profM,html.lite #forgotM,html.lite #checkoutM,html.lite #nameM{--pn-bg:rgba(255,255,255,.98)}\n" +
  "html.lite[data-theme=dark] #cartL,html.lite[data-theme=dark] #favL,html.lite[data-theme=dark] #profM,html.lite[data-theme=dark] #forgotM,html.lite[data-theme=dark] #checkoutM,html.lite[data-theme=dark] #nameM,\n" +
  "html.lite [data-theme=dark] #cartL,html.lite [data-theme=dark] #favL,html.lite [data-theme=dark] #profM,html.lite [data-theme=dark] #forgotM,html.lite [data-theme=dark] #checkoutM,html.lite [data-theme=dark] #nameM{--pn-bg:rgba(28,28,30,.98)}\n" +
  "html.lite .fi{background:rgba(255,255,255,.96)!important}\n" +
  "html.lite[data-theme=dark] .fi,html.lite [data-theme=dark] .fi{background:rgba(44,44,46,.96)!important}\n" +
  /* нескінченні декоративні анімації */
  "html.lite .fab-btn::after,html.lite .sert-btn::after,html.lite .sp{display:none!important}\n" +
  "html.lite .sert-a img,html.lite .sert-a::after{animation:none!important}\n" +
  "html.lite .fab-btn svg{filter:none!important}\n" +
  /* жива розмита копія відео (blur 46px) — найважчий елемент головної */
  "html.lite .vid-bg{display:none!important}\n" +
  /* тіні під флаконами: м'який градієнт замість blur-фільтра на кожній картці */
  "html.lite .pic::after,html.lite .pbig::before,html.lite .fl::after,html.lite #prodM .fl::after{filter:none!important;background:radial-gradient(ellipse at center,rgba(0,0,0,.24),rgba(0,0,0,0) 70%)!important}\n" +
  "html.lite #showcase .sc-shadow{filter:none!important}\n" +
  "html.lite *{will-change:auto!important}\n";

  var st = document.createElement("style");
  st.id = "perf-css";
  st.textContent = CSS;
  (document.head || root).appendChild(st);

  /* ---------- вкладка неактивна ---------- */
  document.addEventListener("visibilitychange", function () {
    root.classList.toggle("tab-hidden", document.hidden);
  });

  /* ---------- вирішуємо, чи вмикати lite ---------- */
  var q = /[?&]lite=([01])/.exec(location.search);
  if (q) { if (q[1] === "1") ls.set(KEY, "1"); else ls.del(KEY); }

  function setLite() { root.classList.add("lite"); }

  var nav = navigator, conn = nav.connection || {};
  var weak =
    ls.get(KEY) === "1" ||
    (q && q[1] === "1") ||
    (nav.deviceMemory && nav.deviceMemory <= 4) ||
    (nav.hardwareConcurrency && nav.hardwareConcurrency <= 4) ||
    conn.saveData === true;
  if (q && q[1] === "0") weak = false;
  if (weak) setLite();

  /* ---------- вимірюємо реальну плавність при першому скролі ---------- */
  if (!root.classList.contains("lite") && !(q && q[1] === "0")) {
    var probed = false;
    var probe = function () {
      if (probed) return;
      probed = true;
      removeEventListener("scroll", probe, true);
      removeEventListener("touchmove", probe, true);
      var last = 0, n = 0, sum = 0;
      (function frame(t) {
        if (last) { sum += t - last; n++; }
        last = t;
        if (n < 40) return requestAnimationFrame(frame);
        /* середній кадр > 26 мс  (≈ менше 38 к/с) → пристрій слабкий */
        if (sum / n > 26) { setLite(); ls.set(KEY, "1"); }
      })(performance.now());
    };
    addEventListener("scroll", probe, { passive: true, capture: true });
    addEventListener("touchmove", probe, { passive: true, capture: true });
  }
})();