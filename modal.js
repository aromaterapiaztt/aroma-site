/* =====================================================================
   modal.js — єдина карточка товару + модалка товару (Aromaterapia)
   Підключається звичайним <script src="modal.js"> ПЕРЕД основним module-скриптом.

     const PM = ProductModal.init({
       PR, norm, isReady, db, getDoc, doc,
       getLikes: () => likes,
       addToCart, toast, openEl, closeEl
     });
     function card(p){ return PM.card(p); }
     function openProduct(id, ev){ return PM.open(id, ev); }

   ВАЖЛИВО (розмір = розлив чи флакон):
   • у базі кожен розмір має прапорець  isFull: true/false  (в адмінці — чекбокс «Це флакон»)
   • isFull:true  → повний флакон: показуємо ФОТО флакона, ціна — окрема, береться з бази як є
   • isFull:false → розпив (5/7/10/15/18/20/30 мл ...): малий флакончик-іконка
   • обʼєм НЕ впливає на тип: флакон може бути і 30 мл, і 100 мл
   ===================================================================== */
(function () {
  "use strict";

  var TG_URL = "https://t.me/aromaterapiazt";
  var TG_NAME = "@aromaterapiazt";

  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };

  var HEART = '<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.500-7 10-7 10z"/></svg>';
  var PLUS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>';
  var SHARE = '<svg viewBox="0 0 24 24" style="fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;width:20px;height:20px;"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>';
  var TGI = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 4L3 11l6 2 2 6 3-4 5 3L21 4z"/><path d="M9 13l12-9"/></svg>';

  /* ---------- стилі ---------- */


var CSS0 = `
/* ===== БАЗА МОДАЛКИ ТОВАРУ: однакова на всіх сторінках (index, personal, catalog...) ===== */
#prodM .bg{background:rgba(10,10,10,.62)}
#prodM .box.pbox{width:min(100%,1040px);padding:0;border-top:0;border-radius:36px;max-height:92vh;overflow:auto;overscroll-behavior:contain;opacity:0;transform:translateY(24px) scale(.95);transition:opacity .3s ease,transform .55s cubic-bezier(.16,1,.3,1)}
#prodM.on .box.pbox{opacity:1;transform:none}
#prodM .box>.x{top:16px;right:16px;z-index:6;background:#fff;color:#141414;box-shadow:0 2px 10px rgba(0,0,0,.15)}
#prodM .grab{display:none}
#prodM .pm{display:grid;grid-template-columns:1.05fr 1fr}
#prodM .pm-stage{position:relative;display:grid;place-items:center;min-height:560px;overflow:hidden;isolation:isolate;contain:paint;background:radial-gradient(120% 90% at 50% 40%,#fff 0%,#f5f5f5 60%,#ececec 100%)}
[data-theme="dark"] #prodM .pm-stage{background:radial-gradient(120% 90% at 50% 40%,#2b2b2b 0%,#202020 60%,#181818 100%)}
#prodM .pm-word{position:absolute;left:0;right:0;top:12%;text-align:center;z-index:0;pointer-events:none;font-family:'Oswald',sans-serif;font-weight:700;font-size:clamp(80px,11vw,170px);line-height:1;text-transform:uppercase;white-space:nowrap;color:transparent;-webkit-text-stroke:1.5px rgba(181,138,46,.4)}
#prodM .pm-arch{position:absolute;left:17%;bottom:0;width:66%;height:80%;border-radius:999px 999px 0 0;background:linear-gradient(180deg,rgba(0,0,0,.06),rgba(0,0,0,0));transform-origin:50% 100%;z-index:0}
[data-theme="dark"] #prodM .pm-arch{background:linear-gradient(180deg,rgba(255,255,255,.07),rgba(255,255,255,0))}
#prodM .fl{--fh:min(64vh,520px);position:relative;z-index:2;display:block;height:var(--fh);width:calc(var(--fh)*.8)}
#prodM .fl::after{content:"";position:absolute;left:20%;right:20%;top:93.4%;height:4.6%;border-radius:50%;background:rgba(0,0,0,.28);filter:blur(10px);z-index:0}
#prodM .bt{position:absolute;z-index:1;left:0;top:0;width:100%;height:auto;max-width:none;visibility:hidden;object-fit:contain}
#prodM .bt.ok{visibility:visible;animation:btIn .4s ease both}
#prodM .bt.al{filter:drop-shadow(0 24px 22px rgba(0,0,0,.24))}
#prodM .bt.mul{mix-blend-mode:multiply}
[data-theme="dark"] #prodM .bt.mul{mix-blend-mode:normal}
#prodM .bt.pl{left:5%;top:5%;width:90%;height:85%;object-fit:contain}
@keyframes btIn{from{opacity:0}to{opacity:1}}
#prodM .pm-photo{position:absolute;inset:0;width:100%;height:100%;max-width:none;object-fit:cover;z-index:1;display:none}
#prodM .pm-stage.photo .pm-photo{display:block}
#prodM .pm-stage.photo .pm-word,#prodM .pm-stage.photo .pm-arch,#prodM .pm-stage.photo .fl{display:none}
#prodM .pm-stage:not(.rd) .fl,#prodM .pm-stage:not(.rd) .pm-photo{visibility:hidden}
#prodM .thumbs{display:flex;gap:8px;overflow:auto}
#prodM .pm-stage .thumbs{position:absolute;left:0;right:0;bottom:14px;justify-content:center;margin:0;z-index:3}
#prodM .thumbs button{flex:none;width:62px;height:72px;border-radius:12px;border:1.5px solid var(--line);background:#fff;overflow:hidden;padding:4px;box-shadow:0 2px 8px rgba(0,0,0,.12)}
#prodM .thumbs button.on{border-color:var(--gold)}
#prodM .thumbs img{width:100%;height:100%;object-fit:contain}
#prodM .pinfo{display:flex;flex-direction:column;align-self:center;padding:46px 40px 38px;min-width:0}
#prodM .brand-n{font-family:'Jost',sans-serif;font-weight:400;font-size:12px;letter-spacing:3px;text-transform:uppercase;color:var(--text-muted);margin:0 0 10px}
#prodM .pinfo h3{text-align:left;font-family:'Oswald',sans-serif;font-size:clamp(34px,4vw,52px);line-height:1;font-weight:600;margin:0;padding-right:44px;text-transform:uppercase;color:var(--text)}
#prodM .price{font-family:'Oswald',sans-serif;font-weight:500;font-size:34px;line-height:1;padding:0;margin-top:20px;color:var(--text)}
#prodM .lab{padding:5px 12px;border-radius:var(--r,999px);font-family:'Jost',sans-serif;font-weight:500;font-size:11px;letter-spacing:1.6px;text-transform:uppercase}
@media(max-width:900px){
  #prodM{place-items:end center;padding:0}
  #prodM .box.pbox{width:100%;max-height:94vh;border-radius:32px 32px 0 0;opacity:1;transform:translateY(100%);transition:transform .55s cubic-bezier(.16,1,.3,1)}
  #prodM.on .box.pbox{transform:none}
  #prodM .grab{display:block;position:absolute;top:9px;left:50%;transform:translateX(-50%);width:46px;height:5px;border-radius:5px;background:rgba(0,0,0,.22);z-index:6}
  #prodM .pm{grid-template-columns:1fr}
  #prodM .pm-stage{min-height:0;height:min(58vh,430px)}
  #prodM .fl{--fh:min(46vh,340px)}
  #prodM .pm-word{font-size:30vw;top:14%}
  #prodM .pinfo h3{font-size:34px}
  #prodM .price{font-size:30px}
}
@media(prefers-reduced-motion:reduce){#prodM .bt.ok{animation:none}}
`;

var CSS3 = `
/* ===== знижки: видно без натискання ===== */
.lab.disc{line-height:1.15;text-align:center}
.lab.disc .lab-sub{display:block;margin-top:2px;font-size:9.5px;font-weight:500;letter-spacing:.6px;text-transform:none;opacity:.92;white-space:nowrap}
.card .chip.sale{color:#e53935;font-weight:600}
.card .chip.sale::after{content:"";display:inline-block;width:6px;height:6px;margin-left:4px;border-radius:50%;background:#e53935;vertical-align:super}
#prodM .pm-chips .chip .pm-sale{position:absolute;top:-8px;right:-6px;z-index:2;padding:3px 7px;border-radius:99px;background:#e53935;color:#fff;font-style:normal;font-family:'Jost',sans-serif;font-size:10.5px;font-weight:600;letter-spacing:.2px;line-height:1;box-shadow:0 4px 10px -3px rgba(229,57,53,.6)}
#prodM .pm-chips .chip.sale:not(.on){border-color:rgba(229,57,53,.45)}
.pm-salehint{margin-top:10px;display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px}
.pm-salehint:empty{display:none}
.pm-salelead{font-family:'Jost',sans-serif;font-size:13px;font-weight:500;color:#e53935}
.pm-salebtn{padding:5px 12px;border:1px solid rgba(229,57,53,.4);border-radius:99px;background:rgba(229,57,53,.08);color:#e53935;font-family:'Jost',sans-serif;font-size:13px;font-weight:600;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:background .25s,color .25s}
.pm-salebtn:hover{background:#e53935;color:#fff}
`;

var CSS2 = `
/* ===== модалка товару: стиль Apple iOS (скло, м'які поверхні, великі радіуси) ===== */
#prodM{--pm-bg:rgba(255,255,255,.93);--pm-fill:rgba(118,118,128,.10);--pm-hair:rgba(60,60,67,.13);--pm-pill:rgba(255,255,255,.95);--pm-acc:#8a6717;--pm-sel:#141414;--pm-sel-t:#fff;--pm-ease:cubic-bezier(.2,.8,.2,1)}
[data-theme="dark"] #prodM{--pm-bg:rgba(28,28,30,.92);--pm-fill:rgba(255,255,255,.07);--pm-hair:rgba(255,255,255,.12);--pm-pill:rgba(255,255,255,.08);--pm-acc:#ecd48a;--pm-sel:linear-gradient(135deg,#f3dfa0,#c9a24a);--pm-sel-t:#141414}
#prodM .box{background:var(--pm-bg);-webkit-backdrop-filter:blur(40px) saturate(180%);backdrop-filter:blur(40px) saturate(180%);border-radius:34px;box-shadow:0 50px 120px -30px rgba(0,0,0,.6),0 0 0 1px var(--pm-hair);overscroll-behavior:contain}
#prodM .x,#prodM .close,#prodM .mclose{background:var(--pm-pill);-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px);box-shadow:0 2px 14px rgba(0,0,0,.16),0 0 0 1px var(--pm-hair);color:var(--text)}
#prodM .grab{width:40px;height:5px;border-radius:99px;background:rgba(128,128,128,.45)}

/* розміри: картки з флакончиком (розпив) або фото (флакон) */
#prodM .chips.pm-chips{display:flex;flex-wrap:wrap;gap:10px;margin:22px 0 0;padding:0;overflow:visible}
#prodM .pm-chips .chip{position:relative;flex:0 0 auto;width:92px;min-height:114px;height:auto;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:10px;padding:14px 6px 12px;border-radius:22px;border:1px solid var(--pm-hair);background:var(--pm-pill);color:var(--text);font-family:'Jost',sans-serif;line-height:1;white-space:nowrap;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:background .3s var(--pm-ease),color .3s var(--pm-ease),border-color .3s,transform .3s var(--pm-ease),box-shadow .35s}
#prodM .pm-chips .chip.on{background:var(--pm-sel);color:var(--pm-sel-t);border-color:transparent;box-shadow:0 16px 30px -14px rgba(0,0,0,.6)}
#prodM .pm-chips .chip:active{transform:scale(.96)}
@media(hover:hover){#prodM .pm-chips .chip:not(.on):hover{transform:translateY(-2px);border-color:var(--gold)}}
.pm-ico{display:flex;align-items:flex-end;justify-content:center;width:100%;height:50px}
.pm-ico.full{align-items:center}
.pm-ico.full img{display:block;height:100%;width:auto;max-width:56px;object-fit:contain;filter:drop-shadow(0 6px 8px rgba(0,0,0,.2))}
.pm-vial{display:block;overflow:visible;transform-origin:50% 100%;transition:transform .45s var(--pm-ease)}
.chip.on .pm-vial{transform:scale(1.08)}
.pm-vial .pv-cap{fill:var(--gold,#c9a24a)}
.pm-vial .pv-neck{fill:currentColor;opacity:.45}
.pm-vial .pv-body{fill:currentColor;fill-opacity:.07;stroke:currentColor;stroke-opacity:.8;stroke-width:1.5}
.pm-vial .pv-liq{fill:var(--gold,#c9a24a)}
.pm-vial .pv-sh{fill:none;stroke:#fff;stroke-width:1.4;stroke-linecap:round;opacity:.55}
.pm-tx{display:flex;flex-direction:column;align-items:center;gap:5px;text-align:center}
.pm-tx b{font-weight:500;font-size:15px;letter-spacing:.2px}
.pm-tx i{font-style:normal;font-weight:400;font-size:9.5px;letter-spacing:1.2px;text-transform:uppercase;opacity:.55}

/* кнопки */
#prodM .prow{display:flex;flex-wrap:nowrap;align-items:center;gap:10px;margin-top:22px}
#prodM .prow .add{flex:1 1 auto;width:auto;min-width:0;height:56px;padding:0 22px;border:0;border-radius:999px;display:inline-flex;align-items:center;justify-content:center;gap:10px;background:var(--pm-sel);color:var(--pm-sel-t);font-family:'Jost',sans-serif;font-weight:500;font-size:16.5px;letter-spacing:.3px;cursor:pointer;-webkit-tap-highlight-color:transparent;box-shadow:0 16px 30px -14px rgba(0,0,0,.65);transition:transform .3s var(--pm-ease),box-shadow .3s}
#prodM .prow .add svg{flex:none;width:19px;height:19px}
#prodM .prow .add:active{transform:scale(.97)}
#prodM .prow .like{flex:none;width:56px;height:56px;margin:0;padding:0;border-radius:50%;display:grid;place-items:center;border:1px solid var(--pm-hair);background:var(--pm-pill);color:var(--text);cursor:pointer;-webkit-tap-highlight-color:transparent;transition:transform .3s var(--pm-ease),background .3s,color .3s,border-color .3s}
#prodM .prow .like:active{transform:scale(.92)}
#prodM .prow .like svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
#prodM .prow .like.on{color:#e5484d;border-color:rgba(229,72,77,.35);background:rgba(229,72,77,.1)}
#prodM .prow .like.on svg{fill:currentColor;animation:pmHeart .55s var(--pm-ease)}
@keyframes pmHeart{0%{transform:scale(.6)}50%{transform:scale(1.25)}100%{transform:scale(1)}}
@keyframes pmPop{from{opacity:0;transform:translateY(8px)}}
.pm-pop{animation:pmPop .4s var(--pm-ease)}

/* «Уточнити наявність та ціну» */
#prodM .pm-ask{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;margin-top:16px;padding:14px 16px;border-radius:18px;background:var(--pm-fill);font-family:'Jost',sans-serif;font-size:14.5px;line-height:1.35;color:var(--text-muted)}
#prodM .pm-ask svg{flex:none;width:18px;height:18px;color:var(--pm-acc)}
#prodM .pm-ask a{color:var(--text);font-weight:500;text-decoration:underline;text-decoration-color:var(--gold);text-underline-offset:4px;text-decoration-thickness:1.5px}
#prodM .pm-ask span{white-space:nowrap}

/* про аромат / ноти / як користуватись */
#prodM .dt{margin:12px 0 0;padding:16px 18px 18px;border:0;border-radius:22px;background:var(--pm-fill)}
#prodM .dt h6{margin:0 0 10px;font-family:'Jost',sans-serif;font-weight:500;font-size:11.5px;letter-spacing:1.8px;text-transform:uppercase;color:var(--pm-acc)}
#prodM .dt p{margin:0;font-family:'Jost',sans-serif;font-weight:400;font-size:15.5px;line-height:1.6;color:var(--text);opacity:.82}
.pm-notes{display:flex;flex-wrap:wrap;gap:8px}
.pm-notes span{padding:8px 15px;border-radius:999px;background:var(--pm-pill);box-shadow:0 0 0 1px var(--pm-hair);font-family:'Jost',sans-serif;font-size:14.5px;line-height:1.2;color:var(--text)}

/* телефон: шторка знизу, липка панель «У кошик» */
@media(max-width:900px){
  #prodM .box{border-radius:30px 30px 0 0;max-height:94dvh}
  #prodM .pinfo{padding:20px 20px calc(28px + env(safe-area-inset-bottom,0px))}
  #prodM .chips.pm-chips{display:grid;grid-template-columns:repeat(auto-fill,minmax(76px,1fr));gap:8px;margin-top:18px}
  #prodM .pm-chips .chip{width:auto;min-height:108px;padding:12px 4px 10px;border-radius:20px}
  #prodM .prow{position:sticky;bottom:0;z-index:4;margin:18px -20px 0;padding:12px 20px calc(12px + env(safe-area-inset-bottom,0px));background:var(--pm-bg);-webkit-backdrop-filter:blur(24px) saturate(180%);backdrop-filter:blur(24px) saturate(180%);border-top:1px solid var(--pm-hair)}
  #prodM .prow .add{height:54px}
  #prodM .prow .like{width:54px;height:54px}
  #prodM .pm-ask{font-size:14px;padding:13px 14px}
  #prodM .dt{padding:15px 16px 17px;border-radius:20px}
}
@media(prefers-reduced-motion:reduce){.pm-pop,#prodM .prow .like.on svg{animation:none}.pm-vial,#prodM .pm-chips .chip{transition:none}}
`;

  var CSS = CSS0 + "\n" + [
    ".card,.card .info{min-width:0}",
    ".name .name-a{color:inherit;text-decoration:none}",
    ".name .name-a:hover{color:var(--gold-d)}",
    ".bn-row{display:flex;align-items:center;gap:8px;min-width:0;max-width:100%}",
    ".bn-row .brand-n{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    ".cn{flex:none;display:inline-block;padding:2px 8px;border-radius:999px;border:1px solid var(--gold);color:#8a6717;font-family:'Jost',sans-serif;font-weight:500;font-size:10px;line-height:1.35;letter-spacing:1.1px;text-transform:uppercase;white-space:nowrap}",
    '[data-theme="dark"] .cn{color:#ecd48a}',
    ".pinfo .bn-row{margin:0 0 10px;gap:10px;flex-wrap:wrap}",
    ".pinfo .bn-row .brand-n{margin:0;overflow:visible;white-space:normal}",
    ".pinfo .cn{font-size:11.5px;padding:3px 11px;letter-spacing:1.4px}",
    "@media(max-width:900px){",
    "  .cn{font-size:9.5px;padding:1px 7px;letter-spacing:.9px}",
    "  .bn-row{gap:6px}",
    "  .pinfo .cn{font-size:11px;padding:3px 10px}",
    "}"
  ].join("\n") + "\n" + CSS2 + "\n" + CSS3;
  if (!document.getElementById("modal-js-css")) {
    var st = document.createElement("style");
    st.id = "modal-js-css";
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  /* ---------- концентрація (поле concentration) ---------- */
  function shortConc(raw) {
    var c = String(raw == null ? "" : raw).trim();
    if (!c) return "";
    var l = c.toLowerCase().replace(/[.\-_]/g, " ").replace(/\s+/g, " ");
    if (/^edp$|eau de parfum|парфумована вода|парфюмерная вода/.test(l)) return "EDP";
    if (/^edt$|eau de toilette|туалетна вода|туалетная вода/.test(l)) return "EDT";
    if (/^edc$|eau de cologne|одеколон/.test(l)) return "Cologne";
    if (/extrait|екстракт|экстракт/.test(l)) return "Extrait";
    if (/^parfum$|^perfume$|^парфум/.test(l)) return "Parfum";
    return c.length > 16 ? c.slice(0, 15) + "…" : c;
  }

  /* ---------- окрема сторінка товару: /product/<slug>-<id>.html (так само, як у generate.js) ---------- */
  function slugify(t) {
    return String(t).toLowerCase().replace(/[^a-z0-9\u0400-\u04FF]+/g, "-").replace(/^-+|-+$/g, "").substring(0, 60);
  }
  function productUrl(p) {
    return "/product/" + encodeURI(slugify(p.name || p.id || "") + "-" + p.id + ".html");
  }

  function p0text(p) { return p && p.isCosmetics ? "Подивись цей товар:" : "Подивись цей аромат:"; }

  function brandRow(p) {
    var conc = shortConc(p.concentration);
    if (!conc) return '<div class="brand-n">' + esc(p.brand) + "</div>";
    return '<div class="bn-row"><div class="brand-n">' + esc(p.brand) + '</div><span class="cn" title="' + esc(p.concentration) + '">' + esc(conc) + "</span></div>";
  }

  /* ---------- РОЗПИВ / ФЛАКОН: тільки за прапорцем isFull з бази ---------- */
  var isFull = function (s) {
    if (!s) return false;
    if (typeof s.isFull === "boolean") return s.isFull;   /* головне джерело правди */
    return s.ml === "full" || isNaN(+s.ml);                /* старі записи без isFull */
  };

  /* підпис: розпив «5 мл», флакон «Флакон 100 мл» */
  var mlLabel = function (s) {
    var n = +s.ml;
    if (isFull(s)) return n > 0 ? "Флакон " + esc(s.ml) + " мл" : "Флакон";
    return esc(s.ml) + " мл";
  };

  /* norm() зі сторінки може відкинути isFull — повертаємо його з сирих даних і сортуємо:
     спочатку розпив (за обʼємом), потім флакони. Ціна НЕ чіпається. */
  function prep(raw, norm) {
    var n = norm(raw);
    var rs = (raw && raw.sizes) || [];
    var sz = (n.sizes || []).map(function (s) {
      var o = Object.assign({}, s);
      if (typeof o.isFull !== "boolean") {
        var m = rs.filter(function (r) { return String(r.ml) === String(s.ml) && +r.price === +s.price; })[0] ||
                rs.filter(function (r) { return String(r.ml) === String(s.ml); })[0];
        o.isFull = !!(m && (m.isFull === true || m.ml === "full")) || s.ml === "full";
      }
      return o;
    });
    sz.sort(function (a, b) {
      var fa = isFull(a) ? 1 : 0, fb = isFull(b) ? 1 : 0;
      if (fa !== fb) return fa - fb;
      return (+a.ml || 0) - (+b.ml || 0);
    });
    n.sizes = sz;
    return n;
  }

  /* маленький флакончик для розпиву, висота росте з обʼємом */
  function vial(ml, h) {
    h = h || Math.max(30, Math.min(48, Math.round(26 + (+ml || 10) * 1.1)));
    return '<svg class="pm-vial" viewBox="0 0 24 44" width="' + (h * 0.545).toFixed(1) + '" height="' + h + '" aria-hidden="true">' +
      '<rect class="pv-cap" x="8" y="0.8" width="8" height="7" rx="2.2"/>' +
      '<rect class="pv-neck" x="10" y="7.8" width="4" height="4.4" rx="1"/>' +
      '<rect class="pv-body" x="3" y="12" width="18" height="31" rx="6.5"/>' +
      '<rect class="pv-liq" x="4.8" y="23" width="14.4" height="18.4" rx="4.7"/>' +
      '<path class="pv-sh" d="M8.2 26v10"/></svg>';
  }

  /* картки розмірів для модалки: розпив = флакончик, флакон = фото товару */
  function chipsHtml(sz, p, sel) {
    sel = sel || 0;
    return '<div class="chips pm-chips">' + sz.map(function (s, i) {
      var full = isFull(s), ico, tx, n = +s.ml;
      if (full) {
        ico = '<span class="pm-ico full">' + (p.image ? '<img src="' + esc(p.image) + '" alt="" decoding="async">' : vial(0, 46)) + "</span>";
        tx = n > 0 ? "<b>" + esc(s.ml) + " мл</b><i>флакон</i>" : "<b>Флакон</b><i>повний</i>";
      } else {
        ico = '<span class="pm-ico">' + vial(s.ml) + "</span>";
        tx = "<b>" + esc(s.ml) + " мл</b><i>розпив</i>";
      }
      return '<button class="chip' + (i === sel ? " on" : "") + (discOf(s) > 0 ? " sale" : "") + '" data-ml="' + esc(s.ml) + '" data-full="' + (full ? 1 : 0) + '" data-price="' + s.price + '" data-disc="' + (s.discount || 0) + '">' + (discOf(s) > 0 ? '<em class="pm-sale">-' + discOf(s) + "%</em>" : "") + ico + '<span class="pm-tx">' + tx + "</span></button>";
    }).join("") + "</div>";
  }

  var finalOf = function (price, d) { return d > 0 ? Math.round(price * (1 - d / 100)) : price; };

  /* ---------- знижки: видно одразу, без натискання на обʼєм ---------- */
  var discOf = function (s) { return +(s && s.discount) || 0; };
  /* індекс розміру з найбільшою знижкою (-1, якщо знижок нема) */
  function bestIdx(sz) {
    var bi = -1, bd = 0;
    sz.forEach(function (s, i) { var d = discOf(s); if (d > bd) { bd = d; bi = i; } });
    return bi;
  }
  var szShort = function (s) { return isFull(s) ? "флакон" + (+s.ml > 0 ? " " + esc(s.ml) + " мл" : "") : esc(s.ml) + " мл"; };
  /* «на які обʼєми діє»: на всі / на 10 мл / крім 5, 7 мл / на 5 обʼємів — коротко, щоб не розтягувало */
  function mlList(arr) {
    return arr.every(function (s) { return !isFull(s); })
      ? arr.map(function (s) { return esc(s.ml); }).join(", ") + " мл"
      : arr.map(szShort).join(", ");
  }
  function scopeText(sz) {
    var sold = sz.filter(function (s) { return discOf(s) > 0; });
    var rest = sz.filter(function (s) { return discOf(s) <= 0; });
    if (!sold.length) return "";
    if (!rest.length) return "на всі обʼєми";
    if (sold.length <= 2) return "на " + mlList(sold);
    if (rest.length <= 2) return "крім " + mlList(rest);
    var n = sold.length, m10 = n % 10, m100 = n % 100;
    var w = (m10 === 1 && m100 !== 11) ? "обʼєм" : (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) ? "обʼєми" : "обʼємів";
    return "на " + n + " " + w;
  }
  /* червоний бейдж на фото: «-16.67%» + на які обʼєми діє */
  function saleBadgeHtml(sz) {
    var sold = sz.filter(function (s) { return discOf(s) > 0; });
    if (!sold.length) return "";
    var max = Math.max.apply(null, sold.map(discOf));
    var same = sold.every(function (s) { return discOf(s) === max; });
    var sub = sold.length < sz.length ? scopeText(sz) : "";
    return '<div class="lab disc">' + (same ? "-" : "до -") + max + "%" + (sub ? '<span class="lab-sub">' + sub + "</span>" : "") + "</div>";
  }
  /* підказка в модалці: «Є знижка: 10 мл · -16.67%» (кнопки вибирають цей обʼєм) */
  function saleHintHtml(sz, sel) {
    var others = sz.map(function (s, i) { return i; }).filter(function (i) { return i !== sel && discOf(sz[i]) > 0; });
    if (!others.length) return "";
    var curSale = discOf(sz[sel]) > 0;
    if (curSale) return "";                       /* выбран размер со скидкой — «Також зі знижкою» не показываем, чипы и так подписаны */
    if (others.length > 2) {                      /* много объёмов со скидкой — одна короткая строка, чипы уже подписаны */
      return '<span class="pm-salelead">' + (curSale ? "Знижка діє " : "Є знижка ") + scopeText(sz) + "</span>";
    }
    return '<span class="pm-salelead">' + (curSale ? "Також зі знижкою:" : "Є знижка:") + "</span>" +
      others.map(function (i) {
        return '<button type="button" class="pm-salebtn" data-salechip="' + i + '">' + szShort(sz[i]) + " · -" + discOf(sz[i]) + "%</button>";
      }).join("");
  }

  function init(ctx) {
    var PR = ctx.PR, norm = ctx.norm, isReady = ctx.isReady || function () { return true; };
    var getLikes = ctx.getLikes || function () { return []; };
    var addToCart = ctx.addToCart, toast = ctx.toast || function () {};
    var openEl = ctx.openEl, closeEl = ctx.closeEl;
    var cur = null;

    /* ---------- карточка ---------- */
    function card(p) {
      p = PR[p.id] = prep(p, norm);
      var sz = p.sizes, oid = esc(p.id);
      var sel = Math.max(0, bestIdx(sz));          /* за замовчуванням відкрито розмір зі знижкою */
      var s0 = sz[sel] || {};
      var d0 = s0.discount || 0;
      var fp = finalOf(s0.price, d0);
      var leftBadge = p.label ? '<span class="lab">' + esc(p.label) + "</span>" : "";
      var rightBadge = saleBadgeHtml(sz);

      var buy = "";
      if (sz.length && p.isCosmetics) {      /* косметика: без чипов, только цена и кнопка */
        buy = '<div class="buy" style="justify-content: space-between;">' +
          '<button class="add" data-add aria-label="У кошик">' + PLUS + "</button>" +
          '<div class="price" style="display:flex; flex-direction:column; align-items:flex-end; gap:2px;">' +
            (d0 > 0 ? '<span style="font-size:14px; text-decoration:line-through; color:var(--muted); font-weight:400;">' + s0.price + " грн</span>" : "") +
            '<span style="color:' + (d0 > 0 ? "#e53935" : "var(--text)") + '">' + fp + " грн</span>" +
          "</div></div>";
      } else if (sz.length) {
        buy = '<div class="chips">' + sz.map(function (s, i) {
          return '<button class="chip' + (i === sel ? " on" : "") + (discOf(s) > 0 ? " sale" : "") + '" data-ml="' + esc(s.ml) + '" data-full="' + (isFull(s) ? 1 : 0) + '" data-price="' + s.price + '" data-disc="' + (s.discount || 0) + '">' + mlLabel(s) + "</button>";
        }).join("") + "</div>" +
        '<div class="buy" style="justify-content: space-between;">' +
          '<button class="add" data-add aria-label="У кошик">' + PLUS + "</button>" +
          '<div class="price" style="display:flex; flex-direction:column; align-items:flex-end; gap:2px;">' +
            (d0 > 0 ? '<span style="font-size:14px; text-decoration:line-through; color:var(--muted); font-weight:400;">' + s0.price + " грн</span>" : "") +
            '<span style="color:' + (d0 > 0 ? "#e53935" : "var(--text)") + '">' + fp + " грн</span>" +
          "</div>" +
        "</div>";
      }

      return '<article class="card" data-id="' + oid + '">' +
        '<div class="pic" data-open="' + oid + '" role="button" tabindex="0" aria-label="' + esc(p.name) + '">' +
          leftBadge + rightBadge +
          (p.image ? '<img class="bt" crossorigin="anonymous" src="' + esc(p.image) + '" alt="' + esc(p.name) + '" loading="lazy" decoding="async">' : "") +
        "</div>" +
        '<div class="info">' +
          brandRow(p) +
          '<div class="name"><a class="name-a" href="' + esc(productUrl(p)) + '">' + esc(p.name) + "</a></div>" +
          buy +
        "</div></article>";
    }

    /* ---------- модалка ---------- */
    function goTo(p, replace) {
      var url = productUrl(p);
      if (replace) location.replace(url); else location.href = url;
    }
    /* клік по картці: відкриваємо окрему сторінку товару (Ctrl/Cmd/середня кнопка — нова вкладка) */
    function open(id, ev) {
      var p = PR[id];
      if (!p) { openById(id); return; }
      if (ev && (ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.button === 1)) { window.open(productUrl(p), "_blank", "noopener"); return; }
      goTo(p);
    }
    /* стара модалка (більше не використовується, лишена про запас) */
    function openModal(id) {
      var p = PR[id]; if (!p) return;

      try {
        var url = new URL(window.location.href);
        url.searchParams.set("product", id);
        window.history.pushState({}, "", url.pathname + url.search + url.hash);
      } catch (e) { console.warn("URL:", e); }

      var sz = p.sizes || [], imgs = [p.image].concat(p.gallery || []).filter(Boolean);
      var sel = Math.max(0, bestIdx(sz)), sS = sz[sel];
      var d0 = (sS && sS.discount) || 0;
      cur = { p: p, ml: sS && sS.ml, price: sS && sS.price, discount: d0, full: !!(sS && isFull(sS)) };

      var dt = [[p.isCosmetics ? "Опис" : "Про аромат", p.about, 0], ["Ноти", p.notes, 1], ["Як користуватись", p.usage, 0]]
        .filter(function (x) { return x[1]; })
        .map(function (x) {
          var inner = "<p>" + esc(x[1]) + "</p>";
          if (x[2]) { /* ноти: розділяємо комами (не всередині дужок) */
            var parts = String(x[1]).split(/\s*[,;]\s*(?![^(]*\))/).filter(Boolean);
            if (parts.length > 1) inner = '<div class="pm-notes">' + parts.map(function (t) { return "<span>" + esc(t) + "</span>"; }).join("") + "</div>";
          }
          return '<div class="dt"><h6>' + x[0] + "</h6>" + inner + "</div>";
        }).join("");
      var word = esc((p.name || "").trim().split(/\s+/)[0]);
      var liked = getLikes().indexOf(p.id) !== -1;
      var lk = '<button class="like' + (liked ? " on" : "") + '" data-like="' + esc(p.id) + '" aria-label="В обране">' + HEART + "</button>";

      var ask = '<div class="pm-ask">' + TGI + '<span>Уточнити наявність та ціну:</span>' +
        '<a href="' + TG_URL + '" target="_blank" rel="noopener">' + TG_NAME + "</a></div>";

      var shareBtn = '<button class="like" id="pShare" aria-label="Поділитися">' + SHARE + "</button>";
      var priceBlock = "";
      if (sz.length && p.isCosmetics) {
        priceBlock =
          '<div class="price" id="pPrice" style="display:flex; flex-direction:column; align-items:flex-start; gap:4px;">' +
            (d0 > 0 ? '<span id="pOldPrice" style="font-size:20px; text-decoration:line-through; color:var(--muted); font-weight:400;">' + sS.price + " грн</span>" : "") +
            '<span id="pNewPrice" style="color:' + (d0 > 0 ? "#e53935" : "var(--text)") + ';">' + finalOf(sS.price, d0) + " грн</span>" +
          "</div>" +
          '<div class="prow">' +
            '<button class="add" id="pAdd">' + PLUS + "<span>У кошик</span></button>" +
            lk + shareBtn +
          "</div>" + ask;
      } else if (sz.length) {
        priceBlock =
          '<div class="price" id="pPrice" style="display:flex; flex-direction:column; align-items:flex-start; gap:4px;">' +
            (d0 > 0 ? '<span id="pOldPrice" style="font-size:20px; text-decoration:line-through; color:var(--muted); font-weight:400;">' + sS.price + " грн</span>" : "") +
            '<span id="pNewPrice" style="color:' + (d0 > 0 ? "#e53935" : "var(--text)") + ';">' + finalOf(sS.price, d0) + " грн</span>" +
          "</div>" +
          '<div class="pm-salehint" id="pSaleHint">' + saleHintHtml(sz, sel) + "</div>" +
          chipsHtml(sz, p, sel) +
          '<div class="prow">' +
            '<button class="add" id="pAdd">' + PLUS + "<span>У кошик</span></button>" +
            lk + shareBtn +
          "</div>" + ask;
      } else {
        priceBlock = '<div class="prow">' + lk + shareBtn + "</div>" + ask;
      }

      $("#prodBody").innerHTML = '<span class="grab"></span><div class="pm">' +
        '<div class="pm-stage' + (imgs[0] ? "" : " rd") + '" id="pStage"><span class="pm-word">' + word + '</span><span class="pm-arch"></span>' +
          '<span class="fl">' + (imgs[0] ? '<img id="pMain" class="bt" data-k="modal" crossorigin="anonymous" src="' + esc(imgs[0]) + '" alt="' + esc(p.name) + '">' : "") + "</span>" +
          (imgs[0] ? '<img id="pPhoto" class="pm-photo" crossorigin="anonymous" src="' + esc(imgs[0]) + '" alt="">' : "") +
          (imgs.length > 1 ? '<div class="thumbs">' + imgs.map(function (u, i) {
            return '<button class="' + (i ? "" : "on") + '" data-th="' + esc(u) + '"><img src="' + esc(u) + '" alt=""></button>';
          }).join("") + "</div>" : "") +
        "</div>" +
        '<div class="pinfo">' +
          brandRow(p) +
          '<div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">' +
            '<h3 style="margin:0; padding-right:0;">' + esc(p.name) + "</h3>" +
            '<div id="pDiscountBadge" class="lab" style="position:static; display:' + (d0 > 0 ? "inline-block" : "none") + '; background:#e53935; color:#fff; border-color:transparent; box-shadow:none;">-' + d0 + "%</div>" +
          "</div>" +
          priceBlock + dt +
        "</div></div>";

      var box = $("#prodM .box"); box.scrollTop = 0;
      var fav = $("#favL"); if (fav) closeEl(fav);
      openEl($("#prodM"));
      requestAnimationFrame(function () { playOpen(box); });
    }

    /* відкрити за ID: з пам'яті сторінки, а якщо немає — підтягнути з бази */
    async function openById(id, replace) {
      if (!id) return false;
      if (PR[id]) { goTo(PR[id], replace); return true; }
      if (!ctx.getDoc || !ctx.doc || !ctx.db) return false;
      try {
        var s = await ctx.getDoc(ctx.doc(ctx.db, "products", id));
        if (s.exists() && isReady(s.data())) {
          PR[id] = prep(Object.assign({ id: id }, s.data()), norm);
          goTo(PR[id], replace);
          return true;
        }
        console.warn("Товар не знайдено:", id);
      } catch (e) { console.warn("Помилка завантаження товару за посиланням", e); }
      return false;
    }

    function setSlide(src) {
      var st = $("#pStage"), m = $("#pMain"), ph = $("#pPhoto"); if (!st || !m) return;
      st.classList.remove("rd");
      [m, ph].forEach(function (i) { if (!i) return; i.setAttribute("crossorigin", "anonymous"); i.src = src; });
    }

    function playOpen(box) {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches || !box.animate) return;
      var mob = innerWidth <= 900, ease = "cubic-bezier(.16,1,.3,1)", b = $("#prodBody");
      var A = function (el, kf, o) { return el && el.animate(kf, Object.assign({ duration: 800, easing: ease, fill: "backwards" }, o)); };
      A(b.querySelector(".pm-arch"), [{ transform: "scaleY(.12)", opacity: 0 }, { transform: "none", opacity: 1 }], { delay: 100, duration: 900 });
      A(b.querySelector(".pm-word"), [{ opacity: 0, transform: "translateX(-90px)" }, { opacity: 1, transform: "none" }], { delay: 240, duration: 1000 });
      A(b.querySelector(".fl"), [{ opacity: 0, transform: "translateY(" + (mob ? 80 : -120) + "px) rotate(" + (mob ? -6 : -14) + "deg) scale(.72)" }, { opacity: 1, transform: "none" }], { delay: mob ? 260 : 180, duration: 1100 });
      A(b.querySelector(".pm-photo"), [{ opacity: 0, transform: "scale(1.08)" }, { opacity: 1, transform: "none" }], { delay: 100, duration: 900 });
      Array.prototype.slice.call(b.querySelectorAll(".pinfo > *")).forEach(function (el, i) {
        A(el, [{ opacity: 0, transform: "translateY(24px)" }, { opacity: 1, transform: "none" }], { delay: 340 + Math.min(i, 8) * 70, duration: 700 });
      });
    }

    /* свайп вниз закриває шторку на телефоні */
    (function () {
      var box = $("#prodM .box"), m = $("#prodM"); if (!box || !m) return;
      var y0 = 0, dy = 0, on = false;
      box.addEventListener("touchstart", function (e) {
        if (innerWidth > 900 || box.scrollTop > 0) return;
        y0 = e.touches[0].clientY; dy = 0; on = true; box.style.transition = "none";
      }, { passive: true });
      box.addEventListener("touchmove", function (e) {
        if (!on) return;
        dy = Math.max(0, e.touches[0].clientY - y0);
        box.style.transform = "translateY(" + dy + "px)";
      }, { passive: true });
      box.addEventListener("touchend", function () {
        if (!on) return;
        on = false; box.style.transition = ""; box.style.transform = "";
        if (dy > 110) closeEl(m);
      });
    })();

    /* кліки всередині модалки */
    var body = $("#prodBody");
    if (body) body.addEventListener("click", async function (e) {
      var th = e.target.closest("[data-th]");
      if (th) {
        setSlide(th.dataset.th);
        $$("#prodBody .thumbs button").forEach(function (b) { b.classList.toggle("on", b === th); });
        return;
      }

      var sb = e.target.closest(".pm-salebtn");
      if (sb && cur) {
        var tgt = $$("#prodBody .pm-chips .chip")[+sb.dataset.salechip];
        if (tgt) tgt.click();
        return;
      }

      var chip = e.target.closest(".chip");
      if (chip && cur) {
        $$("#prodBody .chip").forEach(function (x) { x.classList.toggle("on", x === chip); });
        cur.ml = chip.dataset.ml;
        cur.full = chip.dataset.full === "1";
        cur.price = +chip.dataset.price;      /* ціна береться як є з бази (для флакона — окрема ціна) */
        cur.discount = +(chip.dataset.disc || 0);
        var d = cur.discount, oldP = cur.price, newP = finalOf(oldP, d);
        $("#pPrice").innerHTML =
          (d > 0 ? '<span id="pOldPrice" style="font-size:20px; text-decoration:line-through; color:var(--muted); font-weight:400;">' + oldP + " грн</span>" : "") +
          '<span id="pNewPrice" style="color:' + (d > 0 ? "#e53935" : "var(--text)") + ';">' + newP + " грн</span>";
        var pe = $("#pPrice");
        if (pe) { pe.classList.remove("pm-pop"); void pe.offsetWidth; pe.classList.add("pm-pop"); }
        var hint = $("#pSaleHint");
        if (hint) hint.innerHTML = saleHintHtml(cur.p.sizes || [], $$("#prodBody .pm-chips .chip").indexOf(chip));
        var badge = $("#pDiscountBadge");
        if (d > 0) { badge.textContent = "-" + d + "%"; badge.style.display = "inline-block"; }
        else { badge.style.display = "none"; }
        return;
      }

      if (e.target.closest("#pAdd") && cur) {
        var dd = cur.discount || 0;
        addToCart(cur.p, cur.ml, finalOf(cur.price, dd), dd);
        return;
      }

      /* «Поділитися»: тільки посилання */
      if (e.target.closest("#pShare")) {
        e.preventDefault(); e.stopPropagation();
        if (!cur || !cur.p) return;
        var base = window.location.href.split("?")[0].split("#")[0];
        var shareUrl = base + "?product=" + encodeURIComponent(cur.p.id);
        var title = (cur.p.brand ? cur.p.brand + " — " : "") + cur.p.name;
        if (navigator.share) {
          try { await navigator.share({ title: title, text: p0text(cur.p), url: shareUrl }); return; }
          catch (err) { if (err && err.name === "AbortError") return; }
        }
        try { await navigator.clipboard.writeText(shareUrl); toast("Посилання скопійовано"); }
        catch (err2) { window.prompt("Скопіюйте посилання:", shareUrl); }
      }
    });

    function fromUrl() {
      var id = new URLSearchParams(window.location.search).get("product");
      if (id) openById(id, true);   /* старі посилання ?product=ID ведуть на нову сторінку */
    }
    window.addEventListener("popstate", function () {
      var m = $("#prodM");
      if (m && m.classList.contains("on") && !new URLSearchParams(window.location.search).get("product")) closeEl(m);
    });
    if (document.readyState === "complete") fromUrl();
    else window.addEventListener("load", fromUrl);

    return { card: card, open: open, openById: openById, shortConc: shortConc };
  }


  /* ---------- авто-підгонка фото флакона в модалці (раніше жила тільки в index) ---------- */
  function analyse(img) {
    var W = img.naturalWidth, H = img.naturalHeight; if (!W || !H) return null;
    var k = Math.min(1, 220 / Math.max(W, H)), w = Math.max(4, Math.round(W * k)), h = Math.max(4, Math.round(H * k));
    var c = document.createElement("canvas"); c.width = w; c.height = h;
    var x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(img, 0, 0, w, h);
    var d = x.getImageData(0, 0, w, h).data, tr = 0, p, o, j;
    for (p = 3; p < d.length; p += 4) if (d[p] < 20) tr++;
    var alpha = tr / (w * h) > 0.04, bg = null;
    if (!alpha) {
      var cs = [[0, 0], [w - 3, 0], [0, h - 3], [w - 3, h - 3]].map(function (q) {
        var r = 0, g = 0, b = 0, yy, xx;
        for (yy = 0; yy < 3; yy++) for (xx = 0; xx < 3; xx++) { o = ((q[1] + yy) * w + q[0] + xx) * 4; r += d[o]; g += d[o + 1]; b += d[o + 2]; }
        return [r / 9, g / 9, b / 9];
      });
      var spread = 0;
      cs.forEach(function (a) { cs.forEach(function (b) { spread = Math.max(spread, Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2])); }); });
      bg = [0, 1, 2].map(function (n) { return (cs[0][n] + cs[1][n] + cs[2][n] + cs[3][n]) / 4; });
      if (spread > 34 || (bg[0] + bg[1] + bg[2]) / 3 < 228) return { mode: "photo" };
    }
    var l = w, t = h, r2 = -1, b2 = -1, yy2, xx2;
    for (yy2 = 0; yy2 < h; yy2++) for (xx2 = 0; xx2 < w; xx2++) {
      o = (yy2 * w + xx2) * 4;
      var on = alpha ? d[o + 3] > 40 : (Math.abs(d[o] - bg[0]) > 26 || Math.abs(d[o + 1] - bg[1]) > 26 || Math.abs(d[o + 2] - bg[2]) > 26);
      if (on) { if (xx2 < l) l = xx2; if (xx2 > r2) r2 = xx2; if (yy2 < t) t = yy2; if (yy2 > b2) b2 = yy2; }
    }
    if (r2 < 0) return null;
    var m = { W: W, H: H, l: l / w, t: t / h, r: (r2 + 1) / w, b: (b2 + 1) / h, alpha: alpha, mode: "cut" };
    if (!alpha && (m.r - m.l) * (m.b - m.t) > 0.92) return { mode: "photo" };
    return m;
  }
  function place(i, m, o) {
    var bw = (m.r - m.l) * m.W, bh = (m.b - m.t) * m.H, s = Math.min(o.bw / bw, o.bh / bh), st = i.style;
    st.width = (m.W * s * 100) + "%";
    st.left = ((0.5 - (m.l * m.W + bw / 2) * s) * 100) + "%";
    st.top = ((o.base - m.b * m.H * s) / 1.25 * 100) + "%";
  }
  function fitModalImg(i) {
    var st = i.closest(".pm-stage"); if (!st) return;
    var m = null;
    try { m = analyse(i); } catch (e) {}
    i.style.cssText = ""; i.classList.remove("pl", "ph", "al", "mul");
    if (!m) i.classList.add("pl");
    else if (m.mode !== "photo") { place(i, m, { bw: 0.9, bh: 1.1, base: 1.2 }); i.classList.add(m.alpha ? "al" : "mul"); }
    i.classList.add("ok");
    st.classList.toggle("photo", !!m && m.mode === "photo");
    st.classList.add("rd");
  }
  document.addEventListener("load", function (e) {
    var i = e.target;
    if (i && i.tagName === "IMG" && i.classList.contains("bt") && i.dataset.k === "modal") fitModalImg(i);
  }, true);
  document.addEventListener("error", function (e) {
    var i = e.target;
    if (!i || i.tagName !== "IMG" || !i.closest || !i.closest("#prodM")) return;
    if (i.hasAttribute("crossorigin")) { i.removeAttribute("crossorigin"); i.setAttribute("src", i.getAttribute("src")); return; }
    var st = i.closest(".pm-stage"); if (st) st.classList.add("rd");
    i.classList.add("ok", "pl");
  }, true);

  window.ProductModal = { init: init, shortConc: shortConc };
})();
