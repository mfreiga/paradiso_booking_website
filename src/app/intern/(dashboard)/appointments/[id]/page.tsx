import Link from "next/link";
import { DateTime } from "luxon";
import { prisma } from "@/lib/prisma";
import { isOwner, requireAppointmentAccess } from "@/lib/auth-guard";
import { formatEur } from "@/lib/format";
import { msUntil } from "@/lib/time";
import { ConfirmButton } from "@/components/confirm-button";
import { saveAdminNote, setAppointmentStatus } from "../actions";
import { statusClass } from "../status";
import { adminLang } from "@/lib/admin-locale";
import { bi, fmtDate, inLang } from "@/lib/admin-i18n";

export const dynamic = "force-dynamic";

const TZ = "Europe/Berlin";

const T = bi(
  {
    at: "bei",
    entered: "eingetragen",
    online: "online gebucht",
    on: "am",
    customerNote: "Anmerkung der Kund:in",
    customer: "Kund:in",
    language: "Sprache",
    langNames: { de: "Deutsch", en: "Englisch" } as Record<string, string>,
    visits: (n: number) => `${n} frühere Besuche`,
    noShows: (n: number) => `${n}× nicht erschienen`,
    confirmation: "Bestätigung",
    sent: "verschickt ✓",
    notSent: "nicht verschickt",
    reminderSent: "Erinnerung verschickt ✓",
    services: "Leistungen",
    total: "Gesamt:",
    from: "ab ",
    review: "Bewertung:",
    published: "veröffentlicht",
    notReleased: "noch nicht freigegeben",
    actions: "Aktionen",
    done: "✓ Erledigt",
    noShow: "Nicht erschienen",
    move: "Verschieben",
    cancel: "Absagen",
    cancelAsk: (name: string, date: string, time: string, mail: boolean) =>
      `Termin von ${name} am ${date} um ${time} absagen?${mail ? " Die Person bekommt eine E-Mail." : ""}`,
    note: "Interne Notiz",
    noteHint: "Nur im Adminbereich sichtbar, z. B. „Kommt 10 Min später“ oder „Farbe: 6.1 + 7.3“.",
    saveNote: "Notiz speichern",
    history: "Weitere Termine dieser Kund:in",
  },
  {
    at: "عند",
    entered: "أُضيف يدوياً",
    online: "حُجز أونلاين",
    on: "في",
    customerNote: "ملاحظة الزبون",
    customer: "الزبون",
    language: "اللغة",
    langNames: { de: "الألمانية", en: "الإنجليزية" },
    visits: (n: number) => `${n} زيارات سابقة`,
    noShows: (n: number) => `لم يحضر ${n} مرات`,
    confirmation: "التأكيد",
    sent: "أُرسل ✓",
    notSent: "لم يُرسل",
    reminderSent: "التذكير أُرسل ✓",
    services: "الخدمات",
    total: "المجموع:",
    from: "من ",
    review: "التقييم:",
    published: "منشور",
    notReleased: "لم يُنشر بعد",
    actions: "إجراءات",
    done: "✓ تم",
    noShow: "لم يحضر",
    move: "تغيير الموعد",
    cancel: "إلغاء",
    cancelAsk: (name: string, date: string, time: string, mail: boolean) =>
      `إلغاء موعد ${name} يوم ${date} الساعة ${time}؟${mail ? " سيصل الزبون بريد إلكتروني بذلك." : ""}`,
    note: "ملاحظة داخلية",
    noteHint: "تظهر فقط في لوحة الإدارة، مثلاً «سيتأخر 10 دقائق» أو «اللون: 6.1 + 7.3».",
    saveNote: "حفظ الملاحظة",
    history: "مواعيد أخرى لهذا الزبون",
  },
);

