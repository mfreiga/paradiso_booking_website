import { DateTime } from "luxon";

// Monthly figures for the owner (Admin → Auswertung) and the bookkeeping CSV.
// Pure functions (no database) so they are unit-tested; loading: reports-data.ts.
const TZ = "Europe/Berlin";

/** "YYYY-MM" → the month's range in shop time (invalid/missing = current month). */
export function monthRange(month?: string) {
  const start = (month && /^\d{4}-\d{2}$/.test(month) ? DateTime.fromISO(`${month}-01`, { zone: TZ }) : DateTime.now().setZone(TZ)).startOf("month");
  return {
    key: start.toFormat("yyyy-MM"),
    label: start.setLocale("de").toFormat("LLLL yyyy"),
    from: start.toUTC().toJSDate(),
    to: start.plus({ months: 1 }).toUTC().toJSDate(),
    prev: start.minus({ months: 1 }).toFormat("yyyy-MM"),
    next: start.plus({ months: 1 }).toFormat("yyyy-MM"),
  };
}

/** One appointment as the report needs it (loaded in reports-data.ts). */
export interface MonthRow {
  startAt: Date;
  status: string;
  source: string;
  totalPriceCents: number;
  priceIsFrom: boolean;
  stylistId: string;
  stylist: { name: string };
  items: { nameSnapshot: string; variantLabelSnapshot: string | null; priceCentsSnapshot: number }[];
}

/** Done = revenue. Booked = still upcoming (or not yet marked). */
export function summarize(rows: MonthRow[], now = new Date()) {
  const by = new Map<string, { name: string; done: number; revenue: number; open: number; openValue: number; noShow: number; cancelled: number }>();
  const services = new Map<string, { count: number; revenue: number }>();
  let online = 0;
  for (const a of rows) {
    const b = by.get(a.stylistId) ?? { name: a.stylist.name, done: 0, revenue: 0, open: 0, openValue: 0, noShow: 0, cancelled: 0 };
    if (a.status === "COMPLETED") {
      b.done++;
      b.revenue += a.totalPriceCents;
      for (const i of a.items) {
        const s = services.get(i.nameSnapshot) ?? { count: 0, revenue: 0 };
        s.count++;
        s.revenue += i.priceCentsSnapshot;
        services.set(i.nameSnapshot, s);
      }
    } else if (a.status === "NO_SHOW") b.noShow++;
    else if (a.status === "CANCELLED") b.cancelled++;
    else {
      b.open++;
      b.openValue += a.totalPriceCents;
    }
    if (a.status !== "CANCELLED" && a.source === "CUSTOMER") online++;
    by.set(a.stylistId, b);
  }
  const barbers = [...by.values()].sort((x, y) => y.revenue - x.revenue);
  const total = barbers.reduce(
    (t, b) => ({ done: t.done + b.done, revenue: t.revenue + b.revenue, open: t.open + b.open, openValue: t.openValue + b.openValue, noShow: t.noShow + b.noShow, cancelled: t.cancelled + b.cancelled }),
    { done: 0, revenue: 0, open: 0, openValue: 0, noShow: 0, cancelled: 0 },
  );
  const notCancelled = rows.length - total.cancelled;
  return {
    barbers,
    total,
    onlineShare: notCancelled ? Math.round((online / notCancelled) * 100) : 0,
    noShowRate: total.done + total.noShow ? Math.round((total.noShow / (total.done + total.noShow)) * 100) : 0,
    topServices: [...services.entries()].sort((a, b) => b[1].count - a[1].count).slice(0, 8),
    pastUnmarked: rows.filter((a) => (a.status === "CONFIRMED" || a.status === "PENDING") && a.startAt < now).length,
  };
}

const STATUS_DE: Record<string, string> = {
  PENDING: "offen",
  CONFIRMED: "gebucht",
  COMPLETED: "erledigt",
  CANCELLED: "abgesagt",
  NO_SHOW: "nicht erschienen",
};

/** Spreadsheet-safe cell: quotes, and a leading ' so "=..." can never run as a formula. */
function cell(v: string): string {
  const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return `"${safe.replace(/"/g, '""')}"`;
}

/**
 * Bookkeeping CSV (Excel-friendly: `;`, comma decimals, UTF-8 BOM). No customer
 * names or contact data — the tax advisor only needs date, barber, service, amount.
 */
export function toCsv(rows: MonthRow[]): string {
  const head = ["Datum", "Uhrzeit", "Friseur", "Leistungen", "Betrag EUR", "Preis ab", "Status", "Quelle"];
  const lines = rows.map((a) => {
    const t = DateTime.fromJSDate(a.startAt).setZone(TZ);
    return [
      t.toFormat("dd.MM.yyyy"),
      t.toFormat("HH:mm"),
      a.stylist.name,
      a.items.map((i) => i.nameSnapshot + (i.variantLabelSnapshot && i.variantLabelSnapshot !== "Standard" ? ` (${i.variantLabelSnapshot})` : "")).join(", "),
      (a.totalPriceCents / 100).toFixed(2).replace(".", ","),
      a.priceIsFrom ? "ja" : "",
      STATUS_DE[a.status] ?? a.status,
      a.source === "ADMIN" ? "eingetragen" : "online",
    ]
      .map(cell)
      .join(";");
  });
  return "﻿" + [head.map(cell).join(";"), ...lines].join("\r\n") + "\r\n";
}
