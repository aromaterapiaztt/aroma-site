/* =====================================================================
   AROMATERAPIA — WELCOME  (−5% на першу покупку від 1000 грн, код WELCOME)
   Мінімалістичний стиль у тон сайту: фон/текст беруться зі змінних теми.
   Знижка рахується від суми товарів БЕЗ власної акційної знижки.
   Остаточну суму завжди рахує і перевіряє сервер (worker) — тут лише показ.

   ВЕЛИКЕ ВІКНО = СКРЕТЧ-КАРТКА: гість стирає срібне покриття пальцем/мишею,
   під ним «−5%» і 3 перші бестселери (той самий запит isBest, що й на головній).

   ПІСЛЯ справжньої РЕЄСТРАЦІЇ (новий акаунт) надсилається подія
   window "user:registered" — її слухає notify.js.
   ===================================================================== */

const MIN = 1000, PCT = 5, CODE = "WELCOME";
const K_DISMISS = "welcome_dismissed";
const K_SEEN = "welcome_seen";
const ls = {
  get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} },
  del: k => { try { localStorage.removeItem(k); } catch (e) {} }
};
const S = { status: "guest", uid: null, initial: true, ready: false, revealed: false, painted: false };   // guest | ok | used
const money = n => Math.round(n).toLocaleString("ru-RU") + " грн";
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* ---------- розрахунок (та сама формула, що й на сервері) ---------- */
function calc(cart) {
  cart = Array.isArray(cart) ? cart : [];
  let subtotal = 0, base = 0, hasPromoItems = false;
  for (const i of cart) {
    const line = (+i.price || 0) * (+i.qty || 0);
    subtotal += line;
    if (+i.discount > 0) hasPromoItems = true; else base += line;
  }
  const preview = base >= MIN ? Math.round(base * PCT / 100) : 0;
  const apply = S.status === "ok" && preview > 0;
  return {
    subtotal, base, preview, hasPromoItems,
    discount: apply ? preview : 0, apply,
    missing: base >= MIN ? 0 : MIN - base,
    state: S.status, total: subtotal - (apply ? preview : 0)
  };
}

/* ---------- блок у кошику ---------- */
const I_TICKET = '<svg viewBox="0 0 24 24" class="wl-ic"><path d="M3 8.5A1.5 1.5 0 0 1 4.5 7h15A1.5 1.5 0 0 1 21 8.5V10a2 2 0 0 0 0 4v1.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 15.5V14a2 2 0 0 0 0-4z"/><path d="M14 7.5v9" stroke-dasharray="1.6 2.4"/></svg>';
const I_CHECK = '<svg viewBox="0 0 24 24" class="wl-ic wl-ic--ok"><circle cx="12" cy="12" r="9"/><path class="wl-tick" d="M7.8 12.4l3 3 5.4-6"/></svg>';
function cartHtml(cart) {
  const c = calc(cart);
  if (c.state === "used") return "";
  const note = c.hasPromoItems ? `<div class="wl-note">Не діє на акційні товари</div>` : "";
  const pc = Math.min(100, Math.round(c.base / MIN * 100));
  if (c.preview > 0 && c.state === "guest") return `<div class="wl-cart wl-cart--hot">
    ${I_TICKET}<div class="wl-c-m"><div class="wl-c-k">Ваша знижка</div><div class="wl-c-v">−${money(c.preview)}</div></div>
    <button type="button" class="wl-c-b" data-welcome-cart>Забрати</button></div>${note}`;
  if (c.preview > 0) return `<div class="wl-cart wl-cart--ok">
    ${I_CHECK}<div class="wl-c-m"><div class="wl-c-k">Знижка ${CODE} −${PCT}%</div><div class="wl-c-v">−${money(c.preview)}</div></div></div>${note}`;
  return `<div class="wl-cart">
    ${I_TICKET}<div class="wl-c-m"><div class="wl-c-k">До знижки −${PCT}%</div><div class="wl-c-v">ще ${money(c.missing)}</div></div>
    <div class="wl-bar"><i style="width:${pc}%"></i></div></div>${note}`;
}

/* ---------- рядок у вікні оформлення ---------- */
function decorateCheckout(cart) {
  const tot = document.querySelector("#checkoutM .tot");
  if (!tot) return;
  let row = document.getElementById("wlCoRow");
  const c = calc(cart);
  if (!c.apply) { if (row) row.remove(); return; }
  if (!row) { row = document.createElement("div"); row.id = "wlCoRow"; row.className = "wl-co"; tot.parentNode.insertBefore(row, tot); }
  row.innerHTML = `<div><span>Сума товарів</span><span>${money(c.subtotal)}</span></div>
    <div class="g"><span>Знижка ${CODE} −${PCT}%</span><b>−${money(c.discount)}</b></div>`;
}

