import { prisma } from "@/lib/prisma";
import { isOwner, requireStaff } from "@/lib/auth-guard";
import { getVapidKeys } from "@/lib/push";
import { PushToggle } from "@/components/push-toggle";
import { MIN_PASSWORD_LENGTH } from "@/lib/password";
import { changeOwnPassword } from "./actions";
import { adminLang } from "@/lib/admin-locale";
import { bi } from "@/lib/admin-i18n";

export const dynamic = "force-dynamic";

const T = bi(
  {
    pw: {
      ok: "Passwort geändert.",
      wrong: "Das aktuelle Passwort stimmt nicht.",
      mismatch: "Die beiden neuen Passwörter sind nicht gleich.",
      short: `Das neue Passwort braucht mindestens ${MIN_PASSWORD_LENGTH} Zeichen.`,
      env: "Der gemeinsame Inhaber-Zugang wird auf Netlify (ADMIN_PASSWORD) geändert.",
    } as Record<string, string>,
    ownerRole: "Inhaber (alles sichtbar)",
    barberRole: (name?: string) => `Friseur:in${name ? ` – Kalender von ${name}` : ""}`,
    appTitle: "📱 Als App aufs Handy",
    appIntro: (own: boolean) =>
      `Einmal einrichten, dann öffnest du den Kalender wie eine App und bekommst eine Mitteilung bei jeder neuen Buchung${own ? " bei dir" : ""}, Absage oder Verschiebung.`,
    iphone: [
      <>Diese Seite in <strong>Safari</strong> öffnen</>,
      <>Teilen-Symbol <span aria-hidden>⬆︎</span> antippen</>,
      <>„<strong>Zum Home-Bildschirm</strong>“ → Hinzufügen</>,
      <>Die neue App „Paradiso“ öffnen, einloggen</>,
      <>Hier unten „Benachrichtigungen einschalten“</>,
    ],
    android: [
      <>Diese Seite in <strong>Chrome</strong> öffnen</>,
      <>Menü ⋮ antippen</>,
      <>„<strong>App installieren</strong>“ bzw. „Zum Startbildschirm“</>,
      <>Hier unten „Benachrichtigungen einschalten“</>,
    ],
    devices: (n: number) => `Aktiv auf ${n} ${n === 1 ? "Gerät" : "Geräten"}.`,
    changePw: "Passwort ändern",
    current: "Aktuelles Passwort",
    newPw: "Neues Passwort",
    repeat: "Nochmal",
    savePw: "Passwort speichern",
  },
  {
    pw: {
      ok: "تم تغيير كلمة المرور.",
      wrong: "كلمة المرور الحالية غير صحيحة.",
      mismatch: "كلمتا المرور الجديدتان غير متطابقتين.",
      short: `كلمة المرور الجديدة تحتاج ${MIN_PASSWORD_LENGTH} أحرف على الأقل.`,
      env: "حساب المالك المشترك يُغيَّر في Netlify ‏(ADMIN_PASSWORD).",
    },
    ownerRole: "المالك (يرى كل شيء)",
    barberRole: (name?: string) => `حلاق${name ? ` – تقويم ${name}` : ""}`,
    appTitle: "📱 كتطبيق على الهاتف",
    appIntro: (own: boolean) =>
      `تُعدّه مرة واحدة، بعدها تفتح التقويم مثل التطبيق ويصلك إشعار مع كل حجز جديد${own ? " عندك" : ""} أو إلغاء أو تغيير موعد.`,
    iphone: [
      <>افتح هذه الصفحة في <strong>Safari</strong></>,
      <>اضغط على زر المشاركة <span aria-hidden>⬆︎</span></>,
      <>«<strong>إضافة إلى الشاشة الرئيسية</strong>» ← إضافة</>,
      <>افتح تطبيق «Paradiso» الجديد وسجّل الدخول</>,
      <>هنا في الأسفل «فعّل الإشعارات»</>,
    ],
    android: [
      <>افتح هذه الصفحة في <strong>Chrome</strong></>,
      <>اضغط على القائمة ⋮</>,
      <>«<strong>تثبيت التطبيق</strong>» أو «إضافة إلى الشاشة الرئيسية»</>,
      <>هنا في الأسفل «فعّل الإشعارات»</>,
    ],
    devices: (n: number) => (n === 1 ? "مفعّل على جهاز واحد." : `مفعّل على ${n} أجهزة.`),
    changePw: "تغيير كلمة المرور",
    current: "كلمة المرور الحالية",
    newPw: "كلمة المرور الجديدة",
    repeat: "أعد كتابتها",
    savePw: "حفظ كلمة المرور",
  },
);
const input = "mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm";
const card = "space-y-3 rounded-2xl border border-neutral-200 bg-white p-5";

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const staff = await requireStaff();
  const sp = await searchParams;
  const { locale, c } = await adminLang();
  const t = T[locale];
  const [vapid, stylist, devices] = await Promise.all([
    getVapidKeys(),
    staff.stylistId ? prisma.stylist.findUnique({ where: { id: staff.stylistId }, select: { name: true } }) : null,
    prisma.pushSubscription.count({ where: { userId: staff.isEnvAdmin ? null : staff.id } }),
  ]);
  const msg = sp.status && t.pw[sp.status] ? { ok: sp.status === "ok", text: t.pw[sp.status] } : undefined;

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{c.nav.account}</h1>
        <p className="mt-1 text-sm text-neutral-500">
          {staff.name} · {isOwner(staff) ? t.ownerRole : t.barberRole(stylist?.name)}
        </p>
      </div>

      <section className={card}>
        <h2 className="font-semibold">{t.appTitle}</h2>
        <p className="text-sm text-neutral-600">
          {t.appIntro(!isOwner(staff))}
        </p>
        <div className="grid gap-3 text-sm sm:grid-cols-2">
          <div className="rounded-xl bg-neutral-50 p-3">
            <p className="font-medium">iPhone</p>
            <ol className="mt-1 list-decimal space-y-0.5 ps-4 text-neutral-600">
              {t.iphone.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
          </div>
          <div className="rounded-xl bg-neutral-50 p-3">
            <p className="font-medium">Android</p>
            <ol className="mt-1 list-decimal space-y-0.5 ps-4 text-neutral-600">
              {t.android.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
          </div>
        </div>
        <div className="border-t border-neutral-100 pt-3">
          <PushToggle publicKey={vapid.publicKey} />
          {devices > 0 && <p className="mt-2 text-xs text-neutral-500">{t.devices(devices)}</p>}
        </div>
      </section>

      {!staff.isEnvAdmin && (
        <section className={card}>
          <h2 className="font-semibold">{t.changePw}</h2>
          {msg && <p className={`rounded-lg p-3 text-sm ${msg.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800"}`}>{msg.text}</p>}
          <form action={changeOwnPassword} className="grid gap-3 sm:grid-cols-3">
            <label className="text-sm font-medium text-neutral-700">
              {t.current}
              <input name="current" type="password" required autoComplete="current-password" className={input} />
            </label>
            <label className="text-sm font-medium text-neutral-700">
              {t.newPw}
              <input name="next" type="password" required minLength={MIN_PASSWORD_LENGTH} autoComplete="new-password" className={input} />
            </label>
            <label className="text-sm font-medium text-neutral-700">
              {t.repeat}
              <input name="repeat" type="password" required minLength={MIN_PASSWORD_LENGTH} autoComplete="new-password" className={input} />
            </label>
            <button className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700 sm:col-span-3 sm:justify-self-start">
              {t.savePw}
            </button>
          </form>
        </section>
      )}
      {staff.isEnvAdmin && msg && <p className="rounded-lg bg-neutral-100 p-3 text-sm text-neutral-700">{msg.text}</p>}
    </div>
  );
}
