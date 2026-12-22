import { prisma } from "@/lib/prisma";
import { EMAIL_FAIL_TEXT, type EmailFailReason } from "@/lib/email-error";
import { requireAdmin } from "@/lib/auth-guard";
import Link from "next/link";
import { emailTransport, shopAlertRecipients } from "@/lib/email";
import { saveSettings, sendSettingsTestEmail } from "./actions";
import { adminLang } from "@/lib/admin-locale";
import { bi } from "@/lib/admin-i18n";

export const dynamic = "force-dynamic";

const input = "mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-orange-500";
const label = "text-sm font-medium text-neutral-700";
const hint = "mt-1 block text-xs font-normal text-neutral-400";

const T = bi(
  {
    none: "keine",
    minutes: (n: number) => `${n} Minuten`,
    hours: (n: number) => (n === 1 ? "1 Stunde" : `${n} Stunden`),
    test: {
      sent: "Test-E-Mail verschickt. Schau ins Postfach (auch in den Spam-Ordner).",
      nosetup: "Noch kein E-Mail-Versand eingerichtet (siehe oben).",
      invalid: "Bitte eine gültige E-Mail-Adresse eingeben.",
      failed: "Versand fehlgeschlagen – Zugangsdaten auf Netlify prüfen (Fehler steht im Netlify-Log).",
    } as Record<string, string>,
    errorCode: "Fehlercode",
    saved: "Gespeichert.",
    email: "E-Mail-Versand",
    via: "Versand über",
    notSetUp: "nicht eingerichtet ✗",
    alertsTo: "Info über neue Buchungen an",
    nobody: "niemanden (NOTIFY_EMAIL fehlt)",
    setupHint: (
      <>
        Wird auf Netlify eingestellt (Site configuration → Environment variables): <code>SMTP_URL</code> oder <code>RESEND_API_KEY</code>, dazu{" "}
        <code>EMAIL_FROM</code> und <code>NOTIFY_EMAIL</code>. Anleitung: <code>LAUNCH.md</code> im Projekt.
      </>
    ),
    testTo: "Test-E-Mail senden an",
    sendTest: "Test senden",
    push1: "Handy-Benachrichtigungen schaltet jede:r unter ",
    push2: (n: number) => ` selbst ein${n > 0 ? ` (aktiv auf ${n} ${n === 1 ? "Gerät" : "Geräten"})` : ""}.`,
    salon: "Salon",
    phone: "Telefon",
    phoneHint: "Steht auf der Website und in den E-Mails.",
    address: "Adresse",
    booking: "Online-Buchung",
    window: "So weit im Voraus buchbar (Tage)",
    lead: "Mindestens so kurzfristig vorher",
    leadHint: "Online gibt es keinen Termin, der früher beginnt.",
    cutoff: "Absagen und Verschieben online bis",
    cutoffHint: "vor dem Termin. Danach nur noch telefonisch.",
    slots: "Terminzeiten im Abstand von",
    buffer: "Pause zwischen zwei Terminen",
    google: "Google-Bewertung (auf der Startseite)",
    stars: "Sterne",
    count: "Anzahl Bewertungen",
    countHint: "Ab und zu aus Google Maps übernehmen.",
  },
  {
    none: "بدون",
    minutes: (n: number) => `${n} دقيقة`,
    hours: (n: number) => (n === 1 ? "ساعة واحدة" : `${n} ساعات`),
    test: {
      sent: "تم إرسال بريد تجريبي. افحص صندوق البريد (والبريد المزعج أيضاً).",
      nosetup: "إرسال البريد الإلكتروني غير مُعدّ بعد (انظر أعلاه).",
      invalid: "يرجى كتابة بريد إلكتروني صحيح.",
      failed: "فشل الإرسال – افحص بيانات الدخول في Netlify (الخطأ مكتوب في سجل Netlify).",
    },
    errorCode: "رمز الخطأ",
    saved: "تم الحفظ.",
    email: "إرسال البريد الإلكتروني",
    via: "الإرسال عبر",
    notSetUp: "غير مُعدّ ✗",
    alertsTo: "أخبار الحجوزات الجديدة إلى",
    nobody: "لا أحد (NOTIFY_EMAIL غير موجود)",
    setupHint: (
      <>
        يُضبط في Netlify ‏(Site configuration ← Environment variables): <code>SMTP_URL</code> أو <code>RESEND_API_KEY</code>، ومعها{" "}
        <code>EMAIL_FROM</code> و<code>NOTIFY_EMAIL</code>. الشرح: <code>LAUNCH.md</code> في المشروع.
      </>
    ),
    testTo: "إرسال بريد تجريبي إلى",
    sendTest: "إرسال تجربة",
    push1: "إشعارات الهاتف يفعّلها كل واحد بنفسه في ",
    push2: (n: number) => (n > 0 ? ` (مفعّلة على ${n} ${n === 1 ? "جهاز" : "أجهزة"}).` : "."),
    salon: "المحل",
    phone: "الهاتف",
    phoneHint: "يظهر على الموقع وفي رسائل البريد.",
    address: "العنوان",
    booking: "الحجز أونلاين",
    window: "يمكن الحجز مسبقاً حتى (أيام)",
    lead: "أقل مدة قبل الموعد",
    leadHint: "لا يوجد موعد أونلاين يبدأ قبل ذلك.",
    cutoff: "الإلغاء والتغيير أونلاين حتى",
    cutoffHint: "قبل الموعد. بعدها فقط بالهاتف.",
    slots: "أوقات المواعيد كل",
    buffer: "استراحة بين موعدين",
    google: "تقييم Google (في الصفحة الرئيسية)",
    stars: "النجوم",
    count: "عدد التقييمات",
    countHint: "انقله من Google Maps من وقت لآخر.",
  },
);
type Txt = (typeof T)["de"];

