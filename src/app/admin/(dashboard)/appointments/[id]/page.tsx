import Link from "next/link";
import { DateTime } from "luxon";
import { prisma } from "@/lib/prisma";
import { isOwner, requireAppointmentAccess } from "@/lib/auth-guard";
import { formatDuration, formatEur } from "@/lib/format";
import { msUntil } from "@/lib/time";
import { ConfirmButton } from "@/components/confirm-button";
import { saveAdminNote, setAppointmentStatus } from "../actions";
import { statusClass, statusLabel } from "../status";

export const dynamic = "force-dynamic";

const TZ = "Europe/Berlin";

/** Everything about one booking: contact, notes, history with this customer, actions. */
export default async function AppointmentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { staff } = await requireAppointmentAccess(id); // barbers: own appointments only (404 otherwise)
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

  const start = DateTime.fromJSDate(a.startAt).setZone(TZ).setLocale("de");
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
      <Link href="/admin/appointments" className="text-sm text-neutral-500 hover:text-neutral-900">
        ← Termine
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">
            {start.toFormat("cccc, d. LLLL")} · {start.toFormat("HH:mm")}–{end.toFormat("HH:mm")}
          </h1>
          <p className="mt-1 text-sm text-neutral-500">
            bei {a.stylist.name} · {formatDuration(a.totalDurationMinutes)} · {a.source === "ADMIN" ? "eingetragen" : "online gebucht"} am{" "}
            {DateTime.fromJSDate(a.createdAt).setZone(TZ).toFormat("dd.MM.yyyy, HH:mm")}
          </p>
        </div>
        <span className={`rounded-full px-3 py-1 text-sm ${statusClass[a.status] ?? ""}`}>{statusLabel[a.status] ?? a.status}</span>
      </div>

      {a.customerNote && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-amber-800">Anmerkung der Kund:in</div>
          <p className="mt-1 whitespace-pre-line text-sm text-amber-950">{a.customerNote}</p>
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <section className={card}>
          <h2 className="font-semibold">Kund:in</h2>
          <p className="mt-2 text-lg">{a.customerName}</p>
          <div className="mt-2 space-y-1 text-sm">
            {tel && (
              <a href={`tel:${tel}`} className="block text-orange-700 hover:underline">
                📞 {a.customerPhone}
              </a>
            )}
            {a.customerEmail && (
              <a href={`mailto:${a.customerEmail}`} className="block break-all text-orange-700 hover:underline">
                ✉️ {a.customerEmail}
              </a>
            )}
            <p className="text-neutral-500">Sprache: {a.locale === "en" ? "Englisch" : "Deutsch"}</p>
            {(visits > 0 || noShows > 0) && (
              <p className="text-neutral-500">
                {visits} frühere Besuche{noShows > 0 && <span className="text-red-700"> · {noShows}× nicht erschienen</span>}
              </p>
            )}
            {a.customerEmail && (
              <p className="text-xs text-neutral-400">
                Bestätigung {a.confirmationSentAt ? "verschickt ✓" : "nicht verschickt"}
                {a.reminderSentAt && " · Erinnerung verschickt ✓"}
              </p>
            )}
          </div>
        </section>

        <section className={card}>
          <h2 className="font-semibold">Leistungen</h2>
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
            Gesamt: {a.priceIsFrom ? "ab " : ""}
            {formatEur(a.totalPriceCents)}
          </p>
          {a.review && (
            <p className="mt-2 text-sm text-neutral-500">
              Bewertung: {"★".repeat(a.review.rating)} ({a.review.status === "PUBLISHED" ? "veröffentlicht" : "noch nicht freigegeben"})
            </p>
          )}
        </section>
      </div>

      {active && (
        <section className={card}>
          <h2 className="font-semibold">Aktionen</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {started ? (
              (["COMPLETED", "NO_SHOW"] as const).map((s) => (
                <form key={s} action={setAppointmentStatus}>
                  <input type="hidden" name="id" value={a.id} />
                  <input type="hidden" name="status" value={s} />
                  <button className={btn}>{s === "COMPLETED" ? "✓ Erledigt" : "Nicht erschienen"}</button>
                </form>
              ))
            ) : (
              <Link href={`/admin/appointments/${a.id}/move`} className={btn}>
                Verschieben
              </Link>
            )}
            <form action={setAppointmentStatus}>
              <input type="hidden" name="id" value={a.id} />
              <input type="hidden" name="status" value="CANCELLED" />
              <ConfirmButton
                message={`Termin von ${a.customerName} am ${start.toFormat("dd.MM.")} um ${start.toFormat("HH:mm")} absagen?${a.customerEmail && !started ? " Die Person bekommt eine E-Mail." : ""}`}
                className="rounded-lg border border-red-300 bg-white px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
              >
                Absagen
              </ConfirmButton>
            </form>
          </div>
        </section>
      )}

      <section className={card}>
        <h2 className="font-semibold">Interne Notiz</h2>
        <p className="mt-1 text-xs text-neutral-500">Nur im Adminbereich sichtbar, z. B. „Kommt 10 Min später“ oder „Farbe: 6.1 + 7.3“.</p>
        <form action={saveAdminNote} className="mt-2 space-y-2">
          <input type="hidden" name="id" value={a.id} />
          <textarea name="adminNote" defaultValue={a.adminNote ?? ""} rows={3} maxLength={1000} aria-label="Interne Notiz" className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm" />
          <button className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700">Notiz speichern</button>
        </form>
      </section>

      {history.length > 0 && (
        <section className={card}>
          <h2 className="font-semibold">Weitere Termine dieser Kund:in</h2>
          <ul className="mt-2 divide-y divide-neutral-100 text-sm">
            {history.map((h) => (
              <li key={h.id}>
                <Link href={`/admin/appointments/${h.id}`} className="flex items-center justify-between gap-3 py-2 hover:text-orange-700">
                  <span>
                    {DateTime.fromJSDate(h.startAt).setZone(TZ).setLocale("de").toFormat("ccc dd.MM.yyyy, HH:mm")} · {h.stylist.name}
                    {h.adminNote && <span className="text-neutral-400"> · 📝 {h.adminNote.slice(0, 40)}</span>}
                  </span>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${statusClass[h.status] ?? ""}`}>{statusLabel[h.status] ?? h.status}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
