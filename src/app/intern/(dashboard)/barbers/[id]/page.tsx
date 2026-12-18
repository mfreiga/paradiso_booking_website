import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth-guard";
import { BarberPhotoUpload } from "@/components/barber-photo-upload";
import { deleteBarber, removeBarberPhoto, saveBarber, toggleBarberActive } from "../actions";
import { BarberProfileFields, WorkingHoursFields } from "../barber-fields";
import { adminLang } from "@/lib/admin-locale";
import { bi, fmtDate } from "@/lib/admin-i18n";

export const dynamic = "force-dynamic";

const T = bi(
  {
    back: "Friseure",
    gender: { MEN: "Herren", WOMEN: "Damen", UNISEX: "Alle" } as Record<string, string>,
    deactivate: "Deaktivieren (nicht mehr buchbar)",
    activate: "Aktivieren",
    upcoming: (name: string, n: number) => `${name} hat noch ${n} ${n === 1 ? "kommenden Termin" : "kommende Termine"}.`,
    warn1: (name: string) =>
      `Nach dem Deaktivieren kann niemand mehr neu bei ${name} buchen, die bestehenden Termine bleiben aber. Verschieben oder absagen kannst du sie unter `,
    warn2: ".",
    deactivateAnyway: "Trotzdem deaktivieren",
    created: "Angelegt. Jetzt noch ein Foto hochladen und die Leistungen prüfen.",
    saved: "Gespeichert.",
    nameError: "Bitte einen Namen eingeben.",
    inUse: "Löschen geht nicht, weil es schon Termine gibt. Bitte stattdessen deaktivieren.",
    photo: "Foto",
    photoHint: "Am besten ein Porträt im Hochformat. Wird automatisch verkleinert.",
    removePhoto: "Entfernen",
    services: (n: number) => `Leistungen (${n})`,
    servicesHint: (name: string) => `Nur angehakte Leistungen können bei ${name} gebucht werden.`,
    del: "Friseur:in löschen",
    delHint: "(nur möglich, solange es keine Termine gibt)",
  },
  {
    back: "الحلاقون",
    gender: { MEN: "رجال", WOMEN: "نساء", UNISEX: "الكل" },
    deactivate: "إيقاف (لا يمكن الحجز بعدها)",
    activate: "تفعيل",
    upcoming: (name: string, n: number) => (n === 1 ? `عند ${name} موعد قادم واحد.` : `عند ${name} ${n} مواعيد قادمة.`),
    warn1: (name: string) => `بعد الإيقاف لا يمكن لأحد أن يحجز عند ${name} من جديد، لكن المواعيد الموجودة تبقى. يمكنك تغييرها أو إلغاؤها في `,
    warn2: ".",
    deactivateAnyway: "إيقاف على أي حال",
    created: "تمت الإضافة. الآن ارفع صورة وراجع الخدمات.",
    saved: "تم الحفظ.",
    nameError: "يرجى كتابة الاسم.",
    inUse: "لا يمكن الحذف لأن هناك مواعيد. يرجى الإيقاف بدلاً من ذلك.",
    photo: "الصورة",
    photoHint: "الأفضل صورة شخصية بالطول. تُصغَّر تلقائياً.",
    removePhoto: "حذف",
    services: (n: number) => `الخدمات (${n})`,
    servicesHint: (name: string) => `فقط الخدمات المعلّمة يمكن حجزها عند ${name}.`,
    del: "حذف الحلاق",
    delHint: "(ممكن فقط ما دام لا توجد مواعيد)",
  },
);

