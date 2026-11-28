/* =====================================================================
   AROMATERAPIA — МОДАЛКА ОФОРМЛЕННЯ ЗАМОВЛЕННЯ (разметка + ДИЗАЙН + НП)
   ---------------------------------------------------------------------
   Модалка рисуется этим файлом на ВСЕХ страницах, где он подключён.
   Хотите изменить вид, тексты или поля — правьте здесь, один раз.
   Логика оплаты (кнопка #coPay и т.д.) остаётся в скриптах страниц:
   все id (#checkoutM, #coName, #coPhone, #coPassF, #coPass, #coCity,
   #coNp, #coSum, #coErr, #coPay, #coCancel) сохранены.
   Подключать: site-data.js → menu.js → contact.js → footer.js → np.js,
   обычным <script> без defer, перед первым <script type="module">.
   Старый статический блок <div class="modal" id="checkoutM"> в html
   можно удалить, но можно и оставить: этот файл заменит его сам.
   ---------------------------------------------------------------------
   Пошук міста та відділень Нової пошти працює через API Нової пошти.
   Потрібен безкоштовний ключ: бізнес-кабінет НП → Налаштування →
   Безпека → Ключі API. Без ключа поля працюють як звичайні.
   ===================================================================== */

const NP_KEY = "05c21a84a7ea7e42759feebc59805825";
const NP_API = "https://api.novaposhta.ua/v2.0/json/";

/* ╔══════════════ ТЕКСТИ ФОРМИ: ПРАВЬТЕ ЗДЕСЬ ══════════════╗ */
const CHECKOUT_TEXT = {
  title: "Оформлення",
  name: "ПІБ",
  namePh: "Іванов Іван Іванович",
  phone: "Телефон",
  phonePh: "+380 93 000 00 00",
  pass: "Пароль для входу за номером (необовʼязково)",
  passPh: "Мінімум 6 символів",
  city: "Місто",
  cityPh: "Почніть вводити назву міста чи села",
  np: "Відділення Нової пошти",
  npPhOff: "Спочатку оберіть місто",
  npPhOn: "Оберіть відділення або введіть номер",
  total: "До сплати",
  pay: "Перейти до оплати",
  cancel: "Скасувати",
  safeTitle: "Онлайн-оплата — ваші гроші в безпеці",
  safeText: "Платіж проходить через захищений сервіс оплати.",
  ttnTitle: "Після оплати вам прийде ТТН",
  ttnText: "За ним ви зможете відстежити свою посилку."
};
/* ╚═══════════════════════════════════════════════════════╝ */

/* ╔══════════════ ДИЗАЙН: ПРАВЬТЕ ЗДЕСЬ ══════════════╗ */
const CHECKOUT_CSS = `
#checkoutM .fld{position:relative}
.np-list{
  margin-top:6px;
  max-height:220px;
  overflow-y:auto;
  background:var(--card-bg);
  border:1px solid var(--line);
  border-radius:18px;
  box-shadow:0 10px 28px rgba(0,0,0,.12);
  padding:6px;
  -webkit-overflow-scrolling:touch;
}
.np-item{
  display:block;
  width:100%;
  text-align:left;
  padding:10px 14px;
  border-radius:12px;
  font-family:'Jost',sans-serif;
  font-size:14.5px;
  line-height:1.3;
  color:var(--text);
}
.np-item small{
  display:block;
  margin-top:2px;
  font-size:12px;
  color:var(--text-muted);
}
.np-item:hover,
.np-item.on{
  background:var(--soft);
}
.np-msg{
  padding:12px 14px;
  font-family:'Jost',sans-serif;
  font-size:13.5px;
  color:var(--text-muted);
  text-align:center;
}
#checkoutM .fld input:disabled{
  opacity:.55;
  cursor:not-allowed;
}
.np-note{
  display:flex;
  flex-direction:column;
  gap:10px;
  margin:4px 0 14px;
  padding:14px 16px;
  border-radius:20px;
  background:var(--soft);
  border:1px solid var(--line);
}
.np-n{
  display:flex;
  align-items:flex-start;
  gap:12px;
}
.np-n i{
  flex:none;
  width:34px;
  height:34px;
  border-radius:50%;
  display:grid;
  place-items:center;
  background:var(--gg);
  color:#141414;
}
.np-n i svg{
  width:18px;
  height:18px;
  fill:none;
  stroke:currentColor;
  stroke-width:1.9;
  stroke-linecap:round;
  stroke-linejoin:round;
}
.np-n b{
  display:block;
  font-family:'Oswald',sans-serif;
  font-weight:500;
  font-size:15px;
  letter-spacing:.4px;
  text-transform:uppercase;
  line-height:1.2;
  color:var(--text);
}
.np-n span{
  display:block;
  margin-top:2px;
  font-family:'Jost',sans-serif;
  font-size:13px;
  line-height:1.35;
  color:var(--text-muted);
}
`;
/* ╚═══════════════════════════════════════════════════╝ */

