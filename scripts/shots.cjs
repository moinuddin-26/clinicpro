const { chromium } = require("/opt/freecode-tools/node_modules/playwright");
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 950 } });
  await p.goto("http://127.0.0.1:3000/#/", { waitUntil: "networkidle" });
  await p.waitForTimeout(1200);
  await p.screenshot({ path: "/tmp/t-dashboard.png", fullPage: true });
  for (const page of ["appointments", "patients", "doctors", "billing"]) {
    await p.goto(`http://127.0.0.1:3000/#/${page}`, { waitUntil: "networkidle" });
    await p.waitForTimeout(700);
    await p.screenshot({ path: `/tmp/t-${page}.png`, fullPage: true });
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await p.goto("http://127.0.0.1:3000/#/", { waitUntil: "networkidle" });
  await p.waitForTimeout(700);
  await p.screenshot({ path: "/tmp/t-mobile.png", fullPage: true });
  await b.close();
})();