const emit = () => window.dispatchEvent(new CustomEvent("welcome:change", { detail: { status: S.status } }));
function setStatus(s) { if (S.status !== s) { S.status = s; emit(); } syncUI(); }

window.Welcome = {
  MIN, PCT, CODE, calc, cartHtml, decorateCheckout,
  get status() { return S.status; },
  markUsed() { if (S.uid) ls.set("welcome_used_" + S.uid, String(Date.now())); setStatus("used"); },
  openRegister
};

/* ---------- стилі ---------- */
const css = `
:root{--wl-g:linear-gradient(120deg,#8a6717 0%,#d9b556 30%,#f6e4a2 50%,#c59a3a 72%,#8a6717 100%)}

/* ===== велике вікно: скретч-картка ===== */
.wl-ov{position:fixed;inset:0;z-index:120;display:grid;place-items:center;padding:16px;background:rgba(20,20,20,.55);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);opacity:0;pointer-events:none;transition:opacity .4s;overflow:auto}
.wl-ov.on{opacity:1;pointer-events:auto}
.wl-card{position:relative;width:min(100%,400px);overflow:hidden;border-radius:32px;background:var(--card-bg,#fff);color:var(--text,#141414);text-align:center;border:1px solid var(--line,#e9e9e9);box-shadow:0 40px 90px -30px rgba(0,0,0,.5);padding:26px 18px 14px;transform:translateY(30px) scale(.96);opacity:0;transition:transform .8s cubic-bezier(.16,1,.3,1),opacity .5s}
.wl-ov.on .wl-card{transform:none;opacity:1}
.wl-x{position:absolute;top:12px;right:12px;z-index:6;width:38px;height:38px;border-radius:50%;background:var(--soft,#f5f5f5);color:var(--text,#141414);font-size:22px;line-height:1;border:0;cursor:pointer;transition:background .2s}
.wl-x:hover{background:var(--line,#e9e9e9)}
.wl-eyebrow{font-family:'Jost',sans-serif;font-weight:500;font-size:11px;letter-spacing:3.2px;text-transform:uppercase;color:var(--text-muted,#85817a)}
.wl-h{margin:8px 0 16px;font-family:'Oswald',sans-serif;font-weight:500;font-size:28px;line-height:1.1;text-transform:uppercase;letter-spacing:.5px}

.wl-sc{position:relative;height:330px;border-radius:26px;overflow:hidden;user-select:none;-webkit-user-select:none;border:1px solid var(--line,#e9e9e9);background:radial-gradient(120% 80% at 50% 0%,rgba(236,212,138,.38),transparent 70%),var(--soft,#f5f5f5);box-shadow:0 22px 40px -24px rgba(0,0,0,.5)}
.wl-rv{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:10px 12px}
.wl-rv-k{font-family:'Jost',sans-serif;font-weight:500;font-size:11px;letter-spacing:3.4px;text-transform:uppercase;color:var(--gold-d,#8a6717)}
.wl-big{position:relative;margin:0;font-family:'Oswald',sans-serif;font-weight:700;font-size:88px;line-height:1.02;letter-spacing:-2px;color:transparent;-webkit-text-stroke:1.5px #b58a2e}
.wl-big::after{content:attr(data-t);position:absolute;inset:0;background:var(--wl-g);background-size:220% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-stroke:0;clip-path:inset(0 100% 0 0)}
.wl-sc.done .wl-big{animation:wlPop .8s cubic-bezier(.2,1.3,.3,1)}
.wl-sc.done .wl-big::after{animation:wlFill 1.3s cubic-bezier(.6,0,.2,1) forwards .1s}
@keyframes wlPop{from{transform:scale(.7);opacity:0}}
@keyframes wlFill{to{clip-path:inset(0 0 0 0)}}
.wl-rv-s{margin:2px 0 12px;font-family:'Jost',sans-serif;font-size:14px;color:var(--text-muted,#85817a)}
.wl-bots{display:flex;justify-content:center;align-items:flex-end;width:100%;height:84px;margin-top:4px}
.wl-b{position:relative;flex:none;width:58px;height:68px;margin:0 -5px;transform:rotate(-12deg);transform-origin:50% 90%}
.wl-b:nth-child(2){z-index:2;width:66px;height:78px;transform:rotate(5deg)}
.wl-b:nth-child(3){transform:rotate(12deg)}
.wl-b img{display:block;width:100%;height:100%;object-fit:contain;mix-blend-mode:multiply;filter:drop-shadow(0 4px 5px rgba(0,0,0,.18))}
[data-theme="dark"] .wl-b img{mix-blend-mode:normal}
.wl-b.sk i{display:block;width:100%;height:100%;border-radius:14px;background:linear-gradient(100deg,var(--soft,#eee) 30%,var(--line,#f8f8f8) 50%,var(--soft,#eee) 70%) 0 0/300% 100%;animation:wlSk 1.4s linear infinite}
@keyframes wlSk{from{background-position:100% 0}to{background-position:-100% 0}}
.wl-cv{position:absolute;inset:0;z-index:2;width:100%;height:100%;touch-action:none;cursor:crosshair;transition:opacity .7s ease;outline:0}
.wl-sc.done .wl-cv{opacity:0;pointer-events:none}
.wl-hint{position:absolute;left:0;right:0;top:54%;z-index:3;display:flex;justify-content:center;pointer-events:none;transition:opacity .4s}
.wl-hint.off{opacity:0}
.wl-hint svg{width:46px;height:46px;fill:#fff;stroke:#141414;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round;filter:drop-shadow(0 6px 8px rgba(0,0,0,.35));animation:wlHand 2.4s ease-in-out infinite}
@keyframes wlHand{0%,100%{transform:translate(-60px,6px) rotate(-8deg)}50%{transform:translate(60px,-12px) rotate(6deg)}}

.wl-foot{padding:14px 4px 0}
.wl-tip{font-family:'Jost',sans-serif;font-size:13px;color:var(--text-muted,#85817a);min-height:20px}
.wl-go{display:none;width:100%;height:56px;border:0;border-radius:999px;cursor:pointer;font-family:'Oswald',sans-serif;font-weight:500;font-size:16px;letter-spacing:1.5px;text-transform:uppercase;color:var(--bg,#fff);background:var(--ink,#141414);transition:background .25s,color .25s,transform .2s}
.wl-foot.done .wl-go{display:block;animation:wlUp .6s cubic-bezier(.2,1.2,.3,1) both .3s}
.wl-foot.done .wl-tip{display:none}
@keyframes wlUp{from{opacity:0;transform:translateY(14px)}}
.wl-go:hover{background:var(--wl-g);color:#141414}
.wl-go:active{transform:scale(.98)}
.wl-go span{display:inline-flex;align-items:center;gap:10px}
.wl-go svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.wl-later{margin-top:6px;background:none;border:0;cursor:pointer;font-family:'Jost',sans-serif;font-size:13px;color:var(--text-muted,#85817a);padding:8px 14px}
.wl-later:hover{color:var(--text,#141414)}

/* ===== плаваюча кнопка ===== */
.wl-pill{position:fixed;left:14px;bottom:calc(18px + env(safe-area-inset-bottom,0px));z-index:55;display:none;align-items:center;cursor:pointer;border-radius:999px;background:var(--card-bg,#fff);border:1px solid var(--line,#e9e9e9);box-shadow:0 14px 36px -16px rgba(0,0,0,.4);color:var(--text,#141414)}
.wl-pill.on{display:flex;animation:wlIn .8s cubic-bezier(.2,1.2,.3,1) both}
@keyframes wlIn{from{transform:translateY(30px) scale(.85);opacity:0}}
.wl-pill .seal{position:relative;flex:none;width:52px;height:52px;margin:5px;border-radius:50%;display:grid;place-items:center;background:var(--wl-g);color:#141414;font-family:'Oswald',sans-serif;font-weight:700;font-size:17px;letter-spacing:-.3px}
.wl-pill .seal::after{content:"";position:absolute;inset:-4px;border-radius:50%;border:1.5px solid #d9b556;opacity:0;animation:wlRipple 2.8s ease-out infinite}
@keyframes wlRipple{0%{transform:scale(.85);opacity:.9}100%{transform:scale(1.3);opacity:0}}
.wl-cap{padding:4px 40px 4px 8px;line-height:1.15;text-align:left}
.wl-cap small{display:block;font-family:'Jost',sans-serif;font-size:10px;letter-spacing:2.2px;text-transform:uppercase;color:var(--text-muted,#85817a)}
.wl-cap b{font-family:'Oswald',sans-serif;font-weight:500;font-size:15px;letter-spacing:.4px}
.wl-p-x{position:absolute;right:10px;top:50%;margin-top:-13px;width:26px;height:26px;border:0;border-radius:50%;background:none;color:var(--text-muted,#85817a);font-size:17px;line-height:1;cursor:pointer}
.wl-p-x:hover{color:var(--text,#141414)}

/* ===== кошик ===== */
.wl-cart{position:relative;display:flex;align-items:center;gap:12px;margin:0 0 12px;padding:14px 14px 15px 16px;border-radius:18px;background:var(--soft,#f5f5f5);border:1px solid var(--line,#e9e9e9);color:var(--text,#141414);overflow:hidden}
.wl-cart--hot{border-color:var(--gold,#b58a2e)}
.wl-ic{flex:none;width:28px;height:28px;fill:none;stroke:var(--gold,#b58a2e);stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
.wl-ic--ok{stroke:#1f7a3d}
.wl-tick{stroke-dasharray:20;stroke-dashoffset:20;animation:wlDraw .7s ease forwards .2s}
@keyframes wlDraw{to{stroke-dashoffset:0}}
.wl-c-m{flex:1;min-width:0;line-height:1.15}
.wl-c-k{font-family:'Jost',sans-serif;font-size:11px;letter-spacing:1.8px;text-transform:uppercase;color:var(--text-muted,#85817a)}
.wl-c-v{margin-top:3px;font-family:'Oswald',sans-serif;font-weight:600;font-size:22px;color:var(--text,#141414)}
.wl-cart--ok .wl-c-v{color:#1f7a3d}
.wl-c-b{flex:none;border:0;border-radius:999px;padding:11px 20px;cursor:pointer;background:var(--ink,#141414);color:var(--bg,#fff);font-family:'Oswald',sans-serif;font-weight:500;font-size:13px;letter-spacing:1px;text-transform:uppercase;transition:background .25s,color .25s}
.wl-c-b:hover{background:var(--wl-g);color:#141414}
.wl-bar{position:absolute;left:0;right:0;bottom:0;height:3px;background:var(--line,#e9e9e9)}
.wl-bar i{display:block;height:100%;background:var(--wl-g);transition:width .6s}
.wl-note{margin:-4px 2px 12px;font-family:'Jost',sans-serif;font-size:12px;color:var(--text-muted,#85817a)}
.wl-co{margin-top:14px;font-family:'Jost',sans-serif;font-size:15px}
.wl-co div{display:flex;justify-content:space-between;padding:3px 0}
.wl-co .g{color:#1f7a3d;font-weight:600}

/* ===== плашка у вході ===== */
.wl-perk{display:flex;align-items:center;justify-content:center;gap:10px;margin:0 0 16px;padding:11px 14px;border-radius:999px;background:var(--soft,#f5f5f5);border:1px solid var(--line,#e9e9e9);font-family:'Jost',sans-serif;font-size:14px;color:var(--text,#141414)}
.wl-perk b{font-family:'Oswald',sans-serif;font-weight:600;font-size:17px;color:var(--gold-d,#8a6717)}
.wl-perk .wl-ic{width:22px;height:22px}

/* ===== тост + конфеті ===== */
.wl-ok{position:fixed;left:50%;top:calc(16px + env(safe-area-inset-top,0px));z-index:130;display:flex;align-items:center;gap:10px;transform:translate(-50%,-300%);opacity:0;visibility:hidden;transition:transform .6s cubic-bezier(.16,1,.3,1),opacity .3s,visibility .6s;padding:12px 22px 12px 16px;border-radius:999px;background:var(--ink,#141414);color:var(--bg,#fff);font-family:'Jost',sans-serif;font-size:15px;white-space:nowrap;box-shadow:0 18px 40px -12px rgba(0,0,0,.5)}
.wl-ok.on{transform:translate(-50%,0);opacity:1;visibility:visible}
.wl-ok .wl-ic{width:24px;height:24px;stroke:#7bd89a}
.wl-conf{position:fixed;top:-16px;z-index:131;pointer-events:none;animation:wlFall linear forwards}
@keyframes wlFall{to{transform:translateY(108vh) rotate(720deg);opacity:.85}}

@media(max-width:900px){
  .wl-pill{left:12px;bottom:calc(22px + env(safe-area-inset-bottom,0px))}
  .wl-pill .seal{width:44px;height:44px;margin:4px;font-size:15px}
  .wl-cap,.wl-p-x{display:none}
}
@media(max-width:480px){.wl-h{font-size:24px}.wl-big{font-size:78px}.wl-card{padding:24px 14px 12px}}
@media(max-height:720px){.wl-sc{height:296px}.wl-big{font-size:70px}.wl-h{margin-bottom:12px}}
@media(prefers-reduced-motion:reduce){.wl-pill .seal::after,.wl-hint svg{animation:none}.wl-sc.done .wl-big{animation:none}.wl-sc.done .wl-big::after{animation:none;clip-path:inset(0 0 0 0)}}
`;
const st = document.createElement("style"); st.id = "welcome-css"; st.textContent = css; document.head.appendChild(st);

