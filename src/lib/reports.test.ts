import { describe, expect, it } from "vitest";
import { monthRange, summarize, toCsv, type MonthRow } from "./reports";

const row = (p: Partial<MonthRow>): MonthRow => ({
  startAt: new Date("2026-11-10T09:00:00Z"),
  status: "COMPLETED",
  source: "CUSTOMER",
  totalPriceCents: 1600,
  priceIsFrom: false,
  stylistId: "s1",
  stylist: { name: "Steven" },
  items: [{ nameSnapshot: "Schneiden", variantLabelSnapshot: "Standard", priceCentsSnapshot: 1600 }],
  ...p,
});

describe("monthRange", () => {
  it("uses Munich month boundaries", () => {
    const r = monthRange("2026-11");
    expect(r.from.toISOString()).toBe("2026-10-31T23:00:00.000Z"); // 1 Nov 00:00 CET
    expect(r.prev).toBe("2026-10");
    expect(r.next).toBe("2026-12");
  });
  it("falls back to the current month for bad input", () => {
    expect(monthRange("nope").key).toMatch(/^\d{4}-\d{2}$/);
  });
});

describe("summarize", () => {
  it("counts revenue only for completed, per barber", () => {
    const s = summarize(
      [
        row({}),
        row({ status: "NO_SHOW" }),
        row({ status: "CANCELLED" }),
        row({ status: "CONFIRMED", startAt: new Date("2099-01-01T00:00:00Z"), source: "ADMIN" }),
        row({ stylistId: "s2", stylist: { name: "Melina" }, totalPriceCents: 4600 }),
      ],
      new Date("2026-11-15T00:00:00Z"),
    );
    expect(s.total.revenue).toBe(6200);
    expect(s.total.done).toBe(2);
    expect(s.total.noShow).toBe(1);
    expect(s.total.open).toBe(1);
    expect(s.barbers[0].name).toBe("Melina"); // sorted by revenue
    expect(s.noShowRate).toBe(33);
    expect(s.onlineShare).toBe(75); // 3 of 4 non-cancelled were online
  });
});

describe("toCsv", () => {
  it("is Excel-friendly and contains no customer data", () => {
    const csv = toCsv([row({})]);
    expect(csv.startsWith("﻿")).toBe(true);
    expect(csv).toContain('"10.11.2026";"10:00";"Steven";"Schneiden";"16,00"');
    expect(csv).not.toMatch(/@|customer/i);
  });
  it("neutralises formula injection", () => {
    const csv = toCsv([row({ items: [{ nameSnapshot: "=HYPERLINK(\"x\")", variantLabelSnapshot: "Standard", priceCentsSnapshot: 0 }] })]);
    expect(csv).toContain(`"'=HYPERLINK(""x"")"`);
  });
});
