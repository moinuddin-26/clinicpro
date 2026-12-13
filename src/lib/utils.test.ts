import { expect, test } from "vitest";
import {
  addDays,
  formatDate,
  formatTime,
  initials,
  invoiceTotal,
  money,
  monthKey,
  weekday,
} from "../lib/utils";
import { seedData } from "../lib/seed";

test("invoice totals apply tax on the line-item subtotal", () => {
  const totals = invoiceTotal({
    items: [
      { qty: 1, unitPrice: 600 },
      { qty: 2, unitPrice: 250 },
    ],
    taxPercent: 5,
  });
  expect(totals.subtotal).toBe(1100);
  expect(totals.tax).toBe(55);
  expect(totals.total).toBe(1155);
});

test("invoice total with zero tax equals subtotal", () => {
  const totals = invoiceTotal({ items: [{ qty: 3, unitPrice: 100 }], taxPercent: 0 });
  expect(totals.total).toBe(300);
});

test("date helpers move forward and back across month boundaries", () => {
  expect(addDays("2026-01-31", 1)).toBe("2026-02-01");
  expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
});

test("display formatters are stable", () => {
  expect(formatTime("09:00")).toBe("9:00 AM");
  expect(formatTime("13:30")).toBe("1:30 PM");
  expect(formatTime("00:15")).toBe("12:15 AM");
  expect(formatTime("12:00")).toBe("12:00 PM");
  expect(initials("Ananya Sharma")).toBe("AS");
  expect(initials("Aarav")).toBe("A");
  expect(weekday("2026-11-17")).toBe("Tuesday");
  expect(monthKey("2026-11-17")).toBe("2026-11");
  expect(formatDate("2026-11-17")).toBe("17 Nov 2026");
  expect(money(1500)).toContain("1,500");
});

test("seed data is internally consistent", () => {
  const patientIds = new Set(seedData.patients.map((p) => p.id));
  const doctorIds = new Set(seedData.doctors.map((d) => d.id));
  expect(seedData.patients.length).toBeGreaterThan(0);
  expect(seedData.doctors.length).toBeGreaterThan(0);
  for (const appointment of seedData.appointments) {
    expect(patientIds.has(appointment.patientId)).toBe(true);
    expect(doctorIds.has(appointment.doctorId)).toBe(true);
    expect(appointment.time).toMatch(/^\d{2}:\d{2}$/);
  }
  for (const invoice of seedData.invoices) {
    expect(patientIds.has(invoice.patientId)).toBe(true);
    expect(invoice.items.length).toBeGreaterThan(0);
    expect(invoiceTotal(invoice).total).toBeGreaterThan(0);
  }
  const numbers = seedData.invoices.map((i) => i.number);
  expect(new Set(numbers).size).toBe(numbers.length);
});