/* ---------- розмітка ---------- */
const ARROW = '<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
const HAND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 14a8 8 0 0 1-8 8"/><path d="M18 11v-1a2 2 0 0 0-2-2a2 2 0 0 0-2 2"/><path d="M14 10V9a2 2 0 0 0-2-2a2 2 0 0 0-2 2v1"/><path d="M10 9.5V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v10"/><path d="M18 11a2 2 0 1 1 4 0v3a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/></svg>';
const SK3 = '<div class="wl-b sk"><i></i></div>'.repeat(3);
const ov = document.createElement("div");
ov.className = "wl-ov"; ov.id = "wlOv"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true");
ov.innerHTML = `<div class="wl-card">
  <button class="wl-x" type="button" aria-label="Закрити" data-wl-close>&times;</button>
  <div class="wl-eyebrow">Для нових клієнтів</div>
  <div class="wl-h">Подарунок на першу покупку</div>
  <div class="wl-sc" id="wlSc">
    <div class="wl-rv">
      <div class="wl-rv-k">Твій подарунок</div>
      <div class="wl-big" data-t="−${PCT}%">−${PCT}%</div>
      <div class="wl-rv-s">при замовленні від ${MIN.toLocaleString("ru-RU")} грн</div>
      <div class="wl-bots" id="wlBots">${SK3}</div>
    </div>
    <canvas class="wl-cv" id="wlCv" tabindex="0" role="img" aria-label="Срібне покриття. Зітріть його, щоб побачити знижку. Enter — відкрити одразу"></canvas>
    <div class="wl-hint" id="wlHint">${HAND}</div>
  </div>
  <div class="wl-foot" id="wlFoot">
    <div class="wl-tip">Проведи пальцем по картці, щоб стерти покриття</div>
    <button class="wl-go" type="button" id="wlGo"><span>Забрати знижку ${ARROW}</span></button>
    <button class="wl-later" type="button" data-wl-close>Не зараз</button>
  </div></div>`;
