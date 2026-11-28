<!DOCTYPE html>
<html lang="uk">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{{TITLE}}</title>
  <meta name="description" content="{{DESCRIPTION}}">
  <link rel="canonical" href="{{URL}}">
  <link rel="icon" href="/logo1.jpg">
  <link href="https://fonts.googleapis.com/css2?family=Oswald:wght@300;400;500;600&family=Jost:wght@300;400;500;600&display=swap" rel="stylesheet">
  <script type="application/ld+json">{{JSON_LD}}</script>
  <style>
    /* ТВОИ СТИЛИ ИЗ MODAL.JS (выдрал все нужное) */
    :root { --gold: #b58a2e; --gold-d: #8a6717; --ink: #141414; --muted: #85817a; --bg: #fff; --soft: #f5f5f5; --line: #e9e9e9; --text-muted: #85817a; --text: #141414; --pm-bg: #fff; --pm-fill: #f5f5f5; --pm-hair: #e9e9e9; --pm-pill: #fff; --pm-sel: #141414; --pm-sel-t: #fff; --pm-acc: #8a6717; --pm-ease: cubic-bezier(.2,.8,.2,1); }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Jost', sans-serif; color: var(--ink); background: var(--bg); line-height: 1.5; }
    a { text-decoration: none; color: inherit; }

    .header { padding: 20px; text-align: center; border-bottom: 2px solid var(--gold); }
    .header img { height: 60px; }

    /* Сетка страницы (как .pm в модалке) */
    .page-container { max-width: 1100px; margin: 40px auto; padding: 0 20px; display: grid; grid-template-columns: 1.05fr 1fr; gap: 40px; align-items: center; }
    
    /* Фото (как .pm-stage) */
    .pm-stage { position: relative; display: grid; place-items: center; min-height: 560px; overflow: hidden; isolation: isolate; background: radial-gradient(120% 90% at 50% 40%,#fff 0%,#f5f5f5 60%,#ececec 100%); border-radius: 36px; }
    .pm-word { position: absolute; left: 0; right: 0; top: 12%; text-align: center; z-index: 0; pointer-events: none; font-family: 'Oswald', sans-serif; font-weight: 700; font-size: clamp(80px,11vw,170px); line-height: 1; text-transform: uppercase; white-space: nowrap; color: transparent; -webkit-text-stroke: 1.5px rgba(181,138,46,.4); }
    .pm-arch { position: absolute; left: 17%; bottom: 0; width: 66%; height: 80%; border-radius: 999px 999px 0 0; background: linear-gradient(180deg,rgba(0,0,0,.06),rgba(0,0,0,0)); z-index: 0; }
    .fl { position: relative; z-index: 2; display: flex; align-items: center; justify-content: center; height: 500px; }
    .bt { max-width: 100%; max-height: 100%; object-fit: contain; mix-blend-mode: multiply; }

    /* Инфо (как .pinfo) */
    .pinfo { display: flex; flex-direction: column; padding: 20px 0; }
    .brand-n { font-family: 'Jost', sans-serif; font-weight: 400; font-size: 12px; letter-spacing: 3px; text-transform: uppercase; color: var(--text-muted); margin: 0 0 10px; }
    h1 { font-family: 'Oswald', sans-serif; font-size: 46px; line-height: 1; font-weight: 600; margin: 0; padding-right: 44px; text-transform: uppercase; color: var(--text); }
    .price { font-family: 'Oswald', sans-serif; font-weight: 500; font-size: 34px; line-height: 1; padding: 0; margin-top: 20px; color: var(--text); }

    /* Кнопки размеров (как в модалке) */
    .chips.pm-chips { display: flex; flex-wrap: wrap; gap: 10px; margin: 22px 0 0; padding: 0; }
    .pm-chips .chip { position: relative; flex: 0 0 auto; width: 92px; min-height: 114px; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 10px; padding: 14px 6px 12px; border-radius: 22px; border: 1px solid var(--pm-hair); background: var(--pm-pill); color: var(--text); font-family: 'Jost', sans-serif; line-height: 1; white-space: nowrap; cursor: pointer; transition: all .3s var(--pm-ease); }
    .pm-chips .chip.on { background: var(--pm-sel); color: var(--pm-sel-t); border-color: transparent; box-shadow: 0 16px 30px -14px rgba(0,0,0,.6); }
    .pm-ico { display: flex; align-items: flex-end; justify-content: center; width: 100%; height: 50px; }
    .pm-ico.full img { display: block; height: 100%; width: auto; max-width: 56px; object-fit: contain; }
    .pm-vial { display: block; overflow: visible; }
    .pm-vial .pv-cap { fill: var(--gold); }
    .pm-vial .pv-neck { fill: currentColor; opacity: .45; }
    .pm-vial .pv-body { fill: currentColor; fill-opacity: .07; stroke: currentColor; stroke-opacity: .8; stroke-width: 1.5; }
    .pm-vial .pv-liq { fill: var(--gold); }
    .pm-vial .pv-sh { fill: none; stroke: #fff; stroke-width: 1.4; stroke-linecap: round; opacity: .55; }
    .pm-tx { display: flex; flex-direction: column; align-items: center; gap: 5px; text-align: center; }
    .pm-tx b { font-weight: 500; font-size: 15px; letter-spacing: .2px; }
    .pm-tx i { font-style: normal; font-weight: 400; font-size: 9.5px; letter-spacing: 1.2px; text-transform: uppercase; opacity: .55; }

    /* Кнопка купить */
    .prow { display: flex; flex-wrap: nowrap; align-items: center; gap: 10px; margin-top: 22px; }
    .add { flex: 1 1 auto; height: 56px; padding: 0 22px; border: 0; border-radius: 999px; display: inline-flex; align-items: center; justify-content: center; gap: 10px; background: var(--pm-sel); color: var(--pm-sel-t); font-family: 'Jost', sans-serif; font-weight: 500; font-size: 16.5px; cursor: pointer; transition: transform .3s var(--pm-ease); }
    .add:hover { transform: scale(.97); }

    /* Секции с текстом */
    .dt { margin: 12px 0 0; padding: 16px 18px 18px; border: 0; border-radius: 22px; background: var(--pm-fill); }
    .dt h6 { margin: 0 0 10px; font-family: 'Jost', sans-serif; font-weight: 500; font-size: 11.5px; letter-spacing: 1.8px; text-transform: uppercase; color: var(--pm-acc); }
    .dt p { margin: 0; font-family: 'Jost', sans-serif; font-weight: 400; font-size: 15.5px; line-height: 1.6; color: var(--text); opacity: .82; white-space: pre-wrap; }

    @media (max-width: 768px) {
      .page-container { grid-template-columns: 1fr; }
      .pm-stage { min-height: 400px; }
      h1 { font-size: 34px; }
    }
  </style>
</head>
<body>
  <header class="header">
    <a href="/index.html"><img src="/logo1.jpg" alt="Aromaterapia ZT"></a>
  </header>

  <div class="page-container">
    <div class="pm-stage">
      <span class="pm-word">{{WORD}}</span>
      <span class="pm-arch"></span>
      <span class="fl">
        <img class="bt" src="{{IMAGE}}" alt="{{BRAND}} {{NAME}}">
      </span>
    </div>

    <div class="pinfo">
      <div class="brand-n">{{BRAND}}</div>
      <h1>{{NAME}}</h1>
      
      <div class="price">{{PRICE}} грн</div>

      <div class="chips pm-chips">
        {{SIZES_BUTTONS}}
      </div>

      <div class="prow">
        <button class="add" onclick="addToCart()">Додати в кошик</button>
      </div>

      <div class="dt">
        <h6>Про аромат</h6>
        <p>{{ABOUT}}</p>
      </div>

      <div class="dt">
        <h6>Ноти</h6>
        <p>{{NOTES}}</p>
      </div>
    </div>
  </div>

  <script>
    let currentSize = null;
    let currentPrice = {{PRICE}};
    
    function selectSize(btn, price, ml) {
      document.querySelectorAll('.chip').forEach(b => b.classList.remove('on'));
      btn.classList.add('on');
      currentSize = ml;
      currentPrice = price;
      document.querySelector('.price').innerHTML = price + ' грн';
    }
    
    function addToCart() {
      const product = {
        id: "{{ID}}",
        name: "{{NAME}}",
        brand: "{{BRAND}}",
        image: "{{IMAGE}}",
        ml: currentSize || "{{SIZE}}",
        price: currentPrice,
        qty: 1,
        discount: 0
      };
      let cart = JSON.parse(localStorage.getItem('cart') || '[]');
      const existing = cart.find(i => i.id === product.id && i.ml === product.ml);
      if (existing) existing.qty++;
      else cart.push(product);
      localStorage.setItem('cart', JSON.stringify(cart));
      alert('Додано в кошик!');
    }
  </script>
</body>
</html>
