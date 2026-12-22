import Link from "next/link";
import { DateTime } from "luxon";
import { prisma } from "@/lib/prisma";
import { isOwner, requireStaff, stylistScope } from "@/lib/auth-guard";
import { createTimeOff, deleteTimeOff } from "./actions";
import { adminLang } from "@/lib/admin-locale";
import { bi, datePattern, inLang, type AdminLocale } from "@/lib/admin-i18n";

export const dynamic = "force-dynamic";

const TZ = "Europe/Berlin";

const T = bi(
  {
    errors: {
      date: "Bitte ein gültiges Datum wählen.",
      time: "Bitte eine gültige Uhrzeit wählen.",
      range: "Das Ende muss nach dem Beginn liegen (höchstens ein Jahr).",
      barber: "Bitte eine:n Friseur:in wählen.",
    } as Record<string, string>,
    allDay: "ganztägig",
    intro1:
      "Urlaub, Krankheit, Pausen oder geschlossene Tage. Gesperrte Zeiten werden online nicht mehr angeboten. Telefonische Buchungen trägst du am besten als ",
    introLink: "neuen Termin",
    intro2: " ein.",
    saved: "Gespeichert.",
    who: "Wer?",
    choose: "Bitte wählen…",
    allClosed: "Alle Friseur:innen (Salon geschlossen)",
    fromDate: "Von (Datum)",
    toDate: "Bis (Datum)",
    sameDay: "Leer = gleicher Tag",
    fromTime: "Ab Uhrzeit",
    toTime: "Bis Uhrzeit",
    noTimes: "Ohne Uhrzeiten = ganztägig",
    reason: "Grund (optional, nur intern)",
    reasonEx: "z. B. Urlaub, Arzttermin",
    block: "Zeit sperren",
    planned: "Geplant",
    none: "Keine Abwesenheiten geplant.",
    all: "Alle Friseur:innen",
    remove: "Aufheben",
    conflicts1: (n: number) =>
      `⚠ ${n === 1 ? "1 bestehender Termin liegt" : `${n} bestehende Termine liegen`} in diesem Zeitraum. Bitte die Kund:innen informieren und unter `,
    conflicts2: " absagen.",
  },
  {
    errors: {
      date: "يرجى اختيار تاريخ صحيح.",
      time: "يرجى اختيار وقت صحيح.",
      range: "يجب أن تكون النهاية بعد البداية (سنة واحدة كحد أقصى).",
      barber: "يرجى اختيار الحلاق.",
    },
    allDay: "طوال اليوم",
    intro1: "إجازة، مرض، استراحة أو أيام إغلاق. الأوقات المحجوبة لا تظهر للحجز أونلاين. الحجوزات بالهاتف الأفضل تضيفها كـ",
    introLink: "موعد جديد",
    intro2: ".",
    saved: "تم الحفظ.",
    who: "مين؟",
    choose: "يرجى الاختيار…",
    allClosed: "كل الحلاقين (المحل مغلق)",
    fromDate: "من (تاريخ)",
    toDate: "إلى (تاريخ)",
    sameDay: "فارغ = نفس اليوم",
    fromTime: "من الساعة",
    toTime: "إلى الساعة",
    noTimes: "بدون ساعات = طوال اليوم",
    reason: "السبب (اختياري، داخلي فقط)",
    reasonEx: "مثلاً إجازة، موعد طبيب",
    block: "حجب الوقت",
    planned: "المخطط",
    none: "لا توجد غيابات مخططة.",
    all: "كل الحلاقين",
    remove: "إلغاء الحجب",
    conflicts1: (n: number) =>
      `⚠ ${n === 1 ? "يوجد موعد واحد" : `توجد ${n} مواعيد`} في هذه الفترة. يرجى إبلاغ الزبائن وإلغاء المواعيد في `,
    conflicts2: ".",
  },
);

/** "Mi 24.12. ganztägig", "Mo 22.12. – Mi 24.12. ganztägig", "Di 03.11. 15:00 – 15:30" … */
function formatRange(startAt: Date, endAt: Date, locale: AdminLocale): string {
  const s = inLang(DateTime.fromJSDate(startAt).setZone(TZ), locale);
  const e = inLang(DateTime.fromJSDate(endAt).setZone(TZ), locale);
  const allDay = T[locale].allDay;
  const day = (d: DateTime) => d.toFormat(datePattern[locale].wd);
  const wholeDays = s.toFormat("HH:mm") === "00:00" && e.toFormat("HH:mm") === "00:00";
  if (wholeDays) {
    const last = e.minus({ days: 1 });
    return s.hasSame(last, "day")
      ? `${day(s)} ${allDay}`
      : `${day(s)} – ${day(last)} ${allDay}`;
  }
  return s.hasSame(e, "day")
    ? `${day(s)} ${s.toFormat("HH:mm")} – ${e.toFormat("HH:mm")}`
    : `${day(s)} ${s.toFormat("HH:mm")} – ${day(e)} ${e.toFormat("HH:mm")}`;
}