const pill = document.createElement("div");
pill.className = "wl-pill"; pill.id = "wlPill";
pill.innerHTML = `<div class="seal" id="wlPillOpen">−${PCT}%</div><div class="wl-cap" id="wlPillCap"><small>Подарунок</small><b>на першу покупку</b></div><button type="button" class="wl-p-x" id="wlPillX" aria-label="Закрити">&times;</button>`;
const okBox = document.createElement("div"); okBox.className = "wl-ok"; okBox.id = "wlOk";
const mount = () => { document.body.append(ov, pill, okBox); };
if (document.body) mount(); else document.addEventListener("DOMContentLoaded", mount);

const sc = ov.querySelector("#wlSc"), cv = ov.querySelector("#wlCv"), hint = ov.querySelector("#wlHint"),
  foot = ov.querySelector("#wlFoot"), bots = ov.querySelector("#wlBots");

/* ---------- 3 перші бестселери (той самий isBest, що й на головній) ---------- */
const bestUrl = p => (Array.isArray(p.gallery) && p.gallery.find(u => String(u || "").trim())) || p.image || "";
async function fetchBest() {
  try { const hp = window.__hp; if (hp && hp.pre && hp.pre.isBest) { const r = await hp.pre.isBest; if (r && r.length) return r; } } catch (e) {}
  try {
    const r = await fetch("https://firestore.googleapis.com/v1/projects/aromaterapia-826b9/databases/(default)/documents:runQuery?key=AIzaSyD4avjwc-MnXeQAmBgNdF2t-bb8t4l9EI0", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ structuredQuery: { from: [{ collectionId: "products" }], where: { fieldFilter: { field: { fieldPath: "isBest" }, op: "EQUAL", value: { booleanValue: true } } }, limit: 24 } })
    });
    if (r.ok) {
      const rows = (await r.json()).filter(x => x.document).map(x => {
        const f = x.document.fields || {}, sv = k => (f[k] && f[k].stringValue) || "";
        return { id: x.document.name.split("/").pop(), name: sv("name"), brand: sv("brand"), image: sv("image"),
          gallery: ((f.gallery && f.gallery.arrayValue && f.gallery.arrayValue.values) || []).map(v => v.stringValue || "") };
      });
      if (rows.length) return rows;
    }
  } catch (e) {}
  try { const c = JSON.parse(ls.get("hp_v1") || "{}").isBest; if (Array.isArray(c)) return c; } catch (e) {}
  return [];
}
const K_BOTS = "wl_bots_v1";
function showBots(items) {
  bots.innerHTML = items.map(p => `<div class="wl-b"><img src="${esc(bestUrl(p))}" alt="${esc(p.name)}" decoding="async" loading="eager" fetchpriority="high"></div>`).join("");
}
(async function loadBots() {
  /* 1) повторный визит: показываем 3 флакона из кэша мгновенно, пока идёт запрос */
  let shown = "";
  try {
    const c = JSON.parse(ls.get(K_BOTS) || "[]");
    if (Array.isArray(c) && c.length) { showBots(c); shown = c.map(bestUrl).join("|"); }
  } catch (e) {}
  /* 2) свежие данные */
  let items = [];
  try { items = (await fetchBest()).filter(p => bestUrl(p)).slice(0, 3); } catch (e) {}
  if (!items.length) { if (!shown) bots.style.display = "none"; return; }
  const slim = items.map(p => ({ id: p.id, name: p.name, brand: p.brand, image: p.image, gallery: [bestUrl(p)] }));
  ls.set(K_BOTS, JSON.stringify(slim));
  if (items.map(bestUrl).join("|") === shown) return;      /* то же самое — не перерисовываем */
  /* прогреваем картинки заранее и вставляем, когда они уже загружены */
  await Promise.all(items.map(p => new Promise(r => { const im = new Image(); im.onload = im.onerror = r; im.decoding = "async"; im.src = bestUrl(p); setTimeout(r, 2500); })));
  showBots(items);
})();

