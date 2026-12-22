// Profile + working-hours inputs shared by the "new" and "edit" barber forms.
import { bi, common, type AdminLocale } from "@/lib/admin-i18n";

const T = bi(
  {
    name: "Name",
    area: "Bereich",
    men: "Herren (Barber)",
    women: "Damen",
    bio: "Kurzbeschreibung (erscheint auf der Website)",
    bioEn: "Kurzbeschreibung auf Englisch",
    bioEnHint: "(optional, für die englische Seite)",
    hours: "Arbeitszeiten",
    hoursHint: "Nur an angehakten Tagen ist online eine Buchung möglich. Mit einer Pause (z. B. Mittag) wird diese Zeit jede Woche automatisch freigehalten.",
    pause: "Pause",
    pauseFrom: "Pause von",
    pauseTo: "Pause bis",
  },
  {
    name: "الاسم",
    area: "القسم",
    men: "رجال (حلاق)",
    women: "نساء",
    bio: "وصف قصير (يظهر على الموقع)",
    bioEn: "وصف قصير بالإنجليزية",
    bioEnHint: "(اختياري، للصفحة الإنجليزية)",
    hours: "ساعات العمل",
    hoursHint: "الحجز أونلاين ممكن فقط في الأيام المعلّمة. مع استراحة (مثلاً الغداء) يبقى هذا الوقت فارغاً كل أسبوع تلقائياً.",
    pause: "استراحة",
    pauseFrom: "الاستراحة من",
    pauseTo: "الاستراحة إلى",
  },
);
const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

export const inputClass =
  "mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-orange-500";

/** Salon hours from the price list: Mon–Fri 09–20, Sat 09–19. */
export const DEFAULT_HOURS = [1, 2, 3, 4, 5, 6].map((weekday) => ({
  weekday,
  startMinutes: 9 * 60,
  endMinutes: weekday === 6 ? 19 * 60 : 20 * 60,
}));

export function BarberProfileFields({
  name = "",
  bio = "",
  bioEn = "",
  gender = "MALE",
  locale,
}: {
  name?: string;
  bio?: string | null;
  bioEn?: string | null;
  gender?: string;
  locale: AdminLocale;
}) {
  const t = T[locale];
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="text-sm font-medium text-neutral-700">
        {t.name}
        <input name="name" required maxLength={60} defaultValue={name} className={inputClass} />
      </label>
      <label className="text-sm font-medium text-neutral-700">
        {t.area}
        <select name="gender" defaultValue={gender} className={inputClass}>
          <option value="MALE">{t.men}</option>
          <option value="FEMALE">{t.women}</option>
        </select>
      </label>
      <label className="text-sm font-medium text-neutral-700 sm:col-span-2">
        {t.bio}
        <textarea name="bio" rows={2} maxLength={300} defaultValue={bio ?? ""} className={inputClass} />
      </label>
      <label className="text-sm font-medium text-neutral-700 sm:col-span-2">
        {t.bioEn} <span className="font-normal text-neutral-500">{t.bioEnHint}</span>
        <textarea name="bioEn" rows={2} maxLength={300} defaultValue={bioEn ?? ""} className={inputClass} />
      </label>
    </div>
  );
}

export function WorkingHoursFields({
  hours,
  locale,
}: {
  hours: { weekday: number; startMinutes: number; endMinutes: number }[];
  locale: AdminLocale;
}) {
  const t = T[locale];
  const dayLabels = common[locale].weekdays;
  // A day may be stored as two blocks (e.g. 09–13 and 14–20): the gap is the break.
  const byDay = new Map<number, typeof hours>();
  for (const w of [...hours].sort((a, b) => a.startMinutes - b.startMinutes)) {
    byDay.set(w.weekday, [...(byDay.get(w.weekday) ?? []), w]);
  }
  const time = "rounded-lg border border-neutral-300 px-2 py-1";
  return (
    <fieldset>
      <legend className="text-sm font-medium text-neutral-700">{t.hours}</legend>
      <p className="text-xs text-neutral-400">
        {t.hoursHint}
      </p>
      <div className="mt-2 divide-y divide-neutral-100 rounded-lg border border-neutral-200">
        {[1, 2, 3, 4, 5, 6, 7].map((wd) => {
          const blocks = byDay.get(wd) ?? [];
          const w = blocks.length ? { startMinutes: blocks[0].startMinutes, endMinutes: blocks[blocks.length - 1].endMinutes } : undefined;
          const pause = blocks.length >= 2 ? { start: blocks[0].endMinutes, end: blocks[1].startMinutes } : undefined;
          return (
            <div key={wd} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2 text-sm">
              <label className="flex w-32 items-center gap-2">
                <input type="checkbox" name={`day_${wd}_on`} defaultChecked={!!w} className="h-4 w-4 accent-orange-500" />
                <span>{dayLabels[wd]}</span>
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="time"
                  name={`day_${wd}_start`}
                  step={900}
                  defaultValue={w ? hhmm(w.startMinutes) : "09:00"}
                  className="rounded-lg border border-neutral-300 px-2 py-1"
                />
                <span className="text-neutral-400">–</span>
                <input
                  type="time"
                  name={`day_${wd}_end`}
                  step={900}
                  defaultValue={w ? hhmm(w.endMinutes) : "18:00"}
                  className="rounded-lg border border-neutral-300 px-2 py-1"
                />
              </div>
              <div className="flex items-center gap-2 text-neutral-500">
                <span className="text-xs">{t.pause}</span>
                <input type="time" name={`day_${wd}_break_start`} step={900} defaultValue={pause ? hhmm(pause.start) : ""} aria-label={`${dayLabels[wd]} ${t.pauseFrom}`} className={time} />
                <span className="text-neutral-400">–</span>
                <input type="time" name={`day_${wd}_break_end`} step={900} defaultValue={pause ? hhmm(pause.end) : ""} aria-label={`${dayLabels[wd]} ${t.pauseTo}`} className={time} />
              </div>
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}