const noticeOptions = (t: Txt) =>
  [
    [0, t.none],
    [30, t.minutes(30)],
    ...[1, 2, 3, 6, 12, 24, 48].map((h) => [h * 60, t.hours(h)] as const),
  ] as const;

function Select({ name, value, options, t }: { name: string; value: number; options: readonly (readonly [number, string])[]; t: Txt }) {
  const opts = options.some(([v]) => v === value) ? options : [...options, [value, t.minutes(value)] as const];
  return (
    <select name={name} defaultValue={value} className={input}>
      {opts.map(([v, l]) => (
        <option key={v} value={v}>
          {l}
        </option>
      ))}
    </select>
  );
}


export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ saved?: string; test?: string; why?: string; code?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const { locale, c } = await adminLang();
  const t = T[locale];
  const notice = noticeOptions(t);
  const [s, devices] = await Promise.all([
    prisma.setting.findUnique({ where: { id: 1 } }),
    prisma.pushSubscription.count(),
  ]);
  const transport = emailTransport();
  const alerts = shopAlertRecipients();
  let test = sp.test && t.test[sp.test] ? { ok: sp.test === "sent", text: t.test[sp.test] } : undefined;
  if (sp.test === "failed" && sp.why && sp.why in EMAIL_FAIL_TEXT) {
    const code = (sp.code ?? "").replace(/[^A-Za-z0-9_. -]/g, "").slice(0, 40);
    test = { ok: false, text: `${EMAIL_FAIL_TEXT[sp.why as EmailFailReason]}${code ? ` (${t.errorCode}: ${code})` : ""}` };
  }

  return (
    <div className="max-w-2xl space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">{c.nav.settings}</h1>
        {sp.saved && <p className="mt-3 rounded-lg bg-green-50 p-3 text-sm text-green-700">{t.saved}</p>}
      </div>

      <section className="space-y-3 rounded-2xl border border-neutral-200 bg-white p-5">
        <h2 className="font-semibold">{t.email}</h2>
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-neutral-500">{t.via}</dt>
            <dd className={`mt-0.5 font-medium ${transport === "log" ? "text-red-700" : "text-green-700"}`}>
              {transport === "resend" ? "Resend ✓" : transport === "smtp" ? "Gmail / SMTP ✓" : t.notSetUp}
            </dd>
          </div>
          <div>
            <dt className="text-neutral-500">{t.alertsTo}</dt>
            <dd className="mt-0.5 font-medium">{alerts.length ? alerts.join(", ") : <span className="text-red-700">{t.nobody}</span>}</dd>
          </div>
        </dl>
        {transport === "log" && (
          <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900">
            {t.setupHint}
          </p>
        )}
        {test && <p className={`rounded-lg p-3 text-sm ${test.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800"}`}>{test.text}</p>}
        <form action={sendSettingsTestEmail} className="flex flex-wrap items-end gap-2">
          <label className={`${label} min-w-56 flex-1`}>
            {t.testTo}
            <input name="to" type="email" defaultValue={alerts[0] ?? ""} className={input} />
          </label>
          <button className="rounded-lg border border-neutral-300 bg-white px-4 py-2 text-sm font-medium hover:bg-neutral-100">{t.sendTest}</button>
        </form>
        <p className="text-xs text-neutral-500">
          {t.push1}
          <Link href="/intern/account" className="underline">{c.nav.account}</Link>
          {t.push2(devices)}
        </p>
      </section>

      <form action={saveSettings} className="space-y-8">
        <section className="grid gap-4 rounded-2xl border border-neutral-200 bg-white p-5 sm:grid-cols-2">
          <h2 className="font-semibold sm:col-span-2">{t.salon}</h2>
          <label className={label}>
            {t.phone}
            <input name="shopPhone" defaultValue={s?.shopPhone ?? ""} maxLength={40} className={input} />
            <span className={hint}>{t.phoneHint}</span>
          </label>
          <label className={label}>
            {t.address}
            <input name="shopAddress" defaultValue={s?.shopAddress ?? ""} maxLength={120} className={input} />
          </label>
        </section>

        <section className="grid gap-4 rounded-2xl border border-neutral-200 bg-white p-5 sm:grid-cols-2">
          <h2 className="font-semibold sm:col-span-2">{t.booking}</h2>
          <label className={label}>
            {t.window}
            <input name="bookingWindowDays" type="number" min={7} max={365} defaultValue={s?.bookingWindowDays ?? 60} className={input} />
          </label>
          <label className={label}>
            {t.lead}
            <Select name="minLeadTimeMin" value={s?.minLeadTimeMin ?? 120} options={notice} t={t} />
            <span className={hint}>{t.leadHint}</span>
          </label>
          <label className={label}>
            {t.cutoff}
            <Select name="cancellationCutoffMin" value={s?.cancellationCutoffMin ?? 120} options={notice} t={t} />
            <span className={hint}>{t.cutoffHint}</span>
          </label>
          <label className={label}>
            {t.slots}
            <Select name="slotGranularityMin" value={s?.slotGranularityMin ?? 15} options={[10, 15, 20, 30].map((m) => [m, t.minutes(m)] as const)} t={t} />
          </label>
          <label className={label}>
            {t.buffer}
            <Select name="defaultBufferMin" value={s?.defaultBufferMin ?? 0} options={[[0, t.none], ...[5, 10, 15].map((m) => [m, t.minutes(m)] as const)]} t={t} />
          </label>
        </section>

        <section className="grid gap-4 rounded-2xl border border-neutral-200 bg-white p-5 sm:grid-cols-2">
          <h2 className="font-semibold sm:col-span-2">{t.google}</h2>
          <label className={label}>
            {t.stars}
            <input name="googleRating" type="number" step="0.1" min={1} max={5} defaultValue={s?.googleRating ?? 4.3} className={input} />
          </label>
          <label className={label}>
            {t.count}
            <input name="googleReviewCount" type="number" min={0} defaultValue={s?.googleReviewCount ?? 0} className={input} />
            <span className={hint}>{t.countHint}</span>
          </label>
        </section>

        <button className="w-full rounded-full bg-orange-500 px-6 py-2.5 text-sm font-medium text-white hover:bg-orange-600 sm:w-auto">{c.save}</button>
      </form>
    </div>
  );
}
