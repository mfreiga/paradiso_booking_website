import Link from "next/link";
import { requireAdmin } from "@/lib/auth-guard";
import { saveBarber } from "../actions";
import { BarberProfileFields, DEFAULT_HOURS, WorkingHoursFields } from "../barber-fields";
import { adminLang } from "@/lib/admin-locale";
import { bi } from "@/lib/admin-i18n";

const T = bi(
  {
    back: "Friseure",
    title: "Neue:r Friseur:in",
    intro: "Startet mit allen Leistungen des gewählten Bereichs. Foto und Leistungen kannst du im nächsten Schritt anpassen.",
    nameError: "Bitte einen Namen eingeben.",
    create: "Anlegen & weiter",
  },
  {
    back: "الحلاقون",
    title: "حلاق جديد",
    intro: "يبدأ بكل خدمات القسم المختار. الصورة والخدمات يمكنك تعديلها في الخطوة التالية.",
    nameError: "يرجى كتابة الاسم.",
    create: "إضافة ومتابعة",
  },
);

export default async function NewBarberPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const { locale, c } = await adminLang();
  const t = T[locale];

  return (
    <div className="max-w-2xl">
      <Link href="/intern/barbers" className="text-sm text-neutral-500 hover:text-neutral-900">
        {c.back} {t.back}
      </Link>
      <h1 className="mt-2 text-2xl font-semibold">{t.title}</h1>
      <p className="mt-1 text-sm text-neutral-500">
        {t.intro}
      </p>
      {sp.error === "name" && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{t.nameError}</p>}

      <form action={saveBarber} className="mt-6 space-y-6 rounded-2xl border border-neutral-200 bg-white p-5">
        <BarberProfileFields locale={locale} />
        <WorkingHoursFields hours={DEFAULT_HOURS} locale={locale} />
        <button className="w-full rounded-full bg-orange-500 px-6 py-2.5 text-sm font-medium text-white hover:bg-orange-600 sm:w-auto">
          {t.create}
        </button>
      </form>
    </div>
  );
}
