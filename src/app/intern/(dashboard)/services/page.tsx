import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth-guard";
import { formatEur } from "@/lib/format";
import { tName } from "@/lib/service-i18n";
import { createCategory, createService, deleteCategory, deleteService, saveCategory, saveService } from "./actions";
import { adminLang } from "@/lib/admin-locale";
import { bi, type AdminLocale } from "@/lib/admin-i18n";

export const dynamic = "force-dynamic";

const genderRank: Record<string, number> = { WOMEN: 0, MEN: 1, UNISEX: 2 };
const okMessages = new Set(["saved", "deleted", "catCreated", "svcCreated", "svcDeactivated", "variantInUse"]);

const T = bi(
  {
    gender: { WOMEN: "Damen", MEN: "Herren", UNISEX: "Für alle" } as Record<string, string>,
    messages: {
      saved: "Gespeichert.",
      deleted: "Gelöscht.",
      catCreated: "Kategorie angelegt.",
      svcCreated: "Leistung angelegt.",
      svcDeactivated: "Die Leistung wurde schon gebucht und ist deshalb jetzt nur deaktiviert statt gelöscht.",
      variantInUse: "Gespeichert. Varianten, die schon gebucht wurden, bleiben erhalten.",
      catInvalid: "Bitte einen Namen für die Kategorie eingeben.",
      catNotEmpty: "Die Kategorie enthält noch Leistungen. Bitte zuerst die Leistungen löschen oder verschieben.",
      svcInvalid: "Bitte Name, Preis und Dauer (mind. 5 Minuten) angeben.",
      svcNoVariant: "Eine Leistung braucht mindestens eine Preisstufe.",
    } as Record<string, string>,
    priceType: { FIXED: "fester Preis", FROM: "ab-Preis", ON_REQUEST: "auf Anfrage" },
    intro: (
      <>
        Tippe eine Leistung an, um Name, Preise und Dauer zu ändern. Die Dauer bestimmt, wie lange ein Termin online blockiert wird. Mit{" "}
        <strong>★ Beliebt</strong> markierte Leistungen stehen auf der Startseite und oben in der Buchung. Wer was anbietet, stellst du bei den{" "}
        <Link href="/intern/barbers" className="underline">
          Friseuren
        </Link>{" "}
        ein.
      </>
    ),
    newCategory: "+ Neue Kategorie",
    name: "Name",
    englishOpt: "Englisch (optional)",
    english: "Englisch",
    area: "Bereich",
    create: "Anlegen",
    editCategory: "Kategorie bearbeiten",
    visible: "sichtbar",
    deleteCategory: "Kategorie löschen",
    popular: "★ Beliebt",
    addOn: "Zusatz",
    nobody: "niemand bietet sie an",
    min: "Min",
    bookable: "buchbar",
    addOnLong: "Zusatz (nur zusammen mit anderem)",
    tiers: "Preisstufen",
    tierLabel: "Bezeichnung",
    priceEur: "Preis in Euro",
    durationMin: "Dauer in Minuten",
    remove: "entfernen",
    newTier: "+ neue Stufe, z. B. Lang",
    price: "Preis",
    duration: "Dauer",
    tierHint: "Für die Haarlänge in der Buchung die Stufen „Kurz“, „Mittel“ und „Lang“ nennen.",
    deleteService: "Leistung löschen",
    addService: "+ Leistung hinzufügen",
    priceEurShort: "Preis €",
    durationShort: "Dauer Min",
    priceKind: "Preisart",
    assignAll: "allen passenden Friseuren geben",
  },
  {
    gender: { WOMEN: "نساء", MEN: "رجال", UNISEX: "للجميع" },
    messages: {
      saved: "تم الحفظ.",
      deleted: "تم الحذف.",
      catCreated: "تمت إضافة الفئة.",
      svcCreated: "تمت إضافة الخدمة.",
      svcDeactivated: "هذه الخدمة حُجزت من قبل، لذلك تم إيقافها بدل حذفها.",
      variantInUse: "تم الحفظ. الأسعار التي حُجزت من قبل تبقى محفوظة.",
      catInvalid: "يرجى كتابة اسم للفئة.",
      catNotEmpty: "الفئة ما زالت تحتوي على خدمات. يرجى حذف الخدمات أو نقلها أولاً.",
      svcInvalid: "يرجى كتابة الاسم والسعر والمدة (5 دقائق على الأقل).",
      svcNoVariant: "الخدمة تحتاج سعراً واحداً على الأقل.",
    },
    priceType: { FIXED: "سعر ثابت", FROM: "سعر يبدأ من", ON_REQUEST: "حسب الطلب" },
    intro: (
      <>
        اضغط على خدمة لتغيير الاسم والأسعار والمدة. المدة تحدد كم من الوقت يُحجز الموعد أونلاين. الخدمات المعلّمة بـ <strong>★ مميزة</strong> تظهر في
        الصفحة الرئيسية وأعلى صفحة الحجز. من يقدّم أي خدمة تحدده في صفحة{" "}
        <Link href="/intern/barbers" className="underline">
          الحلاقين
        </Link>
        .
      </>
    ),
    newCategory: "+ فئة جديدة",
    name: "الاسم",
    englishOpt: "بالإنجليزية (اختياري)",
    english: "بالإنجليزية",
    area: "القسم",
    create: "إضافة",
    editCategory: "تعديل الفئة",
    visible: "ظاهرة",
    deleteCategory: "حذف الفئة",
    popular: "★ مميزة",
    addOn: "إضافية",
    nobody: "لا أحد يقدّمها",
    min: "د",
    bookable: "قابلة للحجز",
    addOnLong: "إضافية (فقط مع خدمة أخرى)",
    tiers: "مستويات السعر",
    tierLabel: "التسمية",
    priceEur: "السعر باليورو",
    durationMin: "المدة بالدقائق",
    remove: "حذف",
    newTier: "+ مستوى جديد، مثلاً Lang",
    price: "السعر",
    duration: "المدة",
    tierHint: "لطول الشعر في الحجز سمِّ المستويات «Kurz» و«Mittel» و«Lang».",
    deleteService: "حذف الخدمة",
    addService: "+ إضافة خدمة",
    priceEurShort: "السعر €",
    durationShort: "المدة (دقيقة)",
    priceKind: "نوع السعر",
    assignAll: "أعطها لكل الحلاقين المناسبين",
  },
);

