"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createLogin, createLoginsForAll, setLoginPassword, type BulkLogins, type NewLogin } from "@/app/intern/(dashboard)/team/actions";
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
        Persönlich weitergeben. Login unter <strong>/intern</strong>, danach unter „Mein Konto“ eigenes Passwort setzen.
      </>
    ),
    another: "Weiteren Zugang anlegen",
    calendarOf: "Kalender von",
    noCalendar: "– keinem (nur Inhaber-Zugang) –",
    role: "Rolle",
    roleBarber: "Friseur – sieht nur eigene Termine",
    roleOwner: "Inhaber – sieht und verwaltet alles",
    username: "Benutzername",
    email: "E-Mail",
    emailHint: "(optional, Login auch damit)",
    creating: "Wird angelegt…",
    create: "Zugang anlegen",
    changePw: "Passwort ändern",
    pwLabel: "Neues Passwort",
    pwHint: (n: number) => `mind. ${n} Zeichen – leer lassen = zufällig erzeugen`,
    pwExample: (u: string) => `z. B. ${u}-2026`,
    save: "Speichern",
    cancel: "Abbrechen",
    saved: "Gespeichert – das alte Passwort gilt nicht mehr:",
    bulkFor: "Login anlegen für:",
    bulkCreate: (n: number) => (n === 1 ? "1 Login anlegen" : `${n} Logins anlegen`),
    bulkReady: "Die Passwörter siehst du nur jetzt:",
    bulkCopy: (url: string, u: string, p: string) => `Paradiso Team-Login\n${url}\nBenutzername: ${u}\nPasswort: ${p}`,
    finished: "Fertig – alles weitergegeben",
    leaveAsk: "Die Passwörter verschwinden danach. Alles notiert oder verschickt?",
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
        سلّمها شخصياً. الدخول من <strong>/intern</strong>، بعدها يضع كلمة مروره الخاصة في «حسابي».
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
    changePw: "تغيير كلمة المرور",
    pwLabel: "كلمة المرور الجديدة",
    pwHint: (n: number) => `${n} أحرف على الأقل – اتركه فارغاً = إنشاء تلقائي`,
    pwExample: (u: string) => `مثلاً ${u}-2026`,
    save: "حفظ",
    cancel: "إلغاء",
    saved: "تم الحفظ – كلمة المرور القديمة لم تعد تعمل:",
    bulkFor: "إنشاء حساب لـ:",
    bulkCreate: (n: number) => (n === 1 ? "إنشاء حساب واحد" : `إنشاء ${n} حسابات`),
    bulkReady: "كلمات المرور تظهر الآن فقط:",
    bulkCopy: (url: string, u: string, p: string) => `Paradiso Team-Login\n${url}\nاسم المستخدم: ${u}\nكلمة المرور: ${p}`,
    finished: "تمّ – سلّمت كل شيء",
    leaveAsk: "كلمات المرور ستختفي بعدها. هل سجّلت أو أرسلت كل شيء؟",
  },
);

const input = "mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm";

