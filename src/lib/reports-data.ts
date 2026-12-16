import { prisma } from "./prisma";
import { monthRange, type MonthRow } from "./reports";

/** All appointments of one month (shop time), shaped for summarize()/toCsv(). */
export async function monthAppointments(month?: string): Promise<{ range: ReturnType<typeof monthRange>; rows: MonthRow[] }> {
  const r = monthRange(month);
  const rows = await prisma.appointment.findMany({
    where: { startAt: { gte: r.from, lt: r.to } },
    orderBy: { startAt: "asc" },
    select: {
      startAt: true,
      status: true,
      source: true,
      totalPriceCents: true,
      priceIsFrom: true,
      stylistId: true,
      stylist: { select: { name: true } },
      items: { select: { nameSnapshot: true, variantLabelSnapshot: true, priceCentsSnapshot: true } },
    },
  });
  return { range: r, rows };
}


