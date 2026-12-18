// Admin area languages: German (default) and Arabic (right-to-left).
// The public website has its own i18n (lib/i18n.ts); this is only /intern.
//
// Each page keeps its own texts next to its code via `bi(de, ar)`: TypeScript
// then refuses an Arabic block that misses a key of the German one, so no
// screen can be left half translated. Shared words live in `common` below.

import { DateTime } from "luxon";

export type AdminLocale = "de" | "ar";
export const ADMIN_LANG_COOKIE = "admin_lang";

/** German + Arabic texts with identical keys (the compiler checks `ar` against `de`). */
export function bi<T>(de: T, ar: NoInfer<T>): Record<AdminLocale, T> {
  return { de, ar };
}

export const adminDir = (l: AdminLocale) => (l === "ar" ? "rtl" : "ltr");

/** Intl locale. Iraqi Arabic month names (كانون الأول) with Western digits (09:30) — easier with times and prices. */
export const adminIntl = (l: AdminLocale) => (l === "ar" ? "ar-IQ-u-nu-latn" : "de-DE");

/** A luxon date in the admin language (weekday/month names), Western digits. */
export function inLang(d: DateTime, l: AdminLocale): DateTime {
  return l === "ar" ? d.reconfigure({ locale: "ar-IQ", numberingSystem: "latn" }) : d.setLocale("de");
}

/** Luxon patterns per language (Arabic uses the Arabic comma and no "21." day dot). */
export const datePattern = {
  de: { day: "cccc, d. LLLL", dayYear: "cccc, d. LLLL yyyy", wd: "ccc dd.MM.", wdTime: "ccc dd.MM., HH:mm", wdYearTime: "ccc dd.MM.yyyy, HH:mm", dayTime: "cccc, d. LLLL, HH:mm", month: "LLLL yyyy", dm: "dd.MM.", dmy: "dd.MM.yyyy" },
  // Arabic: d/M like in Iraq ("16/12") — a trailing "." would jump to the wrong side in right-to-left text.
  ar: { day: "cccc، d LLLL", dayYear: "cccc، d LLLL yyyy", wd: "ccc d/M", wdTime: "ccc d/M، HH:mm", wdYearTime: "ccc d/M/yyyy، HH:mm", dayTime: "cccc، d LLLL، HH:mm", month: "LLLL yyyy", dm: "d/M", dmy: "d/M/yyyy" },
} satisfies Record<AdminLocale, Record<string, string>>;

/** Format a JS date (shown in shop time) with one of the patterns above. */
export function fmtDate(d: Date | DateTime, l: AdminLocale, pattern: keyof (typeof datePattern)["de"]): string {
  const dt = d instanceof Date ? DateTime.fromJSDate(d) : d;
  return inLang(dt.setZone("Europe/Berlin"), l).toFormat(datePattern[l][pattern]);
}

export const common = bi(
  {
    status: {
      PENDING: "Offen",
      CONFIRMED: "Bestätigt",
      COMPLETED: "Erledigt",
      CANCELLED: "Abgesagt",
      NO_SHOW: "Nicht erschienen",
    } as Record<string, string>,
    weekdays: ["", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"],
    weekdaysShort: ["", "Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"],
    save: "Speichern",
    cancel: "Abbrechen",
    back: "←",
    prev: "←",
    next: "→",
    more: "→",
    loading: "Lädt …",
    minutes: "Min",
    clock: "Uhr",
    min: (n: number) => `${n} Min`,
    duration: (m: number) => (m < 60 ? `${m} Min` : m % 60 ? `${Math.floor(m / 60)} Std ${m % 60} Min` : `${Math.floor(m / 60)} Std`),
    from: "ab",
    total: "Gesamt",
    barber: "Friseur:in",
    owner: "Inhaber",
    signOut: "Abmelden",
    menu: "☰ Menü",
    close: "✕ Schließen",
    langLabel: "Sprache",
    nav: {
      home: "Übersicht",
      appointments: "Termine",
      calendar: "Kalender",
      timeOff: "Zeit blockieren",
      services: "Leistungen",
      barbers: "Friseure",
      team: "Team-Zugänge",
      reports: "Auswertung",
      reviews: "Bewertungen",
      settings: "Einstellungen",
      account: "Mein Konto",
    },
  },
  {
    status: {
      PENDING: "مفتوح",
      CONFIRMED: "مؤكد",
      COMPLETED: "تم",
      CANCELLED: "ملغى",
      NO_SHOW: "لم يحضر",
    },
    weekdays: ["", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت", "الأحد"],
    weekdaysShort: ["", "اثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت", "أحد"],
    save: "حفظ",
    cancel: "إلغاء",
    back: "→",
    prev: "→",
    next: "←",
    more: "←",
    loading: "جارٍ التحميل …",
    minutes: "دقيقة",
    clock: "",
    min: (n: number) => `${n} د`,
    duration: (m: number) => (m < 60 ? `${m} دقيقة` : m % 60 ? `${Math.floor(m / 60)} س ${m % 60} د` : `${Math.floor(m / 60)} ساعة`),
    from: "من",
    total: "المجموع",
    barber: "حلاق",
    owner: "المالك",
    signOut: "تسجيل الخروج",
    menu: "☰ القائمة",
    close: "✕ إغلاق",
    langLabel: "اللغة",
    nav: {
      home: "نظرة عامة",
      appointments: "المواعيد",
      calendar: "التقويم",
      timeOff: "حجب وقت",
      services: "الخدمات",
      barbers: "الحلاقون",
      team: "حسابات الفريق",
      reports: "التقارير",
      reviews: "التقييمات",
      settings: "الإعدادات",
      account: "حسابي",
    },
  },
);
