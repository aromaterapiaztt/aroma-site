/* Модерація відгуків для admin.html
   Підключається ОДНИМ рядком перед </body>:
   <script type="module" src="admin-reviews.js"></script> */
import { getApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, collection, onSnapshot, doc, updateDoc, deleteDoc, addDoc, Timestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* Чекаємо, поки admin.html створить свій застосунок "admin" і адмін увійде */
let app = null;
while(!app){ try{ app = getApp("admin"); }catch(e){ await sleep(250); } }
const auth = getAuth(app), db = getFirestore(app);

let started = false;
onAuthStateChanged(auth, async u => {
  if(started || !u) return;
  try{ if((await u.getIdTokenResult()).claims.admin !== true) return; }catch(e){ return; }
  started = true; start();
});

function start(){
  const css = document.createElement("style");
  css.textContent = `
    .rvA-st{color:#d9b556;letter-spacing:2px;font-size:15px}
    .rvA-st s{text-decoration:none;color:var(--muted);opacity:.45}
    .rvA-meta{display:flex;flex-wrap:wrap;align-items:center;gap:10px;font-size:13px;color:var(--muted)}
    .rvA-meta b{color:var(--ink);font-size:15px}
    .rvA-tx{white-space:pre-wrap;overflow-wrap:anywhere;font-size:15px}
    .rvA-acts{display:flex;flex-wrap:wrap;gap:8px}
    .rvA-top{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:14px}
    .rvA-top .hint{margin:0}
    .rvA-form{background:var(--fill);border-radius:18px;padding:18px;margin-bottom:18px}
    .rvA-form .fld{display:flex;flex-direction:column;margin-bottom:12px}
    .rvA-form input[type=text],.rvA-form textarea,.rvA-form input[type=date]{background:var(--surface)!important;color:var(--ink)!important;border:0!important;border-radius:14px!important;padding:12px 14px;font-size:16px;width:100%}
    .rvA-form input[type=date]{max-width:220px}
    .rvA-pick{display:flex;gap:4px}
    .rvA-pick button{font-size:30px;line-height:1;background:none;border:0;color:var(--muted);opacity:.45;cursor:pointer;padding:0 2px}
    .rvA-pick button.on{color:#d9b556;opacity:1}
    .rvA-btns{display:flex;gap:10px;justify-content:flex-end}
    .rvA-own{display:inline-block;padding:2px 8px;border-radius:99px;background:var(--fill);font-size:11px;font-weight:700;color:var(--muted)}
    .rvA-dot{display:inline-block;min-width:20px;padding:0 6px;margin-left:8px;border-radius:99px;background:#ff3b30;color:#fff;font-size:12px;font-weight:700;line-height:20px;text-align:center}
  `;
  document.head.appendChild(css);

  /* кнопка-вкладка */
  const tabs = document.getElementById("tabs");
  const btn = document.createElement("button");
  btn.dataset.t = "reviews";
  btn.innerHTML = 'Отзывы<span class="rvA-dot" id="rvaDot" hidden>0</span>';
  tabs.appendChild(btn);

  /* панель */
  const panel = document.createElement("div");
  panel.id = "tReviews"; panel.hidden = true;
  panel.innerHTML = `<div class="card">
    <div class="rvA-top">
      <div>
        <h2>Отзывы <span class="mcnt" id="rvaCnt">0</span></h2>
        <p class="hint">Отзывы клиентов сначала появляются здесь, на сайте их видно после «Одобрить». Свои отзывы можно добавить сразу — они публикуются без модерации.</p>
      </div>
      <button class="btn" id="rvaAdd">+ Добавить свой отзыв</button>
    </div>
    <div class="rvA-form" id="rvaForm" hidden>
      <div class="fld"><span>Имя</span><input type="text" id="rvaName" maxlength="40" placeholder="Например: Олена"></div>
      <div class="fld"><span>Оценка</span><div class="rvA-pick" id="rvaPick"><button type="button" data-s="1">★</button><button type="button" data-s="2">★</button><button type="button" data-s="3">★</button><button type="button" data-s="4">★</button><button type="button" data-s="5">★</button></div></div>
      <div class="fld"><span>Текст отзыва</span><textarea id="rvaText" rows="5" maxlength="600" placeholder="Текст отзыва…"></textarea></div>
      <div class="fld"><span>Дата на карточке</span><input type="date" id="rvaDate"></div>
      <div class="rvA-btns"><button class="btn ghost" id="rvaCancel">Отмена</button><button class="btn" id="rvaSave">Сохранить и опубликовать</button></div>
    </div>
    <div id="rvaList"></div>
  </div>`;
  (document.getElementById("tCert") || document.querySelector(".wrap")).after(panel);

  /* показываем/прячем панель вместе со стандартными вкладками */
  tabs.addEventListener("click", e => {
    const b = e.target.closest("button"); if(!b) return;
    panel.hidden = b.dataset.t !== "reviews";
    if(b.dataset.t === "reviews") tabs.querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b));
  });

  const stars = n => "★".repeat(Math.max(0, Math.min(5, +n || 0))) + "<s>" + "★".repeat(5 - Math.max(0, Math.min(5, +n || 0))) + "</s>";
  const fmt = ts => { try{ return ts && ts.toDate ? ts.toDate().toLocaleString("ru-RU", {dateStyle:"medium", timeStyle:"short"}) : ""; }catch(e){ return ""; } };
  const row = (r, pending) => `<div class="nrow" data-id="${esc(r.id)}">
    <div class="rvA-meta"><b>${esc(r.name || "Без имени")}</b>${r.manual ? '<span class="rvA-own">свой</span>' : ""}<span class="rvA-st">${stars(r.rating)}</span><span>${esc(fmt(r.createdAt))}</span>${pending ? "" : `<span>❤ ${+r.likes || 0}</span>`}</div>
    <div class="rvA-tx">${esc(r.text)}</div>
    <div class="rvA-acts">${pending
      ? `${r.manual ? '<button class="btn ghost sm" data-edit>Изменить</button>' : ""}<button class="btn sm" data-ok>Одобрить</button><button class="btn red sm" data-no>Отклонить</button>`
      : `${r.manual ? '<button class="btn ghost sm" data-edit>Изменить</button>' : ""}<button class="btn ghost sm" data-hide>Снять с сайта</button><button class="btn red sm" data-no>Удалить</button>`}</div>
  </div>`;

  const list = document.getElementById("rvaList");
  let items = [];
  onSnapshot(collection(db, "reviews"), snap => {
    const all = items = snap.docs.map(d => ({ id: d.id, ...d.data() }))
      .sort((a, b) => ((b.createdAt && b.createdAt.seconds) || 0) - ((a.createdAt && a.createdAt.seconds) || 0));
    const pend = all.filter(r => r.status !== "approved"), ok = all.filter(r => r.status === "approved");
    document.getElementById("rvaCnt").textContent = all.length;
    const dot = document.getElementById("rvaDot"); dot.textContent = pend.length; dot.hidden = !pend.length;
    list.innerHTML =
      `<div class="ngrp">Ждут проверки (${pend.length})</div>` + (pend.length ? pend.map(r => row(r, true)).join("") : '<div class="nempty">Новых отзывов нет</div>') +
      `<div class="ngrp">Опубликованы (${ok.length})</div>` + (ok.length ? ok.map(r => row(r, false)).join("") : '<div class="nempty">Пока ничего не опубликовано</div>');
  }, err => { console.warn(err); list.innerHTML = '<div class="nempty">Нет доступа к отзывам. Проверьте правила Firebase.</div>'; });

  const toastEl = document.getElementById("toast");
  const say = (m, bad) => { toastEl.textContent = m; toastEl.className = "toast on" + (bad ? " bad" : ""); setTimeout(() => toastEl.classList.remove("on"), 2600); };

  /* ---- свои отзывы: форма ---- */
  const $f = id => document.getElementById(id);
  let editId = null, rate = 5;
  const pad = n => String(n).padStart(2, "0");
  const dstr = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const paint = () => $f("rvaPick").querySelectorAll("button").forEach(b => b.classList.toggle("on", +b.dataset.s <= rate));
  const openForm = r => {
    editId = r ? r.id : null; rate = r ? (+r.rating || 5) : 5;
    $f("rvaName").value = r ? (r.name || "") : "";
    $f("rvaText").value = r ? (r.text || "") : "";
    $f("rvaDate").value = dstr(r && r.createdAt && r.createdAt.toDate ? r.createdAt.toDate() : new Date());
    paint(); $f("rvaForm").hidden = false; $f("rvaName").focus();
    $f("rvaForm").scrollIntoView({ behavior: "smooth", block: "nearest" });
  };
  const closeForm = () => { $f("rvaForm").hidden = true; editId = null; };
  $f("rvaAdd").onclick = () => openForm(null);
  $f("rvaCancel").onclick = closeForm;
  $f("rvaPick").onclick = e => { const b = e.target.closest("button"); if(b){ rate = +b.dataset.s; paint(); } };
  $f("rvaSave").onclick = async () => {
    const name = $f("rvaName").value.trim(), text = $f("rvaText").value.trim();
    if(!name) return say("Впишите имя", true);
    if(text.length < 10) return say("Текст слишком короткий (от 10 символов)", true);
    const ds = $f("rvaDate").value, date = ds ? new Date(ds + "T12:00:00") : new Date();
    const b = $f("rvaSave"); b.disabled = true;
    try{
      if(editId) await updateDoc(doc(db, "reviews", editId), { name, text, rating: rate, createdAt: Timestamp.fromDate(date) });
      else await addDoc(collection(db, "reviews"), { name, text, rating: rate, status: "approved", manual: true, likes: 0, likedBy: [], createdAt: Timestamp.fromDate(date) });
      say(editId ? "Отзыв обновлён ✔" : "Отзыв добавлен и показан на сайте ✔"); closeForm();
    }catch(err){ console.warn(err); say("Ошибка сохранения. Проверьте правила Firebase.", true); }
    b.disabled = false;
  };

  list.addEventListener("click", async e => {
    const row = e.target.closest(".nrow"); if(!row) return;
    if(e.target.closest("[data-edit]")){ const r = items.find(x => x.id === row.dataset.id); if(r) openForm(r); return; }
    const ref = doc(db, "reviews", row.dataset.id);
    try{
      if(e.target.closest("[data-ok]")){ await updateDoc(ref, { status: "approved" }); say("Отзыв одобрен ✔"); }
      else if(e.target.closest("[data-hide]")){ await updateDoc(ref, { status: "pending" }); say("Отзыв снят с сайта"); }
      else if(e.target.closest("[data-no]")){
        if(!confirm("Удалить этот отзыв насовсем?")) return;
        await deleteDoc(ref); say("Отзыв удалён");
      }
    }catch(err){ console.warn(err); say("Ошибка. Проверьте правила Firebase.", true); }
  });
}