/** Everything about one booking: contact, notes, history with this customer, actions. */
export default async function AppointmentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { staff } = await requireAppointmentAccess(id); // barbers: own appointments only (404 otherwise)
  const { locale, c } = await adminLang();
  const t = T[locale];
  const a = await prisma.appointment.findUniqueOrThrow({
    where: { id },
    include: { stylist: { select: { name: true } }, items: true, review: { select: { rating: true, status: true } } },
  });

  // Earlier/later bookings of the same person — a barber only sees their own.
  const contact = [
    ...(a.customerEmail ? [{ customerEmail: a.customerEmail }] : []),
    ...(a.customerPhone ? [{ customerPhone: a.customerPhone }] : []),
  ];
  const history = contact.length
    ? await prisma.appointment.findMany({
        where: { id: { not: a.id }, OR: contact, ...(isOwner(staff) ? {} : { stylistId: a.stylistId }) },
        orderBy: { startAt: "desc" },
        take: 10,
        include: { stylist: { select: { name: true } } },
      })
    : [];

  const start = inLang(DateTime.fromJSDate(a.startAt).setZone(TZ), locale);
  const end = DateTime.fromJSDate(a.endAt).setZone(TZ);
  const active = a.status === "PENDING" || a.status === "CONFIRMED";
  const started = msUntil(a.startAt) <= 0;
  const visits = history.filter((h) => h.status === "COMPLETED").length;
  const noShows = history.filter((h) => h.status === "NO_SHOW").length;
  const card = "rounded-2xl border border-neutral-200 bg-white p-5";
  const btn = "rounded-lg border border-neutral-300 bg-white px-4 py-2 text-sm font-medium hover:bg-neutral-100";
  const tel = a.customerPhone.replace(/[^\d+]/g, "");

  return (
    <div className="max-w-3xl space-y-5">
      <Link href="/intern/appointments" className="text-sm text-neutral-500 hover:text-neutral-900">
        {c.back} {c.nav.appointments}
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">
            {fmtDate(start, locale, "day")} · {start.toFormat("HH:mm")}–{end.toFormat("HH:mm")}
          </h1>
          <p className="mt-1 text-sm text-neutral-500">
            {t.at} {a.stylist.name} · {c.duration(a.totalDurationMinutes)} · {a.source === "ADMIN" ? t.entered : t.online} {t.on}{" "}
            {fmtDate(a.createdAt, locale, "dmy")} {DateTime.fromJSDate(a.createdAt).setZone(TZ).toFormat("HH:mm")}
          </p>
        </div>
        <span className={`rounded-full px-3 py-1 text-sm ${statusClass[a.status] ?? ""}`}>{c.status[a.status] ?? a.status}</span>
      </div>

      {a.customerNote && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-amber-800">{t.customerNote}</div>
          <p className="mt-1 whitespace-pre-line text-sm text-amber-950">{a.customerNote}</p>
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <section className={card}>
          <h2 className="font-semibold">{t.customer}</h2>
          <p className="mt-2 text-lg">{a.customerName}</p>
          <div className="mt-2 space-y-1 text-sm">
            {tel && (
              <a href={`tel:${tel}`} className="block text-orange-700 hover:underline">
                📞 <span dir="ltr">{a.customerPhone}</span>
              </a>
            )}
            {a.customerEmail && (
              <a href={`mailto:${a.customerEmail}`} className="block break-all text-orange-700 hover:underline">
                ✉️ {a.customerEmail}
              </a>
            )}
            <p className="text-neutral-500">
              {t.language}: {t.langNames[a.locale] ?? a.locale}
            </p>
            {(visits > 0 || noShows > 0) && (
              <p className="text-neutral-500">
                {t.visits(visits)}
                {noShows > 0 && <span className="text-red-700"> · {t.noShows(noShows)}</span>}
              </p>
            )}
            {a.customerEmail && (
              <p className="text-xs text-neutral-400">
                {t.confirmation} {a.confirmationSentAt ? t.sent : t.notSent}
                {a.reminderSentAt && ` · ${t.reminderSent}`}
              </p>
            )}
          </div>
        </section>

        <section className={card}>
          <h2 className="font-semibold">{t.services}</h2>
          <ul className="mt-2 space-y-1 text-sm">
            {a.items.map((i) => (
              <li key={i.id} className="flex justify-between gap-3">
                <span>
                  {i.nameSnapshot}
                  {i.variantLabelSnapshot && i.variantLabelSnapshot !== "Standard" ? ` (${i.variantLabelSnapshot})` : ""}
                </span>
                <span className="shrink-0 text-neutral-500">{formatEur(i.priceCentsSnapshot)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 border-t border-neutral-100 pt-2 text-sm font-medium">
            {t.total} {a.priceIsFrom ? t.from : ""}
            {formatEur(a.totalPriceCents)}
          </p>
          {a.review && (
            <p className="mt-2 text-sm text-neutral-500">
              {t.review} {"★".repeat(a.review.rating)} ({a.review.status === "PUBLISHED" ? t.published : t.notReleased})
            </p>
          )}
        </section>
      </div>

      {active && (
        <section className={card}>
          <h2 className="font-semibold">{t.actions}</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {started ? (
              (["COMPLETED", "NO_SHOW"] as const).map((s) => (
                <form key={s} action={setAppointmentStatus}>
                  <input type="hidden" name="id" value={a.id} />
                  <input type="hidden" name="status" value={s} />
                  <button className={btn}>{s === "COMPLETED" ? t.done : t.noShow}</button>
                </form>
              ))
            ) : (
              <Link href={`/intern/appointments/${a.id}/move`} className={btn}>
                {t.move}
              </Link>
            )}
            <form action={setAppointmentStatus}>
              <input type="hidden" name="id" value={a.id} />
              <input type="hidden" name="status" value="CANCELLED" />
              <ConfirmButton
                message={t.cancelAsk(a.customerName, fmtDate(start, locale, "dm"), start.toFormat("HH:mm"), Boolean(a.customerEmail) && !started)}
                className="rounded-lg border border-red-300 bg-white px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
              >
                {t.cancel}
              </ConfirmButton>
            </form>
          </div>
        </section>
      )}

      <section className={card}>
        <h2 className="font-semibold">{t.note}</h2>
        <p className="mt-1 text-xs text-neutral-500">{t.noteHint}</p>
        <form action={saveAdminNote} className="mt-2 space-y-2">
          <input type="hidden" name="id" value={a.id} />
          <textarea name="adminNote" defaultValue={a.adminNote ?? ""} rows={3} maxLength={1000} aria-label={t.note} className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm" />
          <button className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700">{t.saveNote}</button>
        </form>
      </section>

      {history.length > 0 && (
        <section className={card}>
          <h2 className="font-semibold">{t.history}</h2>
          <ul className="mt-2 divide-y divide-neutral-100 text-sm">
            {history.map((h) => (
              <li key={h.id}>
                <Link href={`/intern/appointments/${h.id}`} className="flex items-center justify-between gap-3 py-2 hover:text-orange-700">
                  <span>
                    {fmtDate(h.startAt, locale, "wdYearTime")} · {h.stylist.name}
                    {h.adminNote && <span className="text-neutral-400"> · 📝 {h.adminNote.slice(0, 40)}</span>}
                  </span>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${statusClass[h.status] ?? ""}`}>{c.status[h.status] ?? h.status}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