/* ---------- скретч: срібне покриття на canvas ---------- */
let ctx = null, cssW = 0, cssH = 0;
function paintCoat() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  cssW = sc.offsetWidth; cssH = sc.offsetHeight;
  cv.width = Math.round(cssW * dpr); cv.height = Math.round(cssH * dpr);
  ctx = cv.getContext("2d", { willReadFrequently: false });
  const x = ctx; x.setTransform(dpr, 0, 0, dpr, 0, 0); x.globalCompositeOperation = "source-over";
  const w = cssW, h = cssH;
  /* металева основа */
  let g = x.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, "#b9c0cd"); g.addColorStop(.22, "#eceff4"); g.addColorStop(.42, "#aab1c0"); g.addColorStop(.62, "#f1f3f7"); g.addColorStop(.82, "#b3bac8"); g.addColorStop(1, "#e3e6ed");
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  /* діагональні відблиски */
  g = x.createLinearGradient(0, h, w, 0);
  g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(.3, "rgba(255,255,255,.55)"); g.addColorStop(.4, "rgba(255,255,255,0)");
  g.addColorStop(.62, "rgba(255,255,255,.45)"); g.addColorStop(.72, "rgba(120,130,150,.18)"); g.addColorStop(.8, "rgba(255,255,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  /* дрібне зерно */
  for (let i = 0, n = Math.round(w * h / 18); i < n; i++) {
    x.fillStyle = Math.random() < .5 ? "rgba(255,255,255,.6)" : "rgba(80,92,115,.24)";
    x.fillRect(Math.random() * w, Math.random() * h, 1.3, 1.3);
  }
  /* внутрішня рамка */
  x.strokeStyle = "rgba(255,255,255,.75)"; x.lineWidth = 1;
  x.beginPath(); (x.roundRect ? x.roundRect(9, 9, w - 18, h - 18, 18) : x.rect(9, 9, w - 18, h - 18)); x.stroke();
  /* тиснений напис */
  const emboss = (t, y, size, ls) => {
    x.font = `700 ${size}px Oswald, sans-serif`; x.textAlign = "center"; x.textBaseline = "middle";
    try { x.letterSpacing = ls + "px"; } catch (e) {}
    const cx = w / 2 + ls / 2;
    x.fillStyle = "rgba(70,80,100,.4)"; x.fillText(t, cx + 1.6, y + 1.6);
    x.fillStyle = "rgba(255,255,255,.95)"; x.fillText(t, cx - 1.2, y - 1.2);
    x.fillStyle = "rgba(150,158,175,.95)"; x.fillText(t, cx, y);
  };
  emboss("СТИРАЙ ТУТ", h * .46, Math.min(40, w / 8.6), 5);
  emboss("ТВІЙ ПОДАРУНОК", h * .86, 14, 5);
  S.painted = true;
}
function cleared() {
  const probe = cleared.p || (cleared.p = document.createElement("canvas"));
  probe.width = 40; probe.height = 34;
  const pc = probe.getContext("2d", { willReadFrequently: true });
  pc.drawImage(cv, 0, 0, 40, 34);
  const d = pc.getImageData(0, 0, 40, 34).data; let n = 0;
  for (let i = 3; i < d.length; i += 4) if (d[i] < 110) n++;
  return n / (40 * 34);
}
function reveal() {
  if (S.revealed) return;
  S.revealed = true;
  sc.classList.add("done"); foot.classList.add("done"); hint.classList.add("off");
  try { navigator.vibrate && navigator.vibrate(30); } catch (e) {}
  confetti();
}
(function bindScratch() {
  let down = false, lx = 0, ly = 0, last = 0;
  const pt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * (cssW / r.width), (e.clientY - r.top) * (cssH / r.height)]; };
  const R = 24;
  const dot = (x, y) => { ctx.globalCompositeOperation = "destination-out"; ctx.beginPath(); ctx.arc(x, y, R, 0, 6.2832); ctx.fill(); };
  cv.addEventListener("pointerdown", e => {
    if (S.revealed || !ctx) return;
    down = true; cv.setPointerCapture && cv.setPointerCapture(e.pointerId);
    hint.classList.add("off");
    [lx, ly] = pt(e); dot(lx, ly); e.preventDefault();
  });
  cv.addEventListener("pointermove", e => {
    if (!down || S.revealed || !ctx) return;
    const [x, y] = pt(e);
    ctx.globalCompositeOperation = "destination-out"; ctx.lineWidth = R * 2; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(x, y); ctx.stroke();
    lx = x; ly = y;
    const now = performance.now();
    if (now - last > 110) { last = now; if (cleared() > .42) reveal(); }
  });
  const up = () => { if (!down) return; down = false; if (!S.revealed && ctx && cleared() > .42) reveal(); };
  cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up); cv.addEventListener("pointerleave", up);
  cv.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); reveal(); } });
})();

