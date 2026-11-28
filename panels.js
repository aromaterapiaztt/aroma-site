/* =====================================================================
   panels.js — корзина, «Обране», вход/регистрация и оформление заказа в стиле Apple (как гамбургер-меню):
   плавающая стеклянная карточка с большими радиусами, мягкие тени,
   пружинное появление. Подключается на каждой странице перед </body>.
   Правит ТОЛЬКО оформление (#cartL, #favL), логику сайта не трогает.
   ===================================================================== */
(function () {
  "use strict";
  if (document.getElementById("panels-css")) return;

  var CSS = `
#cartL,#favL{
  --pn-bg:rgba(255,255,255,.9);
  --pn-fill:rgba(118,118,128,.09);
  --pn-fill2:rgba(118,118,128,.16);
  --pn-hair:rgba(60,60,67,.13);
  --pn-btn:#fff;
  --pn-btn-t:#141414;
  --pn-spring:cubic-bezier(.22,.9,.28,1);
  --pn-ease:cubic-bezier(.2,.8,.2,1);
}
[data-theme="dark"] #cartL,[data-theme="dark"] #favL{
  --pn-bg:rgba(28,28,30,.92);
  --pn-fill:rgba(255,255,255,.07);
  --pn-fill2:rgba(255,255,255,.14);
  --pn-hair:rgba(255,255,255,.12);
  --pn-btn:rgba(255,255,255,.18);
  --pn-btn-t:#fff;
}

/* затемнение + размытие фона */
#cartL .bg,#favL .bg{
  background:rgba(0,0,0,.34);
  -webkit-backdrop-filter:blur(8px) saturate(140%);
  backdrop-filter:blur(8px) saturate(140%);
  transition:opacity .4s var(--pn-ease);
}

/* сама панель: плавающая карточка */
#cartL .panel,#favL .panel{
  top:calc(12px + env(safe-area-inset-top,0px));
  bottom:calc(12px + env(safe-area-inset-bottom,0px));
  right:12px;
  left:auto;
  width:min(calc(100vw - 24px),400px);
  padding:0;
  border:0;
  border-radius:32px;
  background:var(--pn-bg);
  -webkit-backdrop-filter:blur(40px) saturate(180%);
  backdrop-filter:blur(40px) saturate(180%);
  box-shadow:0 50px 120px -30px rgba(0,0,0,.6),0 0 0 1px var(--pn-hair);
  overscroll-behavior:contain;
  opacity:0;
  transform:translateX(calc(100% + 28px)) scale(.97);
  transition:transform .6s var(--pn-spring),opacity .35s var(--pn-ease);
}
#cartL.on .panel,#favL.on .panel{
  opacity:1;
  transform:none;
}

/* шапка: как «AROMATERAPIA» в меню */
#cartL .ph,#favL .ph,#cartL .ph-h,#favL .ph-h{
  display:flex;
  align-items:center;
  justify-content:space-between;
  margin:0;
  padding:20px 18px 12px 24px;
}
#cartL .ph h3,#favL .ph h3,#cartL .ph-h h3,#favL .ph-h h3{
  margin:0;
  font-family:'Oswald',sans-serif;
  font-weight:600;
  font-size:16px;
  letter-spacing:3.6px;
  text-transform:uppercase;
  color:var(--text);
}
#cartL .x,#favL .x{
  width:36px;
  height:36px;
  border-radius:50%;
  background:var(--pn-fill2);
  color:var(--text);
  font-size:22px;
  line-height:1;
  display:grid;
  place-items:center;
  transition:transform .3s var(--pn-spring),background .25s;
  -webkit-tap-highlight-color:transparent;
}
#cartL .x:active,#favL .x:active{ transform:scale(.88); }
@media(hover:hover){ #cartL .x:hover,#favL .x:hover{ background:var(--gold,#c9a24a); color:#141414; } }

/* содержимое */
#cartBody,#favBody{
  display:flex;
  flex-direction:column;
  flex:1 0 auto;
  padding:4px 14px 0;
}

/* товар: мягкая «карточка» */
#cartL .ci,#favL .ci{
  display:grid;
  grid-template-columns:72px 1fr auto;
  gap:14px;
  align-items:center;
  padding:12px;
  margin:0 0 10px;
  border:0;
  border-radius:24px;
  background:var(--pn-fill);
}
#cartL .ci .t,#favL .ci .t{
  width:72px;
  height:86px;
  border-radius:18px;
  background:radial-gradient(circle at 50% 40%,var(--bg),var(--soft));
  box-shadow:0 0 0 1px var(--pn-hair);
}
#cartL .ci b,#favL .ci b{
  font-size:16px;
  font-weight:500;
  line-height:1.2;
  letter-spacing:.2px;
  color:var(--text);
}
#cartL .ci small,#favL .ci small{
  display:block;
  margin-top:3px;
  font-size:12.5px;
  color:var(--text-muted);
}
#cartL .ci .p,#favL .ci .p{
  margin-top:6px;
  font-size:16px;
  font-weight:500;
}

/* счётчик: пилюля как в iOS */
#cartL .qty{
  display:inline-flex;
  align-items:center;
  gap:2px;
  margin-top:10px;
  padding:3px;
  border-radius:999px;
  background:var(--pn-fill2);
}
#cartL .qty button{
  width:28px;
  height:28px;
  padding:0;
  border:0;
  border-radius:50%;
  background:var(--pn-btn);
  color:var(--pn-btn-t);
  font-size:16px;
  font-weight:500;
  line-height:1;
  display:grid;
  place-items:center;
  box-shadow:0 1px 3px rgba(0,0,0,.2);
  transition:transform .25s var(--pn-spring);
  -webkit-tap-highlight-color:transparent;
}
#cartL .qty button:active{ transform:scale(.86); }
#cartL .qty span{
  min-width:30px;
  text-align:center;
  font-size:15px;
  font-weight:500;
}

/* крестик удаления */
#cartL .rm,#favL .rm{
  width:30px;
  height:30px;
  margin:0 0 4px auto;
  border-radius:50%;
  display:grid;
  place-items:center;
  font-size:20px;
  line-height:1;
  color:var(--text-muted);
  transition:background .25s,color .25s,transform .3s var(--pn-spring);
}
@media(hover:hover){ #cartL .rm:hover,#favL .rm:hover{ background:rgba(229,57,53,.12); color:#e53935; } }
#cartL .rm:active,#favL .rm:active{ transform:scale(.85); }

/* «У кошик» в избранном */
#favL .mini{
  margin-top:10px;
  padding:9px 18px;
  border-radius:999px;
  font-size:12.5px;
  letter-spacing:1px;
  transition:transform .3s var(--pn-spring);
}
#favL .mini:active{ transform:scale(.94); }

/* итого + кнопка: прилипает к низу карточки */
#cartL .m-foot{
  position:sticky;
  bottom:0;
  z-index:2;
  margin:auto -14px 0;
  padding:14px 22px calc(18px + 0px);
  background:var(--pn-bg);
  -webkit-backdrop-filter:blur(24px) saturate(180%);
  backdrop-filter:blur(24px) saturate(180%);
  border-top:1px solid var(--pn-hair);
  border-radius:0 0 32px 32px;
}
#cartL .tot{
  margin-bottom:12px;
  font-size:20px;
  letter-spacing:.4px;
}

/* большие кнопки: тёмная пилюля */
#cartL .btn,#favL .btn{
  display:flex;
  align-items:center;
  justify-content:center;
  width:100%;
  height:54px;
  padding:0 20px;
  border:0;
  border-radius:999px;
  background:var(--ink);
  color:var(--bg);
  font-size:15px;
  font-weight:500;
  letter-spacing:1.4px;
  text-transform:uppercase;
  text-decoration:none;
  box-shadow:0 16px 30px -14px rgba(0,0,0,.6);
  transition:transform .3s var(--pn-spring),box-shadow .3s;
  -webkit-tap-highlight-color:transparent;
}
#cartL .btn:active,#favL .btn:active{ transform:scale(.97); }
#cartL .btn.alt,#favL .btn.alt{
  background:var(--pn-fill2);
  color:var(--text);
  box-shadow:none;
  margin-top:10px;
}
#favL #favBody>.btn,#cartL #cartBody>.btn{ margin:6px 4px 18px; width:auto; }

/* пустое состояние */
#cartL .empty-c,#favL .empty-c{
  padding:56px 10px 30px;
  font-size:20px;
  letter-spacing:2px;
  color:var(--text-muted);
}

@media(max-width:520px){
  #cartL .panel,#favL .panel{ right:10px; width:calc(100vw - 20px); border-radius:30px; }
  #cartL .m-foot{ border-radius:0 0 30px 30px; }
}
@media(prefers-reduced-motion:reduce){
  #cartL .panel,#favL .panel,#cartL .bg,#favL .bg{ transition:opacity .2s; transform:none; }
}
`;

  /* ---------- модалки: вход / регистрация / восстановление / оформление заказа / имя ---------- */
  var MODALS = ["#profM", "#forgotM", "#checkoutM", "#nameM"];
  var m = function (sel) { return MODALS.map(function (id) { return id + (sel ? " " + sel : ""); }).join(","); };
  var mOn = function (sel) { return MODALS.map(function (id) { return id + ".on " + sel; }).join(","); };
  var dark = function (sel) { return MODALS.map(function (id) { return '[data-theme="dark"] ' + id + (sel ? " " + sel : ""); }).join(","); };

  var MCSS =
m() + `{
  --pn-bg:rgba(255,255,255,.92);
  --pn-fill:rgba(118,118,128,.10);
  --pn-fill2:rgba(118,118,128,.16);
  --pn-hair:rgba(60,60,67,.13);
  --pn-btn:#fff;
  --pn-btn-t:#141414;
  --pn-spring:cubic-bezier(.22,.9,.28,1);
  --pn-ease:cubic-bezier(.2,.8,.2,1);
}
` + dark() + `{
  --pn-bg:rgba(28,28,30,.94);
  --pn-fill:rgba(255,255,255,.08);
  --pn-fill2:rgba(255,255,255,.15);
  --pn-hair:rgba(255,255,255,.12);
  --pn-btn:rgba(255,255,255,.18);
  --pn-btn-t:#fff;
}

/* фон: затемнение + размытие */
` + m(".bg") + `{
  background:rgba(0,0,0,.36);
  -webkit-backdrop-filter:blur(10px) saturate(140%);
  backdrop-filter:blur(10px) saturate(140%);
  transition:opacity .4s var(--pn-ease);
}

/* карточка: стекло, большие радиусы, пружинное появление */
` + m(".box") + `{
  background:var(--pn-bg);
  -webkit-backdrop-filter:blur(40px) saturate(180%);
  backdrop-filter:blur(40px) saturate(180%);
  border:0;
  border-radius:34px;
  padding:32px 24px 24px;
  box-shadow:0 50px 120px -30px rgba(0,0,0,.6),0 0 0 1px var(--pn-hair);
  overscroll-behavior:contain;
  opacity:0;
  transform:translateY(28px) scale(.95);
  transition:transform .6s var(--pn-spring),opacity .35s var(--pn-ease);
}
` + mOn(".box") + `{
  opacity:1;
  transform:none;
}

/* крестик */
` + m(".box>.x") + `{
  top:16px;
  right:16px;
  width:36px;
  height:36px;
  border-radius:50%;
  background:var(--pn-fill2);
  color:var(--text);
  font-size:22px;
  line-height:1;
  display:grid;
  place-items:center;
  transition:transform .3s var(--pn-spring),background .25s;
  -webkit-tap-highlight-color:transparent;
}
` + m(".box>.x:active") + `{ transform:scale(.88); }
@media(hover:hover){ ` + m(".box>.x:hover") + `{ background:var(--gold,#c9a24a); color:#141414; } }

/* заголовок — как «AROMATERAPIA» в меню */
` + m(".box h3") + `{
  margin:0 0 20px!important;
  padding:0 40px;
  text-align:center;
  font-family:'Oswald',sans-serif;
  font-weight:600;
  font-size:20px!important;
  letter-spacing:3.4px;
  text-transform:uppercase;
  color:var(--text);
}

/* переключатели «Вхід / Реєстрація» и «Пошта / Телефон»: сегмент как в iOS */
` + m(".tabs") + "," + m(".login-switch") + `{
  background:var(--pn-fill2)!important;
  border-radius:999px!important;
  padding:3px!important;
  margin-bottom:16px!important;
}
` + m(".tabs button") + "," + m(".ls-btn") + `{
  border-radius:999px!important;
  padding:10px 14px!important;
  font-family:'Jost',sans-serif;
  font-size:14.5px;
  font-weight:500;
  color:var(--text-muted);
  background:transparent;
  transition:background .3s var(--pn-ease),color .3s,box-shadow .3s,transform .3s var(--pn-spring);
}
` + m(".tabs button.on") + "," + m(".ls-btn.on") + `{
  background:var(--pn-btn)!important;
  color:var(--pn-btn-t)!important;
  box-shadow:0 2px 8px rgba(0,0,0,.18);
}

/* Google */
#profM #gBtn{
  height:52px;
  padding:0 18px!important;
  border:0!important;
  border-radius:999px!important;
  background:var(--pn-fill)!important;
  transition:transform .3s var(--pn-spring),background .25s;
  -webkit-tap-highlight-color:transparent;
}
#profM #gBtn:active{ transform:scale(.97); }

/* поля */
` + m(".fld") + `{ margin-bottom:12px; }
` + m(".fld>span") + `{
  margin:0 0 6px 16px;
  font-family:'Jost',sans-serif;
  font-size:12.5px;
  font-weight:500;
  letter-spacing:.6px;
  color:var(--text-muted);
}
` + m(".fld input") + `{
  height:52px;
  padding:0 18px;
  border:0;
  border-radius:18px;
  background:var(--pn-fill);
  color:var(--text);
  font-family:'Jost',sans-serif;
  font-size:16px;
  box-shadow:inset 0 0 0 1px transparent;
  transition:box-shadow .25s var(--pn-ease),background .25s;
}
` + m(".fld input:focus") + `{
  background:var(--pn-fill);
  box-shadow:inset 0 0 0 1.5px var(--gold,#c9a24a),0 0 0 5px rgba(201,162,74,.16);
}
` + m(".fld input::placeholder") + `{ color:var(--text-muted); opacity:.7; }
` + m(".fld input:disabled") + `{ opacity:.5; }
#profM #togglePass{ border-radius:50%; width:32px; height:32px; display:grid; place-items:center; }

/* ошибка */
` + m(".err") + `{
  min-height:20px;
  margin:2px 0 8px;
  font-family:'Jost',sans-serif;
  font-size:13.5px;
  color:#e5484d;
  text-align:center;
}

/* галочка согласия */
` + m(".chk") + `{ padding:12px 14px; border-radius:18px; background:var(--pn-fill); }
` + m(".chk input") + `{ accent-color:#c9a24a; }

/* главная кнопка: тёмная пилюля */
` + m(".btn") + `{
  display:flex;
  align-items:center;
  justify-content:center;
  width:100%;
  height:54px;
  padding:0 20px;
  border:0;
  border-radius:999px;
  background:var(--ink);
  color:var(--bg);
  font-size:15px;
  font-weight:500;
  letter-spacing:1.4px;
  text-transform:uppercase;
  box-shadow:0 16px 30px -14px rgba(0,0,0,.6);
  transition:transform .3s var(--pn-spring),box-shadow .3s,opacity .25s;
  -webkit-tap-highlight-color:transparent;
}
` + m(".btn:active") + `{ transform:scale(.97); }
` + m(".btn:disabled") + `{ opacity:.55; }

/* ссылки: «Забули пароль?», «Скасувати», «Назад» */
` + m(".lnk") + `{
  margin:14px auto 0;
  padding:6px 10px;
  font-family:'Jost',sans-serif;
  font-size:14px;
  font-weight:500;
  color:var(--text-muted);
  text-decoration:none;
  transition:color .2s;
}
@media(hover:hover){ ` + m(".lnk:hover") + `{ color:var(--text); } }
` + m(".box a") + `{ text-decoration-color:var(--gold,#c9a24a); text-underline-offset:3px; }

/* оформление заказа (np.js): выпадающие списки и плашки */
#checkoutM .np-list{
  margin-top:8px;
  padding:6px;
  border:0;
  border-radius:20px;
  background:var(--card-bg);
  box-shadow:0 0 0 1px var(--pn-hair),0 24px 44px -16px rgba(0,0,0,.45);
}
#checkoutM .np-item{ border-radius:14px; }
#checkoutM .np-item:hover,#checkoutM .np-item.on{ background:var(--pn-fill); }
#checkoutM .np-note{
  margin:6px 0 16px;
  padding:14px 16px;
  border:0;
  border-radius:22px;
  background:var(--pn-fill);
}
#checkoutM .tot{
  margin:16px 0 14px!important;
  padding-top:14px!important;
  border-top:1px solid var(--pn-hair)!important;
  font-size:20px;
  letter-spacing:.4px;
}

@media(max-width:520px){
  ` + m(".box") + `{ border-radius:30px; padding:30px 18px 20px; max-height:92dvh; }
}
@media(prefers-reduced-motion:reduce){
  ` + m(".box") + "," + m(".bg") + `{ transition:opacity .2s; transform:none; }
}
`;

  var st = document.createElement("style");
  st.id = "panels-css";
  st.textContent = CSS + MCSS;
  document.head.appendChild(st);
})();