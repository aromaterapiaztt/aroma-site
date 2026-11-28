/* =====================================================================
   AROMATERAPIA — ОБЩИЕ ДАННЫЕ САЙТА
   Меню, футер и кнопка связи берут всё отсюда.
   Меняете телефон, соцсети или пункты меню — только в этом файле.
   Подключать ПЕРВЫМ (до menu.js, contact.js, footer.js).
   ===================================================================== */
(function () {
  const PHONE_TEXT = "+380 93 013 5145";
  const PHONE_LINK = "tel:+380930135145";
  const WA = "https://wa.me/380930135145";
  const TG = "https://t.me/aromazt";
  const IG = "https://www.instagram.com/aromaterapia_zt";

  /* иконки (содержимое <svg viewBox="0 0 24 24">) */
  const ICONS = {
    ig: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r=".6"/>',
    tg: '<path d="M21 4L3 11l6 2 2 6 3-4 5 3L21 4z"/><path d="M9 13l12-9"/>',
    yt: '<rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="M10 9.5v5l4.5-2.5L10 9.5z"/>',
    tt: '<path d="M14 4v10.5a3.5 3.5 0 1 1-3.5-3.5M14 4c.4 2.5 2.2 4 5 4"/>',
    wa: '<path d="M4 20l1.3-4.2A8 8 0 1 1 8.3 18.8L4 20z"/><path d="M9 8.5c0 3.5 3 6.5 6.5 6.5l1-1.5-2-1-.8.8c-1-.4-2-1.4-2.4-2.4l.8-.8-1-2L9 8.5z"/>',
    ph: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
    ml: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3.5 7l8.5 6 8.5-6"/>',
    ar: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    burger: '<path d="M3 7h18M3 12h12M3 17h18"/>',
    chat: '<path d="M4 5h16v11H10l-6 4V5z"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>'
  };

  window.SITE = {
    phoneText: PHONE_TEXT,
    phoneLink: PHONE_LINK,
    email: "ipapirna@ukr.net",
    address: "м. Житомир, вул. Київська, 94",

    /* пункты меню: [название, страница] */
    nav: [
      ["Каталог", "catalog.html"],
      ["Новинки", "new.html"],
      ["Бестселери", "best.html"],
      ["Персональний підбір", "personal.html"],
      ["Зустрічі", "meet.html"],
      ["Сертифікати", "certificate.html"],
      ["Про нас", "about.html"],
      ["Оплата і доставка", "pay.html"]
    ],
    privacy: ["Політика конфіденційності", "privacy.html"],

    /* соцсети в футере: [иконка, ссылка, подпись] */
    soc: [
      ["ig", IG, "Instagram"],
      ["tg", TG, "Telegram"],
      ["yt", "https://youtube.com/@aromaterapiazt", "YouTube"],
      ["tt", "https://www.tiktok.com/@aromaterapiaa.zt", "TikTok"],
      ["wa", WA, "WhatsApp"],
      ["ph", PHONE_LINK, "Телефон"],
      ["ml", "mailto:ipapirna@ukr.net", "Пошта"]
    ],

    /* кнопка связи: [иконка, css-класс цвета (см. .fa.ig / .fa.tg … в contact.js), подпись, ссылка] */
    fab: [
      ["ig", "ig", "Instagram", IG],
      ["tg", "tg", "Telegram", TG],
      ["wa", "wa", "WhatsApp", WA],
      ["ph", "pn", PHONE_TEXT, PHONE_LINK]
    ],

    wa: WA,
    icon: (k, cls) => '<svg class="' + (cls || "ico") + '" viewBox="0 0 24 24">' + (ICONS[k] || "") + "</svg>",
    esc: s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]))
  };
})();