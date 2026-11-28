/* =====================================================================
   AROMATERAPIA — ФУТЕР (разметка + ДИЗАЙН в одном файле)
   ---------------------------------------------------------------------
   Хотите изменить футер (цвета, отступы, колонки, размер логотипа)
   на ВСЕХ страницах — правьте блок FOOTER_CSS ниже.
   Ссылки, соцсети, телефон, адрес — в site-data.js.
   Подключать: site-data.js → footer.js, обычным <script> без defer,
   перед первым <script type="module">.
   ===================================================================== */

/* ╔══════════════ ДИЗАЙН: ПРАВЬТЕ ЗДЕСЬ ══════════════╗ */
const FOOTER_CSS = `
footer{
  margin-top:90px;
  position:relative;
  padding:60px 28px 30px;
  background:var(--bg);
  border-top:3px solid transparent;
  border-image:var(--gg) 1;
}
.f-in{
  max-width:1400px;
  margin:0 auto;
  display:grid;
  grid-template-columns:1.4fr 1fr 1fr 1.3fr;
  gap:40px;
}
.brand-logo{
  display:block;
  margin-bottom:20px;
}
.brand-logo img{
  height:60px;
  width:auto;
  object-fit:contain;
}
footer h5{
  font-weight:500;
  font-size:18px;
  margin-bottom:16px;
  color:var(--text);
  text-transform:uppercase;
  letter-spacing:1px;
}
footer li{
  list-style:none;
  margin-bottom:10px;
  color:var(--text-muted);
  font-family:'Jost', sans-serif;
  font-size:15px;
}
footer li a:hover{
  color:var(--gold-d);
}
.soc{
  display:flex;
  flex-wrap:wrap;
  gap:10px;
  margin-top:22px;
}
.soc a{
  width:44px;
  height:44px;
  border:1.5px solid var(--gold);
  border-radius:50%;
  display:grid;
  place-items:center;
  transition:.2s;
  color:var(--text);
}
.soc a:hover{
  background:var(--gg);
  border-color:transparent;
  color:#141414;
}
.copy{
  max-width:1400px;
  margin:40px auto 0;
  padding-top:20px;
  border-top:1px solid var(--line);
  font-size:13px;
  color:var(--text-muted);
  font-family:'Jost', sans-serif;
}
@media(max-width:900px){
  .f-in{
    grid-template-columns:1fr 1fr;
  }
  .f-in>div:first-child{
    grid-column:1/-1;
  }
  footer{
    margin-top:60px;
    padding:46px 16px 80px;
  }
}
`;
/* ╚═══════════════════════════════════════════════════╝ */
if (!document.getElementById("site-footer-css")) {
  const st = document.createElement("style");
  st.id = "site-footer-css";
  st.textContent = FOOTER_CSS;
  document.head.appendChild(st);
}

(function () {
  const D = window.SITE;
  if (!D) { console.warn("footer.js: сначала подключите site-data.js"); return; }

  const li = ([t, h]) => '<li><a href="' + D.esc(h) + '">' + D.esc(t) + "</a></li>";
  const phoneDigits = D.phoneLink.replace("tel:", "");

  const footer = document.createElement("footer");
  footer.innerHTML =
    '<div class="f-in">' +
      "<div>" +
        '<a href="index.html" class="brand-logo"><img src="logo1.jpg" alt="AROMATERAPIA"></a>' +
        '<div class="soc" id="soc">' +
          D.soc.map(([k, h, t]) =>
            '<a href="' + D.esc(h) + '" target="_blank" rel="noopener" aria-label="' + D.esc(t) + '" title="' + D.esc(t) + '">' + D.icon(k) + "</a>"
          ).join("") +
        "</div>" +
      "</div>" +
      '<div><h5>Магазин</h5><ul id="fnav">' + D.nav.slice(0, 5).map(li).join("") + "</ul></div>" +
      '<div><h5>Інформація</h5><ul id="fnav2">' + D.nav.slice(5).map(li).join("") + li(D.privacy) + "</ul></div>" +
      "<div>" +
        "<h5>Контакти</h5>" +
        "<ul>" +
          '<li><a href="' + D.esc(D.phoneLink) + '">' + D.esc(D.phoneText) + "</a></li>" +
          '<li><a href="' + D.esc(D.wa) + '" target="_blank" rel="noopener">Чат у WhatsApp</a></li>' +
          '<li><a href="mailto:' + D.esc(D.email) + '">' + D.esc(D.email) + "</a></li>" +
          "<li>" + D.esc(D.address) + "</li>" +
        "</ul>" +
      "</div>" +
    "</div>" +
    '<div class="copy">© <span id="yr">' + new Date().getFullYear() + "</span> Aromaterapia</div>";

  /* если на странице остался старый <footer> — заменяем его */
  const old = document.querySelector("body > footer, footer");
  if (old) { old.replaceWith(footer); return; }

  const main = document.querySelector("main");
  if (main) main.after(footer);
  else document.body.appendChild(footer);
})();