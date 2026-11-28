const admin = require("firebase-admin");
const fs = require("fs");
const path = require("path");

// Ключ Firebase берётся из переменной окружения (в GitHub мы её настроим)
const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

// Функция для создания "красивого" URL из названия (латиница, цифры, дефисы)
function slugify(text) {
  return text.toString().toLowerCase()
    .replace(/[^a-z0-9\u0400-\u04FF]+/g, '-') // оставляем буквы и цифры
    .replace(/^-+|-+$/g, '')
    .substring(0, 60);
}

// Экранирование для HTML
function esc(s) {
  return String(s || '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

async function main() {
  console.log("Начинаю генерацию страниц...");
  
  // Создаём папку product, если её нет
  const outDir = path.join(__dirname, "product");
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir);

  // Забираем все товары из Firebase
  const snapshot = await db.collection("products").get();
  
  let count = 0;
  const sitemapUrls = [];

  for (const doc of snapshot.docs) {
    const p = doc.data();
    
    // Пропускаем скрытые товары
    if (p.hidden) continue;

    // Формируем URL страницы
    const slug = slugify(p.name || p.id) + "-" + p.id;
    const fileName = slug + ".html";
    const filePath = path.join(outDir, fileName);
    const pageUrl = `https://aromaterapiazt.com/product/${fileName}`;

    // Собираем данные для SEO
    const brand = p.brand || "";
    const name = p.name || "Аромат";
    const isCosmetic = p.isCosmetics || p.category === "cosmetics";
    
    let priceStr = "";
    let sizeStr = "";
    if (isCosmetic) {
      priceStr = p.finalPrice || p.price || 0;
      sizeStr = "Косметика";
    } else if (p.sizes && p.sizes.length) {
      // Берём минимальную цену из размеров
      const minPrice = Math.min(...p.sizes.map(s => s.price || 0));
      priceStr = minPrice;
      sizeStr = "від " + p.sizes[0].ml + " мл";
    }

    const title = `${brand} ${name} — купити в Житомирі | Aromaterapia ZT`;
    const description = `${name} від ${brand}. Ціна від ${priceStr} грн. ${isCosmetic ? 'Косметика' : 'Нішева парфумерія'} з доставкою по Україні.`;

    // JSON-LD для Google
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

    // Читаем шаблон и подставляем данные
    let html = fs.readFileSync(path.join(__dirname, "product-template.html"), "utf8");
    
    html = html.replace(/{{TITLE}}/g, esc(title))
               .replace(/{{DESCRIPTION}}/g, esc(description))
               .replace(/{{NAME}}/g, esc(name))
               .replace(/{{BRAND}}/g, esc(brand))
               .replace(/{{IMAGE}}/g, esc(p.image))
               .replace(/{{PRICE}}/g, priceStr)
               .replace(/{{SIZE}}/g, sizeStr)
               .replace(/{{ABOUT}}/g, esc(p.about || ""))
               .replace(/{{NOTES}}/g, esc(p.notes || ""))
               .replace(/{{JSON_LD}}/g, JSON.stringify(jsonLd))
               .replace(/{{URL}}/g, pageUrl);

    fs.writeFileSync(filePath, html);
    sitemapUrls.push(pageUrl);
    count++;
    
    if (count % 100 === 0) console.log(`Сгенерировано ${count} страниц...`);
  }

  // Генерируем sitemap.xml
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
