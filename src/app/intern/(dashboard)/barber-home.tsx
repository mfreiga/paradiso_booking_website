import Link from "next/link";
import { DateTime } from "luxon";
import { prisma } from "@/lib/prisma";
import type { Staff } from "@/lib/auth-guard";
import { setAppointmentStatus } from "./appointments/actions";
import { statusClass } from "./appointments/status";
import { adminLang } from "@/lib/admin-locale";
import { bi, fmtDate } from "@/lib/admin-i18n";

// The barber's start page, kept as plain as possible: today and the next
// days as one list, two big buttons. No numbers, no revenue, no charts —
// the owner's overview has all that.

const TZ = "Europe/Berlin";
const DAYS_AHEAD = 7;

const T = bi(
  {
    hello: (name: string) => `Hallo ${name}`,
    newBooking: "+ Termin eintragen",
    today: "Heute",
    count: (n: number) => (n === 1 ? "1 Termin" : `${n} Termine`),
    noneToday: "Heute keine Termine.",
    next: "Nächste Tage",
    noneNext: "In den nächsten 7 Tagen nichts gebucht.",
    call: "Anrufen",
    done: "Erledigt",
    noShow: "Nicht da",
    fullCalendar: "Ganzer Kalender",
    ownerOnly: "Diese Seite kann nur der Inhaber öffnen.",
    noCalendar: "Dein Zugang ist noch keinem Kalender zugeordnet. Bitte beim Inhaber melden.",
    pushTip: "Tipp: Unter „Mein Konto“ Benachrichtigungen einschalten – dann piept das Handy bei jeder neuen Buchung.",
  },
  {
    hello: (name: string) => `أهلاً ${name}`,
    newBooking: "+ إضافة موعد",
    today: "اليوم",
    count: (n: number) => (n === 1 ? "موعد واحد" : `${n} مواعيد`),
    noneToday: "لا توجد مواعيد اليوم.",
    next: "الأيام القادمة",
    noneNext: "لا حجوزات في الأيام السبعة القادمة.",
    call: "اتصال",
    done: "تم",
    noShow: "لم يحضر",
    fullCalendar: "التقويم الكامل",
    ownerOnly: "هذه الصفحة يفتحها المالك فقط.",
    noCalendar: "حسابك غير مربوط بتقويم بعد. يرجى مراجعة المالك.",
    pushTip: "نصيحة: فعّل الإشعارات في «حسابي» – فيرنّ الهاتف عند كل حجز جديد.",
  },
);

