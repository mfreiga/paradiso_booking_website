import type { Metadata } from "next";
import { loginWithPassword } from "./actions";
import { adminLang } from "@/lib/admin-locale";
import { adminDir, bi } from "@/lib/admin-i18n";
import { AdminLangSwitch } from "@/components/admin-lang-switch";

const T = bi(
  {
    pleaseLogin: "Bitte melde dich an.",
    locked: "Zu viele Fehlversuche. Bitte in 15 Minuten nochmal probieren.",
    wrong: "Benutzername/E-Mail oder Passwort ist falsch.",
    user: "Benutzername oder E-Mail",
    password: "Passwort",
    login: "Anmelden",
  },
  {
    pleaseLogin: "يرجى تسجيل الدخول.",
    locked: "محاولات خاطئة كثيرة. يرجى المحاولة بعد 15 دقيقة.",
    wrong: "اسم المستخدم/البريد الإلكتروني أو كلمة المرور غير صحيحة.",
    user: "اسم المستخدم أو البريد الإلكتروني",
    password: "كلمة المرور",
    login: "تسجيل الدخول",
  },
);

export const metadata: Metadata = { title: "Anmelden" };

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const { locale } = await adminLang();
  const t = T[locale];

  return (
    <main dir={adminDir(locale)} lang={locale} className="flex min-h-screen items-center justify-center bg-neutral-50 p-4 text-neutral-900">
      <div className="w-full max-w-sm rounded-2xl border border-neutral-200 bg-white p-8 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <h1 className="text-xl font-semibold text-neutral-900">Paradiso Admin</h1>
          <AdminLangSwitch locale={locale} />
        </div>
        <p className="mt-1 text-sm text-neutral-500">{t.pleaseLogin}</p>

        <form action={loginWithPassword} className="mt-6 space-y-4">
          {error && (
            <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error === "locked" ? t.locked : t.wrong}
            </div>
          )}
          <div>
            <label
              htmlFor="email"
              className="block text-sm font-medium text-neutral-700"
            >
              {t.user}
            </label>
            <input
              id="email"
              name="email"
              type="text"
              required
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900 focus:ring-1 focus:ring-neutral-900"
            />
          </div>
          <div>
            <label
              htmlFor="password"
              className="block text-sm font-medium text-neutral-700"
            >
              {t.password}
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              autoComplete="current-password"
              className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900 focus:ring-1 focus:ring-neutral-900"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-neutral-700"
          >
            {t.login}
          </button>
        </form>
      </div>
    </main>
  );
}
