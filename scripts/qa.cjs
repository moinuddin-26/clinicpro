const { chromium } = require("/opt/freecode-tools/node_modules/playwright");

const BASE = "http://127.0.0.1:3000";
const errors = [];
const results = [];

function check(name, ok, extra = "") {
  results.push({ name, ok, extra });
  console.log(`${ok ? "PASS" : "FAIL"} — ${name}${extra ? " :: " + extra : ""}`);
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(String(e)));

  // Dashboard
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  check("dashboard loads", await page.getByRole("heading", { name: /Good (morning|afternoon|evening)/ }).isVisible());
  check("stat cards present", (await page.locator(".card").count()) > 3);
  await page.screenshot({ path: "/tmp/shot-dashboard.png", fullPage: true });

  // Patients: register
  await page.getByRole("link", { name: "Patients" }).first().click();
  await page.waitForURL(/patients/);
  await page.getByRole("button", { name: /Add patient/ }).click();
  await page.fill("#p-name", "Test Patient QA");
  await page.fill("#p-age", "44");
  await page.fill("#p-phone", "+91 99999 11111");
  await page.fill("#p-email", "qa@test.com");
  await page.getByRole("button", { name: "Register patient" }).click();
  await page.waitForTimeout(400);
  check("new patient appears", await page.getByText("Test Patient QA").first().isVisible());

  // Persistence
  await page.reload({ waitUntil: "networkidle" });
  check("patient persists after reload", await page.getByText("Test Patient QA").first().isVisible());

  // Search
  await page.getByPlaceholder(/Search by name/).fill("Test Patient");
  await page.waitForTimeout(300);
  const rows = await page.locator("tbody tr").count();
  check("search narrows list", rows === 1, `rows=${rows}`);
  await page.getByPlaceholder(/Search by name/).fill("");

  // Patient detail
  await page.getByRole("button", { name: /Test Patient QA/ }).first().click();
  check("patient detail opens", await page.getByRole("dialog").isVisible());
  await page.getByLabel("Close dialog").click();

  // Book appointment for this patient
  await page.goto(BASE + "/appointments?new=1", { waitUntil: "networkidle" });
  check("booking dialog opens from link", await page.getByRole("dialog").isVisible());
  const pv = await page.locator("#a-patient option", { hasText: "Test Patient QA" }).first().getAttribute("value");
  await page.selectOption("#a-patient", pv);
  await page.selectOption("#a-doctor", { index: 1 });
  await page.fill("#a-reason", "QA consultation check");
  await page.getByRole("button", { name: "Confirm booking" }).click();
  await page.waitForTimeout(400);
  check("appointment appears on schedule", await page.getByText("QA consultation check").first().isVisible());
  await page.screenshot({ path: "/tmp/shot-appointments.png", fullPage: true });

  // Complete it
  const row = page.locator("li", { hasText: "QA consultation check" }).first();
  await row.getByLabel("Mark completed").click();
  await page.waitForTimeout(300);
  check("mark completed works", await page.locator("li", { hasText: "QA consultation check" }).getByText("Completed").first().isVisible());

  // Billing: create invoice
  await page.getByRole("link", { name: "Billing" }).first().click();
  await page.waitForURL(/billing/);
  await page.getByRole("heading", { name: "Billing" }).waitFor();
  await page.locator("tbody tr").first().waitFor();
  const invCountBefore = await page.locator("tbody tr").count();
  await page.getByRole("button", { name: /New invoice/ }).first().click();
  const iv = await page.locator("#i-patient option", { hasText: "Test Patient QA" }).first().getAttribute("value");
  await page.selectOption("#i-patient", iv);
  await page.selectOption("#i-doctor", { index: 1 });
  await page.fill('input[placeholder^="Description"]', "QA procedure");
  await page.locator('input[type="number"]').nth(0).fill("2");
  await page.locator('input[type="number"]').nth(1).fill("500");
  await page.selectOption("#i-status", "paid");
  await page.selectOption("#i-method", "UPI");
  await page.getByRole("button", { name: "Create invoice" }).click();
  await page.waitForTimeout(400);
  const invCountAfter = await page.locator("tbody tr").count();
  check("invoice created", invCountAfter === invCountBefore + 1, `${invCountBefore}->${invCountAfter}`);

  // Preview + print dialog
  await page.locator("tbody tr").first().getByLabel("View invoice").click();
  check("invoice preview opens", await page.getByText("ClinicPro").last().isVisible());
  await page.screenshot({ path: "/tmp/shot-invoice.png", fullPage: true });
  await page.getByLabel("Close dialog").click();

  // Doctors page
  await page.getByRole("link", { name: "Doctors" }).first().click();
  await page.waitForURL(/doctors/);
  await page.locator("article").first().waitFor();
  check("doctors list", (await page.locator("article").count()) >= 5);
  await page.screenshot({ path: "/tmp/shot-doctors.png", fullPage: true });

  // Mobile check
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  check("mobile dashboard renders", await page.getByRole("heading", { name: /Good (morning|afternoon|evening)/ }).isVisible());
  check("mobile bottom nav visible", await page.locator("nav.fixed.bottom-0").isVisible());
  await page.screenshot({ path: "/tmp/shot-mobile.png", fullPage: true });

  check("no console errors", errors.length === 0, errors.join(" | "));

  await browser.close();
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  if (failed.length) process.exit(1);
})();