if (!document.getElementById("site-checkout-css")) {
  const st = document.createElement("style");
  st.id = "site-checkout-css";
  st.textContent = CHECKOUT_CSS;
  document.head.appendChild(st);
}

(function () {
  const T = CHECKOUT_TEXT;
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ---------- розмітка модалки ---------- */
  const old = document.getElementById("checkoutM");
  if (old) old.remove();

  const modal = document.createElement("div");
  modal.className = "modal";
  modal.id = "checkoutM";
  modal.innerHTML =
    '<div class="bg"></div>' +
    '<div class="box" role="dialog" aria-modal="true" style="width:min(100%,520px)">' +
      '<button class="x" data-close type="button" aria-label="Закрити">&times;</button>' +
      "<h3>" + esc(T.title) + "</h3>" +

      '<label class="fld"><span>' + esc(T.name) + '</span><input id="coName" autocomplete="name" placeholder="' + esc(T.namePh) + '"></label>' +
      '<label class="fld"><span>' + esc(T.phone) + '</span><input id="coPhone" autocomplete="tel" placeholder="' + esc(T.phonePh) + '"></label>' +
      '<label class="fld" id="coPassF" style="display:none"><span>' + esc(T.pass) + '</span><input id="coPass" type="password" autocomplete="new-password" placeholder="' + esc(T.passPh) + '"></label>' +
      '<label class="fld"><span>' + esc(T.city) + '</span><input id="coCity" autocomplete="off" placeholder="' + esc(T.cityPh) + '"></label>' +
      '<label class="fld"><span>' + esc(T.np) + '</span><input id="coNp" autocomplete="off" placeholder="' + esc(T.npPhOff) + '"></label>' +

      '<div class="tot" style="margin-top:14px;border-top:1px solid var(--line);padding-top:14px">' +
        "<span>" + esc(T.total) + '</span><span id="coSum">0 грн</span>' +
      "</div>" +

      '<div class="np-note" id="npNote">' +
        '<div class="np-n"><i><svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg></i>' +
          "<div><b>" + esc(T.safeTitle) + "</b><span>" + esc(T.safeText) + "</span></div></div>" +
        '<div class="np-n"><i><svg viewBox="0 0 24 24"><path d="M3.5 7.5L12 3l8.5 4.5v9L12 21l-8.5-4.5v-9z"/><path d="M3.5 7.5L12 12l8.5-4.5M12 12v9"/></svg></i>' +
          "<div><b>" + esc(T.ttnTitle) + "</b><span>" + esc(T.ttnText) + "</span></div></div>" +
      "</div>" +

      '<div class="err" id="coErr"></div>' +
      '<button class="btn" id="coPay" type="button">' + esc(T.pay) + "</button>" +
      '<button class="lnk" id="coCancel" type="button">' + esc(T.cancel) + "</button>" +
    "</div>";
  document.body.appendChild(modal);

  /* ---------- Нова пошта: пошук міста і відділення ---------- */
  const cityIn = document.getElementById("coCity");
  const npIn = document.getElementById("coNp");
  const enabled = !!NP_KEY && NP_KEY.indexOf("ВСТАВТЕ") === -1;
  const state = { city: null, branch: null };

  if (!enabled) {
    console.warn("np.js: вставте API-ключ Нової пошти в NP_KEY — поки поля міста і відділення без підказок");
    npIn.placeholder = T.npPhOn;
    cityIn.placeholder = "Житомир";
    window.NPPicker = { valid: () => true };
    return;
  }

  function api(model, method, props) {
    return fetch(NP_API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ apiKey: NP_KEY, modelName: model, calledMethod: method, methodProperties: props })
    })
      .then(r => r.json())
      .then(j => {
        if (!j.success) throw new Error((j.errors || []).join(", ") || "np error");
        return j.data || [];
      });
  }

  function makePicker(input, cfg) {
    const list = document.createElement("div");
    list.className = "np-list";
    list.hidden = true;
    input.parentNode.appendChild(list);

    let items = [], idx = -1, seq = 0, timer = null;

    const hide = () => { list.hidden = true; idx = -1; };
    const msg = text => {
      list.innerHTML = "";
      const d = document.createElement("div");
      d.className = "np-msg";
      d.textContent = text;
      list.appendChild(d);
      list.hidden = false;
    };
    const paint = () => {
      list.innerHTML = "";
      items.forEach((it, i) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "np-item" + (i === idx ? " on" : "");
        const t = document.createElement("span");
        t.textContent = it.title;
        b.appendChild(t);
        if (it.sub) {
          const s = document.createElement("small");
          s.textContent = it.sub;
          b.appendChild(s);
        }
        b.addEventListener("mousedown", e => { e.preventDefault(); pick(it); });
        list.appendChild(b);
      });
      list.hidden = !items.length;
    };
    const pick = it => {
      input.value = it.value;
      hide();
      cfg.onPick(it);
    };
    const search = () => {
      const q = input.value.trim();
      const my = ++seq;
      if (cfg.minLen && q.length < cfg.minLen) { items = []; hide(); return; }
      msg("Шукаю…");
      cfg.fetch(q).then(arr => {
        if (my !== seq) return;
        items = arr; idx = -1;
        if (!arr.length) msg("Нічого не знайдено");
        else paint();
      }).catch(() => {
        if (my !== seq) return;
        msg("Не вдалося завантажити. Спробуйте ще раз.");
      });
    };

    input.addEventListener("input", () => {
      cfg.onType();
      clearTimeout(timer);
      timer = setTimeout(search, 250);
    });
    input.addEventListener("focus", () => {
      if (input.disabled) return;
      if (cfg.openOnFocus || input.value.trim().length >= (cfg.minLen || 1)) {
        if (!cfg.alreadyPicked()) search();
      }
    });
    input.addEventListener("blur", () => setTimeout(hide, 150));
    input.addEventListener("keydown", e => {
      if (list.hidden || !items.length) return;
      if (e.key === "ArrowDown") { e.preventDefault(); idx = Math.min(items.length - 1, idx + 1); paint(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); idx = Math.max(0, idx - 1); paint(); }
      else if (e.key === "Enter" && idx >= 0) { e.preventDefault(); pick(items[idx]); }
      else if (e.key === "Escape") { hide(); }
    });
  }

  /* МІСТО: усі міста, селища та села України, де є відділення НП */
  makePicker(cityIn, {
    minLen: 2,
    alreadyPicked: () => !!state.city,
    fetch: q => api("Address", "searchSettlements", { CityName: q, Limit: 20, Page: 1 }).then(d => {
      const arr = (d[0] && d[0].Addresses) || [];
      return arr
        .filter(a => +a.Warehouses > 0)
        .map(a => ({ title: a.Present, value: a.Present, ref: a.DeliveryCity }));
    }),
    onType: () => {
      state.city = null; state.branch = null;
      npIn.value = "";
      npIn.disabled = true;
      npIn.placeholder = T.npPhOff;
    },
    onPick: it => {
      state.city = { ref: it.ref, name: it.value };
      state.branch = null;
      npIn.value = "";
      npIn.disabled = false;
      npIn.placeholder = T.npPhOn;
      npIn.focus();
    }
  });

  /* ВІДДІЛЕННЯ: лише ті, що реально існують у вибраному місті */
  makePicker(npIn, {
    minLen: 0,
    openOnFocus: true,
    alreadyPicked: () => !!state.branch,
    fetch: q => api("Address", "getWarehouses", {
      CityRef: state.city.ref, FindByString: q, Limit: 40, Page: 1, Language: "UA"
    }).then(d => d.map(w => ({ title: w.Description, value: w.Description, ref: w.Ref }))),
    onType: () => { state.branch = null; },
    onPick: it => { state.branch = { ref: it.ref, name: it.value }; }
  });

  npIn.disabled = true;

  window.NPPicker = {
    valid: () => !!(state.city && state.branch),
    city: () => state.city,
    branch: () => state.branch
  };
})();