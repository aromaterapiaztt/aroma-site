const admin = require("firebase-admin");
const fs = require("fs");
const path = require("path");

const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

function slugify(text) {
  return text.toString().toLowerCase()
    .replace(/[^a-z0-9\u0400-\u04FF]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .substring(0, 60);
}

function esc(s) {
  return String(s || '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

async function main() {
  console.log("Начинаю генерацию страниц...");
  
  const outDir = path.join(__dirname, "product");
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir);

  const snapshot = await db.collection("products").get();
  
  let count = 0;
  const sitemapUrls = [];

  for (const doc of snapshot.docs) {
    const p = doc.data();
    if (p.hidden) continue;

    const slug = slugify(p.name || p.id) + "-" + p.id;
    const fileName = slug + ".html";
    const filePath = path.join(outDir, fileName);
    const pageUrl = `https://aromaterapiazt.com/product/${fileName}`;

    const brand = p.brand || "";
    const name = p.name || "Аромат";
    const isCosmetic = p.isCosmetics || p.category === "cosmetics";
    
    let priceStr = "";
    let sizeStr = "";
    let sizesHtml = "";
    
    if (isCosmetic) {
      priceStr = p.finalPrice || p.price || 0;
      sizeStr = "Косметика";
    } else if (p.sizes && p.sizes.length) {
      const minPrice = Math.min(...p.sizes.map(s => s.price || 0));
      priceStr = minPrice;
      sizeStr = "від " + p.sizes[0].ml + " мл";
      
      sizesHtml = p.sizes.map((s, idx) => {
        const active = idx === 0 ? "active" : "";
        return `<button class="size-btn ${active}" onclick="selectSize(this, ${s.price}, ${s.ml})">${s.ml} мл</button>`;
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
      "offers": {
        "@type": "Offer",
        "url": pageUrl,
        "priceCurrency": "UAH",
        "price": priceStr,
        "availability": "https://schema.org/InStock",
        "seller": { "@type": "Organization", "name": "Aromaterapia ZT" }
      }
    };

    let html = fs.readFileSync(path.join(__dirname, "product-template.html"), "utf8");
    
    html = html.replace(/{{TITLE}}/g, esc(title))
               .replace(/{{DESCRIPTION}}/g, esc(description))
               .replace(/{{NAME}}/g, esc(name))
               .replace(/{{BRAND}}/g, esc(brand))
               .replace(/{{IMAGE}}/g, esc(p.image))
               .replace(/{{PRICE}}/g, priceStr)
               .replace(/{{SIZE}}/g, sizeStr)
               .replace(/{{SIZES_BUTTONS}}/g, sizesHtml)
               .replace(/{{ID}}/g, p.id)
               .replace(/{{ABOUT}}/g, esc(p.about || ""))
               .replace(/{{NOTES}}/g, esc(p.notes || ""))
               .replace(/{{JSON_LD}}/g, JSON.stringify(jsonLd))
               .replace(/{{URL}}/g, pageUrl);

    fs.writeFileSync(filePath, html);
    sitemapUrls.push(pageUrl);
    count++;
    
    if (count % 100 === 0) console.log(`Сгенерировано ${count} страниц...`);
  }

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://aromaterapiazt.com/</loc><priority>1.0</priority></url>
  <url><loc>https://aromaterapiazt.com/catalog.html</loc><priority>0.9</priority></url>
  ${sitemapUrls.map(u => `  <url><loc>${u}</loc><priority>0.8</priority></url>`).join("\n")}
</urlset>`;
  
  fs.writeFileSync(path.join(__dirname, "sitemap.xml"), sitemap);

  console.log(`Готово! Создано ${count} страниц и sitemap.xml`);
}

main().catch(console.error);
