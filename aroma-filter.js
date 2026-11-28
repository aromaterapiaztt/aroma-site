/*!
 * AromaFilter v1.0 — Aromaterapia ZT
 * Самодостатній фільтр каталогу: розмітка + стилі + логіка + розумний пошук.
 * ПК: липка панель-картка. Телефон: iOS bottom sheet (свайп вниз, кнопка «Показати N товарів»).
 *
 * Підключення:
 *   <div id="aromaFilter"></div>          — замість <aside class="filters"> і #filterOverlay
 *   <div id="aromaFilterBtn"></div>       — замість кнопки #mFilterBtn (необов'язково)
 *   <script src="/aroma-filter.js"></script>
 *   const AF = AromaFilter.init({ onChange(list){ ... } });
 *   AF.setProducts(allProducts);
 */
(function (global) {
  'use strict';
  if (global.AromaFilter) return;

  /* ====================================================================
   *  1. ТЕКСТИ
   * ==================================================================== */
  const TEXT = {
    filters: 'Фільтри', reset: 'Скинути', close: 'Закрити',
    search: 'Пошук', searchPh: 'Назва, бренд, нота, мл…', clear: 'Очистити',
    category: 'Категорія', all: 'Усе', perfume: 'Парфуми', cosm: 'Косметика',
    sort: 'Сортування', sortDef: 'Рекомендовані', sortAsc: 'Дешевші', sortDesc: 'Дорожчі',
    brand: 'Бренд', brandPh: 'Пошук бренду…',
    notes: 'Ноти', notePh: 'Пошук ноти…',
    volume: "Об'єм", split: 'Розпив', full: 'Флакон',
    price: 'Ціна', from: 'Від', to: 'До', uah: 'грн',
    nothing: 'Нічого не знайдено', show: 'Показати', showAll: 'Показати всі',
    one: 'товар', few: 'товари', many: 'товарів',
    fromW: 'від', toW: 'до'
  };

  const NOTES_LIMIT = 60;

  /* ====================================================================
   *  2. ДВИГУН: розумний пошук + предикати (чиста логіка, без DOM)
   * ==================================================================== */
  const Engine = (function () {
    const isCosm = p => !!(p && (p.isCosmetics === true || p.category === 'cosmetics'));

    /* Нормалізація: регістр, діакритика, апострофи, розділові знаки */
    function fold(s) {
      return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/ґ/g, 'г').replace(/ы/g, 'и').replace(/э/g, 'е').replace(/[ъ’ʼ'`´"«»]/g, '')
        .replace(/[^a-z0-9\u0430-\u044c\u044e\u044f\u0456\u0454]+/g, ' ').trim();
    }
    /* «Скелет» слова: кирилиця → латиниця (шанель = chanel, діор = dior) */
    const CYR = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', є: 'ie', ж: 'zh', з: 'z', и: 'i', і: 'i', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sh', ю: 'iu', я: 'ia' };
    function skel(f) {
      let t = f.replace(/ь(?=[аеєіоуюя])/g, 'i').replace(/[\u0430-\u044c\u044e\u044f\u0456\u0454]/g, c => CYR[c] || '');
      t = t.replace(/sch|tch|sh|ch|ts/g, 's').replace(/dzh|zh|dz|j/g, 'z').replace(/eu/g, 'iu')
        .replace(/kh|ph/g, m => m === 'kh' ? 'h' : 'f').replace(/th/g, 't').replace(/ck|q/g, 'k')
        .replace(/c(?=[eiy])/g, 's').replace(/c/g, 'k').replace(/x/g, 'ks').replace(/w/g, 'v')
        .replace(/y/g, 'i').replace(/(.)\1+/g, '$1');
      return t;
    }
    function lev1(a, b) { /* відстань Левенштейна ≤ 1 */
      if (a === b) return true;
      const la = a.length, lb = b.length; if (Math.abs(la - lb) > 1) return false;
      let i = 0, j = 0, d = 0;
      while (i < la && j < lb) {
        if (a[i] === b[j]) { i++; j++; continue; }
        if (++d > 1) return false;
        if (la > lb) i++; else if (lb > la) j++; else { i++; j++; }
      }
      return d + (la - i) + (lb - j) <= 1;
    }
    const prep = t => { const f = fold(t); return { f, k: skel(f) }; };

    const CONC = {
      edp: 'парфумована вода парфюмерная вода eau de parfum edp',
      edt: 'туалетна вода туалетная вода eau de toilette edt',
      parfum: 'парфуми духи parfum perfume pure parfum',
      extrait: 'екстракт экстракт extrait de parfum',
      oil: 'олія масло масляні духи oil'
    };
    const SKIP = new Set(['image', 'gallery', 'id', 'sizes', 'variants', 'createdAt', 'updatedAt', 'on', 'pricePerMl', 'label_']);
    const CACHE = new WeakMap();

    function index(p) {
      let ix = CACHE.get(p); if (ix) return ix;
      const all = [];
      for (const k in p) {
        if (SKIP.has(k)) continue;
        const v = p[k];
        if (typeof v === 'string') { if (!/^(https?:|data:)/i.test(v)) all.push(v); }
        else if (typeof v === 'number' && k === 'price') all.push(String(v));
        else if (Array.isArray(v)) v.forEach(x => { if (typeof x === 'string' && !/^(https?:|data:)/i.test(x)) all.push(x); });
      }
      const sizeTxt = s => {
        if (!s) return;
        if (+s.ml > 0) all.push(s.ml + ' мл ml ' + s.ml + 'ml');
        if (+s.price > 0) all.push(String(s.price));
        if (s.isFull) all.push('флакон full bottle');
      };
      (p.sizes || []).forEach(sizeTxt);
      const concs = [p.concentration];
      (p.variants || []).forEach(v => { if (!v) return; concs.push(v.concentration); if (v.label) all.push(v.label); (v.sizes || []).forEach(sizeTxt); });
      concs.forEach(c => { if (!c) return; const key = fold(c).replace(/\s+/g, ''); all.push(c + ' ' + (CONC[key] || '')); });
      if ((p.sizes || []).some(s => +s.ml > 0 && +s.ml < 50)) all.push('розпив отливант разлив split');
      if (isCosm(p)) all.push('косметика космет cosmetics cosmetic beauty догляд уход крем');
      else all.push('парфуми парфюм духи аромат perfume fragrance');
      if (p.isNew) all.push('новинка новинки новое новий нове new');
      if (p.isBest) all.push('бестселер бестселлер хіт хит топ best bestseller');
      const nb = [p.name, p.brand, p.label].filter(Boolean).join(' ');
      const words = new Set(); fold(nb).split(' ').forEach(w => { if (w) words.add(w); });
      ix = { all: prep(all.join(' | ')), name: prep(p.name), brand: prep(p.brand), nb: prep(nb), words: [...words] };
      CACHE.set(p, ix); return ix;
    }

    let QC = { q: null };
    function query(q) {
      if (QC.q === q) return QC;
      const f = fold(q), toks = f ? f.split(' ').map(t => ({ f: t, k: skel(t) })) : [];
      return (QC = { q, toks, squash: f.replace(/ /g, ''), squashK: skel(f.replace(/ /g, '')) });
    }
    function squash(ix, Q) {
      const sq = ix.nb.f.replace(/ /g, '');
      if (Q.squash.length >= 3 && sq.includes(Q.squash)) return 3;
      if (Q.squashK.length >= 3 && ix.nb.k.replace(/ /g, '').includes(Q.squashK)) return 2;
      return 0;
    }
    /* Бал збігу (0 = не підходить). Усі слова запиту мають знайтися в будь-якому порядку */
    function scoreOf(ix, Q) {
      if (!Q.toks.length) return 1;
      let score = 0;
      for (const t of Q.toks) {
        let s = 0;
        if (/^\d+$/.test(t.f)) { if ((' ' + ix.all.f + ' ').includes(' ' + t.f + ' ')) s = 1; }
        else if (ix.name.f.includes(t.f)) s = ix.name.f.split(' ').some(w => w.startsWith(t.f)) ? 6 : 4;
        else if (ix.brand.f.includes(t.f)) s = 3;
        else if (ix.all.f.includes(t.f)) s = 1;
        else if (t.k.length >= 3 && (ix.name.k.includes(t.k) || ix.brand.k.includes(t.k))) s = 2.5;
        else if (t.k.length >= 3 && ix.all.k.includes(t.k)) s = 0.8;
        else if (t.f.length >= 5 && ix.words.some(w => lev1(w, t.f))) s = 1.5;
        if (!s) return squash(ix, Q); /* «tomford» без пробілу, «форд том» тощо */
        score += s;
      }
      if (ix.name.f.includes(Q.toks.map(t => t.f).join(' '))) score += 5;
      return score;
    }
    const searchScore = (p, q) => scoreOf(index(p), query(q));
    function brandMatches(name, Q) {
      const ix = prep(name);
      return scoreOf({ name: ix, brand: ix, all: ix, nb: ix, words: ix.f.split(' ') }, Q) > 0;
    }

    function isFullFlacon(sizes) {
      if (!sizes || !sizes.length) return false;
      if (sizes.some(s => s.isFull === true)) return true;
      const nums = sizes.map(s => Number(s.ml)).filter(n => !isNaN(n) && n > 0);
      if (!nums.length) return false;
      return Math.max(...nums) >= 50; /* 50 мл і вище — флакон */
    }
    function volumeOk(p, vol) {
      if (isCosm(p)) return false;
      const sizes = p.sizes || [];
      if (vol === 'split') return sizes.some(sz => { const ml = Number(sz.ml); return (!isNaN(ml) && ml > 0 && ml < 50) || sz.ml === 'split'; });
      if (vol === 'full') return isFullFlacon(sizes);
      const target = Number(vol);
      return sizes.some(sz => Number(sz.ml) === target);
    }
    function priceOk(p, min, max) {
      let lo = Infinity, hi = -Infinity;
      for (const s of (p.sizes || [])) { const v = Number(s.price); if (isFinite(v)) { if (v < lo) lo = v; if (v > hi) hi = v; } }
      if (lo === Infinity) return false;
      if (min != null && hi < min) return false;
      if (max != null && lo > max) return false;
      return true;
    }
    function minPrice(p) {
      let m = Infinity;
      for (const s of (p.sizes || [])) { const v = Number(s.price); if (isFinite(v) && v > 0 && v < m) m = v; }
      return m;
    }
    function parseNotes(products) {
      const set = new Set();
      products.forEach(p => {
        const text = String(p.notes || '').toLowerCase();
        if (!text) return;
        const clean0 = text.replace(/верх:|середина:|база:|група:|топ:|серце:|шлейф:|аромат:|акорд:|нота:/gi, '');
        clean0.split(/[,;\n]+/).forEach(item => {
          const clean = item.replace(/\([^)]*\)/g, '').replace(/"[^"]*"/g, '').replace(/—/g, '')
            .replace(/[()\[\].\-_]/g, '').replace(/\s+/g, ' ').trim();
          if (clean.length >= 3 && clean.length <= 25 && !/навмисно|вирвана|середина|акорд|аромат/i.test(clean)) {
            set.add(clean.charAt(0).toUpperCase() + clean.slice(1));
          }
        });
      });
      return Array.from(set).sort((a, b) => a.localeCompare(b, 'uk'));
    }
    return { isCosm, fold, skel, prep, query, searchScore, brandMatches, isFullFlacon, volumeOk, priceOk, minPrice, parseNotes };
  })();

  const plural = (n, one, few, many) => {
    const a = n % 10, b = n % 100;
    if (a === 1 && b !== 11) return one;
    if (a >= 2 && a <= 4 && (b < 10 || b >= 20)) return few;
    return many;
  };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const cap = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;

  /* ====================================================================
   *  3. СТИЛІ
   * ==================================================================== */
  const CSS = `
.af-scope{
  --af-bg:var(--card-bg,#fff);--af-text:var(--text,#141414);--af-muted:var(--text-muted,#85817a);
  --af-line:var(--line,#e9e9e9);--af-ink:var(--ink,#141414);--af-inkfg:var(--bg,#fff);
  --af-gold:var(--gold,#b58a2e);
  --af-gg:var(--gg,linear-gradient(120deg,#8a6717 0%,#d9b556 28%,#f6e4a2 50%,#c59a3a 72%,#8a6717 100%));
  --af-fill:rgba(118,118,128,.12);--af-fill2:rgba(118,118,128,.2);--af-thumb:#fff;
  --af-ease:cubic-bezier(.32,.72,0,1);
}
[data-theme="dark"] .af-scope{--af-fill:rgba(235,235,245,.1);--af-fill2:rgba(235,235,245,.17);--af-thumb:#5b5b60}
.af-root{display:contents}
.af-scope *,.af-scope *::before,.af-scope *::after{box-sizing:border-box}
:where(.af-scope) button{font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation;-webkit-appearance:none;appearance:none}
:where(.af-scope) input{font-family:inherit}
.af-scope [hidden]{display:none!important}
.af-scope :focus-visible{outline:2px solid var(--af-gold);outline-offset:2px}
.af-scope .af-panel:focus-visible{outline:0}
:where(.af-scope) svg{display:block;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}

/* ---------- Панель (ПК) ---------- */
.af-panel{
  width:320px;flex:none;align-self:flex-start;position:sticky;top:calc(var(--bar,104px) + 20px);
  display:flex;flex-direction:column;
  max-height:calc(100vh - var(--bar,104px) - 40px);max-height:calc(100dvh - var(--bar,104px) - 40px);
  background:var(--af-bg);color:var(--af-text);border:1px solid var(--af-line);border-radius:24px;overflow:hidden;
  box-shadow:0 1px 2px rgba(0,0,0,.03),0 14px 36px rgba(0,0,0,.05);outline:0;
}
.af-head{flex:none;position:relative;padding:22px 22px 12px;transition:box-shadow .25s}
.af-scrolled .af-head{box-shadow:0 1px 0 var(--af-line)}
.af-grab{display:none}
.af-bar{display:grid;grid-template-columns:1fr auto;grid-template-areas:"title reset";align-items:center;gap:12px}
.af-titlebox{grid-area:title;min-width:0}
.af-title{font-family:'Oswald',sans-serif;font-weight:500;font-size:28px;line-height:1.1;text-transform:uppercase;letter-spacing:.3px}
.af-sub{margin-top:4px;font-size:13px;color:var(--af-muted);font-variant-numeric:tabular-nums;min-height:1.2em}
.af-reset{grid-area:reset;height:32px;padding:0 14px;border-radius:999px;background:var(--af-fill);font-size:14px;font-weight:500;transition:opacity .25s,background .2s,transform .2s var(--af-ease)}
.af-reset:active{transform:scale(.95)}
.af-reset:disabled{opacity:.3;pointer-events:none}
.af-close{display:none}

.af-body{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:2px 22px 20px;scrollbar-width:thin;scrollbar-color:var(--af-line) transparent}
.af-body::-webkit-scrollbar{width:6px}
.af-body::-webkit-scrollbar-thumb{background:var(--af-line);border-radius:6px}
.af-sec{padding:14px 0;border-top:1px solid var(--af-line)}
.af-sec.first{border-top:0;padding-top:6px}
.af-label{display:block;margin:0 0 9px;font-size:12px;font-weight:600;letter-spacing:.7px;text-transform:uppercase;color:var(--af-muted)}

/* Активні фільтри */
.af-active{display:flex;flex-wrap:wrap;gap:6px;max-height:72px;overflow-y:auto;margin-top:12px;padding:1px 0;scrollbar-width:none}
.af-active::-webkit-scrollbar{display:none}
.af-tag{display:inline-flex;align-items:center;gap:6px;max-width:100%;flex:none;height:30px;padding:0 9px 0 13px;border-radius:999px;background:var(--af-gg);color:#141414;font-size:13px;font-weight:500;transition:transform .18s var(--af-ease)}
.af-tag.new{animation:af-pop .35s var(--af-ease)}
.af-tag:active{transform:scale(.94)}
.af-tag span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.af-tag svg{flex:none;width:14px;height:14px;stroke-width:2.4}
@keyframes af-pop{from{opacity:0;transform:scale(.8)}to{opacity:1;transform:none}}

/* Пошук */
.af-field{position:relative;display:flex;align-items:center;height:42px;border-radius:12px;background:var(--af-fill);transition:box-shadow .2s}
.af-field.sm{height:38px;margin-bottom:12px}
.af-field:focus-within{box-shadow:0 0 0 2px var(--af-gold)}
.af-field .af-mag{position:absolute;left:12px;width:17px;height:17px;color:var(--af-muted);pointer-events:none}
.af-field input{flex:1;min-width:0;height:100%;border:0;outline:0;background:transparent;color:inherit;padding:0 38px 0 38px;font-size:15px;border-radius:12px;-webkit-appearance:none;appearance:none}
.af-field input::placeholder{color:var(--af-muted)}
.af-field input::-webkit-search-cancel-button,.af-field input::-webkit-search-decoration{display:none;-webkit-appearance:none}
.af-clear{position:absolute;right:9px;width:20px;height:20px;border-radius:50%;background:var(--af-fill2);color:var(--af-muted);display:flex;align-items:center;justify-content:center;opacity:0;pointer-events:none;transform:scale(.7);transition:opacity .2s,transform .25s var(--af-ease)}
.af-clear svg{width:11px;height:11px;stroke-width:3}
.af-field.has .af-clear{opacity:1;pointer-events:auto;transform:none}

/* Segmented control */
.af-seg{position:relative;display:grid;grid-template-columns:repeat(var(--n),1fr);padding:2px;border-radius:11px;background:var(--af-fill)}
.af-thumb{position:absolute;top:2px;bottom:2px;left:2px;width:calc((100% - 4px)/var(--n));border-radius:9px;background:var(--af-thumb);box-shadow:0 3px 8px rgba(0,0,0,.12),0 3px 1px rgba(0,0,0,.04);transform:translateX(calc(var(--i)*100%));transition:transform .4s var(--af-ease)}
.af-seg button{position:relative;z-index:1;min-height:36px;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:4px 2px;border-radius:9px;font-size:13px;font-weight:500;line-height:1.15;white-space:nowrap;transition:opacity .2s}
.af-seg button[aria-checked="true"]{font-weight:600}
.af-seg button small{font-size:10.5px;font-weight:400;opacity:.5;font-variant-numeric:tabular-nums}
.af-seg button:active{opacity:.6}

/* Акордеон (плавне розгортання без max-height) */
.af-acc{border-top:1px solid var(--af-line)}
.af-acc-h{width:100%;display:flex;align-items:center;gap:10px;min-height:52px;text-align:left;font-size:16px;font-weight:600;color:var(--af-text)}
.af-acc-t{flex:none}
.af-acc-v{flex:1;min-width:0;text-align:right;font-size:14px;font-weight:500;color:var(--af-gold);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.af-chev{flex:none;width:18px;height:18px;color:var(--af-muted);transition:transform .4s var(--af-ease)}
.af-acc.open .af-chev{transform:rotate(180deg)}
.af-acc-b{display:grid;grid-template-rows:0fr;transition:grid-template-rows .4s var(--af-ease)}
.af-acc.open .af-acc-b{grid-template-rows:1fr}
.af-acc-in{min-height:0;overflow:hidden;visibility:hidden;transition:visibility 0s linear .4s}
.af-acc.open .af-acc-in{visibility:visible;transition-delay:0s}
.af-pad{padding:2px 2px 16px}

/* Чіпи */
.af-chips{display:flex;flex-wrap:wrap;gap:8px}
.af-scroll{max-height:232px;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;margin:0 -2px;padding:2px;scrollbar-width:thin;scrollbar-color:var(--af-line) transparent}
.af-scroll.fade{-webkit-mask-image:linear-gradient(#000 calc(100% - 28px),transparent);mask-image:linear-gradient(#000 calc(100% - 28px),transparent)}
.af-scroll::-webkit-scrollbar{width:5px}
.af-scroll::-webkit-scrollbar-thumb{background:var(--af-line);border-radius:5px}
.af-chip{display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 14px;border-radius:999px;background:var(--af-fill);font-size:14px;line-height:1;transition:background .2s,color .2s,transform .2s var(--af-ease)}
.af-chip i{font-style:normal;font-size:12px;opacity:.5;font-variant-numeric:tabular-nums}
.af-chip:active{transform:scale(.95)}
.af-chip.on{background:var(--af-ink);color:var(--af-inkfg)}
.af-chip.more{background:transparent;box-shadow:inset 0 0 0 1.5px var(--af-gold);color:var(--af-gold);font-weight:500}
.af-empty{padding:6px 2px;font-size:14px;color:var(--af-muted)}
@media (hover:hover){.af-chip:not(.on):hover{background:var(--af-fill2)}.af-reset:hover{background:var(--af-fill2)}.af-clear:hover{background:var(--af-muted);color:var(--af-bg)}}

/* Ціна */
.af-pr{display:flex;align-items:center;gap:10px}
.af-pin{flex:1;min-width:0;display:flex;align-items:center;gap:6px;height:44px;padding:0 12px;border-radius:12px;background:var(--af-fill);transition:box-shadow .2s}
.af-pin:focus-within{box-shadow:0 0 0 2px var(--af-gold)}
.af-pin span,.af-pin em{flex:none;font-style:normal;font-size:13px;color:var(--af-muted)}
.af-pin input{flex:1;min-width:0;width:100%;border:0;outline:0;background:transparent;color:inherit;font-size:15px;font-weight:600;text-align:right;font-variant-numeric:tabular-nums;-moz-appearance:textfield;appearance:textfield}
.af-pin input::placeholder{color:var(--af-muted);font-weight:400}
.af-pin input::-webkit-outer-spin-button,.af-pin input::-webkit-inner-spin-button{-webkit-appearance:none;margin:0}
.af-dash{flex:none;width:8px;height:2px;border-radius:1px;background:var(--af-muted);opacity:.6}
.af-range{position:relative;height:28px;margin:16px 14px 4px}
.af-track{position:absolute;left:0;right:0;top:50%;height:4px;margin-top:-2px;border-radius:2px;background:var(--af-fill2);overflow:hidden}
.af-fillbar{position:absolute;top:0;bottom:0;left:var(--lo,0%);right:calc(100% - var(--hi,100%));background:var(--af-gg)}
.af-r{position:absolute;left:-14px;width:calc(100% + 28px);top:0;height:28px;margin:0;padding:0;background:transparent;pointer-events:none;-webkit-appearance:none;appearance:none;outline:0}
.af-r::-webkit-slider-runnable-track{-webkit-appearance:none;height:28px;background:transparent;border:0}
.af-r::-moz-range-track{height:28px;background:transparent;border:0}
.af-r::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;pointer-events:auto;width:28px;height:28px;border-radius:50%;border:0;background:#fff;box-shadow:0 0 0 .5px rgba(0,0,0,.1),0 3px 8px rgba(0,0,0,.18),0 3px 1px rgba(0,0,0,.06);cursor:grab;transition:transform .15s var(--af-ease)}
.af-r::-moz-range-thumb{pointer-events:auto;width:28px;height:28px;border-radius:50%;border:0;background:#fff;box-shadow:0 0 0 .5px rgba(0,0,0,.1),0 3px 8px rgba(0,0,0,.18),0 3px 1px rgba(0,0,0,.06);cursor:grab}
.af-r:active::-webkit-slider-thumb{transform:scale(1.08);cursor:grabbing}
.af-r:focus-visible::-webkit-slider-thumb{box-shadow:0 0 0 3px var(--af-gold)}
.af-bounds{display:flex;justify-content:space-between;margin:6px 2px 0;font-size:12px;color:var(--af-muted);font-variant-numeric:tabular-nums}

/* Футер (лише телефон) */
.af-foot{display:none}
.af-overlay{display:none}

/* Кнопка-тригер (лише телефон) */
.af-trigger{display:none}
.af-tbtn{display:inline-flex;align-items:center;gap:8px;height:44px;padding:0 20px;border-radius:999px;background:var(--af-ink);color:var(--af-inkfg);font-size:14px;font-weight:600;letter-spacing:.5px;text-transform:uppercase;transition:transform .2s var(--af-ease),background .25s}
.af-tbtn:active{transform:scale(.95)}
.af-tbtn svg{width:18px;height:18px}
.af-tbtn.has{background:var(--af-gg);color:#141414}
.af-badge{min-width:20px;height:20px;padding:0 6px;border-radius:10px;background:#141414;color:#fff;font-size:12px;font-weight:600;line-height:20px;text-align:center;letter-spacing:0}
.af-tcount{font-size:14px;color:var(--af-muted);font-variant-numeric:tabular-nums}

/* ---------- Телефон: iOS bottom sheet ---------- */
@media (max-width:900px){
  .af-trigger{display:flex;align-items:center;gap:14px;margin:0 0 16px}
  .af-overlay{display:block;position:fixed;inset:0;z-index:99;background:rgba(0,0,0,.42);opacity:0;visibility:hidden;cursor:pointer;touch-action:none;transition:opacity .4s ease,visibility 0s linear .4s}
  .af-open .af-overlay{opacity:1;visibility:visible;transition-delay:0s}
  .af-dragging .af-overlay{transition:none}
  .af-panel{
    position:fixed;left:0;right:0;top:auto;bottom:var(--af-kb,0px);width:auto;z-index:100;
    max-height:92vh;max-height:calc(100dvh - 28px - env(safe-area-inset-top,0px) - var(--af-kb,0px));
    border:0;border-top:1px solid var(--af-line);border-radius:22px 22px 0 0;
    box-shadow:0 -14px 50px rgba(0,0,0,.25);
    transform:translate3d(0,105%,0);visibility:hidden;will-change:transform;
    transition:transform .5s var(--af-ease),visibility 0s linear .5s;
  }
  .af-open .af-panel{transform:translate3d(0,0,0);visibility:visible;transition:transform .5s var(--af-ease),visibility 0s}
  .af-dragging .af-panel{transition:none}
  .af-head{padding:8px 16px 8px;touch-action:none}
  .af-active{flex-wrap:nowrap;overflow-x:auto;overflow-y:hidden;max-height:none;margin-top:8px;touch-action:pan-x;-webkit-overflow-scrolling:touch}
  .af-grab{display:block;width:38px;height:5px;margin:0 auto 8px;border-radius:3px;background:var(--af-fill2)}
  .af-bar{grid-template-columns:1fr auto 1fr;grid-template-areas:"reset title close"}
  .af-title{font-size:19px;text-align:center}
  .af-sub{text-align:center;margin-top:2px}
  .af-reset{justify-self:start;height:36px;padding:0;background:none;color:var(--af-gold);font-size:16px}
  .af-reset:active{transform:none;opacity:.6}
  .af-close{grid-area:close;justify-self:end;display:flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:50%;background:var(--af-fill);color:var(--af-muted)}
  .af-close svg{width:15px;height:15px;stroke-width:2.6}
  .af-body{padding:0 20px 14px}
  .af-field{height:44px}
  .af-field input,.af-pin input{font-size:16px}
  .af-chip{height:38px;font-size:15px;padding:0 16px}
  .af-seg button{min-height:40px;font-size:14px}
  .af-acc-h{min-height:56px}
  .af-scroll{max-height:260px}
  .af-foot{display:block;flex:none;padding:12px 16px calc(12px + env(safe-area-inset-bottom,0px));background:var(--af-bg);border-top:1px solid var(--af-line)}
  .af-apply{width:100%;height:52px;border-radius:999px;background:var(--af-gg);color:#141414;font-size:16px;font-weight:600;letter-spacing:.2px;transition:transform .2s var(--af-ease),opacity .2s}
  .af-apply:active{transform:scale(.98)}
  .af-apply.zero{background:var(--af-fill);color:var(--af-muted)}
}
@media (prefers-reduced-motion:reduce){
  .af-scope *{transition-duration:.01ms!important;animation-duration:.01ms!important}
}
`;

  function injectCSS() {
    if (document.getElementById('af-style')) return;
    const st = document.createElement('style');
    st.id = 'af-style';
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  /* ====================================================================
   *  4. ІКОНКИ
   * ==================================================================== */
  const ICO = {
    mag: '<svg class="af-mag" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    chev: '<svg class="af-chev" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>',
    sliders: '<svg viewBox="0 0 24 24"><path d="M4 6h16M7 12h10M10 18h4"/></svg>'
  };

  /* ====================================================================
   *  5. ІНІЦІАЛІЗАЦІЯ
   * ==================================================================== */
  function init(userOpts) {
    const o = Object.assign({
      mount: '#aromaFilter',
      trigger: '#aromaFilterBtn',
      grid: '#gCatalog',
      products: [],
      brandSource: null,        // функція або масив; за замовчуванням — products
      open: [],                 // які секції відкрити спочатку: 'brand' | 'notes' | 'volume' | 'price'
      scrollToResults: true,    // на телефоні після «Показати N» прокрутити до товарів
      onChange: function () {},
      text: {}
    }, userOpts || {});
    const t = Object.assign({}, TEXT, o.text);
    const fmt = n => n + ' ' + plural(n, t.one, t.few, t.many);

    injectCSS();

    /* ---- точки монтування ---- */
    const resolve = s => (typeof s === 'string' ? document.querySelector(s) : s) || null;
    let mount = resolve(o.mount);
    if (!mount) {
      mount = document.createElement('div');
      const host = document.querySelector('.cat-layout') || document.querySelector('main') || document.body;
      host.insertBefore(mount, host.firstChild);
    }
    let trig = resolve(o.trigger);
    if (!trig) {
      const g = resolve(o.grid);
      if (g && g.parentNode) { trig = document.createElement('div'); g.parentNode.insertBefore(trig, g); }
    }

    /* ---- розмітка ---- */
    mount.className = 'af-root af-scope';
    mount.removeAttribute('style');
    mount.innerHTML = `
<div class="af-overlay" data-af="overlay"></div>
<aside class="af-panel" data-af="panel" tabindex="-1" aria-label="${esc(t.filters)}">
  <div class="af-head" data-af="head">
    <span class="af-grab"></span>
    <div class="af-bar">
      <button type="button" class="af-reset" data-af="reset">${esc(t.reset)}</button>
      <div class="af-titlebox"><div class="af-title">${esc(t.filters)}</div><div class="af-sub" data-af="sub" aria-live="polite"></div></div>
      <button type="button" class="af-close" data-af="close" aria-label="${esc(t.close)}">${ICO.x}</button>
    </div>
    <div class="af-active" data-af="active" hidden></div>
  </div>
  <div class="af-body" data-af="body">

    <section class="af-sec first">
      <label class="af-label" for="af-q">${esc(t.search)}</label>
      <div class="af-field" data-af="qfield">
        ${ICO.mag}
        <input id="af-q" data-af="q" type="search" inputmode="search" enterkeyhint="search" placeholder="${esc(t.searchPh)}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false">
        <button type="button" class="af-clear" data-af="qclear" aria-label="${esc(t.clear)}" tabindex="-1">${ICO.x}</button>
      </div>
    </section>

    <section class="af-sec">
      <span class="af-label">${esc(t.category)}</span>
      <div class="af-seg" data-af="type" role="radiogroup" style="--n:3;--i:0">
        <span class="af-thumb"></span>
        <button type="button" role="radio" data-v="" aria-checked="true">${esc(t.all)}<small></small></button>
        <button type="button" role="radio" data-v="perfume" aria-checked="false">${esc(t.perfume)}<small></small></button>
        <button type="button" role="radio" data-v="cosm" aria-checked="false">${esc(t.cosm)}<small></small></button>
      </div>
    </section>

    <section class="af-sec">
      <span class="af-label">${esc(t.sort)}</span>
      <div class="af-seg" data-af="sort" role="radiogroup" style="--n:3;--i:0">
        <span class="af-thumb"></span>
        <button type="button" role="radio" data-v="" aria-checked="true">${esc(t.sortDef)}</button>
        <button type="button" role="radio" data-v="asc" aria-checked="false">${esc(t.sortAsc)}</button>
        <button type="button" role="radio" data-v="desc" aria-checked="false">${esc(t.sortDesc)}</button>
      </div>
    </section>

    <div class="af-acc" data-sec="brand">
      <button type="button" class="af-acc-h" aria-expanded="false"><span class="af-acc-t">${esc(t.brand)}</span><span class="af-acc-v"></span>${ICO.chev}</button>
      <div class="af-acc-b"><div class="af-acc-in"><div class="af-pad">
        <div class="af-field sm" data-af="bfield">${ICO.mag}<input data-af="bq" type="search" enterkeyhint="search" placeholder="${esc(t.brandPh)}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"><button type="button" class="af-clear" data-af="bclear" aria-label="${esc(t.clear)}" tabindex="-1">${ICO.x}</button></div>
        <div class="af-scroll" data-af="brands"><div class="af-chips" data-af="brandList"></div></div>
      </div></div></div>
    </div>

    <div class="af-acc" data-sec="notes">
      <button type="button" class="af-acc-h" aria-expanded="false"><span class="af-acc-t">${esc(t.notes)}</span><span class="af-acc-v"></span>${ICO.chev}</button>
      <div class="af-acc-b"><div class="af-acc-in"><div class="af-pad">
        <div class="af-field sm" data-af="nfield">${ICO.mag}<input data-af="nq" type="search" enterkeyhint="search" placeholder="${esc(t.notePh)}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"><button type="button" class="af-clear" data-af="nclear" aria-label="${esc(t.clear)}" tabindex="-1">${ICO.x}</button></div>
        <div class="af-scroll" data-af="notes"><div class="af-chips" data-af="noteList"></div></div>
      </div></div></div>
    </div>

    <div class="af-acc" data-sec="volume">
      <button type="button" class="af-acc-h" aria-expanded="false"><span class="af-acc-t">${esc(t.volume)}</span><span class="af-acc-v"></span>${ICO.chev}</button>
      <div class="af-acc-b"><div class="af-acc-in"><div class="af-pad">
        <div class="af-chips" data-af="volList">
          <button type="button" class="af-chip" data-v="split" aria-pressed="false">${esc(t.split)}</button>
          <button type="button" class="af-chip" data-v="full" aria-pressed="false">${esc(t.full)}</button>
        </div>
      </div></div></div>
    </div>

    <div class="af-acc" data-sec="price">
      <button type="button" class="af-acc-h" aria-expanded="false"><span class="af-acc-t">${esc(t.price)}</span><span class="af-acc-v"></span>${ICO.chev}</button>
      <div class="af-acc-b"><div class="af-acc-in"><div class="af-pad">
        <div class="af-pr">
          <label class="af-pin"><span>${esc(t.from)}</span><input data-af="pmin" type="number" inputmode="numeric" min="0" step="10" placeholder="0"><em>${esc(t.uah)}</em></label>
          <i class="af-dash"></i>
          <label class="af-pin"><span>${esc(t.to)}</span><input data-af="pmax" type="number" inputmode="numeric" min="0" step="10" placeholder="0"><em>${esc(t.uah)}</em></label>
        </div>
        <div class="af-range" data-af="range" style="--lo:0%;--hi:100%">
          <div class="af-track"><div class="af-fillbar"></div></div>
          <input class="af-r" data-af="rlo" type="range" min="0" max="100" step="10" value="0" aria-label="${esc(t.from)}">
          <input class="af-r" data-af="rhi" type="range" min="0" max="100" step="10" value="100" aria-label="${esc(t.to)}">
        </div>
        <div class="af-bounds"><span data-af="bmin"></span><span data-af="bmax"></span></div>
      </div></div></div>
    </div>
  </div>
  <div class="af-foot"><button type="button" class="af-apply" data-af="apply"></button></div>
</aside>`;

    if (trig) {
      trig.className = 'af-trigger af-scope';
      trig.innerHTML = `<button type="button" class="af-tbtn" data-af="open" aria-haspopup="dialog" aria-expanded="false">${ICO.sliders}<span>${esc(t.filters)}</span><b class="af-badge" hidden></b></button><span class="af-tcount" data-af="tcount"></span>`;
    }

    const $ = n => mount.querySelector('[data-af="' + n + '"]');
    const $t = n => (trig ? trig.querySelector('[data-af="' + n + '"]') : null);
    const el = {
      root: mount, panel: $('panel'), overlay: $('overlay'), head: $('head'), body: $('body'),
      sub: $('sub'), reset: $('reset'), close: $('close'), apply: $('apply'), active: $('active'),
      q: $('q'), qfield: $('qfield'), qclear: $('qclear'),
      type: $('type'), sort: $('sort'),
      bq: $('bq'), bfield: $('bfield'), bclear: $('bclear'), brandList: $('brandList'),
      nq: $('nq'), nfield: $('nfield'), nclear: $('nclear'), noteList: $('noteList'),
      volList: $('volList'),
      pmin: $('pmin'), pmax: $('pmax'), rlo: $('rlo'), rhi: $('rhi'), range: $('range'), bmin: $('bmin'), bmax: $('bmax'),
      tbtn: $t('open'), tcount: $t('tcount'), badge: trig ? trig.querySelector('.af-badge') : null
    };
    const acc = n => mount.querySelector('.af-acc[data-sec="' + n + '"]');

    /* ---- стан ---- */
    const blank = () => ({ search: '', type: null, brand: null, note: null, volume: null, priceMin: null, priceMax: null, sort: null });
    let state = blank();
    const S = {
      products: [], ready: false, list: [], notes: [], notesAll: false, brandQ: '', noteQ: '',
      tc: { all: 0, perfume: 0, cosm: 0 }, bounds: { min: 0, max: 0 }
    };
    const collator = new Intl.Collator('uk', { numeric: true, sensitivity: 'base' });
    const brandSrc = () => {
      const b = typeof o.brandSource === 'function' ? o.brandSource() : o.brandSource;
      return (b && b.length) ? b : S.products;
    };
    const typeOk = p => !state.type || (state.type === 'cosm' ? Engine.isCosm(p) : !Engine.isCosm(p));

    /* ---- побудова фасетів ---- */
    function buildFacets() {
      const c = S.products.reduce((n, p) => n + (Engine.isCosm(p) ? 1 : 0), 0);
      S.tc = { all: S.products.length, perfume: S.products.length - c, cosm: c };
      S.notes = Engine.parseNotes(S.products);
      let lo = Infinity, hi = 0;
      S.products.forEach(p => (p.sizes || []).forEach(s => { const v = Number(s.price); if (isFinite(v) && v > 0) { if (v < lo) lo = v; if (v > hi) hi = v; } }));
      if (!isFinite(lo)) lo = 0;
      let mn = Math.floor(lo / 10) * 10, mx = Math.ceil(hi / 10) * 10;
      if (mx <= mn) mx = mn + 10;
      S.bounds = { min: mn, max: mx };
      el.rlo.min = el.rhi.min = mn; el.rlo.max = el.rhi.max = mx;
      el.pmin.placeholder = String(mn); el.pmax.placeholder = String(mx);
      el.bmin.textContent = mn + ' ' + t.uah; el.bmax.textContent = mx + ' ' + t.uah;
    }

    /* ---- рендер чіпів ---- */
    const chip = (v, count, on, extra) =>
      `<button type="button" class="af-chip${on ? ' on' : ''}" data-v="${esc(v)}" aria-pressed="${on ? 'true' : 'false'}">${esc(extra || v)}${count != null ? '<i>' + count + '</i>' : ''}</button>`;

    function renderBrands() {
      const cnt = new Map();
      brandSrc().forEach(p => { if (!typeOk(p)) return; const b = (p.brand || '').trim(); if (b) cnt.set(b, (cnt.get(b) || 0) + 1); });
      if (state.brand && !cnt.has(state.brand)) state.brand = null;
      let names = [...cnt.keys()].sort(collator.compare);
      const Q = Engine.query(S.brandQ);
      if (Q.toks.length) names = names.filter(b => b === state.brand || Engine.brandMatches(b, Q));
      el.brandList.innerHTML = names.length
        ? names.map(b => chip(b, cnt.get(b), b === state.brand)).join('')
        : `<div class="af-empty">${esc(t.nothing)}</div>`;
      updateFade(el.brandList.parentNode);
    }
    function renderNotes() {
      const q = S.noteQ.trim().toLowerCase();
      const arr = q ? S.notes.filter(n => n.toLowerCase().includes(q)) : S.notes;
      let part = arr;
      if (!S.notesAll && arr.length > NOTES_LIMIT) {
        part = arr.slice(0, NOTES_LIMIT);
        if (state.note && !part.some(n => n.toLowerCase() === state.note)) {
          const sel = arr.find(n => n.toLowerCase() === state.note);
          if (sel) part.unshift(sel);
        }
      }
      let html = part.map(n => chip(n.toLowerCase(), null, n.toLowerCase() === state.note, n)).join('');
      if (arr.length > part.length) html += `<button type="button" class="af-chip more" data-more="1">${esc(t.showAll)} (${arr.length})</button>`;
      el.noteList.innerHTML = html || `<div class="af-empty">${esc(t.nothing)}</div>`;
      updateFade(el.noteList.parentNode);
    }

    function updateFade(sc) {
      if (!sc) return;
      sc.classList.toggle('fade', sc.scrollHeight > sc.clientHeight + 4 && sc.scrollTop + sc.clientHeight < sc.scrollHeight - 6);
    }
    const fadeAll = () => mount.querySelectorAll('.af-scroll').forEach(updateFade);
    mount.querySelectorAll('.af-scroll').forEach(sc => sc.addEventListener('scroll', () => updateFade(sc), { passive: true }));

    /* ---- видимість секцій ---- */
    function syncSections() {
      const cosm = state.type === 'cosm';
      acc('notes').hidden = cosm || !S.notes.length;
      acc('volume').hidden = cosm || !S.tc.perfume;
      acc('price').hidden = !S.products.length;
    }

    /* ---- сегменти ---- */
    function setSeg(seg, value) {
      const btns = [...seg.querySelectorAll('button')];
      let idx = btns.findIndex(b => b.dataset.v === (value || ''));
      if (idx < 0) idx = 0;
      btns.forEach((b, i) => b.setAttribute('aria-checked', i === idx ? 'true' : 'false'));
      seg.style.setProperty('--i', idx);
    }

    /* ---- ціна: синхронізація UI ---- */
    function syncPrice(skip) {
      const { min, max } = S.bounds, span = Math.max(1, max - min);
      const clamp = v => Math.min(max, Math.max(min, v));
      const lo = clamp(state.priceMin != null ? state.priceMin : min);
      const hi = clamp(state.priceMax != null ? state.priceMax : max);
      el.rlo.value = Math.min(lo, hi); el.rhi.value = Math.max(lo, hi);
      const a = (Math.min(lo, hi) - min) / span * 100, b = (Math.max(lo, hi) - min) / span * 100;
      el.range.style.setProperty('--lo', a + '%'); el.range.style.setProperty('--hi', b + '%');
      /* щоб лівий повзунок можна було витягти, коли обидва біля краю */
      el.rlo.style.zIndex = a > 50 ? 3 : 1; el.rhi.style.zIndex = 2;
      if (skip !== el.pmin) el.pmin.value = state.priceMin != null ? state.priceMin : '';
      if (skip !== el.pmax) el.pmax.value = state.priceMax != null ? state.priceMax : '';
    }
    const priceText = () => {
      const a = state.priceMin, b = state.priceMax;
      if (a == null && b == null) return '';
      if (a != null && b != null) return a + '–' + b + ' ' + t.uah;
      return a != null ? t.fromW + ' ' + a + ' ' + t.uah : t.toW + ' ' + b + ' ' + t.uah;
    };
    const volText = () => state.volume === 'split' ? t.split : state.volume === 'full' ? t.full : '';

    /* ---- активні теги ---- */
    let prevTags = new Set();
    function renderTags() {
      const tags = [];
      if (state.brand) tags.push(['brand', state.brand]);
      if (state.note) tags.push(['note', cap(state.note)]);
      if (state.volume) tags.push(['volume', volText()]);
      if (state.priceMin != null || state.priceMax != null) tags.push(['price', priceText()]);
      el.active.hidden = !tags.length;
      const keys = new Set(tags.map(x => x[0] + ':' + x[1]));
      el.active.innerHTML = tags.map(x => `<button type="button" class="af-tag${prevTags.has(x[0] + ':' + x[1]) ? '' : ' new'}" data-clear="${x[0]}" aria-label="${esc(t.clear)}: ${esc(x[1])}"><span>${esc(x[1])}</span>${ICO.x}</button>`).join('');
      prevTags = keys;
    }

    const activeCount = () => (state.search ? 1 : 0) + (state.type ? 1 : 0) + (state.brand ? 1 : 0) + (state.note ? 1 : 0) + (state.volume ? 1 : 0) + ((state.priceMin != null || state.priceMax != null) ? 1 : 0);

    /* ---- оновлення UI після кожного обчислення ---- */
    function updateUI() {
      const n = S.list.length, ac = activeCount();
      el.sub.textContent = S.ready ? fmt(n) : '';
      el.apply.textContent = !S.ready ? t.show : n ? t.show + ' ' + fmt(n) : t.nothing;
      el.apply.classList.toggle('zero', S.ready && !n);
      if (el.tcount) el.tcount.textContent = S.ready ? fmt(n) : '';
      if (el.badge) { el.badge.hidden = !ac; el.badge.textContent = ac; }
      if (el.tbtn) el.tbtn.classList.toggle('has', ac > 0);
      el.reset.disabled = !(ac || state.sort);
      renderTags();
      const setV = (sec, txt) => { const v = acc(sec).querySelector('.af-acc-v'); if (v) v.textContent = txt || ''; };
      setV('brand', state.brand); setV('notes', cap(state.note || '')); setV('volume', volText()); setV('price', priceText());
      const small = el.type.querySelectorAll('small');
      small[0].textContent = S.tc.all; small[1].textContent = S.tc.perfume; small[2].textContent = S.tc.cosm;
    }

    /* ---- головне обчислення ---- */
    let dirty = false, timer = 0;
    function compute() {
      clearTimeout(timer);
      const scores = new Map();
      const q = state.search, hasNote = !!state.note;
      const out = [];
      for (const p of S.products) {
        if (!typeOk(p)) continue;
        if (q) { const sc = Engine.searchScore(p, q); if (sc <= 0) continue; scores.set(p, sc); }
        if (state.brand && (p.brand || '').trim() !== state.brand) continue;
        if (hasNote && !String(p.notes || '').toLowerCase().includes(state.note)) continue;
        if (state.volume && !Engine.volumeOk(p, state.volume)) continue;
        if ((state.priceMin != null || state.priceMax != null) && !Engine.priceOk(p, state.priceMin, state.priceMax)) continue;
        out.push(p);
      }
      const byName = (a, b) => collator.compare((a.brand || '').trim(), (b.brand || '').trim()) || collator.compare((a.name || '').trim(), (b.name || '').trim());
      if (state.sort) {
        const dir = state.sort === 'asc' ? 1 : -1;
        out.sort((a, b) => {
          const pa = Engine.minPrice(a), pb = Engine.minPrice(b);
          if (pa === pb) return byName(a, b);
          if (pa === Infinity) return 1; if (pb === Infinity) return -1;
          return (pa - pb) * dir;
        });
      } else {
        out.sort((a, b) => {
          if (q) { const d = (scores.get(b) || 0) - (scores.get(a) || 0); if (d) return d; }
          return byName(a, b);
        });
      }
      S.list = out;
      if (isOpen) dirty = true;
      updateUI();
      try { o.onChange(out, Object.assign({}, state)); } catch (e) { console.error('[AromaFilter] onChange:', e); }
    }
    const schedule = ms => { clearTimeout(timer); if (!ms) compute(); else timer = setTimeout(compute, ms); };

    /* ---- синхронізація всього UI зі state ---- */
    function syncAll() {
      el.q.value = state.search; el.qfield.classList.toggle('has', !!state.search);
      el.bq.value = S.brandQ; el.bfield.classList.toggle('has', !!S.brandQ);
      el.nq.value = S.noteQ; el.nfield.classList.toggle('has', !!S.noteQ);
      setSeg(el.type, state.type); setSeg(el.sort, state.sort);
      el.volList.querySelectorAll('.af-chip').forEach(b => { const on = b.dataset.v === state.volume; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
      renderBrands(); renderNotes(); syncSections(); syncPrice();
    }

    /* ====================================================================
     *  Події
     * ==================================================================== */
    /* пошук */
    el.q.addEventListener('input', () => {
      state.search = el.q.value.trim();
      el.qfield.classList.toggle('has', !!el.q.value);
      schedule(140);
    });
    el.q.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); el.q.blur(); } });
    el.qclear.addEventListener('click', () => {
      el.q.value = ''; state.search = ''; el.qfield.classList.remove('has'); el.q.focus(); schedule(0);
    });

    /* сегменти */
    el.type.addEventListener('click', e => {
      const b = e.target.closest('button[data-v]'); if (!b) return;
      state.type = b.dataset.v || null;
      if (state.type === 'cosm') { state.note = null; state.volume = null; el.volList.querySelectorAll('.af-chip').forEach(c => { c.classList.remove('on'); c.setAttribute('aria-pressed', 'false'); }); renderNotes(); }
      setSeg(el.type, state.type); syncSections(); renderBrands(); schedule(0);
    });
    el.sort.addEventListener('click', e => {
      const b = e.target.closest('button[data-v]'); if (!b) return;
      state.sort = b.dataset.v || null; setSeg(el.sort, state.sort); schedule(0);
    });

    /* акордеон */
    mount.addEventListener('click', e => {
      const h = e.target.closest('.af-acc-h'); if (!h) return;
      const a = h.parentNode, open = !a.classList.contains('open');
      a.classList.toggle('open', open); h.setAttribute('aria-expanded', open);
      if (open) setTimeout(() => { ensureVisible(a); fadeAll(); }, 420);
    });
    function ensureVisible(node) {
      const b = el.body.getBoundingClientRect(), r = node.getBoundingClientRect();
      if (r.bottom > b.bottom) el.body.scrollTo({ top: el.body.scrollTop + (r.bottom - b.bottom) + 12, behavior: 'smooth' });
      else if (r.top < b.top) el.body.scrollTo({ top: el.body.scrollTop - (b.top - r.top) - 12, behavior: 'smooth' });
    }

    /* бренди */
    el.brandList.addEventListener('click', e => {
      const b = e.target.closest('.af-chip'); if (!b) return;
      state.brand = state.brand === b.dataset.v ? null : b.dataset.v;
      el.brandList.querySelectorAll('.af-chip').forEach(c => { const on = c.dataset.v === state.brand; c.classList.toggle('on', on); c.setAttribute('aria-pressed', on); });
      schedule(0);
    });
    el.bq.addEventListener('input', () => { S.brandQ = el.bq.value; el.bfield.classList.toggle('has', !!el.bq.value); renderBrands(); });
    el.bq.addEventListener('keydown', e => {
      if (e.key !== 'Enter') return; e.preventDefault();
      const f = el.brandList.querySelector('.af-chip'); if (f && !f.classList.contains('on')) f.click(); el.bq.blur();
    });
    el.bclear.addEventListener('click', () => { el.bq.value = ''; S.brandQ = ''; el.bfield.classList.remove('has'); renderBrands(); el.bq.focus(); });

    /* ноти */
    el.noteList.addEventListener('click', e => {
      const b = e.target.closest('.af-chip'); if (!b) return;
      if (b.dataset.more) { S.notesAll = true; renderNotes(); return; }
      state.note = state.note === b.dataset.v ? null : b.dataset.v;
      el.noteList.querySelectorAll('.af-chip:not(.more)').forEach(c => { const on = c.dataset.v === state.note; c.classList.toggle('on', on); c.setAttribute('aria-pressed', on); });
      schedule(0);
    });
    el.nq.addEventListener('input', () => { S.noteQ = el.nq.value; el.nfield.classList.toggle('has', !!el.nq.value); renderNotes(); });
    el.nq.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); el.nq.blur(); } });
    el.nclear.addEventListener('click', () => { el.nq.value = ''; S.noteQ = ''; el.nfield.classList.remove('has'); renderNotes(); el.nq.focus(); });

    /* об'єм */
    el.volList.addEventListener('click', e => {
      const b = e.target.closest('.af-chip'); if (!b) return;
      state.volume = state.volume === b.dataset.v ? null : b.dataset.v;
      el.volList.querySelectorAll('.af-chip').forEach(c => { const on = c.dataset.v === state.volume; c.classList.toggle('on', on); c.setAttribute('aria-pressed', on); });
      schedule(0);
    });

    /* ціна */
    const onSlide = which => () => {
      const step = +el.rlo.step || 10;
      let lo = +el.rlo.value, hi = +el.rhi.value;
      if (which === 'lo' && lo > hi - step) { lo = hi - step; el.rlo.value = lo; }
      if (which === 'hi' && hi < lo + step) { hi = lo + step; el.rhi.value = hi; }
      state.priceMin = lo <= S.bounds.min ? null : lo;
      state.priceMax = hi >= S.bounds.max ? null : hi;
      syncPrice(); updateUI(); schedule(60);
    };
    el.rlo.addEventListener('input', onSlide('lo'));
    el.rhi.addEventListener('input', onSlide('hi'));
    const onNum = which => () => {
      const v = parseFloat(which.value);
      const val = isFinite(v) && v > 0 ? Math.round(v) : null;
      if (which === el.pmin) state.priceMin = val; else state.priceMax = val;
      syncPrice(which); updateUI(); schedule(350);
    };
    el.pmin.addEventListener('input', onNum(el.pmin));
    el.pmax.addEventListener('input', onNum(el.pmax));
    const fixOrder = () => {
      if (state.priceMin != null && state.priceMax != null && state.priceMin > state.priceMax) { const x = state.priceMin; state.priceMin = state.priceMax; state.priceMax = x; }
      syncPrice(); updateUI(); schedule(0);
    };
    el.pmin.addEventListener('change', fixOrder);
    el.pmax.addEventListener('change', fixOrder);
    [el.pmin, el.pmax].forEach(i => i.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); i.blur(); } }));

    /* активні теги (зняти по одному) */
    el.active.addEventListener('click', e => {
      const b = e.target.closest('[data-clear]'); if (!b) return;
      const k = b.dataset.clear;
      if (k === 'brand') state.brand = null;
      if (k === 'note') state.note = null;
      if (k === 'volume') state.volume = null;
      if (k === 'price') { state.priceMin = null; state.priceMax = null; }
      syncAll(); schedule(0);
    });

    /* скинути */
    function reset() {
      state = blank(); S.brandQ = ''; S.noteQ = ''; S.notesAll = false;
      syncAll(); el.body.scrollTo({ top: 0 }); schedule(0);
    }
    el.reset.addEventListener('click', reset);

    /* скрол-тінь шапки */
    el.body.addEventListener('scroll', () => el.root.classList.toggle('af-scrolled', el.body.scrollTop > 2), { passive: true });

    /* ====================================================================
     *  Шторка (телефон)
     * ==================================================================== */
    const mq = window.matchMedia('(max-width:900px)');
    const isMobile = () => mq.matches;
    let isOpen = false, locked = false, lockY = 0, prevStyle = null;

    function lockScroll() {
      if (locked) return; locked = true;
      lockY = window.pageYOffset || document.documentElement.scrollTop || 0;
      const b = document.body; prevStyle = b.getAttribute('style');
      b.style.position = 'fixed'; b.style.top = -lockY + 'px'; b.style.left = '0'; b.style.right = '0'; b.style.width = '100%'; b.style.overflow = 'hidden';
    }
    function unlockScroll() {
      if (!locked) return; locked = false;
      const b = document.body;
      if (prevStyle) b.setAttribute('style', prevStyle); else b.removeAttribute('style');
      const de = document.documentElement, sb = de.style.scrollBehavior;
      de.style.scrollBehavior = 'auto'; window.scrollTo(0, lockY); de.style.scrollBehavior = sb;
    }

    function open() {
      if (!isMobile() || isOpen) return;
      isOpen = true; dirty = false;
      lockScroll();
      el.panel.setAttribute('role', 'dialog'); el.panel.setAttribute('aria-modal', 'true');
      if (el.tbtn) el.tbtn.setAttribute('aria-expanded', 'true');
      el.root.classList.add('af-open');
      requestAnimationFrame(() => { try { el.panel.focus({ preventScroll: true }); } catch (e) {} });
    }
    function close(opts) {
      if (!isOpen) return;
      isOpen = false;
      el.root.classList.remove('af-open', 'af-dragging');
      el.panel.style.transform = ''; el.overlay.style.opacity = '';
      el.panel.removeAttribute('role'); el.panel.removeAttribute('aria-modal');
      el.panel.style.removeProperty('--af-kb');
      if (el.tbtn) { el.tbtn.setAttribute('aria-expanded', 'false'); try { el.tbtn.focus({ preventScroll: true }); } catch (e) {} }
      if (document.activeElement && document.activeElement.blur && el.panel.contains(document.activeElement)) document.activeElement.blur();
      unlockScroll();
      if (opts && opts.toResults && dirty && o.scrollToResults) {
        const g = resolve(o.grid);
        if (g) {
          const bar = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--bar')) || 80;
          const y = g.getBoundingClientRect().top + (window.pageYOffset || 0) - bar - 90;
          window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
        }
      }
    }
    if (el.tbtn) el.tbtn.addEventListener('click', open);
    el.close.addEventListener('click', () => close());
    el.overlay.addEventListener('click', () => close());
    el.apply.addEventListener('click', () => close({ toResults: true }));
    document.addEventListener('keydown', e => {
      if (!isOpen) return;
      if (e.key === 'Escape') { close(); return; }
      if (e.key === 'Tab') { /* утримуємо фокус усередині шторки */
        const f = [...el.panel.querySelectorAll('button:not([disabled]):not([tabindex="-1"]),input,[tabindex]:not([tabindex="-1"])')].filter(n => n.offsetParent !== null);
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === el.panel)) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    const onMq = () => { if (!isMobile() && isOpen) close(); };
    if (mq.addEventListener) mq.addEventListener('change', onMq); else if (mq.addListener) mq.addListener(onMq);

    /* свайп вниз: за шапку — завжди, за вміст — коли він прокручений до верху */
    (function swipe() {
      let y0 = 0, x0 = 0, lastY = 0, lastT = 0, vel = 0, armed = false, dragging = false, fromHead = false, scroller = null, off = 0;
      const scrollerOf = n => { const s = n.closest && n.closest('.af-scroll'); return s || el.body; };
      el.panel.addEventListener('touchstart', e => {
        if (!isOpen || e.touches.length !== 1) { armed = false; return; }
        const tg = e.target;
        if (tg.closest && tg.closest('input[type="range"]')) { armed = false; return; }
        const t0 = e.touches[0];
        y0 = lastY = t0.clientY; x0 = t0.clientX; lastT = performance.now(); vel = 0; off = 0;
        fromHead = !!(tg.closest && tg.closest('.af-head'));
        scroller = scrollerOf(tg);
        armed = true; dragging = false;
      }, { passive: true });
      el.panel.addEventListener('touchmove', e => {
        if (!armed) return;
        const t0 = e.touches[0], dy = t0.clientY - y0, dx = t0.clientX - x0;
        if (!dragging) {
          if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 8) { armed = false; return; }
          const atTop = fromHead || (scroller.scrollTop <= 0 && (scroller === el.body || el.body.scrollTop <= 0));
          if (dy < -6 || !atTop) { if (dy < -6) armed = false; return; }
          if (dy > 8) { dragging = true; el.root.classList.add('af-dragging'); y0 = t0.clientY - 0; }
          else return;
        }
        if (e.cancelable) e.preventDefault();
        const d = Math.max(0, t0.clientY - y0);
        off = d;
        const now = performance.now(), dt = now - lastT;
        if (dt > 0) vel = (t0.clientY - lastY) / dt;
        lastY = t0.clientY; lastT = now;
        el.panel.style.transform = 'translate3d(0,' + d + 'px,0)';
        el.overlay.style.opacity = String(Math.max(0, 1 - d / Math.max(1, el.panel.offsetHeight)));
      }, { passive: false });
      const end = () => {
        if (!armed && !dragging) return;
        armed = false;
        if (!dragging) return;
        dragging = false;
        el.root.classList.remove('af-dragging');
        const h = el.panel.offsetHeight;
        if (off > h * 0.28 || vel > 0.55) close();
        else { el.panel.style.transform = ''; el.overlay.style.opacity = ''; }
      };
      el.panel.addEventListener('touchend', end);
      el.panel.addEventListener('touchcancel', end);
    })();

    /* клавіатура iOS: піднімаємо шторку над нею і показуємо активне поле */
    if (window.visualViewport) {
      const vv = window.visualViewport;
      const onVV = () => {
        if (!isOpen) return;
        const kb = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
        el.panel.style.setProperty('--af-kb', kb > 80 ? kb + 'px' : '0px');
      };
      vv.addEventListener('resize', onVV); vv.addEventListener('scroll', onVV);
    }
    mount.addEventListener('focusin', e => {
      if (!isMobile() || !/^(INPUT)$/.test(e.target.tagName) || e.target.type === 'range') return;
      setTimeout(() => ensureVisible(e.target.closest('.af-field,.af-pin') || e.target), 320);
    });

    /* ====================================================================
     *  Публічний API
     * ==================================================================== */
    function setProducts(list) {
      S.products = Array.isArray(list) ? list : [];
      S.ready = true;
      buildFacets();
      if (state.priceMin != null && state.priceMin < S.bounds.min) state.priceMin = null;
      if (state.priceMax != null && state.priceMax > S.bounds.max) state.priceMax = null;
      syncAll(); compute();
    }
    function setState(patch) {
      Object.keys(patch || {}).forEach(k => { if (k in state) state[k] = patch[k]; });
      if (state.type === 'cosm') { state.note = null; state.volume = null; }
      syncAll(); compute();
    }

    /* початковий стан */
    (o.open || []).forEach(n => { const a = acc(n); if (a) { a.classList.add('open'); a.querySelector('.af-acc-h').setAttribute('aria-expanded', 'true'); } });
    buildFacets(); syncAll();
    if (o.products && o.products.length) setProducts(o.products); else updateUI();

    return {
      setProducts, setState, reset, open, close,
      refresh: compute,
      getState: () => Object.assign({}, state),
      getList: () => S.list.slice()
    };
  }

  global.AromaFilter = { init: init, version: '1.0.0', _engine: Engine };
  if (typeof module !== 'undefined' && module.exports) module.exports = global.AromaFilter;
})(typeof window !== 'undefined' ? window : globalThis);