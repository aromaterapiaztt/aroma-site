const admin = require("firebase-admin");
const fs = require("fs");
const path = require("path");

const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
const db = admin.firestore();

function slugify(text) {
  return text.toString().toLowerCase()
    .replace(/[^a-z0-9\u0400-\u04FF]+/g, '-')
    .replace(/^-+|-+$/g, '').substring(0, 60);
}
function esc(s) {
  return String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function vial(ml) {
  let h = Math.max(30, Math.min(48, Math.round(26 + (+ml || 10) * 1.1)));
  return `<svg class="pm-vial" viewBox="0 0 24 44" width="${(h * 0.545).toFixed(1)}" height="${h}"><rect class="pv-cap" x="8" y="0.8" width="8" height="7" rx="2.2"/><rect class="pv-neck" x="10" y="7.8" width="4" height="4.4" rx="1"/><rect class="pv-body" x="3" y="12" width="18" height="31" rx="6.5"/><rect class="pv-liq" x="4.8" y="23" width="14.4" height="18.4" rx="4.7"/><path class="pv-sh" d="M8.2 26v10"/></svg>`;
}

async function main() {
  const outDir = path.join(__dirname, "product");
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir);
  const snapshot = await db.collection("products").get();
  let count = 0, sitemapUrls = [];

  for (const doc of snapshot.docs) {
    const p = doc.data();
    if (p.hidden) continue;

    const slug = slugify(p.name || p.id) + "-" + p.id;
    const fileName = slug + ".html";
    const pageUrl = `https://aromaterapiazt.com/product/${fileName}`;
    const brand = p.brand || "";
    const name = p.name || "Аромат";
    const isCosmetic = p.isCosmetics || p.category === "cosmetics";
    const word = esc((name.trim().split(/\s+/)[0] || "").toUpperCase());
    
    let priceStr = "", sizesHtml = "";
    
    if (isCosmetic) {
      priceStr = p.finalPrice || p.price || 0;
    } else if (p.sizes && p.sizes.length) {
      priceStr = Math.min(...p.sizes.map(s => s.price || 0));
      sizesHtml = p.sizes.map((s, idx) => {
        const active = idx === 0 ? "on" : "";
        const isFull = s.isFull;
        const ico = isFull 
          ? `<span class="pm-ico full"><img src="${esc(p.image)}" alt=""></span>` 
          : `<span class="pm-ico">${vial(s.ml)}</span>`;
        const label = isFull ? "флакон" : "розпив";
        return `<button class="chip ${active}" onclick="selectSize(this, ${s.price}, ${s.ml})">
          ${ico}<span class="pm-tx"><b>${s.ml} мл</b><i>${label}</i></span>
        </button>`;
      }).join("");
    }

    const title = `${brand} ${name} — купити в Житомирі | Aromaterapia ZT`;
    const description = `${name} від ${brand}. Ціна від ${priceStr} грн. ${isCosmetic ? 'Косметика' : 'Нішева парфумерія'} з доставкою по Україні.`;

    const jsonLd = {
      "@context": "https://schema.org",
      "@type": "Product",
      "name": `${brand} ${name}`,
      "image": p.image,
      "description": p.about || description,
      "brand": { "@type": "Brand", "name": brand },
      "offers": { "@type": "Offer", "url": pageUrl, "priceCurrency": "UAH", "price": priceStr, "availability": "https://schema.org/InStock", "seller": { "@type": "Organization", "name": "Aromaterapia ZT" } }
    };

    let html = fs.readFileSync(path.join(__dirname, "product-template.html"), "utf8");
    
    html = html.replace(/{{TITLE}}/g, esc(title))
               .replace(/{{DESCRIPTION}}/g, esc(description))
               .replace(/{{NAME}}/g, esc(name))
               .replace(/{{BRAND}}/g, esc(brand))
               .replace(/{{IMAGE}}/g, esc(p.image))
               .replace(/{{PRICE}}/g, priceStr)
               .replace(/{{SIZE}}/g, "від 5 мл")
               .replace(/{{SIZES_BUTTONS}}/g, sizesHtml)
               .replace(/{{ID}}/g, p.id)
               .replace(/{{WORD}}/g, word)
               .replace(/{{ABOUT}}/g, esc(p.about || ""))
               .replace(/{{NOTES}}/g, esc(p.notes || ""))
               .replace(/{{JSON_LD}}/g, JSON.stringify(jsonLd))
               .replace(/{{URL}}/g, pageUrl);

    fs.writeFileSync(path.join(outDir, fileName), html);
    sitemapUrls.push(pageUrl);
    count++;
  }

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://aromaterapiazt.com/</loc><priority>1.0</priority></url><url><loc>https://aromaterapiazt.com/catalog.html</loc><priority>0.9</priority></url>${sitemapUrls.map(u => `<url><loc>${u}</loc><priority>0.8</priority></url>`).join("\n")}</urlset>`;
  fs.writeFileSync(path.join(__dirname, "sitemap.xml"), sitemap);
}
main().catch(console.error);
