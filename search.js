/* ===== ЕДИНЫЙ ПОИСК AROMATERAPIA (стиль Apple: панель на всю ширину, одинаковая на всех страницах) ===== */
(async function(){
const { initializeApp, getApps, getApp } = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js");
const { getFirestore, collection, getDocs, getDoc, doc } = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js");

const CFG = {
  apiKey: "AIzaSyD4avjwc-MnXeQAmBgNdF2t-bb8t4l9EI0",
  authDomain: "aromaterapia-826b9.firebaseapp.com",
  projectId: "aromaterapia-826b9",
  storageBucket: "aromaterapia-826b9.firebasestorage.app",
  messagingSenderId: "788868737116",
  appId: "1:788868737116:web:877eea1fefe35058081e99"
};
const sApp = getApps().some(a => a.name === "search") ? getApp("search") : initializeApp(CFG, "search");
const sdb = getFirestore(sApp);

/* ---------- стили ---------- */
const CSS = `
.search-btn{display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:transparent;color:var(--text);transition:background .2s,color .2s}
.search-btn:hover{background:var(--soft);color:var(--gold-d)}
.search-btn svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}

.as-layer{--as-bg:rgba(255,255,255,.9);--as-fill:rgba(118,118,128,.13);--as-acc:#8a6717;
  position:fixed;inset:0;z-index:100;pointer-events:none}
[data-theme="dark"] .as-layer{--as-bg:rgba(20,20,21,.9);--as-fill:rgba(255,255,255,.09);--as-acc:#e8c76a}
.as-layer::before{content:"";position:absolute;inset:0;background:rgba(8,8,8,.5);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);opacity:0;transition:opacity .45s}
.as-layer.on{pointer-events:auto}
.as-layer.on::before{opacity:1}

.as-panel{position:absolute;left:0;right:0;top:0;max-height:100dvh;overflow-y:auto;overscroll-behavior:contain;padding-top:env(safe-area-inset-top,0px);
  background:var(--as-bg);-webkit-backdrop-filter:blur(40px) saturate(180%);backdrop-filter:blur(40px) saturate(180%);
  box-shadow:0 40px 80px -40px rgba(0,0,0,.6);
  transform:translateY(-102%);transition:transform .6s cubic-bezier(.32,.72,0,1)}
.as-layer.on .as-panel{transform:none}
.as-in{max-width:1000px;margin:0 auto;padding:20px 28px 48px}

.as-bar{display:flex;align-items:center;gap:16px;height:64px}
.as-ic{flex:none;width:26px;height:26px;fill:none;stroke:var(--text-muted);stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.as-input{flex:1;min-width:0;height:64px;padding:0;border:0;border-radius:0;background:transparent;font-family:'Jost',sans-serif;font-weight:300;font-size:32px;line-height:1;letter-spacing:0;color:var(--text);outline:none;caret-color:var(--gold);-webkit-appearance:none;appearance:none}
.as-input::placeholder{color:var(--text-muted);opacity:.6}
.as-x{flex:none;display:grid;place-items:center;width:40px;height:40px;border-radius:50%;background:var(--as-fill);color:var(--text);cursor:pointer;transition:transform .35s cubic-bezier(.2,.8,.2,1),background .2s}
.as-x:hover{transform:rotate(90deg)}
.as-x svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round}
.as-x span{display:none}
.as-rule{display:block;height:2px;margin-top:6px;background:var(--gg);transform:scaleX(0);transform-origin:left;transition:transform .9s cubic-bezier(.2,.8,.2,1) .15s}
.as-layer.on .as-rule{transform:scaleX(1)}

.as-sec{margin-top:34px;animation:asIn .55s cubic-bezier(.2,.8,.2,1) both}
.as-sec:nth-child(2){animation-delay:.06s}
.as-lbl{margin-bottom:12px;font-family:'Jost',sans-serif;font-weight:500;font-size:13px;color:var(--text-muted)}
.as-links{list-style:none;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 48px}
.as-link{display:flex;align-items:center;gap:14px;padding:11px 0;font-family:'Jost',sans-serif;font-weight:400;font-size:20px;line-height:1.2;color:var(--text);text-decoration:none;outline:none;transition:color .2s}
.as-link svg{flex:none;width:16px;height:16px;fill:none;stroke:var(--text-muted);stroke-width:2;stroke-linecap:round;stroke-linejoin:round;transition:transform .35s cubic-bezier(.2,.8,.2,1),stroke .2s}
.as-link:hover,.as-link:focus-visible{color:var(--as-acc)}
.as-link:hover svg,.as-link:focus-visible svg{transform:translateX(5px);stroke:var(--as-acc)}
.as-tags{display:flex;flex-wrap:wrap;gap:10px}
.as-tag{padding:9px 18px;border-radius:999px;background:var(--as-fill);font-family:'Jost',sans-serif;font-weight:400;font-size:16px;color:var(--text);cursor:pointer;outline:none;transition:background .25s,color .25s,transform .3s cubic-bezier(.2,.8,.2,1)}
.as-tag:hover,.as-tag:focus-visible{background:var(--gg);color:#141414;transform:translateY(-2px)}

.as-count{margin-bottom:16px;font-family:'Jost',sans-serif;font-weight:500;font-size:13px;color:var(--text-muted)}
.as-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:26px 18px}
.as-card{cursor:pointer;outline:none;-webkit-tap-highlight-color:transparent;animation:asIn .5s cubic-bezier(.2,.8,.2,1) both;animation-delay:calc(var(--i,0)*45ms)}
.as-pic{position:relative;aspect-ratio:4/5;border-radius:22px;overflow:hidden;display:grid;place-items:center;background:radial-gradient(120% 90% at 50% 40%,#fff 0%,#f5f5f5 60%,#ececec 100%);outline:1.5px solid transparent;outline-offset:-1.5px;transition:outline-color .25s}
[data-theme="dark"] .as-pic{background:radial-gradient(120% 90% at 50% 40%,#2b2b2b 0%,#202020 60%,#181818 100%)}
.as-pic img{width:100%;height:100%;object-fit:contain;padding:9%;transition:transform .7s cubic-bezier(.2,.8,.2,1)}
.as-card:hover .as-pic img,.as-card:focus-visible .as-pic img{transform:scale(1.07)}
.as-card:focus-visible .as-pic{outline-color:var(--gold)}
.as-brand{margin-top:12px;font-family:'Jost',sans-serif;font-weight:500;font-size:11px;letter-spacing:1.8px;text-transform:uppercase;color:var(--text-muted)}
.as-name{margin-top:3px;font-family:'Jost',sans-serif;font-weight:500;font-size:17px;line-height:1.2;color:var(--text);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.as-price{margin-top:5px;font-family:'Jost',sans-serif;font-weight:500;font-size:15px;color:var(--as-acc)}
.as-price s{margin-right:6px;font-size:12px;font-weight:400;color:var(--text-muted)}
.as-deal-btn{display:flex;align-items:center;gap:14px;width:100%;padding:14px 18px;border:1px solid rgba(229,57,53,.35);border-radius:20px;background:rgba(229,57,53,.08);color:var(--text);text-align:left;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:background .25s,transform .3s cubic-bezier(.2,.8,.2,1),border-color .25s}
.as-deal-btn:hover,.as-deal-btn:focus-visible{background:rgba(229,57,53,.15);border-color:#e53935;transform:translateY(-2px);outline:none}
.as-deal-pc{flex:none;display:grid;place-items:center;width:42px;height:42px;border-radius:50%;background:#e53935;color:#fff;font-family:'Jost',sans-serif;font-weight:600;font-size:20px}
.as-deal-tx{flex:1;display:flex;flex-direction:column;gap:2px;font-family:'Jost',sans-serif}
.as-deal-tx b{font-size:19px;font-weight:600;color:#e53935}
.as-deal-tx i{font-style:normal;font-size:13px;color:var(--text-muted)}
.as-deal-btn svg{flex:none;width:18px;height:18px;fill:none;stroke:#e53935;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.as-deals-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:16px}
.as-deals-head .as-count{margin:0;color:#e53935}
.as-back{padding:7px 14px;border:0;border-radius:99px;background:var(--as-fill);color:var(--text);font-family:'Jost',sans-serif;font-size:14px;cursor:pointer}
.as-sale{position:absolute;top:10px;right:10px;z-index:3;padding:4px 10px;border-radius:999px;background:#e53935;color:#fff;font-family:'Jost',sans-serif;font-weight:600;font-size:12px;letter-spacing:.3px;line-height:1.2;box-shadow:0 4px 12px -4px rgba(229,57,53,.7)}
.as-ml{margin-left:6px;font-size:11px;font-weight:400;color:var(--text-muted)}
.as-price b{font-weight:600;color:#e53935}
.as-note{padding:18px 0 4px;font-family:'Jost',sans-serif;font-size:17px;color:var(--text-muted)}
.as-note b{color:var(--text);font-weight:500}
@keyframes asIn{from{opacity:0;transform:translateY(14px)}}

@media(max-width:700px){
  .as-panel{min-height:100dvh}
  .as-in{padding:10px 16px 40px}
  .as-bar{height:54px;gap:12px}
  .as-ic{width:22px;height:22px}
  .as-input{height:54px;font-size:22px}
  .as-x{width:auto;height:44px;border-radius:0;background:none;padding:0 2px;color:var(--as-acc)}
  .as-x:hover{transform:none}
  .as-x svg{display:none}
  .as-x span{display:inline;font-family:'Jost',sans-serif;font-weight:500;font-size:16px}
  .as-sec{margin-top:26px}
  .as-links{grid-template-columns:1fr}
  .as-link{font-size:19px;padding:12px 0}
  .as-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:22px 12px}
  .as-pic{border-radius:18px}
}
@media(prefers-reduced-motion:reduce){.as-panel{transition:opacity .2s;transform:none;opacity:0}.as-layer.on .as-panel{opacity:1}.as-sec,.as-card{animation:none}.as-rule{transition:none}.as-x:hover{transform:none}}
`;
document.getElementById("search-css")?.remove();
if (!document.getElementById("search-css-v2")) {
  const st = document.createElement("style");
  st.id = "search-css-v2";
  st.textContent = CSS;
  document.head.appendChild(st);
}

/* ---------- кнопка в шапке (если её нет в HTML) ---------- */
const SEARCH_ICO = '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>';
if (!document.getElementById("searchBtn")) {
  const burger = document.getElementById("burger");
  const side = document.querySelector("header .side");
  const b = document.createElement("button");
  b.className = "search-btn"; b.id = "searchBtn"; b.setAttribute("aria-label", "Пошук");
  b.innerHTML = SEARCH_ICO;
  if (burger) burger.after(b); else if (side) side.prepend(b);
}

/* ---------- панель (старую разметку на любой странице заменяем единой) ---------- */
document.getElementById("searchL")?.remove();
{
  const d = document.createElement("div");
  d.className = "as-layer"; d.id = "searchL"; d.setAttribute("aria-hidden", "true");
  d.innerHTML = '<div class="as-panel" role="dialog" aria-modal="true" aria-label="Пошук"><div class="as-in">' +
    '<div class="as-bar">' + SEARCH_ICO.replace('<svg ', '<svg class="as-ic" ') +
    '<input class="as-input" id="searchInput" type="text" placeholder="Пошук аромату" autocomplete="off" spellcheck="false">' +
    '<button class="as-x" id="searchClose" type="button" aria-label="Закрити"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg><span>Скасувати</span></button></div>' +
    '<i class="as-rule"></i><div id="searchResults"></div></div></div>';
  document.body.appendChild(d);
}

/* ---------- УМНЫЙ ПОИСК: любой порядок слов, опечатки, кирилица/латиница ---------- */
const TR = {а:"a",б:"b",в:"v",г:"g",ґ:"g",д:"d",е:"e",ё:"e",є:"e",ж:"zh",з:"z",и:"i",і:"i",ї:"i",й:"i",к:"k",л:"l",м:"m",н:"n",о:"o",п:"p",р:"r",с:"s",т:"t",у:"u",ф:"f",х:"h",ц:"c",ч:"ch",ш:"sh",щ:"sh",ы:"i",э:"e",ю:"u",я:"a",ь:"",ъ:"","'":"","’":""};
/* нормализация: нижний регистр, без диакритики, кирилица -> латиница, упрощение похожих букв */
function norm(s){
  s = String(s ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  s = s.replace(/[а-яёіїєґьъ'’]/g, ch => TR[ch] ?? ch);
  s = s.replace(/ph/g,"f").replace(/y/g,"i").replace(/w/g,"v").replace(/q/g,"k").replace(/x/g,"ks");
  s = s.replace(/(.)\1+/g,"$1");               // двойные буквы -> одна (Chanel/Shanel, Hugo/Hugoo)
  return s;
}
const toks = s => norm(s).split(/[^a-z0-9]+/).filter(Boolean);

function lev(a, b, max){
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({length: b.length + 1}, (_, i) => i);
  for (let i = 1; i <= a.length; i++){
    const cur = [i]; let rowMin = i;
    for (let j = 1; j <= b.length; j++){
      cur[j] = Math.min(prev[j] + 1, cur[j-1] + 1, prev[j-1] + (a[i-1] === b[j-1] ? 0 : 1));
      if (cur[j] < rowMin) rowMin = cur[j];
    }
    if (rowMin > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

/* индекс товара: токены по полям с весами */
const FIELDS = [["name",3],["brand",3],["label",1.5],["about",0.6]];
function buildIndex(p){
  const f = FIELDS.map(([k, w]) => ({w, t: toks(p[k])}));
  const head = norm((p.brand||"") + " " + (p.name||"")).replace(/[^a-z0-9]/g,"");  // "diorsauvage"
  const head2 = norm((p.name||"") + " " + (p.brand||"")).replace(/[^a-z0-9]/g,"");
  return {f, head, head2};
}

/* насколько слово запроса совпадает со словом товара (0 = нет) */
function tokScore(q, t){
  if (q === t) return 10;
  if (t.startsWith(q)) return q.length >= 2 ? 8 : 0;
  if (q.length >= 3 && t.includes(q)) return 5;
  if (q.length >= 3 && q.includes(t) && t.length >= 3) return 3;       // запрос склеен: "diorsauvage"
  if (q.length >= 4){
    const max = q.length >= 8 ? 2 : 1;
    if (lev(q, t, max) <= max) return 6 - lev(q, t, max);             // опечатка
    if (t.length > q.length && lev(q, t.slice(0, q.length), 1) <= 1) return 3;  // опечатка в неоконченном слове
  }
  return 0;
}

/* итоговая оценка товара под запрос; 0 = не подходит */
function scoreProduct(idx, qTokens, qJoined, strict){
  let total = 0, matched = 0;
  for (const q of qTokens){
    let best = 0;
    for (const {w, t} of idx.f){
      for (const x of t){
        const s = tokScore(q, x) * w;
        if (s > best) best = s;
      }
    }
    if (!best && q.length >= 3 && (idx.head.includes(q) || idx.head2.includes(q))) best = 4;
    if (best){ matched++; total += best; }
  }
  if (strict ? matched < qTokens.length : matched < Math.ceil(qTokens.length / 2)) return 0;
  if (qJoined.length >= 3 && (idx.head.includes(qJoined) || idx.head2.includes(qJoined))) total += 15;  // бонус за точную фразу
  if (matched === qTokens.length) total += 5;
  return total * (matched / qTokens.length);
}

function smartSearch(all, rawQuery){
  const qTokens = toks(rawQuery);
  if (!qTokens.length) return [];
  const qJoined = qTokens.join("");
  const run = strict => all
    .map(p => ({p, s: scoreProduct(p._idx || (p._idx = buildIndex(p)), qTokens, qJoined, strict)}))
    .filter(x => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .map(x => x.p);
  let res = run(true);                 // сначала: совпали ВСЕ слова
  if (!res.length) res = run(false);   // иначе: максимально похожие (хотя бы половина слов)
  return res;
}

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const layer = document.getElementById("searchL");
const input = document.getElementById("searchInput");
const results = document.getElementById("searchResults");
const btn = document.getElementById("searchBtn");
const closeBtn = document.getElementById("searchClose");

const LINKS = [["Каталог","catalog.html"],["Новинки","new.html"],["Бестселери","best.html"],["Персональний підбір","personal.html"],["Зустрічі","meet.html"],["Сертифікати","certificate.html"],["Про нас","about.html"],["Оплата і доставка","pay.html"]];
const ARROW = '<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

if (layer && input && results && btn) {
  input.setAttribute("enterkeyhint","search"); input.setAttribute("autocapitalize","off"); input.setAttribute("autocorrect","off");
  input.addEventListener("keydown", e => { if (e.key === "Enter") input.blur(); });
  let timer = null, cache = null;

  async function loadAll() {
    if (cache) return cache;
    const [snapCat, snapProd] = await Promise.all([
      getDocs(collection(sdb, "catalog")).catch(() => ({docs: []})),
      getDocs(collection(sdb, "products")).catch(() => ({docs: []}))
    ]);
    const seen = new Set();
    cache = [...snapCat.docs, ...snapProd.docs]
      .map(d => ({id: d.id, ...d.data()}))
      .filter(p => { if (seen.has(p.id)) return false; seen.add(p.id); return true; });
    return cache;
  }

  /* популярні бренди — рахуємо з реального каталогу */
  function topBrands(n = 8){
    if (!cache) return [];
    const m = new Map();
    for (const p of cache){ const b = String(p.brand||"").trim(); if (b) m.set(b, (m.get(b)||0)+1); }
    return [...m.entries()].sort((a,b)=>b[1]-a[1]).slice(0,n).map(x=>x[0]);
  }
  const tagsHtml = () => { const t = topBrands(); return t.length ? `<div class="as-sec"><div class="as-lbl">Популярні бренди</div><div class="as-tags">${t.map(b=>`<button type="button" class="as-tag" data-q="${esc(b)}">${esc(b)}</button>`).join("")}</div></div>` : ""; };

  /* порожній стан: швидкі посилання (+ бренди) */
  function renderIdle(){
    results.innerHTML = `<div class="as-sec"><button type="button" class="as-deal-btn" data-deals><span class="as-deal-pc">%</span><span class="as-deal-tx"><b>Акції дня</b><i>Усі товари зі знижкою</i></span>${ARROW}</button></div><div class="as-sec"><div class="as-lbl">Швидкі посилання</div><ul class="as-links">${LINKS.map(([t,h])=>`<li><a class="as-link" href="${h}">${ARROW}${esc(t)}</a></li>`).join("")}</ul></div>` + tagsHtml();
  }

  function openSearch(){
    layer.classList.add("on"); layer.setAttribute("aria-hidden","false");
    document.body.style.overflow = "hidden";
    if (!input.value.trim()) renderIdle();
    input.focus({preventScroll:true});             /* синхронно, щоб на iPhone одразу з’явилась клавіатура */
    loadAll().then(() => { if (layer.classList.contains("on") && !input.value.trim()) renderIdle(); }).catch(() => {});
  }
  function closeSearch() {
    layer.classList.remove("on"); layer.setAttribute("aria-hidden","true");
    if (!document.querySelectorAll(".layer.on,.modal.on").length) document.body.style.overflow = "";
    input.blur(); input.value = "";
    setTimeout(() => { if (!layer.classList.contains("on")) results.innerHTML = ""; }, 600);
  }
  btn.addEventListener("click", openSearch);
  closeBtn.addEventListener("click", closeSearch);
  layer.addEventListener("click", e => { if (e.target === layer) closeSearch(); });

  document.addEventListener("keydown", e => {
    if (!layer.classList.contains("on")) return;
    if (e.key === "Escape") { closeSearch(); return; }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp" && e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const items = [...results.querySelectorAll(".as-card,.as-link")];
    if (!items.length) return;
    const i = items.indexOf(document.activeElement), down = e.key === "ArrowDown" || e.key === "ArrowRight";
    if (e.key === "ArrowLeft" && document.activeElement === input) return;
    e.preventDefault();
    if (i < 0) { if (down) items[0].focus(); return; }
    if (!down && i === 0) { input.focus(); return; }
    items[Math.max(0, Math.min(items.length - 1, i + (down ? 1 : -1)))].focus();
  });

  input.addEventListener("input", () => {
    clearTimeout(timer);
    const q = input.value.trim().toLowerCase();
    if (!q) { renderIdle(); return; }
    timer = setTimeout(() => runSearch(q), 220);
  });

  /* карточка товара в поиске (общая для поиска и «Акції дня») */
  function productCardHtml(p, i) {
        const all = (p.sizes || []).filter(x => x && !isNaN(+x.price));
        /* показываем размер с максимальной скидкой; если скидок нет — первый размер */
        let sz = all.length ? all[0] : null, d = 0;
        for (const x of all) { const dx = +x.discount || 0; if (dx > d) { d = dx; sz = x; } }
        const cosmP = p.isCosmetics ? (Math.round(+p.price) || 0) : 0;   /* косметика: одна цена без объёмов */
        const cosmD = p.isCosmetics ? Math.min(99, Math.max(0, +p.discount || 0)) : 0;
        if (cosmD > 0) d = cosmD;
        const finalPrice = sz ? (d > 0 ? Math.round(sz.price * (1 - d/100)) : sz.price) : "";
        const nSale = all.filter(x => (+x.discount || 0) > 0).length;
        const mlTxt = sz ? (sz.isFull || sz.ml === "full" || isNaN(+sz.ml) ? "флакон" + (+sz.ml > 0 ? " " + esc(sz.ml) + " мл" : "") : esc(sz.ml) + " мл") : "";
        const badge = d > 0 ? `<div class="as-sale">${nSale > 1 ? "до " : ""}-${d}%</div>` : "";
        return `<div class="as-card" tabindex="0" role="button" style="--i:${Math.min(i,10)}" data-search-open="${esc(p.id)}">
          <div class="as-pic">${badge}${p.image ? `<img src="${esc(p.image)}" alt="" loading="lazy" decoding="async">` : ""}</div>
          <div class="as-brand">${esc(p.brand)}</div>
          <div class="as-name">${esc(p.name)}</div>
          ${cosmP > 0 ? `<div class="as-price">${cosmD > 0 ? `<s>${cosmP} грн</s><b>${Math.round(cosmP * (1 - cosmD/100))} грн</b>` : `${cosmP} грн`}</div>` : sz ? `<div class="as-price">${d > 0 ? `<s>${esc(sz.price)} грн</s><b>${finalPrice} грн</b><span class="as-ml">${mlTxt}</span>` : `${finalPrice} грн`}</div>` : ""}
        </div>`;
  }

  /* товары со скидкой: у кого скидка больше — выше */
  const maxDisc = p => p.isCosmetics ? Math.min(99, Math.max(0, +p.discount || 0)) : Math.max(0, ...(p.sizes || []).filter(x => x && !isNaN(+x.price)).map(x => +x.discount || 0));
  async function renderDeals() {
    results.innerHTML = '<div class="as-sec"><div class="as-note">Завантажуємо акції…</div></div>';
    try {
      const all = await loadAll();
      if (input.value.trim()) return;                      // пользователь уже что-то набрал
      const deals = all.filter(p => maxDisc(p) > 0).sort((a, b) => maxDisc(b) - maxDisc(a));
      results.innerHTML = `<div class="as-sec"><div class="as-deals-head"><button type="button" class="as-back" data-back>← Назад</button><div class="as-count">Акції дня: ${deals.length}</div></div>` +
        (deals.length ? `<div class="as-grid">` + deals.map(productCardHtml).join("") + `</div>` : `<div class="as-note">Зараз акційних товарів немає. Загляньте пізніше!</div>`) + `</div>`;
      results.scrollTop = 0;
    } catch (e) {
      console.warn("Deals error:", e);
      results.innerHTML = '<div class="as-sec"><div class="as-note">Не вдалося завантажити акції. Спробуйте ще раз.</div></div>';
    }
  }

  async function runSearch(q) {
    try {
      const all = await loadAll();
      if (input.value.trim().toLowerCase() !== q) return;
      const found = smartSearch(all, q).slice(0, 30);

      if (!found.length) {
        results.innerHTML = `<div class="as-sec"><div class="as-note">Нічого не знайдено за запитом <b>«${esc(input.value.trim())}»</b>. Спробуйте назву бренду або аромату.</div></div>` + tagsHtml();
        return;
      }

      results.innerHTML = `<div class="as-sec"><div class="as-count">Знайдено: ${found.length}</div><div class="as-grid">` + found.map(productCardHtml).join("") + `</div></div>`;
    } catch (e) {
      console.warn("Search error:", e);
      results.innerHTML = '<div class="as-sec"><div class="as-note">Помилка пошуку. Спробуйте ще раз.</div></div>';
    }
  }

  results.addEventListener("keydown", e => {
    if (e.key === "Enter" && e.target.classList && e.target.classList.contains("as-card")) { e.preventDefault(); e.target.click(); }
  });

  /* клик по товару: на главной открываем карточку сразу, на остальных страницах переходим на главную с ?product=ID */
  results.addEventListener("click", async e => {
    if (e.target.closest("[data-deals]")) { renderDeals(); return; }
    if (e.target.closest("[data-back]")) { renderIdle(); return; }
    const tag = e.target.closest("[data-q]");
    if (tag) { input.value = tag.dataset.q; input.dispatchEvent(new Event("input")); input.focus({preventScroll:true}); return; }
    if (e.target.closest("a.as-link")) { closeSearch(); return; }
    const card = e.target.closest("[data-search-open]");
    if (!card) return;
    const id = card.dataset.searchOpen;
    const S = window.__shop;
    if (S && S.openProduct && S.PR) {
      closeSearch();
      if (!S.PR[id]) {
        try {
          const s = await S.getDoc(S.doc(S.db, "products", id));
          if (s.exists()) S.PR[id] = S.norm({id, ...s.data()});
        } catch (err) { console.warn(err); }
      }
      if (S.PR[id]) { S.openProduct(id); return; }
    }
    location.href = "index.html?product=" + encodeURIComponent(id);
  });
}
})();