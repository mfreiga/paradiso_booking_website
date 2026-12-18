import Link from "next/link";
import { DateTime } from "luxon";
import { prisma } from "@/lib/prisma";
import { isOwner, requireStaff, stylistScope } from "@/lib/auth-guard";
import { formatEur } from "@/lib/format";
import { emailTransport } from "@/lib/email";
import { setAppointmentStatus } from "./appointments/actions";
import { msUntil } from "@/lib/time";
import { adminLang } from "@/lib/admin-locale";
import { bi, fmtDate } from "@/lib/admin-i18n";
import { statusClass } from "./appointments/status";
import { BarberHome } from "./barber-home";

export const dynamic = "force-dynamic";

const TZ = "Europe/Berlin";
const ACTIVE = ["PENDING", "CONFIRMED"] as const;

const T = bi(
  {
    todayCount: "Termine heute",
    thisWeek: "Diese Woche",
    revenueWeek: "Umsatz Woche (ca.)",
    myRevenueWeek: "Mein Umsatz Woche (ca.)",
    reviewsOpen: "Bewertungen offen",
    title: "Übersicht",
    hello: (name: string) => `Hallo ${name}`,
    newBooking: "+ Termin eintragen",
    unconfirmed: (n: number) =>
      `${n === 1 ? "Bei 1 Buchung" : `Bei ${n} Buchungen`} ist die Bestätigungs-E-Mail nicht rausgegangen. Bitte die E-Mail-Einstellungen prüfen und die Kund:innen kurz anrufen oder anschreiben (unter `,
    unconfirmedEnd: ").",
    ownerOnly: "Diese Seite kann nur der Inhaber öffnen.",
    noCalendar: "Dein Zugang ist noch keinem Friseur-Kalender zugeordnet. Bitte beim Inhaber melden.",
    pushTip1: "Tipp: Unter ",
    pushTip2: " kannst du die App aufs Handy holen und Benachrichtigungen einschalten, dann siehst du neue Buchungen sofort.",
    emailOff: "E-Mails sind noch nicht eingerichtet: Kund:innen bekommen keine Bestätigung und du keine Info über neue Buchungen.",
    today: "Heute",
    dayView: "Tagesansicht",
    upNext: "Als Nächstes:",
    at: "bei",
    noneToday: "Heute keine Termine.",
    done: "Erledigt",
    noShow: "Nicht da",
    newBooked: "Neu gebucht",
    noOnline: "Noch keine Online-Buchungen.",
    fresh: "neu",
    cancelled: "abgesagt",
    allAppointments: "Alle Termine",
    weekView: "Wochenansicht",
    blocked: "Blockiert",
    manage: "Verwalten",
    nothingPlanned: "Nichts geplant.",
  },
  {
    todayCount: "مواعيد اليوم",
    thisWeek: "هذا الأسبوع",
    revenueWeek: "إيرادات الأسبوع (تقريباً)",
    myRevenueWeek: "إيراداتي هذا الأسبوع (تقريباً)",
    reviewsOpen: "تقييمات بانتظار المراجعة",
    title: "نظرة عامة",
    hello: (name: string) => `أهلاً ${name}`,
    newBooking: "+ إضافة موعد",
    unconfirmed: (n: number) =>
      `رسالة التأكيد بالبريد الإلكتروني لم تُرسل لـ ${n === 1 ? "حجز واحد" : `${n} حجوزات`}. يرجى فحص إعدادات البريد الإلكتروني والاتصال بالزبائن أو مراسلتهم (في `,
    unconfirmedEnd: ").",
    ownerOnly: "هذه الصفحة يفتحها المالك فقط.",
    noCalendar: "حسابك غير مربوط بتقويم حلاق بعد. يرجى مراجعة المالك.",
    pushTip1: "نصيحة: في ",
    pushTip2: " يمكنك تثبيت التطبيق على هاتفك وتفعيل الإشعارات، فترى الحجوزات الجديدة فوراً.",
    emailOff: "البريد الإلكتروني غير مُعدّ بعد: الزبائن لا يصلهم تأكيد، وأنت لا تصلك أخبار الحجوزات الجديدة.",
    today: "اليوم",
    dayView: "عرض اليوم",
    upNext: "التالي:",
    at: "عند",
    noneToday: "لا توجد مواعيد اليوم.",
    done: "تم",
    noShow: "لم يحضر",
    newBooked: "حجوزات جديدة",
    noOnline: "لا توجد حجوزات أونلاين بعد.",
    fresh: "جديد",
    cancelled: "ملغى",
    allAppointments: "كل المواعيد",
    weekView: "عرض الأسبوع",
    blocked: "أوقات محجوبة",
    manage: "إدارة",
    nothingPlanned: "لا شيء مخطط.",
  },
);

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ nur?: string }>;
}) {
  const staff = await requireStaff();
  const owner = isOwner(staff);
  const scope = stylistScope(staff); // barbers: their own column only
  const { nur } = await searchParams;
  // Barbers get their own, much simpler start page.
  if (!owner) return <BarberHome staff={staff} ownerOnlyHint={nur === "inhaber"} />;
  const { locale, c } = await adminLang();
  const t = T[locale];
  const now = DateTime.now().setZone(TZ);
  const todayStart = now.startOf("day");
  const weekStart = now.startOf("week");
  const utc = (d: DateTime) => d.toUTC().toJSDate();

  const [today, week, recent, offs, pendingReviews, unconfirmed, pushDevices] = await Promise.all([
    prisma.appointment.findMany({
      where: { ...scope, startAt: { gte: utc(todayStart), lt: utc(todayStart.plus({ days: 1 })) } },
      orderBy: { startAt: "asc" },
      include: { stylist: { select: { name: true } }, items: { select: { nameSnapshot: true } } },
    }),
    prisma.appointment.findMany({
      where: {
        ...scope,
        startAt: { gte: utc(weekStart), lt: utc(weekStart.plus({ days: 7 })) },
        status: { in: [...ACTIVE, "COMPLETED"] },
      },
      select: { startAt: true, totalPriceCents: true },
    }),
    prisma.appointment.findMany({
      where: { ...scope, source: "CUSTOMER" },
      orderBy: { createdAt: "desc" },
      take: 5,
      include: { stylist: { select: { name: true } } },
    }),
    prisma.timeOff.findMany({
      where: { ...scope, endAt: { gt: new Date() } },
      orderBy: { startAt: "asc" },
      take: 20,
      include: { stylist: { select: { name: true } } },
    }),
    owner ? prisma.review.count({ where: { status: "PENDING" } }) : Promise.resolve(0),
    // Online bookings of the last 2 weeks whose confirmation email never went out.
    prisma.appointment.count({
      where: {
        ...scope,
        source: "CUSTOMER",
        // Cancelled bookings don't need a confirmation any more.
        status: { in: ["PENDING", "CONFIRMED"] },
        customerEmail: { not: "" },
        confirmationSentAt: null,
        createdAt: { gte: utc(now.minus({ days: 14 })) },
        startAt: { gte: utc(now) },
      },
    }),
    // This person's own devices (shared owner login = devices without an account).
    prisma.pushSubscription.count({ where: { userId: staff.isEnvAdmin ? null : staff.id } }),
  ]);

  const z = (d: Date) => DateTime.fromJSDate(d).setZone(TZ);
  const hm = (d: Date) => z(d).toFormat("HH:mm");
  const todayActive = today.filter((a) => (ACTIVE as readonly string[]).includes(a.status) || a.status === "COMPLETED");
  const upNext = today.find((a) => (ACTIVE as readonly string[]).includes(a.status) && a.endAt > new Date());
  const weekRevenue = week.reduce((s, a) => s + a.totalPriceCents, 0);
  const perDay = Array.from({ length: 7 }, (_, i) => {
    const d = weekStart.plus({ days: i });
    return { d, n: week.filter((a) => z(a.startAt).hasSame(d, "day")).length };
  });

  // Same block for several barbers (e.g. salon closed) → one line.
  const blockGroups = new Map<string, { names: string[]; startAt: Date; endAt: Date; reason: string | null }>();
  for (const o of offs) {
    const key = `${o.startAt.toISOString()}|${o.endAt.toISOString()}|${o.reason ?? ""}`;
    const g = blockGroups.get(key) ?? { names: [], startAt: o.startAt, endAt: o.endAt, reason: o.reason };
    g.names.push(o.stylist.name);
    blockGroups.set(key, g);
  }
  const blocks = [...blockGroups.values()].slice(0, 4);

  const kpis = [
    { label: t.todayCount, value: String(todayActive.length), href: `/intern/calendar?view=day&date=${todayStart.toISODate()}` },
    { label: t.thisWeek, value: String(week.length), href: "/intern/calendar" },
    { label: owner ? t.revenueWeek : t.myRevenueWeek, value: formatEur(weekRevenue), href: "/intern/appointments" },
    ...(owner ? [{ label: t.reviewsOpen, value: String(pendingReviews), href: "/intern/reviews" }] : []),
  ];
  const card = "rounded-2xl border border-neutral-200 bg-white p-5";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{owner ? t.title : t.hello(staff.name)}</h1>
          <p className="mt-1 text-sm text-neutral-500">{fmtDate(now, locale, "day")}</p>
        </div>
        <div className="flex flex-wrap gap-2 text-sm">
          <Link href="/intern/appointments/new" className="rounded-lg bg-orange-500 px-4 py-2 font-medium text-white hover:bg-orange-600">
            {t.newBooking}
          </Link>
          <Link href="/intern/time-off" className="rounded-lg border border-neutral-300 bg-white px-4 py-2 hover:bg-neutral-100">
            {c.nav.timeOff}
          </Link>
          <Link href="/intern/calendar" className="rounded-lg border border-neutral-300 bg-white px-4 py-2 hover:bg-neutral-100">
            {c.nav.calendar}
          </Link>
        </div>
      </div>

      {emailTransport() !== "log" && unconfirmed > 0 && (
        <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {t.unconfirmed(unconfirmed)}
          <Link href="/intern/appointments" className="underline">
            {c.nav.appointments}
          </Link>
          {t.unconfirmedEnd}
        </p>
      )}
      {nur === "inhaber" && (
        <p className="rounded-xl border border-neutral-200 bg-white p-3 text-sm text-neutral-600">{t.ownerOnly}</p>
      )}
      {!owner && !staff.stylistId && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          {t.noCalendar}
        </p>
      )}
      {pushDevices === 0 && (
        <p className="rounded-xl border border-neutral-200 bg-white p-3 text-sm text-neutral-600">
          {t.pushTip1}
          <Link href="/intern/account" className="underline">
            {c.nav.account}
          </Link>
          {t.pushTip2}
        </p>
      )}
      {owner && emailTransport() === "log" && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          {t.emailOff}
        </p>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map((k) => (
          <Link key={k.label} href={k.href} className="rounded-2xl border border-neutral-200 bg-white p-4 transition hover:shadow">
            <div className="text-2xl font-semibold">{k.value}</div>
            <div className="mt-0.5 text-sm text-neutral-500">{k.label}</div>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Today */}
        <section className={`${card} lg:col-span-2`}>
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-semibold">{t.today}</h2>
            <Link href={`/intern/calendar?view=day&date=${todayStart.toISODate()}`} className="text-sm text-neutral-500 hover:text-neutral-900">
              {t.dayView} {c.more}
            </Link>
          </div>
          {upNext && (
            <p className="mt-2 text-sm text-neutral-600">
              {t.upNext} <strong>{hm(upNext.startAt)}</strong> {upNext.customerName} {t.at} {upNext.stylist.name}
            </p>
          )}
          <ul className="mt-3 divide-y divide-neutral-100">
            {today.length === 0 && <li className="py-3 text-sm text-neutral-400">{t.noneToday}</li>}
            {today.map((a) => (
              <li key={a.id} className={`flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5 ${a.status === "CANCELLED" ? "opacity-50" : ""}`}>
                <span className="w-24 shrink-0 text-sm font-semibold tabular-nums">
                  {hm(a.startAt)}–{hm(a.endAt)}
                </span>
                <Link href={`/intern/appointments/${a.id}`} className="min-w-0 flex-1 text-sm hover:text-orange-700">
                  <span className="font-medium">{a.customerName}</span>
                  <span className="text-neutral-500"> · {a.stylist.name} · {a.items.map((i) => i.nameSnapshot).join(", ")}</span>
                  {a.customerNote && <span className="block truncate text-xs text-amber-800">💬 {a.customerNote}</span>}
                </Link>
                <span className={`rounded-full px-2 py-0.5 text-xs ${statusClass[a.status] ?? ""}`}>{c.status[a.status] ?? a.status}</span>
                {(ACTIVE as readonly string[]).includes(a.status) && a.startAt <= new Date() && (
                  <div className="flex gap-1">
                    {(["COMPLETED", "NO_SHOW"] as const).map((s) => (
                      <form key={s} action={setAppointmentStatus}>
                        <input type="hidden" name="id" value={a.id} />
                        <input type="hidden" name="status" value={s} />
                        <button className="rounded border border-neutral-300 px-2 py-0.5 text-xs text-neutral-600 hover:bg-neutral-100">
                          {s === "COMPLETED" ? t.done : t.noShow}
                        </button>
                      </form>
                    ))}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>

        {/* Newest online bookings */}
        <section className={card}>
          <h2 className="text-lg font-semibold">{t.newBooked}</h2>
          <ul className="mt-3 space-y-2.5">
            {recent.length === 0 && <li className="text-sm text-neutral-400">{t.noOnline}</li>}
            {recent.map((a) => {
              const fresh = msUntil(a.createdAt) > -24 * 3600_000;
              return (
                <li key={a.id} className="text-sm">
                  <div className="flex items-center gap-2">
                    <Link href={`/intern/appointments/${a.id}`} className="font-medium hover:text-orange-700">
                      {a.customerName}
                    </Link>
                    {fresh && <span className="rounded-full bg-orange-100 px-1.5 text-[10px] font-semibold uppercase text-orange-700">{t.fresh}</span>}
                    {a.status === "CANCELLED" && <span className="text-xs text-red-600">{t.cancelled}</span>}
                  </div>
                  <div className="text-xs text-neutral-500">
                    {fmtDate(a.startAt, locale, "wdTime")} · {a.stylist.name}
                  </div>
                </li>
              );
            })}
          </ul>
          <Link href="/intern/appointments" className="mt-3 inline-block text-sm text-neutral-500 hover:text-neutral-900">
            {t.allAppointments} {c.more}
          </Link>
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* This week */}
        <section className={`${card} lg:col-span-2`}>
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-semibold">{t.thisWeek}</h2>
            <Link href="/intern/calendar" className="text-sm text-neutral-500 hover:text-neutral-900">
              {t.weekView} {c.more}
            </Link>
          </div>
          <div className="mt-3 grid grid-cols-7 gap-1.5">
            {perDay.map(({ d, n }) => {
              const isToday = d.hasSame(now, "day");
              return (
                <Link
                  key={d.toISODate()}
                  href={`/intern/calendar?view=day&date=${d.toISODate()}`}
                  className={`rounded-xl border p-2 text-center transition hover:border-orange-400 ${isToday ? "border-orange-300 bg-orange-50" : "border-neutral-200"} ${d < todayStart ? "opacity-50" : ""}`}
                >
                  <div className="text-xs text-neutral-500">{c.weekdaysShort[d.weekday]}</div>
                  <div className="text-sm font-medium">{locale === "ar" ? d.day : d.toFormat("dd.")}</div>
                  <div className={`mt-1 text-lg font-semibold ${n ? "" : "text-neutral-300"}`}>{n}</div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Blocked time */}
        <section className={card}>
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-semibold">{t.blocked}</h2>
            <Link href="/intern/time-off" className="text-sm text-neutral-500 hover:text-neutral-900">
              {t.manage} {c.more}
            </Link>
          </div>
          <ul className="mt-3 space-y-2 text-sm">
            {blocks.length === 0 && <li className="text-neutral-400">{t.nothingPlanned}</li>}
            {blocks.map((b) => (
              <li key={`${b.startAt.toISOString()}${b.reason}`}>
                <div className="font-medium">
                  {fmtDate(b.startAt, locale, "wd")}
                  {z(b.startAt).toFormat("HH:mm") !== "00:00" && `, ${hm(b.startAt)}–${hm(b.endAt)}`}
                </div>
                <div className="text-xs text-neutral-500">
                  {b.names.join(", ")}
                  {b.reason ? ` · ${b.reason}` : ""}
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
