"use client";

import { createContext, useContext } from "react";
import { useRouter } from "next/navigation";
import { ADMIN_LANG_COOKIE, type AdminLocale } from "@/lib/admin-i18n";

// Remembered for a year on this device; each team member picks their own.
function persist(lang: AdminLocale) {
  document.cookie = `${ADMIN_LANG_COOKIE}=${lang};path=/;max-age=31536000;samesite=lax`;
}

/** DE | عربي switch for the admin area. */
export function AdminLangSwitch({ locale }: { locale: AdminLocale }) {
  const router = useRouter();
  const options: [AdminLocale, string][] = [
    ["de", "DE"],
    ["ar", "عربي"],
  ];
  return (
    <div className="flex items-center rounded-full border border-neutral-300 bg-white p-0.5 text-xs font-semibold" role="group" aria-label="Sprache / اللغة">
      {options.map(([lang, label]) => (
        <button
          key={lang}
          type="button"
          aria-pressed={locale === lang}
          onClick={() => {
            if (lang === locale) return;
            persist(lang);
            router.refresh();
          }}
          className={`rounded-full px-2.5 py-1 transition ${locale === lang ? "bg-neutral-900 text-white" : "text-neutral-500 hover:text-neutral-900"}`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

const LocaleContext = createContext<AdminLocale>("de");

/** Gives client components in the admin area the chosen language. */
export function AdminLocaleProvider({ locale, children }: { locale: AdminLocale; children: React.ReactNode }) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}

export function useAdminLocale(): AdminLocale {
  return useContext(LocaleContext);
}
