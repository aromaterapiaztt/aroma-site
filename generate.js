const admin = require("firebase-admin");
const fs = require("fs");
const path = require("path");

const SITE = "https://aromaterapiazt.com";

const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
const db = admin.firestore();

function slugify(text) {
  return text.toString().toLowerCase()
    .replace(/[^a-z0-9\u0400-\u04FF]+/g, "-")
    .replace(/^-+|-+$/g, "").substring(0, 60);
}

function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

/* JSON, безпечний для вставки в <script>: "<" -> \u003c, щоб "</script>" у тексті нічого не зламав */
function safeJson(obj) {
  return JSON.stringify(obj)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

/* og:image і JSON-LD мають бути абсолютними */
function abs(u) {
  u = String(u || "").trim();
  if (!u) return "";
  if (/^https?:\/\//i.test(u)) return u;
  return SITE + (u.startsWith("/") ? "" : "/") + u;
}

const finalOf = (price, d) => (d > 0 ? Math.round(price * (1 - d / 100)) : price);

async function main() {
  const template = fs.readFileSync(path.join(__dirname, "product-template.html"), "utf8");

  const outDir = path.join(__dirname, "product");
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir);
  const snapshot = await db.collection("products").get();
  if (snapshot.empty) throw new Error("Колекція products порожня — нічого не генеруємо, старі сторінки не чіпаємо");
  const written = new Set();
  let count = 0;
  const sitemapUrls = [];

  for (const doc of snapshot.docs) {
    const p = { ...doc.data(), id: doc.id };

    /* так само, як isReady на сайті: не прихований і є хоча б одне фото */
    if (p.hidden) continue;
    const hasImg = String(p.image || "").trim() ||
      (Array.isArray(p.gallery) && p.gallery.some(u => String(u || "").trim()));
    if (!hasImg) continue;

    const brand = p.brand || "";
    const name = p.name || "Аромат";
    const isCosmetic = !!(p.isCosmetics || p.category === "cosmetics");
    const image = abs(p.image || (p.gallery || []).find(Boolean));

    const fileName = slugify(name || p.id) + "-" + p.id + ".html";
    const pageUrl = `${SITE}/product/${encodeURI(fileName)}`;

    /* мінімальна ціна зі знижкою (для title/description/JSON-LD) */
    let price = 0;
    if (isCosmetic) {
      price = finalOf(Math.round(+p.price || +p.finalPrice || 0), +p.discount || 0);
    } else if (Array.isArray(p.sizes) && p.sizes.length) {
      const prices = p.sizes.filter(s => s && !isNaN(+s.price)).map(s => finalOf(+s.price, +s.discount || 0));
      price = prices.length ? Math.min(...prices) : 0;
    }

    const title = `${brand} ${name} — купити в Житомирі | Aromaterapia ZT`.replace(/\s+/g, " ").trim();
    const description =
      `${name}${brand ? " від " + brand : ""}.` +
      (price ? ` Ціна від ${price} грн.` : "") +
      ` ${isCosmetic ? "Косметика" : "Нішева парфумерія"} з доставкою по Україні.`;

    /* дані для сторінки: тільки потрібні поля (без Timestamp та службових) */
    const productData = {
      id: p.id,
      name,
      brand,
      image: p.image || "",
      gallery: Array.isArray(p.gallery) ? p.gallery.filter(Boolean) : [],
      concentration: p.concentration || "",
      isCosmetics: isCosmetic,
      price: +p.price || +p.finalPrice || 0,
      discount: +p.discount || 0,
      sizes: (p.sizes || [])
        .filter(s => s && !isNaN(+s.price))
        .map(s => ({ ml: s.ml, price: +s.price, discount: +(s.discount || 0), isFull: !!s.isFull })),
      about: p.about || "",
      notes: p.notes || "",
      usage: p.usage || ""
    };

    const jsonLd = {
      "@context": "https://schema.org",
      "@type": "Product",
      name: `${brand} ${name}`.trim(),
      image: [image, ...productData.gallery.map(abs)].filter(Boolean),
      description: p.about || description,
      brand: { "@type": "Brand", name: brand },
      offers: {
        "@type": "Offer",
        url: pageUrl,
        priceCurrency: "UAH",
        ...(price ? { price: String(price) } : {}),
        availability: "https://schema.org/InStock",
        seller: { "@type": "Organization", name: "Aromaterapia ZT" }
      }
    };

    /* усі плейсхолдери замінюємо за один прохід, значення вставляються як є (без $&-спецефектів) */
    const values = {
      TITLE: esc(title),
      DESCRIPTION: esc(description),
      URL: esc(pageUrl),
      IMAGE: esc(image),
      BRAND: esc(brand),
      NAME: esc(name),
      ABOUT: esc(p.about || ""),
      NOTES: esc(p.notes || ""),
      JSON_LD: safeJson(jsonLd),
      PRODUCT_JSON: safeJson(productData)
    };

    const html = template.replace(/\{\{(\w+)\}\}/g, (m, key) =>
      Object.prototype.hasOwnProperty.call(values, key) ? values[key] : m
    );

    const left = html.match(/\{\{\w+\}\}/g);
    if (left) console.warn(`⚠ ${fileName}: не замінено ${[...new Set(left)].join(", ")}`);

    fs.writeFileSync(path.join(outDir, fileName), html);
    written.add(fileName);
    sitemapUrls.push(pageUrl);
    count++;
  }

  /* прибираємо сторінки прихованих/видалених товарів — тільки після успішної генерації */
  for (const f of fs.readdirSync(outDir)) {
    if (f.endsWith(".html") && !written.has(f)) fs.unlinkSync(path.join(outDir, f));
  }

  const staticUrls = [
    [`${SITE}/`, "1.0"],
    [`${SITE}/catalog.html`, "0.9"]
  ];
  const sitemap =
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    staticUrls.map(([u, pr]) => `<url><loc>${u}</loc><priority>${pr}</priority></url>`).join("\n") + "\n" +
    sitemapUrls.map(u => `<url><loc>${esc(u)}</loc><priority>0.8</priority></url>`).join("\n") +
    `\n</urlset>`;
  fs.writeFileSync(path.join(__dirname, "sitemap.xml"), sitemap);

  console.log(`Готово: ${count} сторінок товарів`);
}

main().catch(err => { console.error(err); process.exit(1); });
