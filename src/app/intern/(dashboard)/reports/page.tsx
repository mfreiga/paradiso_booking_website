import Link from "next/link";
import { requireAdmin } from "@/lib/auth-guard";
import { formatEur } from "@/lib/format";
import { summarize } from "@/lib/reports";
import { monthAppointments } from "@/lib/reports-data";

import { adminLang } from "@/lib/admin-locale";
import { bi, fmtDate } from "@/lib/admin-i18n";

export const dynamic = "force-dynamic";

const T = bi(
  {
    revenue: "Umsatz (erledigt)",
    done: "Termine erledigt",
    open: "Noch offen / geplant",
    noShow: "Nicht erschienen",
    cancelled: "Abgesagt",
    online: "Online gebucht",
    prev: "Vorheriger Monat",
    thisMonth: "Dieser Monat",
    next: "Nächster Monat",
    csv: "⬇ CSV für die Buchhaltung",
    unmarked: (n: number) =>
      `${n} vergangene ${n === 1 ? "Termin ist" : "Termine sind"} noch nicht als erledigt oder „nicht erschienen“ markiert und zählen deshalb noch nicht zum Umsatz. (Das passiert sonst automatisch ein paar Stunden danach.)`,
    perBarber: "Pro Friseur:in",
    noAppts: "Keine Termine in diesem Monat.",
    cols: ["Friseur:in", "Erledigt", "Umsatz", "Ø pro Termin", "Geplant", "Nicht da", "Abgesagt"],
    top: "Beliebteste Leistungen",
    footnote:
      "Umsatz = Summe der als erledigt markierten Termine laut Preisliste (bei „ab“-Preisen der Mindestpreis). Trinkgeld und Kassenabweichungen sind nicht enthalten. Die CSV enthält keine Namen oder Kontaktdaten.",
  },
  {
    revenue: "الإيرادات (المنجزة)",
    done: "مواعيد منجزة",
    open: "مفتوحة / مخططة",
    noShow: "لم يحضر",
    cancelled: "ملغاة",
    online: "حُجزت أونلاين",
    prev: "الشهر السابق",
    thisMonth: "هذا الشهر",
    next: "الشهر التالي",
    csv: "⬇ ملف CSV للمحاسبة",
    unmarked: (n: number) =>
      `${n === 1 ? "موعد سابق واحد لم يُعلَّم" : `${n} مواعيد سابقة لم تُعلَّم`} بعد كـ«تم» أو «لم يحضر»، لذلك لا تُحسب في الإيرادات بعد. (وإلا يحدث هذا تلقائياً بعد بضع ساعات.)`,
    perBarber: "حسب الحلاق",
    noAppts: "لا توجد مواعيد في هذا الشهر.",
    cols: ["الحلاق", "منجزة", "الإيرادات", "المتوسط للموعد", "مخططة", "لم يحضر", "ملغاة"],
    top: "الخدمات الأكثر طلباً",
    footnote:
      "الإيرادات = مجموع المواعيد المعلّمة كـ«تم» حسب قائمة الأسعار (لأسعار «من» يُحسب أقل سعر). البقشيش وفروقات الصندوق غير محسوبة. ملف CSV لا يحتوي على أسماء أو بيانات اتصال.",
  },
);

/** Owner's monthly overview per barber, plus the bookkeeping export. */
export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  await requireAdmin();
  const { month } = await searchParams;
  const { range, rows } = await monthAppointments(month);
  const s = summarize(rows);
  const { locale, c } = await adminLang();
  const t = T[locale];
  const [colBarber, colDone, colRevenue, colAvg, colOpen, colNoShow, colCancelled] = t.cols;
  const card = "rounded-2xl border border-neutral-200 bg-white p-5";
  const btn = "rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-sm hover:bg-neutral-100";

  const kpis = [
    { label: t.revenue, value: formatEur(s.total.revenue) },
    { label: t.done, value: String(s.total.done) },
    { label: t.open, value: `${s.total.open} · ${formatEur(s.total.openValue)}` },
    { label: t.noShow, value: `${s.total.noShow} (${s.noShowRate} %)` },
    { label: t.cancelled, value: String(s.total.cancelled) },
    { label: t.online, value: `${s.onlineShare} %` },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{c.nav.reports}</h1>
          <p className="mt-1 text-sm text-neutral-500">{fmtDate(range.from, locale, "month")}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/intern/reports?month=${range.prev}`} className={btn} aria-label={t.prev}>
            {c.prev}
          </Link>
          <Link href="/intern/reports" className={btn}>
            {t.thisMonth}
          </Link>
          <Link href={`/intern/reports?month=${range.next}`} className={btn} aria-label={t.next}>
            {c.next}
          </Link>
          <a href={`/intern/reports/export?month=${range.key}`} className="rounded-lg bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-neutral-700">
            {t.csv}
          </a>
        </div>
      </div>

      {s.pastUnmarked > 0 && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          {t.unmarked(s.pastUnmarked)}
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
        <h2 className="font-semibold">{t.perBarber}</h2>
        {s.barbers.length === 0 ? (
          <p className="mt-2 text-sm text-neutral-400">{t.noAppts}</p>
        ) : (
          <table className="mt-3 w-full min-w-[560px] text-sm">
            <thead className="text-start text-xs text-neutral-500">
              <tr>
                <th className="py-1.5 text-start font-medium">{colBarber}</th>
                <th className="py-1.5 text-end font-medium">{colDone}</th>
                <th className="py-1.5 text-end font-medium">{colRevenue}</th>
                <th className="py-1.5 text-end font-medium">{colAvg}</th>
                <th className="py-1.5 text-end font-medium">{colOpen}</th>
                <th className="py-1.5 text-end font-medium">{colNoShow}</th>
                <th className="py-1.5 text-end font-medium">{colCancelled}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 tabular-nums">
              {s.barbers.map((b) => (
                <tr key={b.name}>
                  <td className="py-2 font-medium">{b.name}</td>
                  <td className="py-2 text-end">{b.done}</td>
                  <td className="py-2 text-end">{formatEur(b.revenue)}</td>
                  <td className="py-2 text-end text-neutral-500">{b.done ? formatEur(Math.round(b.revenue / b.done)) : "–"}</td>
                  <td className="py-2 text-end text-neutral-500">{b.open}</td>
                  <td className={`py-2 text-end ${b.noShow ? "text-red-700" : "text-neutral-500"}`}>{b.noShow}</td>
                  <td className="py-2 text-end text-neutral-500">{b.cancelled}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {s.topServices.length > 0 && (
        <section className={card}>
          <h2 className="font-semibold">{t.top}</h2>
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
        {t.footnote}
      </p>
    </div>
  );
}