/** Shows a freshly generated password once, with a copy button. */
function OneTimePassword({ result, title }: { result: Extract<NewLogin, { ok: true }>; title?: string }) {
  const t = T[useAdminLocale()];
  const [copied, setCopied] = useState(false);
  const text = t.copyText(result.username, result.password);
  return (
    <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm">
      <p className="font-medium text-green-900">{title ?? t.ready}</p>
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

/** Owner changes a team member's password: own easy one, or a generated one. */
export function ChangePasswordButton({ userId, username, min }: { userId: string; username: string; min: number }) {
  const t = T[useAdminLocale()];
  const [open, setOpen] = useState(false);
  const [pw, setPw] = useState("");
  const [result, setResult] = useState<NewLogin | null>(null);
  const [pending, startTransition] = useTransition();
  const btn = "rounded border border-neutral-300 px-2 py-1 text-xs text-neutral-600 hover:bg-neutral-100";

  if (result?.ok) return <div className="basis-full"><OneTimePassword result={result} title={t.saved} /></div>;
  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className={btn}>
        {t.changePw}
      </button>
    );
  return (
    <form
      className="basis-full rounded-xl border border-neutral-200 bg-neutral-50 p-3"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => setResult(await setLoginPassword(userId, pw)));
      }}
    >
      <label className="block text-sm font-medium text-neutral-700">
        {t.pwLabel}
        <input
          value={pw}
          onChange={(e) => setPw(e.target.value)}
          placeholder={t.pwExample(username)}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          dir="ltr"
          className={input}
          autoFocus
        />
      </label>
      <p className="mt-1 text-xs text-neutral-500">{t.pwHint(min)}</p>
      {result && !result.ok && <p className="mt-2 text-sm text-red-700">{result.error}</p>}
      <div className="mt-3 flex gap-2">
        <button disabled={pending} className="rounded-lg bg-orange-500 px-4 py-2 text-sm font-medium text-white hover:bg-orange-600 disabled:opacity-60">
          {pending ? "…" : t.save}
        </button>
        <button type="button" onClick={() => { setOpen(false); setPw(""); setResult(null); }} className="rounded-lg border border-neutral-300 px-4 py-2 text-sm hover:bg-neutral-100">
          {t.cancel}
        </button>
      </div>
    </form>
  );
}

/**
 * The simple way: tick the barbers (all ticked by default), one tap, done.
 * Username = first name, one readable password each, shown once.
 */
export function BulkLoginForm({ stylists }: { stylists: { id: string; name: string }[] }) {
  const t = T[useAdminLocale()];
  const router = useRouter();
  const [picked, setPicked] = useState<Set<string>>(() => new Set(stylists.map((s) => s.id)));
  const [result, setResult] = useState<BulkLogins | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (result?.ok) {
    const url = `${window.location.origin}/intern`;
    return (
      <div className="space-y-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm">
        <p className="font-medium text-green-900">{t.bulkReady}</p>
        <ul className="divide-y divide-green-200">
          {result.created.map((r) => (
            <li key={r.username} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <div>
                <div className="font-medium text-green-900">{r.name}</div>
                <div dir="ltr" className="text-start font-mono text-base">
                  {r.username} · <span className="select-all">{r.password}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigator.clipboard.writeText(t.bulkCopy(url, r.username, r.password)).then(() => setCopied(r.username))}
                className="rounded-lg border border-green-300 bg-white px-3 py-1.5 text-xs font-medium text-green-900 hover:bg-green-100"
              >
                {copied === r.username ? t.copied : t.copy}
              </button>
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() => window.confirm(t.leaveAsk) && router.refresh()}
          className="rounded-lg bg-green-700 px-4 py-2 text-sm font-medium text-white hover:bg-green-800"
        >
          {t.finished}
        </button>
      </div>
    );
  }

  const toggle = (id: string) =>
    setPicked((p) => {
      const n = new Set(p);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  return (
    <div className="space-y-3">
      <p className="text-sm font-medium text-neutral-700">{t.bulkFor}</p>
      <div className="flex flex-wrap gap-2">
        {stylists.map((s) => (
          <label
            key={s.id}
            className={`flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-sm ${picked.has(s.id) ? "border-orange-400 bg-orange-50 text-orange-900" : "border-neutral-300 text-neutral-500"}`}
          >
            <input type="checkbox" checked={picked.has(s.id)} onChange={() => toggle(s.id)} className="accent-orange-500" />
            {s.name}
          </label>
        ))}
      </div>
      {result && !result.ok && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{result.error}</p>}
      <button
        type="button"
        disabled={pending || picked.size === 0}
        onClick={() => startTransition(async () => setResult(await createLoginsForAll([...picked])))}
        className="rounded-lg bg-orange-500 px-5 py-2.5 text-base font-medium text-white hover:bg-orange-600 disabled:opacity-40"
      >
        {pending ? t.creating : t.bulkCreate(picked.size)}
      </button>
    </div>
  );
}
