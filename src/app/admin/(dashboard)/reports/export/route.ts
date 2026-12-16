import { getStaff } from "@/lib/auth-guard";
import { toCsv } from "@/lib/reports";
import { monthAppointments } from "@/lib/reports-data";

export const dynamic = "force-dynamic";

/** Owner-only CSV download of one month's appointments (no customer data). */
export async function GET(req: Request) {
  const staff = await getStaff();
  if (!staff) return new Response("Bitte anmelden.", { status: 401 });
  if (staff.role !== "OWNER") return new Response("Nur für den Inhaber.", { status: 403 });

  const month = new URL(req.url).searchParams.get("month") ?? undefined;
  const { range, rows } = await monthAppointments(month);
  return new Response(toCsv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="paradiso-termine-${range.key}.csv"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