/* ---------- показ/сховати ---------- */
function otherOpen() { return document.querySelectorAll(".layer.on,.modal.on,.search-layer.on").length > 0; }
function openPopup() {
  if (!S.ready || S.status !== "guest") return;
  ov.classList.add("on"); ls.set(K_SEEN, "1");
  document.body.style.overflow = "hidden";
  if (S.revealed) { sc.classList.add("done"); foot.classList.add("done"); hint.classList.add("off"); }
  else if (!S.painted) {
    const go = () => requestAnimationFrame(paintCoat);
    (document.fonts && document.fonts.load ? document.fonts.load("700 38px Oswald", "СТИРАЙ") : Promise.resolve()).then(go, go);
  }
}
function closePopup() {
  ov.classList.remove("on");
  if (!otherOpen()) document.body.style.overflow = "";
  syncUI();
}
function syncUI() {
  const show = S.ready && S.status === "guest" && !ls.get(K_DISMISS) && !ov.classList.contains("on");
  pill.classList.toggle("on", show);
}

/* ---------- відкрити реєстрацію на сторінці ---------- */
function openRegister() {
  closePopup();
  const prof = document.getElementById("profBtn");
  if (!prof) { location.href = "index.html"; return; }
  prof.click();
  let n = 0;
  const t = setInterval(() => {
    const m = document.getElementById("profM");
    if (m && m.classList.contains("on")) {
      clearInterval(t);
      const up = document.querySelector('#profM .tabs button[data-tab="up"]'); if (up) up.click();
    } else if (++n > 60) clearInterval(t);
  }, 100);
}

