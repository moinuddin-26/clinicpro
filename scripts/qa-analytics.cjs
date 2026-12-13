const { chromium } = require("/opt/freecode-tools/node_modules/playwright");
const BASE = "http://127.0.0.1:3000";
const results = [];
const check = (n, ok, extra = "") => {
  results.push(ok);
  console.log(`${ok ? "PASS" : "FAIL"} — ${n}${extra ? " :: " + extra : ""}`);
};

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 950 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(String(e)));
  p.on("console", (m) => m.type() === "error" && errors.push(m.text()));

  await p.goto(BASE + "/analytics", { waitUntil: "networkidle" });
  await p.waitForTimeout(1200);

  check("analytics page renders", await p.getByRole("heading", { name: "Analytics" }).isVisible());
  check("KPI cards", (await p.getByText("Revenue lost to no-shows").count()) === 1);
  check("insights present", (await p.getByText(/No-show rate is/).count()) >= 1);
  check("monthly chart svg", (await p.locator(".recharts-surface").count()) >= 3);
  check("model metrics", await p.getByText(/Random Forest/).first().isVisible());
  check("doctor table rows", (await p.locator("tbody tr").count()) >= 5);

  // Charts gallery with images
  await p.getByRole("button", { name: /Show charts/ }).click();
  await p.waitForTimeout(900);
  const imgs = await p.locator('img[src*="analytics/"]').count();
  check("python chart images loaded", imgs === 5, `imgs=${imgs}`);
  const broken = await p.evaluate(() =>
    [...document.querySelectorAll('img[src*="analytics/"]')].filter((i) => !i.complete || i.naturalWidth === 0).length,
  );
  check("no broken chart images", broken === 0, `broken=${broken}`);
  await p.screenshot({ path: "/tmp/a-analytics.png", fullPage: true });

  // Nav wiring
  await p.goto(BASE + "/", { waitUntil: "networkidle" });
  await p.waitForTimeout(700);
  await p.getByRole("link", { name: "Analytics" }).first().click();
  await p.waitForTimeout(800);
  check("nav link to analytics", p.url().includes("/analytics"));

  // Mobile
  await p.setViewportSize({ width: 390, height: 844 });
  await p.goto(BASE + "/analytics", { waitUntil: "networkidle" });
  await p.waitForTimeout(900);
  const overflow = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check("no horizontal overflow on mobile", overflow <= 1, `overflow=${overflow}`);
  await p.screenshot({ path: "/tmp/a-analytics-mobile.png", fullPage: true });

  check("no console errors", errors.length === 0, errors.slice(0, 2).join(" | "));

  await b.close();
  const failed = results.filter((r) => !r).length;
  console.log(`\n${results.length - failed}/${results.length} checks passed`);
  if (failed) process.exit(1);
})();
