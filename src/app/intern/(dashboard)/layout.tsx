import Link from "next/link";
import { isOwner, requireStaff } from "@/lib/auth-guard";
import { signOut } from "@/auth";
import { AdminMobileMenu } from "@/components/admin-mobile-menu";
import { AdminLangSwitch, AdminLocaleProvider } from "@/components/admin-lang-switch";
import { adminLang } from "@/lib/admin-locale";
import { adminDir } from "@/lib/admin-i18n";

// Nav links use prefetch={true}: the whole page (data included) is loaded in
// the background, so switching tabs needs no server round trip and no loading
// skeleton (which React keeps on screen for at least 300 ms once shown).
// `owner: true` = only the owner sees it in the menu. Barbers get a short menu:
// start page (today + next days), calendar, block time, account.
const allNav = [
  { href: "/intern", key: "home" },
  { href: "/intern/appointments", key: "appointments", owner: true },
  { href: "/intern/calendar", key: "calendar" },
  { href: "/intern/time-off", key: "timeOff" },
  { href: "/intern/services", key: "services", owner: true },
  { href: "/intern/barbers", key: "barbers", owner: true },
  { href: "/intern/team", key: "team", owner: true },
  { href: "/intern/reports", key: "reports", owner: true },
  { href: "/intern/reviews", key: "reviews", owner: true },
  { href: "/intern/settings", key: "settings", owner: true },
  { href: "/intern/account", key: "account" },
] as const;

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const staff = await requireStaff();
  const { locale, c } = await adminLang();
  const nav = allNav
    .filter((item) => !("owner" in item) || isOwner(staff))
    .map((item) => ({ href: item.href, label: c.nav[item.key] }));

  async function doSignOut() {
    "use server";
    await signOut({ redirectTo: "/intern/login" });
  }

  return (
    // dir="rtl" in Arabic mirrors the whole layout (menus, rows, text alignment).
    <div dir={adminDir(locale)} lang={locale} className="min-h-screen bg-neutral-50 text-neutral-900">
      <AdminLocaleProvider locale={locale}>
      <header className="border-b border-neutral-200 bg-white">
        <div className="relative mx-auto flex max-w-6xl items-center justify-between gap-6 px-4 py-3">
          <Link href="/intern" className="font-semibold">
            Paradiso Admin
          </Link>
          <nav className="hidden flex-1 gap-4 text-sm xl:flex">
            {nav.map((item) => (
              <Link key={item.href} href={item.href} prefetch className="whitespace-nowrap text-neutral-600 hover:text-neutral-900">
                {item.label}
              </Link>
            ))}
          </nav>
          {/* Phones, tablets, small laptops: a menu button that opens a vertical list. */}
          <div className="flex items-center gap-2 xl:hidden">
          <AdminLangSwitch locale={locale} />
          <AdminMobileMenu className="group">
            <summary className="cursor-pointer list-none rounded-lg border border-neutral-300 px-3 py-1.5 text-sm text-neutral-700 [&::-webkit-details-marker]:hidden">
              <span className="group-open:hidden">{c.menu}</span>
              <span className="hidden group-open:inline">{c.close}</span>
            </summary>
            <nav className="absolute inset-x-0 top-full z-20 border-b border-neutral-200 bg-white px-4 py-2 shadow-lg">
              {nav.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch
                  className="block border-b border-neutral-100 py-3 text-base text-neutral-700 last:border-0"
                >
                  {item.label}
                </Link>
              ))}
              <form action={doSignOut} className="py-3">
                <button type="submit" className="text-base text-red-700">
                  {c.signOut}
                </button>
              </form>
            </nav>
          </AdminMobileMenu>
          </div>
          <div className="hidden items-center gap-3 text-sm text-neutral-500 xl:flex">
            <span className="hidden xl:inline">
              {staff.name}
              {!isOwner(staff) && ` · ${c.barber}`}
            </span>
            <AdminLangSwitch locale={locale} />
            <form action={doSignOut}>
              <button
                type="submit"
                className="rounded-lg border border-neutral-300 px-3 py-1.5 text-neutral-700 hover:bg-neutral-100"
              >
                {c.signOut}
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
      </AdminLocaleProvider>
    </div>
  );
}