export default async function TimeOffPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; saved?: string }>;
}) {
  const staff = await requireStaff();
  const owner = isOwner(staff);
  const sp = await searchParams;
  const { locale, c } = await adminLang();
  const t = T[locale];
  const now = new Date();

  const [stylists, entries] = await Promise.all([
    prisma.stylist.findMany({
      where: { isActive: true, ...(owner ? {} : { id: staff.stylistId ?? "__none__" }) },
      orderBy: { displayOrder: "asc" },
      select: { id: true, name: true },
    }),
    prisma.timeOff.findMany({
      where: { endAt: { gt: now }, ...stylistScope(staff) },
      orderBy: { startAt: "asc" },
      include: { stylist: { select: { name: true } } },
    }),
  ]);

  // "All barbers" creates one row per barber — show those as a single entry.
  const groups = new Map<string, { ids: string[]; stylistIds: string[]; names: string[]; startAt: Date; endAt: Date; reason: string | null }>();
  for (const e of entries) {
    const key = `${e.startAt.toISOString()}|${e.endAt.toISOString()}|${e.reason ?? ""}`;
    const g = groups.get(key) ?? { ids: [], stylistIds: [], names: [], startAt: e.startAt, endAt: e.endAt, reason: e.reason };
    g.ids.push(e.id);
    g.stylistIds.push(e.stylistId);
    g.names.push(e.stylist.name);
    groups.set(key, g);
  }
  const list = await Promise.all(
    [...groups.values()].map(async (g) => ({
      ...g,
      conflicts: await prisma.appointment.count({
        where: {
          stylistId: { in: g.stylistIds },
          status: { in: ["PENDING", "CONFIRMED"] },
          startAt: { lt: g.endAt },
          endAt: { gt: g.startAt },
        },
      }),
    })),
  );

  const today = DateTime.now().setZone(TZ).toISODate() ?? "";
  const input =
    "mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-orange-500";

  return (
    <div>
      <h1 className="text-2xl font-semibold">{c.nav.timeOff}</h1>
      <p className="mt-1 text-sm text-neutral-500">
        {t.intro1}
        <Link href="/intern/appointments/new" className="underline hover:text-neutral-900">
          {t.introLink}
        </Link>
        {t.intro2}
      </p>

      {sp.error && t.errors[sp.error] && (
        <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{t.errors[sp.error]}</p>
      )}
      {sp.saved && (
        <p className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-700">{t.saved}</p>
      )}

      <form action={createTimeOff} className="mt-6 grid gap-4 rounded-2xl border border-neutral-200 bg-white p-4 sm:grid-cols-2">
        <label className="text-sm font-medium text-neutral-700 sm:col-span-2">
          {t.who}
          <select name="stylistId" required defaultValue={owner ? "" : (staff.stylistId ?? "")} className={input}>
            {owner && (
              <>
                <option value="" disabled>
                  {t.choose}
                </option>
                <option value="ALL">{t.allClosed}</option>
              </>
            )}
            {stylists.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium text-neutral-700">
          {t.fromDate}
          <input type="date" name="fromDate" required min={today} defaultValue={today} className={input} />
        </label>
        <label className="text-sm font-medium text-neutral-700">
          {t.toDate}
          <input type="date" name="toDate" min={today} className={input} />
          <span className="mt-1 block text-xs font-normal text-neutral-400">{t.sameDay}</span>
        </label>
        <label className="text-sm font-medium text-neutral-700">
          {t.fromTime}
          <input type="time" name="fromTime" step={900} className={input} />
        </label>
        <label className="text-sm font-medium text-neutral-700">
          {t.toTime}
          <input type="time" name="toTime" step={900} className={input} />
          <span className="mt-1 block text-xs font-normal text-neutral-400">{t.noTimes}</span>
        </label>
        <label className="text-sm font-medium text-neutral-700 sm:col-span-2">
          {t.reason}
          <input type="text" name="reason" maxLength={100} placeholder={t.reasonEx} className={input} />
        </label>
        <div className="sm:col-span-2">
          <button className="w-full rounded-full bg-orange-500 px-6 py-2.5 text-sm font-medium text-white hover:bg-orange-600 sm:w-auto">
            {t.block}
          </button>
        </div>
      </form>

      <h2 className="mt-8 text-lg font-semibold">{t.planned}</h2>
      <div className="mt-3 space-y-3">
        {list.length === 0 && <p className="text-sm text-neutral-400">{t.none}</p>}
        {list.map((g) => (
          <div key={g.ids.join(",")} className="rounded-2xl border border-neutral-200 bg-white p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="font-medium">{formatRange(g.startAt, g.endAt, locale)}</div>
                <div className="text-sm text-neutral-500">
                  {g.names.length === stylists.length && stylists.length > 1
                    ? t.all
                    : g.names.join(", ")}
                  {g.reason ? ` · ${g.reason}` : ""}
                </div>
              </div>
              <form action={deleteTimeOff}>
                <input type="hidden" name="ids" value={g.ids.join(",")} />
                <button className="rounded border border-red-300 px-2.5 py-1 text-xs text-red-700 hover:bg-red-50">
                  {t.remove}
                </button>
              </form>
            </div>
            {g.conflicts > 0 && (
              <p className="mt-3 rounded-lg bg-amber-50 p-2.5 text-xs text-amber-800">
                {t.conflicts1(g.conflicts)}
                <Link href="/intern/appointments" className="underline">
                  {c.nav.appointments}
                </Link>
                {t.conflicts2}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
