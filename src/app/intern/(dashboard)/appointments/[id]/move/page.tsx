import Link from "next/link";
import { notFound } from "next/navigation";
import { DateTime } from "luxon";
import { prisma } from "@/lib/prisma";
import { isOwner, requireAppointmentAccess } from "@/lib/auth-guard";
import { adminLang } from "@/lib/admin-locale";
import { adminIntl, bi, fmtDate } from "@/lib/admin-i18n";
import { qualifiedBarbersFor } from "@/lib/reschedule";
import { RescheduleForm } from "@/components/reschedule-form";
import { adminMove, adminMoveDays, adminMoveSlots } from "./actions";

export const dynamic = "force-dynamic";

const T = bi(
  {
    title: "Termin verschieben",
    before: "Bisher:",
    at: "bei",
    inactive: "Dieser Termin ist nicht mehr aktiv.",
    mailHint: "Die Person bekommt eine E-Mail mit der neuen Zeit und einem neuen Kalendereintrag.",
    labels: {
      barber: "Bei wem?",
      date: "Neuer Tag",
      noSlots: "An dem Tag ist nichts frei.",
      loading: "Freie Zeiten werden geladen…",
      confirm: "Verschieben",
      moving: "Wird verschoben…",
      failed: "Die Zeit ist nicht mehr frei. Bitte eine andere wählen.",
      prevMonth: "Vorheriger Monat",
      nextMonth: "Nächster Monat",
      morning: "Vormittag",
      afternoon: "Nachmittag",
      evening: "Abend",
    },
  },
  {
    title: "تغيير الموعد",
    before: "الموعد الحالي:",
    at: "عند",
    inactive: "هذا الموعد لم يعد فعّالاً.",
    mailHint: "سيصل الزبون بريد إلكتروني بالوقت الجديد وملف تقويم جديد.",
    labels: {
      barber: "عند مين؟",
      date: "اليوم الجديد",
      noSlots: "لا يوجد وقت فارغ في هذا اليوم.",
      loading: "جارٍ تحميل الأوقات الفارغة…",
      confirm: "تغيير الموعد",
      moving: "جارٍ التغيير…",
      failed: "هذا الوقت لم يعد فارغاً. يرجى اختيار وقت آخر.",
      prevMonth: "الشهر السابق",
      nextMonth: "الشهر التالي",
      morning: "الصباح",
      afternoon: "بعد الظهر",
      evening: "المساء",
    },
  },
);

export default async function AdminMovePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { staff } = await requireAppointmentAccess(id); // barbers: own appointments only
  const appt = await prisma.appointment.findUnique({
    where: { id },
    include: { stylist: { select: { id: true, name: true } }, items: { select: { nameSnapshot: true } } },
  });
  if (!appt) notFound();
  const active = appt.status === "PENDING" || appt.status === "CONFIRMED";
  const [qualified, setting] = await Promise.all([qualifiedBarbersFor(id), prisma.setting.findUnique({ where: { id: 1 } })]);
  // A barber moves within their own column; only the owner can hand it to someone else.
  const barbers = isOwner(staff) ? qualified : qualified.filter((b) => b.id === staff.stylistId);
  const { locale, c } = await adminLang();
  const t = T[locale];
  const now = DateTime.now().setZone("Europe/Berlin");
  const current = fmtDate(appt.startAt, locale, "dayTime");

  return (
    <div className="max-w-xl">
      <Link href="/intern/appointments" className="text-sm text-neutral-500 hover:text-neutral-900">
        {c.back} {c.nav.appointments}
      </Link>
      <h1 className="mt-2 text-2xl font-semibold">{t.title}</h1>
      <p className="mt-1 text-sm text-neutral-500">
        {appt.customerName} · {appt.items.map((i) => i.nameSnapshot).join(", ")}
        <br />
        {t.before} {current} {t.at} {appt.stylist.name}
      </p>
      {!active ? (
        <p className="mt-6 rounded-lg bg-neutral-100 p-3 text-sm text-neutral-600">{t.inactive}</p>
      ) : (
        <div className="mt-6">
          <RescheduleForm
            barbers={barbers}
            initialBarberId={barbers.some((b) => b.id === appt.stylistId) ? appt.stylistId : (barbers[0]?.id ?? appt.stylistId)}
            loadDays={adminMoveDays.bind(null, id)}
            loadSlots={adminMoveSlots.bind(null, id)}
            submit={adminMove.bind(null, id)}
            minDate={now.toISODate()!}
            maxDate={now.plus({ days: setting?.bookingWindowDays ?? 60 }).toISODate()!}
            weekdaysShort={c.weekdaysShort}
            locale={adminIntl(locale)}
            labels={t.labels}
            doneHref="/intern/appointments"
            theme="light"
          />
          {appt.customerEmail && <p className="mt-3 text-xs text-neutral-400">{t.mailHint}</p>}
        </div>
      )}
    </div>
  );
}
