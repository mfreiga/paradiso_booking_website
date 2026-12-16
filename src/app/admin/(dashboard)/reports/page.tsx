import Link from "next/link";
import { requireAdmin } from "@/lib/auth-guard";
import { formatEur } from "@/lib/format";
import { summarize } from "@/lib/reports";
import { monthAppointments } from "@/lib/reports-data";

export const dynamic = "force-dynamic";

/** Owner's monthly overview per barber, plus the bookkeeping export. */
export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  await requireAdmin();
  const { month } = await searchParams;
  const { range, rows } = await monthAppointments(month);
  const s = summarize(rows);
  const card = "rounded-2xl border border-neutral-200 bg-white p-5";
  const btn = "rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-sm hover:bg-neutral-100";

  const kpis = [
    { label: "Umsatz (erledigt)", value: formatEur(s.total.revenue) },
    { label: "Termine erledigt", value: String(s.total.done) },
    { label: "Noch offen / geplant", value: `${s.total.open} · ${formatEur(s.total.openValue)}` },
    { label: "Nicht erschienen", value: `${s.total.noShow} (${s.noShowRate} %)` },
    { label: "Abgesagt", value: String(s.total.cancelled) },
    { label: "Online gebucht", value: `${s.onlineShare} %` },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Auswertung</h1>
          <p className="mt-1 text-sm text-neutral-500">{range.label}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/admin/reports?month=${range.prev}`} className={btn} aria-label="Vorheriger Monat">
            ←
          </Link>
          <Link href="/admin/reports" className={btn}>
            Dieser Monat
          </Link>
          <Link href={`/admin/reports?month=${range.next}`} className={btn} aria-label="Nächster Monat">
            →
          </Link>
          <a href={`/admin/reports/export?month=${range.key}`} className="rounded-lg bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-neutral-700">
            ⬇ CSV für die Buchhaltung
          </a>
        </div>
      </div>

      {s.pastUnmarked > 0 && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          {s.pastUnmarked} vergangene {s.pastUnmarked === 1 ? "Termin ist" : "Termine sind"} noch nicht als erledigt oder „nicht erschienen“ markiert
          und zählen deshalb noch nicht zum Umsatz. (Das passiert sonst automatisch ein paar Stunden danach.)
        </p>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-2xl border border-neutral-200 bg-white p-4">
            <div className="text-lg font-semibold">{k.value}</div>
            <div className="mt-0.5 text-xs text-neutral-500">{k.label}</div>
          </div>
        ))}
      </div>

      <section className={`${card} overflow-x-auto`}>
        <h2 className="font-semibold">Pro Friseur:in</h2>
        {s.barbers.length === 0 ? (
          <p className="mt-2 text-sm text-neutral-400">Keine Termine in diesem Monat.</p>
        ) : (
          <table className="mt-3 w-full min-w-[560px] text-sm">
            <thead className="text-left text-xs text-neutral-500">
              <tr>
                <th className="py-1.5 font-medium">Friseur:in</th>
                <th className="py-1.5 text-right font-medium">Erledigt</th>
                <th className="py-1.5 text-right font-medium">Umsatz</th>
                <th className="py-1.5 text-right font-medium">Ø pro Termin</th>
                <th className="py-1.5 text-right font-medium">Geplant</th>
                <th className="py-1.5 text-right font-medium">Nicht da</th>
                <th className="py-1.5 text-right font-medium">Abgesagt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 tabular-nums">
              {s.barbers.map((b) => (
                <tr key={b.name}>
                  <td className="py-2 font-medium">{b.name}</td>
                  <td className="py-2 text-right">{b.done}</td>
                  <td className="py-2 text-right">{formatEur(b.revenue)}</td>
                  <td className="py-2 text-right text-neutral-500">{b.done ? formatEur(Math.round(b.revenue / b.done)) : "–"}</td>
                  <td className="py-2 text-right text-neutral-500">{b.open}</td>
                  <td className={`py-2 text-right ${b.noShow ? "text-red-700" : "text-neutral-500"}`}>{b.noShow}</td>
                  <td className="py-2 text-right text-neutral-500">{b.cancelled}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {s.topServices.length > 0 && (
        <section className={card}>
          <h2 className="font-semibold">Beliebteste Leistungen</h2>
          <ul className="mt-3 space-y-1.5 text-sm">
            {s.topServices.map(([name, v]) => (
              <li key={name} className="flex justify-between gap-3">
                <span>{name}</span>
                <span className="tabular-nums text-neutral-500">
                  {v.count}× · {formatEur(v.revenue)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="text-xs text-neutral-500">
        Umsatz = Summe der als erledigt markierten Termine laut Preisliste (bei „ab“-Preisen der Mindestpreis). Trinkgeld und
        Kassenabweichungen sind nicht enthalten. Die CSV enthält keine Namen oder Kontaktdaten.
      </p>
    </div>
  );
}
