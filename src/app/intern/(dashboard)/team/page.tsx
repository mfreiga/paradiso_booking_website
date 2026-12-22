import { DateTime } from "luxon";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth-guard";
import { BulkLoginForm, ResetPasswordButton, TeamLoginForm } from "@/components/team-login-form";
import { ConfirmButton } from "@/components/confirm-button";
import { deleteLogin, setLoginActive } from "./actions";
import { adminLang } from "@/lib/admin-locale";
import { bi, fmtDate } from "@/lib/admin-i18n";

export const dynamic = "force-dynamic";

const T = bi(
  {
    intro:
      "Jede:r Friseur:in bekommt einen eigenen Login und sieht nur die eigenen Termine: Kalender, Termine eintragen, eigene Zeit blockieren, Benachrichtigungen aufs Handy. Leistungen, Preise, andere Friseure und Einstellungen sieht nur der Inhaber.",
    none: "Noch keine persönlichen Zugänge.",
    barber: "Friseur:in",
    owner: "Inhaber",
    locked: "gesperrt",
    calendar: (n: string) => ` · Kalender ${n}`,
    lastLogin: (d: string) => `zuletzt angemeldet ${d}`,
    never: "noch nie angemeldet",
    devices: (n: number) => ` · 🔔 ${n} Gerät(e)`,
    lock: "Sperren",
    unlock: "Entsperren",
    deleteAsk: (n: string) => `Zugang von ${n} endgültig löschen?`,
    del: "Löschen",
    newLogin: "Neuen Zugang anlegen",
    quick: "Logins für das Team",
    quickHint: "Ein Tipp – fertig. Benutzername ist der Vorname, das Passwort wird erzeugt.",
    single: "Einzeln anlegen (mit E-Mail oder als Inhaber)",
    allHave: "Alle Friseur:innen haben schon einen Zugang. Weitere Inhaber-Zugänge gehen ohne Kalender.",
    master: "Der gemeinsame Inhaber-Login (ADMIN_EMAILS / ADMIN_PASSWORD auf Netlify) funktioniert weiterhin als Generalschlüssel.",
  },
  {
    intro:
      "كل حلاق يحصل على حساب خاص ويرى مواعيده فقط: التقويم، إضافة مواعيد، حجب وقته، إشعارات على الهاتف. الخدمات والأسعار والحلاقون الآخرون والإعدادات يراها المالك فقط.",
    none: "لا توجد حسابات شخصية بعد.",
    barber: "حلاق",
    owner: "المالك",
    locked: "موقوف",
    calendar: (n: string) => ` · تقويم ${n}`,
    lastLogin: (d: string) => `آخر دخول ${d}`,
    never: "لم يسجّل الدخول بعد",
    devices: (n: number) => ` · 🔔 ${n} أجهزة`,
    lock: "إيقاف",
    unlock: "إعادة تفعيل",
    deleteAsk: (n: string) => `حذف حساب ${n} نهائياً؟`,
    del: "حذف",
    newLogin: "إنشاء حساب جديد",
    quick: "حسابات الفريق",
    quickHint: "ضغطة واحدة وخلص. اسم المستخدم هو الاسم الأول، وكلمة المرور تُنشأ تلقائياً.",
    single: "إنشاء حساب منفرد (مع بريد إلكتروني أو كمالك)",
    allHave: "كل الحلاقين لديهم حساب. حسابات مالك إضافية تكون بدون تقويم.",
    master: "حساب المالك المشترك (ADMIN_EMAILS / ADMIN_PASSWORD في Netlify) يبقى يعمل كمفتاح عام.",
  },
);

export default async function TeamPage() {
  const me = await requireAdmin();
  const { locale, c } = await adminLang();
  const t = T[locale];
  const [users, stylists] = await Promise.all([
    prisma.user.findMany({
      where: { username: { not: null } },
      orderBy: [{ role: "desc" }, { createdAt: "asc" }],
      include: { stylist: { select: { name: true } }, _count: { select: { pushSubscriptions: true } } },
    }),
    prisma.stylist.findMany({ where: { isActive: true }, orderBy: { displayOrder: "asc" }, select: { id: true, name: true } }),
  ]);
  const withLogin = new Set(users.map((u) => u.stylistId).filter(Boolean));
  const free = stylists.filter((s) => !withLogin.has(s.id));
  const btn = "rounded border border-neutral-300 px-2 py-1 text-xs text-neutral-600 hover:bg-neutral-100";

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{c.nav.team}</h1>
        <p className="mt-1 text-sm text-neutral-500">
          {t.intro}
        </p>
      </div>

      {free.length > 0 && (
        <section className="space-y-3 rounded-2xl border-2 border-orange-200 bg-white p-5">
          <div>
            <h2 className="text-lg font-semibold">{t.quick}</h2>
            <p className="text-sm text-neutral-500">{t.quickHint}</p>
          </div>
          <BulkLoginForm stylists={free} />
        </section>
      )}

      <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
        <ul className="divide-y divide-neutral-100">
          {users.length === 0 && <li className="px-4 py-3 text-sm text-neutral-400">{t.none}</li>}
          {users.map((u) => (
            <li key={u.id} className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 ${u.isActive ? "" : "opacity-50"}`}>
              <div className="text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{u.name ?? u.username}</span>
                  <span className={`rounded-full px-2 py-0.5 text-xs ${u.role === "BARBER" ? "bg-neutral-100 text-neutral-600" : "bg-orange-100 text-orange-800"}`}>
                    {u.role === "BARBER" ? t.barber : t.owner}
                  </span>
                  {!u.isActive && <span className="text-xs text-red-700">{t.locked}</span>}
                </div>
                <div className="text-neutral-500">
                  Login: <span className="font-mono">{u.username}</span>
                  {u.email && ` · ${u.email}`}
                  {u.stylist && t.calendar(u.stylist.name)}
                </div>
                <div className="text-xs text-neutral-400">
                  {u.lastLoginAt ? t.lastLogin(`${fmtDate(u.lastLoginAt, locale, "dmy")} ${DateTime.fromJSDate(u.lastLoginAt).setZone("Europe/Berlin").toFormat("HH:mm")}`) : t.never}
                  {u._count.pushSubscriptions > 0 && t.devices(u._count.pushSubscriptions)}
                </div>
              </div>
              {u.id !== me.id && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <ResetPasswordButton userId={u.id} />
                  <form action={setLoginActive}>
                    <input type="hidden" name="id" value={u.id} />
                    <input type="hidden" name="active" value={String(!u.isActive)} />
                    <button className={btn}>{u.isActive ? t.lock : t.unlock}</button>
                  </form>
                  <form action={deleteLogin}>
                    <input type="hidden" name="id" value={u.id} />
                    <ConfirmButton message={t.deleteAsk(u.name ?? u.username ?? "")} className={`${btn} text-red-700`}>
                      {t.del}
                    </ConfirmButton>
                  </form>
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>

      {free.length > 0 ? (
        <details className="rounded-2xl border border-neutral-200 bg-white p-5">
          <summary className="cursor-pointer text-sm font-medium text-neutral-600">{t.single}</summary>
          <div className="mt-4">
            <TeamLoginForm stylists={free} />
          </div>
        </details>
      ) : (
        <section className="space-y-3 rounded-2xl border border-neutral-200 bg-white p-5">
          <h2 className="font-semibold">{t.newLogin}</h2>
          {users.length > 0 && <p className="text-sm text-neutral-500">{t.allHave}</p>}
          <TeamLoginForm stylists={free} />
        </section>
      )}

      <p className="text-xs text-neutral-500">
        {t.master}
      </p>
    </div>
  );
}
