"use client";

import { useState, useTransition } from "react";
import { createLogin, resetLoginPassword, type NewLogin } from "@/app/admin/(dashboard)/team/actions";
import { bi } from "@/lib/admin-i18n";
import { useAdminLocale } from "@/components/admin-lang-switch";

const T = bi(
  {
    copyText: (u: string, p: string) => `Benutzername: ${u}\nPasswort: ${p}`,
    ready: "Zugang bereit – das Passwort wird nur jetzt angezeigt:",
    user: "Benutzer",
    password: "Passwort",
    copied: "✓ Kopiert",
    copy: "Kopieren",
    handOver: (
      <>
        Persönlich weitergeben. Login unter <strong>/admin</strong>, danach unter „Mein Konto“ eigenes Passwort setzen.
      </>
    ),
    another: "Weiteren Zugang anlegen",
    calendarOf: "Kalender von",
    noCalendar: "– keinem (nur Inhaber-Zugang) –",
    role: "Rolle",
    roleBarber: "Friseur:in – sieht nur eigene Termine",
    roleOwner: "Inhaber – sieht und verwaltet alles",
    username: "Benutzername",
    email: "E-Mail",
    emailHint: "(optional, Login auch damit)",
    creating: "Wird angelegt…",
    create: "Zugang anlegen",
    resetAsk: "Neues Passwort erzeugen? Das alte gilt dann nicht mehr.",
    reset: "Neues Passwort",
  },
  {
    copyText: (u: string, p: string) => `اسم المستخدم: ${u}\nكلمة المرور: ${p}`,
    ready: "الحساب جاهز – كلمة المرور تظهر الآن فقط:",
    user: "المستخدم",
    password: "كلمة المرور",
    copied: "✓ تم النسخ",
    copy: "نسخ",
    handOver: (
      <>
        سلّمها شخصياً. الدخول من <strong>/admin</strong>، بعدها يضع كلمة مروره الخاصة في «حسابي».
      </>
    ),
    another: "إنشاء حساب آخر",
    calendarOf: "تقويم",
    noCalendar: "– بدون (حساب مالك فقط) –",
    role: "الدور",
    roleBarber: "حلاق – يرى مواعيده فقط",
    roleOwner: "مالك – يرى ويدير كل شيء",
    username: "اسم المستخدم",
    email: "البريد الإلكتروني",
    emailHint: "(اختياري، يمكن الدخول به أيضاً)",
    creating: "جارٍ الإنشاء…",
    create: "إنشاء الحساب",
    resetAsk: "إنشاء كلمة مرور جديدة؟ القديمة لن تعمل بعدها.",
    reset: "كلمة مرور جديدة",
  },
);

const input = "mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm";

/** Shows a freshly generated password once, with a copy button. */
function OneTimePassword({ result }: { result: Extract<NewLogin, { ok: true }> }) {
  const t = T[useAdminLocale()];
  const [copied, setCopied] = useState(false);
  const text = t.copyText(result.username, result.password);
  return (
    <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm">
      <p className="font-medium text-green-900">{t.ready}</p>
      <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 font-mono text-base">
        <dt className="text-green-800">{t.user}</dt>
        <dd dir="ltr" className="text-start">{result.username}</dd>
        <dt className="text-green-800">{t.password}</dt>
        <dd dir="ltr" className="select-all text-start">{result.password}</dd>
      </dl>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => navigator.clipboard.writeText(text).then(() => setCopied(true))}
          className="rounded-lg border border-green-300 bg-white px-3 py-1.5 text-xs font-medium text-green-900 hover:bg-green-100"
        >
          {copied ? t.copied : t.copy}
        </button>
        <span className="text-xs text-green-800">
          {t.handOver}
        </span>
      </div>
    </div>
  );
}

export function TeamLoginForm({ stylists }: { stylists: { id: string; name: string }[] }) {
  const t = T[useAdminLocale()];
  const [stylistId, setStylistId] = useState(stylists[0]?.id ?? "");
  const [username, setUsername] = useState((stylists[0]?.name ?? "").toLowerCase());
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"BARBER" | "OWNER">("BARBER");
  const [result, setResult] = useState<NewLogin | null>(null);
  const [pending, startTransition] = useTransition();

  function pickStylist(id: string) {
    setStylistId(id);
    const name = stylists.find((s) => s.id === id)?.name ?? "";
    setUsername(name.toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, ""));
  }
  function submit() {
    startTransition(async () => setResult(await createLogin({ stylistId, username, email, role })));
  }

  if (result?.ok) {
    return (
      <div className="space-y-3">
        <OneTimePassword result={result} />
        <button onClick={() => setResult(null)} className="text-sm text-neutral-600 underline">
          {t.another}
        </button>
      </div>
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="text-sm font-medium text-neutral-700">
        {t.calendarOf}
        <select value={stylistId} onChange={(e) => pickStylist(e.target.value)} className={input}>
          {stylists.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
          <option value="">{t.noCalendar}</option>
        </select>
      </label>
      <label className="text-sm font-medium text-neutral-700">
        {t.role}
        <select value={role} onChange={(e) => setRole(e.target.value === "OWNER" ? "OWNER" : "BARBER")} className={input}>
          <option value="BARBER">{t.roleBarber}</option>
          <option value="OWNER">{t.roleOwner}</option>
        </select>
      </label>
      <label className="text-sm font-medium text-neutral-700">
        {t.username}
        <input dir="ltr" value={username} onChange={(e) => setUsername(e.target.value.toLowerCase())} maxLength={30} autoComplete="off" className={input} />
      </label>
      <label className="text-sm font-medium text-neutral-700">
        {t.email} <span className="font-normal text-neutral-400">{t.emailHint}</span>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="off" className={input} />
      </label>
      {result && !result.ok && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700 sm:col-span-2">{result.error}</p>}
      <button
        onClick={submit}
        disabled={pending || !username}
        className="rounded-lg bg-orange-500 px-4 py-2 text-sm font-medium text-white hover:bg-orange-600 disabled:opacity-40 sm:col-span-2 sm:justify-self-start"
      >
        {pending ? t.creating : t.create}
      </button>
    </div>
  );
}

export function ResetPasswordButton({ userId }: { userId: string }) {
  const t = T[useAdminLocale()];
  const [result, setResult] = useState<NewLogin | null>(null);
  const [pending, startTransition] = useTransition();
  if (result?.ok) return <OneTimePassword result={result} />;
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        if (window.confirm(t.resetAsk)) {
          startTransition(async () => setResult(await resetLoginPassword(userId)));
        }
      }}
      className="rounded border border-neutral-300 px-2 py-1 text-xs text-neutral-600 hover:bg-neutral-100"
    >
      {pending ? "…" : t.reset}
    </button>
  );
}
