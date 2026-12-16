import { cookies } from "next/headers";
import { ADMIN_LANG_COOKIE, common, type AdminLocale } from "./admin-i18n";

/** The admin language chosen on this device (cookie set by AdminLangSwitch). */
export async function getAdminLocale(): Promise<AdminLocale> {
  return (await cookies()).get(ADMIN_LANG_COOKIE)?.value === "ar" ? "ar" : "de";
}

/** Locale plus the shared admin texts, for server components and actions. */
export async function adminLang() {
  const locale = await getAdminLocale();
  return { locale, c: common[locale] };
}