export async function BarberHome({ staff, ownerOnlyHint }: { staff: Staff; ownerOnlyHint: boolean }) {
  const { locale, c } = await adminLang();
  const t = T[locale];
  const now = DateTime.now().setZone(TZ);
  const todayStart = now.startOf("day");
  const utc = (d: DateTime) => d.toUTC().toJSDate();

  const [appts, pushDevices] = await Promise.all([
    prisma.appointment.findMany({
      where: {
        stylistId: staff.stylistId ?? "__none__",
        status: { not: "CANCELLED" },
        startAt: { gte: utc(todayStart), lt: utc(todayStart.plus({ days: DAYS_AHEAD + 1 })) },
      },
      orderBy: { startAt: "asc" },
      select: {
        id: true, startAt: true, endAt: true, status: true, customerName: true, customerPhone: true, customerNote: true,
        items: { select: { nameSnapshot: true } },
      },
    }),
    prisma.pushSubscription.count({ where: { userId: staff.id } }),
  ]);

  const z = (d: Date) => DateTime.fromJSDate(d).setZone(TZ);
  const hm = (d: Date) => z(d).toFormat("HH:mm");
  const today = appts.filter((a) => z(a.startAt).hasSame(now, "day"));
  const later = new Map<string, typeof appts>();
  for (const a of appts) {
    const key = z(a.startAt).toISODate()!;
    if (key === now.toISODate()) continue;
    later.set(key, [...(later.get(key) ?? []), a]);
  }
  const big = "flex flex-1 items-center justify-center rounded-xl px-4 py-3 text-center text-base font-medium";

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">{t.hello(staff.name)}</h1>
        <p className="mt-0.5 text-neutral-500">{fmtDate(now, locale, "day")}</p>
      </div>

      <div className="flex gap-2">
        <Link href="/intern/appointments/new" className={`${big} bg-orange-500 text-white hover:bg-orange-600`}>
          {t.newBooking}
        </Link>
        <Link href="/intern/time-off" className={`${big} border border-neutral-300 bg-white hover:bg-neutral-100`}>
          {c.nav.timeOff}
        </Link>
      </div>

      {ownerOnlyHint && <p className="rounded-xl border border-neutral-200 bg-white p-3 text-sm text-neutral-600">{t.ownerOnly}</p>}
      {!staff.stylistId && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{t.noCalendar}</p>
      )}
      {pushDevices === 0 && (
        <Link href="/intern/account" className="block rounded-xl border border-neutral-200 bg-white p-3 text-sm text-neutral-600">
          🔔 {t.pushTip}
        </Link>
      )}

      {/* Today */}
      <section className="rounded-2xl border border-neutral-200 bg-white p-4">
        <h2 className="flex items-baseline justify-between text-lg font-semibold">
          {t.today}
          {today.length > 0 && <span className="text-sm font-normal text-neutral-500">{t.count(today.length)}</span>}
        </h2>
        <ul className="mt-2 divide-y divide-neutral-100">
          {today.length === 0 && <li className="py-3 text-neutral-400">{t.noneToday}</li>}
          {today.map((a) => {
            const active = a.status === "PENDING" || a.status === "CONFIRMED";
            return (
              <li key={a.id} className={`py-3 ${active ? "" : "opacity-60"}`}>
                <div className="flex items-start gap-3">
                  <span className="w-14 shrink-0 text-lg font-semibold tabular-nums">{hm(a.startAt)}</span>
                  <Link href={`/intern/appointments/${a.id}`} className="min-w-0 flex-1">
                    <div className="text-base font-medium">{a.customerName}</div>
                    <div className="text-sm text-neutral-500">
                      {a.items.map((i) => i.nameSnapshot).join(", ")} · {c.duration(Math.round((a.endAt.getTime() - a.startAt.getTime()) / 60000))}
                    </div>
                    {a.customerNote && <div className="mt-0.5 text-sm text-amber-800">💬 {a.customerNote}</div>}
                  </Link>
                  {a.customerPhone && (
                    <a
                      href={`tel:${a.customerPhone.replace(/[^\d+]/g, "")}`}
                      aria-label={t.call}
                      className="shrink-0 rounded-full border border-neutral-300 px-3 py-1.5 text-lg leading-none hover:bg-neutral-100"
                    >
                      📞
                    </a>
                  )}
                </div>
                {active && a.startAt <= new Date() ? (
                  <div className="mt-2 flex gap-2 ps-[4.25rem]">
                    {(["COMPLETED", "NO_SHOW"] as const).map((s) => (
                      <form key={s} action={setAppointmentStatus}>
                        <input type="hidden" name="id" value={a.id} />
                        <input type="hidden" name="status" value={s} />
                        <button className="rounded-lg border border-neutral-300 px-3 py-1.5 text-sm text-neutral-700 hover:bg-neutral-100">
                          {s === "COMPLETED" ? `✓ ${t.done}` : t.noShow}
                        </button>
                      </form>
                    ))}
                  </div>
                ) : (
                  !active && (
                    <div className="mt-1 ps-[4.25rem]">
                      <span className={`rounded-full px-2 py-0.5 text-xs ${statusClass[a.status] ?? ""}`}>{c.status[a.status] ?? a.status}</span>
                    </div>
                  )
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {/* Next days */}
      <section className="rounded-2xl border border-neutral-200 bg-white p-4">
        <h2 className="text-lg font-semibold">{t.next}</h2>
        {later.size === 0 && <p className="py-3 text-neutral-400">{t.noneNext}</p>}
        <div className="mt-1 space-y-3">
          {[...later.entries()].map(([day, list]) => (
            <div key={day}>
              <h3 className="border-b border-neutral-100 pb-1 pt-2 text-sm font-semibold text-neutral-500">
                {fmtDate(DateTime.fromISO(day, { zone: TZ }), locale, "day")}
              </h3>
              <ul>
                {list.map((a) => (
                  <li key={a.id}>
                    <Link href={`/intern/appointments/${a.id}`} className="flex gap-3 py-2 hover:text-orange-700">
                      <span className="w-14 shrink-0 font-semibold tabular-nums">{hm(a.startAt)}</span>
                      <span className="min-w-0 flex-1">
                        <span className="font-medium">{a.customerName}</span>
                        <span className="text-sm text-neutral-500"> · {a.items.map((i) => i.nameSnapshot).join(", ")}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <Link href="/intern/calendar" className="block text-center text-sm text-neutral-500 hover:text-neutral-900">
        {t.fullCalendar} {c.more}
      </Link>
    </div>
  );
}
