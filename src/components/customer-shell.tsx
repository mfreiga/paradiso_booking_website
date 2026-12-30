import Link from "next/link";
import type { Locale } from "@/lib/i18n";
import { LanguageSwitch } from "./language-switch";

/** Frame for the small customer pages (manage, move, review, legal) — same header as the site. */
export function CustomerShell({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return (
    <main className="min-h-screen bg-paper text-ink">
      <header className="border-b border-line">
        <div className="mx-auto flex h-16 max-w-md items-center justify-between px-4">
          <Link href="/" className="font-display text-3xl italic text-brand">
            Paradiso
          </Link>
          <LanguageSwitch locale={locale} />
        </div>
      </header>
      <div className="mx-auto max-w-md px-4 py-8">{children}</div>
    </main>
  );
}
