const { chromium } = require("/opt/freecode-tools/node_modules/playwright");
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 950 } });
  await p.goto("http://127.0.0.1:3000/#/", { waitUntil: "networkidle" });
  await p.waitForTimeout(1200);
  const r = await p.evaluate(() => {
    const cs = (el) => (el ? getComputedStyle(el) : null);
    const h1 = document.querySelector("h1");
    const body = document.body;
    const aside = document.querySelector("aside");
    const card = document.querySelector(".card");
    const btn = document.querySelector(".btn-primary");
    const h1s = cs(h1);
    return {
      bodyBg: cs(body).backgroundColor,
      bodyFont: cs(body).fontFamily,
      h1Font: h1s?.fontFamily,
      h1Size: h1s?.fontSize,
      h1Color: h1s?.color,
      asideBg: cs(aside)?.backgroundColor,
      cardBg: cs(card)?.backgroundColor,
      cardRadius: cs(card)?.borderTopLeftRadius,
      btnBg: cs(btn)?.backgroundColor,
      brandVars: {
        b600: getComputedStyle(document.documentElement).getPropertyValue("--color-brand-600").trim(),
        canvas: getComputedStyle(document.documentElement).getPropertyValue("--color-canvas").trim(),
      },
      fontsLoaded: [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family).filter((v, i, a) => a.indexOf(v) === i),
    };
  });
  console.log(JSON.stringify(r, null, 1));
  await b.close();
})();