export default async function EditBarberPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; created?: string; error?: string; warn?: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const sp = await searchParams;
  const { locale, c } = await adminLang();
  const t = T[locale];

  const [barber, categories, bookings, upcoming] = await Promise.all([
    prisma.stylist.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        bio: true,
        bioEn: true,
        gender: true,
        isActive: true,
        photoUrl: true,
        workingHours: true,
        services: { select: { serviceId: true } },
      },
    }),
    prisma.category.findMany({
      where: { isActive: true },
      orderBy: [{ gender: "asc" }, { displayOrder: "asc" }],
      include: { services: { where: { isActive: true }, orderBy: { displayOrder: "asc" }, select: { id: true, name: true } } },
    }),
    prisma.appointment.count({ where: { stylistId: id } }),
    prisma.appointment.findMany({
      where: { stylistId: id, status: { in: ["PENDING", "CONFIRMED"] }, startAt: { gt: new Date() } },
      orderBy: { startAt: "asc" },
      select: { id: true, startAt: true, customerName: true },
    }),
  ]);
  if (!barber) notFound();

  const offered = new Set(barber.services.map((s) => s.serviceId));
  // Own area first (men's categories for a barber, women's for a stylist).
  const own = barber.gender === "MALE" ? "MEN" : "WOMEN";
  const sorted = [...categories]
    .filter((c) => c.services.length > 0)
    .sort((a, b) => Number(b.gender === own) - Number(a.gender === own));

  return (
    <div className="max-w-3xl">
      <Link href="/intern/barbers" className="text-sm text-neutral-500 hover:text-neutral-900">
        {c.back} {t.back}
      </Link>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">{barber.name}</h1>
        <form action={toggleBarberActive}>
          <input type="hidden" name="id" value={barber.id} />
          <input type="hidden" name="next" value={String(!barber.isActive)} />
          <button className="rounded-lg border border-neutral-300 px-3 py-1.5 text-sm text-neutral-700 hover:bg-neutral-100">
            {barber.isActive ? t.deactivate : t.activate}
          </button>
        </form>
      </div>

      {sp.warn && upcoming.length > 0 && (
        <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <p className="font-medium">
            {t.upcoming(barber.name, upcoming.length)}
          </p>
          <p className="mt-1">
            {t.warn1(barber.name)}
            <Link href={`/intern/appointments?barber=${barber.id}`} className="underline">
              {c.nav.appointments}
            </Link>
            {t.warn2}
          </p>
          <ul className="mt-2 list-disc ps-5">
            {upcoming.slice(0, 8).map((a) => (
              <li key={a.id}>
                {fmtDate(a.startAt, locale, "wdTime")} · {a.customerName}
              </li>
            ))}
          </ul>
          <form action={toggleBarberActive} className="mt-3">
            <input type="hidden" name="id" value={barber.id} />
            <input type="hidden" name="next" value="false" />
            <input type="hidden" name="confirm" value="1" />
            <button className="rounded-lg bg-amber-600 px-3 py-1.5 font-medium text-white hover:bg-amber-700">{t.deactivateAnyway}</button>
          </form>
        </div>
      )}
      {sp.created && (
        <p className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-700">
          {t.created}
        </p>
      )}
      {sp.saved && <p className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-700">{t.saved}</p>}
      {sp.error === "name" && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{t.nameError}</p>}
      {sp.error === "inuse" && (
        <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {t.inUse}
        </p>
      )}

      {/* Photo */}
      <section className="mt-6 flex flex-wrap items-center gap-5 rounded-2xl border border-neutral-200 bg-white p-5">
        <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-full bg-orange-100">
          {barber.photoUrl ? (
            <Image src={barber.photoUrl} alt={barber.name} fill unoptimized sizes="96px" className="object-cover" />
          ) : (
            <span className="flex h-full w-full items-center justify-center text-3xl font-semibold text-orange-600">
              {barber.name.charAt(0)}
            </span>
          )}
        </div>
        <div className="space-y-2">
          <div className="text-sm font-medium text-neutral-700">{t.photo}</div>
          <p className="text-xs text-neutral-400">{t.photoHint}</p>
          <div className="flex flex-wrap items-center gap-2">
            <BarberPhotoUpload stylistId={barber.id} hasPhoto={!!barber.photoUrl} />
            {barber.photoUrl && (
              <form action={removeBarberPhoto}>
                <input type="hidden" name="id" value={barber.id} />
                <button className="rounded-lg border border-red-300 px-3 py-1.5 text-sm text-red-700 hover:bg-red-50">
                  {t.removePhoto}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      <form action={saveBarber} className="mt-6 space-y-6 rounded-2xl border border-neutral-200 bg-white p-5">
        <input type="hidden" name="id" value={barber.id} />
        <input type="hidden" name="services_present" value="1" />
        <BarberProfileFields name={barber.name} bio={barber.bio} bioEn={barber.bioEn} gender={barber.gender} locale={locale} />
        <WorkingHoursFields hours={barber.workingHours} locale={locale} />

        <fieldset>
          <legend className="text-sm font-medium text-neutral-700">{t.services(offered.size)}</legend>
          <p className="text-xs text-neutral-400">{t.servicesHint(barber.name)}</p>
          <div className="mt-2 space-y-2">
            {sorted.map((cat) => {
              const n = cat.services.filter((s) => offered.has(s.id)).length;
              return (
                <details key={cat.id} open={cat.gender === own} className="rounded-lg border border-neutral-200">
                  <summary className="cursor-pointer px-3 py-2 text-sm font-medium">
                    {cat.name}{" "}
                    <span className="font-normal text-neutral-400">
                      · {t.gender[cat.gender]} · {n}/{cat.services.length}
                    </span>
                  </summary>
                  <div className="grid gap-1 border-t border-neutral-100 px-3 py-2 sm:grid-cols-2">
                    {cat.services.map((s) => (
                      <label key={s.id} className="flex items-center gap-2 py-0.5 text-sm">
                        <input type="checkbox" name="service" value={s.id} defaultChecked={offered.has(s.id)} className="h-4 w-4 accent-orange-500" />
                        {s.name}
                      </label>
                    ))}
                  </div>
                </details>
              );
            })}
          </div>
        </fieldset>

        <button className="w-full rounded-full bg-orange-500 px-6 py-2.5 text-sm font-medium text-white hover:bg-orange-600 sm:w-auto">
          {c.save}
        </button>
      </form>

      {bookings === 0 && (
        <form action={deleteBarber} className="mt-6">
          <input type="hidden" name="id" value={barber.id} />
          <button className="text-sm text-red-700 underline hover:text-red-900">{t.del}</button>
          <span className="ms-2 text-xs text-neutral-400">{t.delHint}</span>
        </form>
      )}
    </div>
  );
}
