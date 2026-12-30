import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Impressum" };

// TODO(shop): Inhaber:in, Rechtsform und USt-IdNr. vor dem Launch ergänzen.
export default function ImpressumPage() {
  return (
    <main className="min-h-screen bg-paper px-6 py-16 text-ink">
      <div className="mx-auto max-w-2xl">
        <Link
          href="/"
          className="text-sm text-muted transition hover:text-ink"
        >
          ← Zurück zur Startseite
        </Link>
        <h1 className="font-display mt-6 text-4xl font-semibold">Impressum</h1>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-ink/80">
          <section>
            <h2 className="text-base font-semibold text-ink">
              Angaben gemäß § 5 DDG
            </h2>
            <p className="mt-2">
              Hairstyling Paradiso
              <br />
              Inhaber:in: [Bitte ergänzen]
              <br />
              Augustenstraße 72
              <br />
              80333 München
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-ink">Kontakt</h2>
            <p className="mt-2">
              Telefon: 089 57933371
              <br />
              E-Mail: [Bitte ergänzen]
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-ink">
              Umsatzsteuer-ID
            </h2>
            <p className="mt-2">
              Umsatzsteuer-Identifikationsnummer gemäß § 27a UStG: [Bitte
              ergänzen, falls vorhanden]
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-ink">
              Verbraucherstreitbeilegung
            </h2>
            <p className="mt-2">
              Wir sind nicht bereit oder verpflichtet, an
              Streitbeilegungsverfahren vor einer
              Verbraucherschlichtungsstelle teilzunehmen.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
