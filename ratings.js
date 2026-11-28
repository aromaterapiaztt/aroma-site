/* ⭐ Оцінки зірками в картці товару (між кнопкою «У кошик» і «Про аромат»).
   Один файл для index / catalog / new / best.
   Підключення — один рядок перед </body>:
   <script type="module" src="ratings.js"></script> */
import { getApp, getApps, initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore, collection, query, where, getDocs, doc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const sleep = ms => new Promise(r => setTimeout(r, ms));
let app = null;
for(let i = 0; i < 60 && !app; i++){ if(getApps().length) app = getApp(); else await sleep(100); }
if(!app) app = initializeApp({ apiKey:"AIzaSyD4avjwc-MnXeQAmBgNdF2t-bb8t4l9EI0", authDomain:"aromaterapia-826b9.firebaseapp.com", projectId:"aromaterapia-826b9", appId:"1:788868737116:web:877eea1fefe35058081e99" });
const db = getFirestore(app), auth = getAuth(app);
let user = null; onAuthStateChanged(auth, u => { user = u; refresh(); });

const css = document.createElement("style");
css.textContent = `
.rt{display:flex;flex-direction:column;gap:6px;margin-top:18px}
.rt-row{display:flex;align-items:center;gap:14px;flex-wrap:wrap}
.rt-st{position:relative;display:inline-flex;flex:none}
.rt-st button{width:36px;height:36px;display:grid;place-items:center;background:none;border:0;padding:0;font-size:30px;line-height:1;color:rgba(181,138,46,.28);cursor:pointer;position:relative;z-index:2;transition:transform .2s cubic-bezier(.2,.8,.2,1)}
.rt-st button:hover{transform:scale(1.2)}
.rt-st button:active{transform:scale(.9)}
.rt-fill{position:absolute;left:0;top:0;bottom:0;overflow:hidden;white-space:nowrap;display:flex;pointer-events:none;z-index:1;transition:width .25s ease}
.rt-fill i{flex:none;width:36px;height:36px;display:grid;place-items:center;font-style:normal;font-size:30px;line-height:1;color:#d9b556;filter:drop-shadow(0 2px 4px rgba(181,138,46,.45))}
.rt-tx{font-family:'Jost',sans-serif;font-size:14px;color:var(--text-muted,#85817a);line-height:1.3}
.rt-tx b{color:var(--text,#141414);font-weight:600}
.rt-hint{font-family:'Jost',sans-serif;font-size:12.5px;color:var(--text-muted,#85817a)}
`;
document.head.appendChild(css);

const cache = {};                       // pid -> { sum, count, mine }
const plural = n => { const a = n % 10, b = n % 100; return (a === 1 && b !== 11) ? "оцінка" : (a >= 2 && a <= 4 && (b < 12 || b > 14)) ? "оцінки" : "оцінок"; };
const say = m => { const t = document.getElementById("toast"); if(!t) return; t.textContent = m; t.classList.add("on"); clearTimeout(say.t); say.t = setTimeout(() => t.classList.remove("on"), 2600); };

async function load(pid){
  const snap = await getDocs(query(collection(db, "product_ratings"), where("pid", "==", pid)));
  let sum = 0, count = 0, mine = 0;
  snap.forEach(d => { const x = d.data(), s = +x.stars || 0; if(s >= 1 && s <= 5){ sum += s; count++; if(user && x.uid === user.uid) mine = s; } });
  return (cache[pid] = { sum, count, mine });
}

function paint(box, data, hover){
  const avg = data.count ? data.sum / data.count : 0;
  const shown = hover || data.mine || avg;
  box.querySelector(".rt-fill").style.width = (shown / 5 * 100) + "%";
  const tx = box.querySelector(".rt-tx");
  if(data.mine) tx.innerHTML = `Ваша оцінка: <b>${data.mine}★</b>` + (data.count ? ` · середня <b>${avg.toFixed(1)}</b> (${data.count})` : "");
  else if(data.count) tx.innerHTML = `<b>${avg.toFixed(1)}</b> · ${data.count} ${plural(data.count)}`;
  else tx.textContent = "Оцінок поки немає — станьте першим";
}

function build(pid){
  const box = document.createElement("div");
  box.className = "rt"; box.dataset.pid = pid;
  box.innerHTML = `<div class="rt-row"><div class="rt-st">
      <span class="rt-fill">${"<i>★</i>".repeat(5)}</span>
      ${[1,2,3,4,5].map(n => `<button type="button" data-s="${n}" aria-label="${n} з 5">★</button>`).join("")}
    </div><span class="rt-tx">…</span></div>`;
  const data0 = cache[pid] || { sum:0, count:0, mine:0 };
  paint(box, data0);

  box.addEventListener("mouseover", e => { const b = e.target.closest("button[data-s]"); if(b) paint(box, cache[pid] || data0, +b.dataset.s); });
  box.addEventListener("mouseleave", () => paint(box, cache[pid] || data0));
  box.addEventListener("click", async e => {
    const b = e.target.closest("button[data-s]"); if(!b) return;
    const stars = +b.dataset.s;
    if(!user){
      say("Увійдіть у профіль, щоб оцінити аромат");
      const x = document.querySelector("#prodM .x"); if(x) x.click();
      setTimeout(() => { const p = document.getElementById("profBtn"); if(p) p.click(); }, 350);
      return;
    }
    const c = cache[pid] || (cache[pid] = { sum:0, count:0, mine:0 });
    const old = { ...c };
    if(c.mine){ c.sum += stars - c.mine; } else { c.sum += stars; c.count++; }
    c.mine = stars; paint(box, c);
    try{
      await setDoc(doc(db, "product_ratings", pid + "__" + user.uid), { pid, uid: user.uid, stars, updatedAt: serverTimestamp() });
      say("Дякуємо за оцінку! ★");
    }catch(err){ console.warn(err); Object.assign(c, old); paint(box, c); say("Не вдалося зберегти оцінку"); }
  });
  return box;
}

async function refresh(){
  {
    const body = document.getElementById("prodBody"); if(!body) return;
    const info = body.querySelector(".pinfo"); if(!info) return;
    const like = body.querySelector("[data-like]"); if(!like) return;
    const pid = like.dataset.like;
    let box = info.querySelector(".rt");
    if(box && box.dataset.pid !== pid){ box.remove(); box = null; }
    if(!box){
      box = build(pid);
      const anchor = info.querySelector(".prow");
      if(anchor) anchor.after(box); else info.appendChild(box);
    }
    try{
      const data = await load(pid);
      if(box.isConnected && box.dataset.pid === pid) paint(box, data);
    }catch(err){ console.warn("ratings", err); const tx = box.querySelector(".rt-tx"); if(tx) tx.textContent = "Оцінки тимчасово недоступні"; }
  }
}

const target = document.getElementById("prodBody");
if(target) new MutationObserver(() => { if(!target.querySelector(".rt")) refresh(); }).observe(target, { childList: true });