ov.addEventListener("click", e => { if (e.target === ov || e.target.closest("[data-wl-close]")) closePopup(); });
document.addEventListener("keydown", e => { if (e.key === "Escape" && ov.classList.contains("on")) closePopup(); });
ov.querySelector("#wlGo").addEventListener("click", openRegister);
pill.querySelector("#wlPillOpen").addEventListener("click", openPopup);
pill.querySelector("#wlPillCap").addEventListener("click", openPopup);
pill.querySelector("#wlPillX").addEventListener("click", () => { ls.set(K_DISMISS, "1"); syncUI(); });

document.addEventListener("click", e => {
  if (e.target.closest("[data-welcome-cart]")) { const o = document.getElementById("order"); if (o) o.click(); else openRegister(); }
});

/* ---------- плашка в модалці входу ---------- */
function perk() {
  const box = document.querySelector("#profM .box"), h = document.getElementById("authT");
  if (!box || !h) return;
  let el = document.getElementById("wlPerk");
  if (S.status !== "guest") { if (el) el.remove(); return; }
  if (!el) { el = document.createElement("div"); el.id = "wlPerk"; el.className = "wl-perk"; el.innerHTML = `${I_TICKET}<span><b>−${PCT}%</b> на першу покупку</span>`; h.after(el); }
}
window.addEventListener("welcome:change", perk);