const input = "rounded-lg border border-neutral-300 bg-white px-2 py-1.5 text-sm outline-none focus:border-orange-500";

function PriceTypeSelect({ name, value = "FIXED", locale }: { name: string; value?: string; locale: AdminLocale }) {
  const p = T[locale].priceType;
  return (
    <select name={name} defaultValue={value} className={input}>
      <option value="FIXED">{p.FIXED}</option>
      <option value="FROM">{p.FROM}</option>
      <option value="ON_REQUEST">{p.ON_REQUEST}</option>
    </select>
  );
}

export default async function ServicesAdminPage({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const { locale, c } = await adminLang();
  const t = T[locale];
  const msg = sp.msg && t.messages[sp.msg] ? ([t.messages[sp.msg], okMessages.has(sp.msg) ? "ok" : "err"] as const) : undefined;

  const categories = await prisma.category.findMany({
    include: {
      services: {
        orderBy: { displayOrder: "asc" },
        include: { variants: { orderBy: { displayOrder: "asc" } }, _count: { select: { stylists: true } } },
      },
    },
  });
  categories.sort((a, b) => (genderRank[a.gender] ?? 9) - (genderRank[b.gender] ?? 9) || a.displayOrder - b.displayOrder);
  const genders = [...new Set(categories.map((c) => c.gender))];

  return (
    <div>
      <h1 className="text-2xl font-semibold">{c.nav.services}</h1>
      <p className="mt-1 text-sm text-neutral-500">
        {t.intro}
      </p>
      {msg && <p className={`mt-4 rounded-lg p-3 text-sm ${msg[1] === "ok" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>{msg[0]}</p>}

      <details className="mt-5 rounded-2xl border border-dashed border-neutral-300 bg-white">
        <summary className="cursor-pointer px-4 py-3 text-sm font-medium">{t.newCategory}</summary>
        <form action={createCategory} className="flex flex-wrap items-end gap-3 border-t border-neutral-100 px-4 py-3 text-sm">
          <label>
            {t.name}
            <input name="name" required maxLength={80} className={`${input} mt-1 block`} />
          </label>
          <label>
            {t.englishOpt}
            <input name="nameEn" maxLength={80} className={`${input} mt-1 block`} />
          </label>
          <label>
            {t.area}
            <select name="gender" className={`${input} mt-1 block`}>
              <option value="MEN">{t.gender.MEN}</option>
              <option value="WOMEN">{t.gender.WOMEN}</option>
              <option value="UNISEX">{t.gender.UNISEX}</option>
            </select>
          </label>
          <button className="rounded-lg bg-neutral-900 px-4 py-2 text-white hover:bg-neutral-700">{t.create}</button>
        </form>
      </details>

      {genders.map((g) => (
        <section key={g} className="mt-8">
          <h2 className="text-lg font-semibold text-neutral-800">{t.gender[g] ?? g}</h2>
          <div className="mt-3 space-y-4">
            {categories
              .filter((c) => c.gender === g)
              .map((cat) => (
                <div key={cat.id} id={`cat-${cat.id}`} className="scroll-mt-20 overflow-hidden rounded-2xl border border-neutral-200 bg-white">
                  <details className="border-b border-neutral-100 bg-neutral-50">
                    <summary className="flex cursor-pointer flex-wrap items-center gap-2 px-4 py-2 text-sm font-medium text-neutral-700">
                      <span className={cat.isActive ? "" : "text-neutral-400 line-through"}>{cat.name}</span>
                      <span className="font-normal text-neutral-400">· {tName(cat.name, "en", cat.nameEn)}</span>
                      <span className="ms-auto text-xs font-normal text-neutral-400">{t.editCategory}</span>
                    </summary>
                    <div className="flex flex-wrap items-end gap-3 px-4 pb-3 text-sm">
                      <form action={saveCategory} className="flex flex-wrap items-end gap-3">
                        <input type="hidden" name="id" value={cat.id} />
                        <label>
                          {t.name}
                          <input name="name" defaultValue={cat.name} required maxLength={80} className={`${input} mt-1 block`} />
                        </label>
                        <label>
                          {t.english}
                          <input name="nameEn" defaultValue={cat.nameEn ?? ""} placeholder={tName(cat.name, "en")} maxLength={80} className={`${input} mt-1 block`} />
                        </label>
                        <label className="flex items-center gap-2 pb-2">
                          <input type="checkbox" name="isActive" defaultChecked={cat.isActive} className="h-4 w-4 accent-orange-500" /> {t.visible}
                        </label>
                        <button className="rounded-lg bg-neutral-900 px-3 py-1.5 text-white hover:bg-neutral-700">{c.save}</button>
                      </form>
                      {cat.services.length === 0 && (
                        <form action={deleteCategory}>
                          <input type="hidden" name="id" value={cat.id} />
                          <button className="rounded-lg border border-red-300 px-3 py-1.5 text-red-700 hover:bg-red-50">{t.deleteCategory}</button>
                        </form>
                      )}
                    </div>
                  </details>

                  <ul className="divide-y divide-neutral-100">
                    {cat.services.map((s) => {
                      const prices = s.variants.map((v) => v.priceCents);
                      const durs = s.variants.map((v) => v.durationMinutes);
                      const range = (xs: number[], f: (n: number) => string) =>
                        xs.length === 0 ? "–" : Math.min(...xs) === Math.max(...xs) ? f(xs[0]) : `${f(Math.min(...xs))}–${f(Math.max(...xs))}`;
                      return (
                        <li key={s.id} id={`svc-${s.id}`} className="scroll-mt-20">
                          <details>
                            <summary className="flex cursor-pointer flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 text-sm hover:bg-neutral-50">
                              <span className={s.isActive ? "font-medium" : "font-medium text-neutral-400 line-through"}>{s.name}</span>
                              {s.isPopular && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800">{t.popular}</span>}
                              {s.isAddOn && <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs text-neutral-600">{t.addOn}</span>}
                              {s._count.stylists === 0 && <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs text-red-700">{t.nobody}</span>}
                              <span className="ms-auto text-neutral-500">
                                {range(prices, (cents) => formatEur(cents))} · {range(durs, (m) => `${m}`)} {t.min}
                              </span>
                            </summary>
                            <div className="border-t border-neutral-100 bg-neutral-50/60 px-4 py-3">
                              <form action={saveService} className="space-y-3 text-sm">
                                <input type="hidden" name="id" value={s.id} />
                                <div className="flex flex-wrap gap-3">
                                  <label>
                                    {t.name}
                                    <input name="name" defaultValue={s.name} required maxLength={80} className={`${input} mt-1 block w-64`} />
                                  </label>
                                  <label>
                                    {t.english}
                                    <input name="nameEn" defaultValue={s.nameEn ?? ""} placeholder={tName(s.name, "en")} maxLength={80} className={`${input} mt-1 block w-64`} />
                                  </label>
                                </div>
                                <div className="flex flex-wrap gap-4">
                                  <label className="flex items-center gap-2">
                                    <input type="checkbox" name="isActive" defaultChecked={s.isActive} className="h-4 w-4 accent-orange-500" /> {t.bookable}
                                  </label>
                                  <label className="flex items-center gap-2">
                                    <input type="checkbox" name="isPopular" defaultChecked={s.isPopular} className="h-4 w-4 accent-orange-500" /> {t.popular}
                                  </label>
                                  <label className="flex items-center gap-2">
                                    <input type="checkbox" name="isAddOn" defaultChecked={s.isAddOn} className="h-4 w-4 accent-orange-500" /> {t.addOnLong}
                                  </label>
                                </div>
                                <div className="space-y-2">
                                  <div className="text-xs font-medium uppercase tracking-wider text-neutral-500">{t.tiers}</div>
                                  {s.variants.map((v) => (
                                    <div key={v.id} className="flex flex-wrap items-center gap-2">
                                      <input name={`v_${v.id}_label`} defaultValue={v.label} maxLength={40} className={`${input} w-28`} aria-label={t.tierLabel} />
                                      <input name={`v_${v.id}_price`} type="number" step="0.5" min="0" defaultValue={(v.priceCents / 100).toString()} className={`${input} w-24`} aria-label={t.priceEur} />
                                      <span className="text-neutral-400">€</span>
                                      <input name={`v_${v.id}_duration`} type="number" step="5" min="5" defaultValue={v.durationMinutes} className={`${input} w-20`} aria-label={t.durationMin} />
                                      <span className="text-neutral-400">{t.min}</span>
                                      <PriceTypeSelect name={`v_${v.id}_type`} value={v.priceType} locale={locale} />
                                      {s.variants.length > 1 && (
                                        <label className="flex items-center gap-1 text-xs text-red-700">
                                          <input type="checkbox" name={`v_${v.id}_delete`} className="h-3.5 w-3.5" /> {t.remove}
                                        </label>
                                      )}
                                    </div>
                                  ))}
                                  <div className="flex flex-wrap items-center gap-2 text-neutral-500">
                                    <input name="new_label" placeholder={t.newTier} maxLength={40} className={`${input} w-28`} />
                                    <input name="new_price" type="number" step="0.5" min="0" placeholder={t.price} className={`${input} w-24`} />
                                    <span className="text-neutral-400">€</span>
                                    <input name="new_duration" type="number" step="5" min="5" placeholder={t.duration} className={`${input} w-20`} />
                                    <span className="text-neutral-400">{t.min}</span>
                                    <PriceTypeSelect name="new_type" locale={locale} />
                                  </div>
                                  <p className="text-xs text-neutral-400">
                                    {t.tierHint}
                                  </p>
                                </div>
                                <button className="rounded-lg bg-neutral-900 px-4 py-1.5 text-white hover:bg-neutral-700">{c.save}</button>
                              </form>
                              <form action={deleteService} className="mt-3">
                                <input type="hidden" name="id" value={s.id} />
                                <button className="text-xs text-red-700 underline">{t.deleteService}</button>
                              </form>
                            </div>
                          </details>
                        </li>
                      );
                    })}
                    <li>
                      <details>
                        <summary className="cursor-pointer px-4 py-2.5 text-sm text-orange-600 hover:bg-orange-50">{t.addService}</summary>
                        <form action={createService} className="flex flex-wrap items-end gap-3 border-t border-neutral-100 bg-neutral-50/60 px-4 py-3 text-sm">
                          <input type="hidden" name="categoryId" value={cat.id} />
                          <label>
                            {t.name}
                            <input name="name" required maxLength={80} className={`${input} mt-1 block w-56`} />
                          </label>
                          <label>
                            {t.englishOpt}
                            <input name="nameEn" maxLength={80} className={`${input} mt-1 block w-56`} />
                          </label>
                          <label>
                            {t.priceEurShort}
                            <input name="price" type="number" step="0.5" min="0" required className={`${input} mt-1 block w-24`} />
                          </label>
                          <label>
                            {t.durationShort}
                            <input name="duration" type="number" step="5" min="5" required className={`${input} mt-1 block w-24`} />
                          </label>
                          <label>
                            {t.priceKind}
                            <span className="mt-1 block">
                              <PriceTypeSelect name="priceType" locale={locale} />
                            </span>
                          </label>
                          <label className="flex items-center gap-2 pb-2">
                            <input type="checkbox" name="isAddOn" className="h-4 w-4 accent-orange-500" /> {t.addOn}
                          </label>
                          <label className="flex items-center gap-2 pb-2">
                            <input type="checkbox" name="assignAll" defaultChecked className="h-4 w-4 accent-orange-500" /> {t.assignAll}
                          </label>
                          <button className="rounded-lg bg-orange-500 px-4 py-2 font-medium text-white hover:bg-orange-600">{t.create}</button>
                        </form>
                      </details>
                    </li>
                  </ul>
                </div>
              ))}
          </div>
        </section>
      ))}
    </div>
  );
}