/* ---------- конфеті + святкування ---------- */
function confetti() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const colors = ["#d9b556", "#f6e4a2", "#b58a2e", "#fff3c4", "#8a6717"];
  for (let i = 0; i < 54; i++) {
    const p = document.createElement("i"); p.className = "wl-conf";
    const w = 5 + Math.random() * 7, bar = i % 3 === 0;
    p.style.cssText = `left:${Math.random() * 100}vw;width:${bar ? 3 : w}px;height:${bar ? w * 2 : w}px;background:${colors[i % colors.length]};transform:rotate(${i % 2 ? 45 : 0}deg);animation-duration:${1.7 + Math.random() * 1.7}s;animation-delay:${Math.random() * .5}s`;
    document.body.appendChild(p); setTimeout(() => p.remove(), 4400);
  }
}
function celebrate() {
  okBox.innerHTML = `${I_CHECK}<span>Знижка −${PCT}% активована</span>`;
  okBox.classList.add("on"); setTimeout(() => okBox.classList.remove("on"), 5200);
  confetti();
}

/* ---------- чи це щойно створений акаунт (а не звичайний вхід) ---------- */
function isNewAccount(u) {
  try {
    const m = u.metadata || {};
    const c = new Date(m.creationTime).getTime(), l = new Date(m.lastSignInTime).getTime();
    return !!c && !!l && Math.abs(l - c) < 20000;
  } catch (e) { return false; }
}

/* ---------- Firebase: хто зараз на сайті ---------- */
(async function () {
  try {
    const A = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js");
    let n = 0; while (!A.getApps().length && n++ < 60) await new Promise(r => setTimeout(r, 100));
    if (!A.getApps().length) return;
    const { getAuth, onAuthStateChanged } = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js");
    const { getFirestore, doc, getDoc } = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js");
    const app = A.getApp(), auth = getAuth(app), db = getFirestore(app);
    onAuthStateChanged(auth, async u => {
      const wasGuest = S.status === "guest", first = S.initial; S.initial = false; S.ready = true;
      if (!u) { S.uid = null; setStatus("guest"); perk(); return; }
      S.uid = u.uid;
      const usedAt = +ls.get("welcome_used_" + u.uid) || 0;
      if (usedAt && Date.now() - usedAt < 600000) { setStatus("used"); perk(); return; }
      ls.del("welcome_used_" + u.uid);
      setStatus("ok"); perk();
      if (!first && wasGuest) {
        celebrate();
        /* нова реєстрація → notify.js через 5 с покаже «підписуйся на ТГК» */
        if (isNewAccount(u)) window.dispatchEvent(new CustomEvent("user:registered", { detail: { uid: u.uid } }));
      }
      try {
        const s = await getDoc(doc(db, "users", u.uid)), d = s.exists() ? s.data() : {};
        if (d.welcomeUsed === true) { ls.set("welcome_used_" + u.uid, String(Date.now())); setStatus("used"); }
      } catch (e) { /* читання недоступне — вирішить сервер */ }
    });
  } catch (e) { console.warn("welcome:", e); }
})();

/* ---------- автопоказ великого вікна: один раз, гостю ---------- */
setTimeout(() => { if (!S.ready) { S.ready = true; syncUI(); } }, 6000);
syncUI();
setTimeout(() => {
  if (S.ready && S.status === "guest" && !ls.get(K_SEEN) && !ls.get(K_DISMISS) && !otherOpen()) openPopup();
}, 3500);