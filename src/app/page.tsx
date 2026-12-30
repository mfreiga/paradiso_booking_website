import Link from "next/link";
import Image from "next/image";
import { DateTime } from "luxon";
import { getHomeData } from "@/lib/public-data";
import { dict } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";
import { LanguageSwitch } from "@/components/language-switch";
import { ConsentMap } from "@/components/consent-map";
import { siteUrl } from "@/lib/site-url";
import { tName } from "@/lib/service-i18n";
import storefront from "@/assets/photos/storefront.jpg";
import reception from "@/assets/photos/reception.jpg";
import stations from "@/assets/photos/stations.jpg";
import washBasins from "@/assets/photos/wash-basins.jpg";
import staircase from "@/assets/photos/staircase.jpg";

export const dynamic = "force-dynamic";

// Fallbacks only — the live values come from the admin settings.
const DEFAULT_ADDRESS = "Augustenstraße 72, 80333 München";
const DEFAULT_PHONE = "089 57933371";
const GOOGLE_MAPS_URL =
  "https://www.google.com/maps/search/?api=1&query=Hairstyling+Paradiso+Augustenstra%C3%9Fe+72+M%C3%BCnchen";
const INSTAGRAM_URL = "https://www.instagram.com/paradiso_augustenstr_72_/";
const INSTAGRAM_HANDLE = "@paradiso_augustenstr_72_";

// Real customer voices from the Google Business profile (shared by the shop).
const GOOGLE_REVIEWS = [
  {
    name: "Kareem Taha",
    rating: 5,
    text: "Ich habe immer eine tolle Erfahrung im Friseursalon/Barbershop. Der Friseur ist sehr kompetent und nimmt sich Zeit, genau zu verstehen, was ich möchte. Er liefert immer einen perfekten Haarschnitt.",
  },
  {
    name: "Josef Beham-El Parony",
    rating: 5,
    text: "Top! Es gibt kein anderes Wort, was den Service, den Schnitt und die Leute hier beschreibt. Nachdem ich mehr als 20 unterschiedliche Friseure hier in München besucht habe, wurde ich nie so herzlich aufgenommen wie hier.",
  },
];

const SCHEMA_DAYS = ["", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

// The photos are small (480 px), so they are shown at moderate sizes only.
const SALON_PHOTOS = [
  { src: stations, alt: "stations", className: "col-span-2 aspect-[4/3] md:col-span-1 md:aspect-auto" },
  { src: reception, alt: "reception", className: "aspect-[3/4] md:aspect-auto" },
  { src: washBasins, alt: "washBasins", className: "aspect-[3/4] md:aspect-auto" },
  { src: staircase, alt: "staircase", className: "hidden md:block" },
] as const;

function Stars({ rating, className = "" }: { rating: number; className?: string }) {
  const full = Math.round(rating);
  return (
    <span aria-label={`${rating}/5`} className={`tracking-[0.15em] ${className}`}>
      <span className="text-brand">{"★".repeat(full)}</span>
      <span className="text-line-strong">{"★".repeat(5 - full)}</span>
    </span>
  );
}

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden>
      <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
      <circle cx="12" cy="12" r="4.2" />
      <circle cx="17.4" cy="6.6" r="1.2" fill="currentColor" stroke="none" />
    </svg>
  );
}

function PhoneIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d="M5 4h3.5l1.8 4.4-2.3 1.4a11 11 0 0 0 6.2 6.2l1.4-2.3L20 15.5V19a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z" />
    </svg>
  );
}

/** Small caps label above a section heading. */
function Eyebrow({ children }: { children: React.ReactNode }) {
  return <p className="text-xs font-medium uppercase tracking-[0.25em] text-brand">{children}</p>;
}

export default async function HomePage() {
  const locale = await getLocale();
  const t = dict[locale].home;
  const weekdays = dict[locale].weekdaysLong;
  const nf = locale === "de" ? "de-DE" : "en-GB";

  const [stylists, setting, featured, ownReviews] = await getHomeData();

  const ADDRESS = setting?.shopAddress || DEFAULT_ADDRESS;
  const PHONE_DISPLAY = setting?.shopPhone || DEFAULT_PHONE;
  const PHONE_TEL = `+49${PHONE_DISPLAY.replace(/\D/g, "").replace(/^0/, "")}`;
  const ratingNum = setting?.googleRating ?? 4.3;
  const GOOGLE_RATING = ratingNum.toLocaleString(nf, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const GOOGLE_REVIEW_COUNT = setting?.googleReviewCount ?? 0;
  const cutoffMin = setting?.cancellationCutoffMin ?? 120;
  const cutoffText =
    cutoffMin % 60 === 0
      ? `${cutoffMin / 60} ${locale === "de" ? (cutoffMin === 60 ? "Stunde" : "Stunden") : cutoffMin === 60 ? "hour" : "hours"}`
      : `${cutoffMin} ${locale === "de" ? "Minuten" : "minutes"}`;

  const euro = (c: number) =>
    new Intl.NumberFormat(nf, { style: "currency", currency: "EUR", maximumFractionDigits: c % 100 ? 2 : 0 }).format(c / 100);
  const priceOf = (s: (typeof featured)[number]) => {
    const min = Math.min(...s.variants.map((v) => v.priceCents));
    const from = s.variants.length > 1 || s.variants.some((v) => v.priceType !== "FIXED");
    return `${from ? `${t.from} ` : ""}${euro(min)}`;
  };
  const isStudent = (s: (typeof featured)[number]) => s.category.name === "Studentenrabatt";
  // Own published reviews first, topped up with the two Google quotes.
  const quotes = [
    ...ownReviews.map((r) => ({ name: r.displayName, rating: r.rating, text: r.comment ?? "", source: `${dict[locale].book.with} ${r.stylist.name}` })),
    ...GOOGLE_REVIEWS.map((r) => ({ ...r, source: t.onGoogle })),
  ].slice(0, 2);
  const priceCols = [
    { title: t.women, items: featured.filter((s) => s.gender === "WOMEN" && !isStudent(s)).slice(0, 5), note: t.womenMore },
    { title: t.men, items: featured.filter((s) => s.gender === "MEN" && !isStudent(s)).slice(0, 5), note: t.menMore },
    { title: t.students, items: featured.filter(isStudent).slice(0, 3), note: t.studentsNote, student: true },
  ];

  // Shop hours = union of all barbers' working hours per weekday.
  const hoursByDay = new Map<number, { start: number; end: number }>();
  for (const st of stylists) {
    for (const h of st.workingHours) {
      const cur = hoursByDay.get(h.weekday);
      hoursByDay.set(h.weekday, {
        start: Math.min(cur?.start ?? h.startMinutes, h.startMinutes),
        end: Math.max(cur?.end ?? h.endMinutes, h.endMinutes),
      });
    }
  }
  const fmtTime = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  const todayWd = DateTime.now().setZone("Europe/Berlin").weekday;
  const todayHours = hoursByDay.get(todayWd);

  const navLinks: [string, string][] = [
    ["#preise", t.navServices],
    ["#team", t.navTeam],
    ["#fragen", t.navFaq],
    ["#anfahrt", t.navContact],
  ];

  const container = "mx-auto max-w-6xl px-5 sm:px-8";
  const h2 = "font-display text-5xl leading-none sm:text-6xl";
  const btnPrimary =
    "inline-flex items-center justify-center rounded-md bg-brand px-6 py-3 text-sm font-medium text-white transition hover:bg-brand-dark";
  const btnGhost =
    "inline-flex items-center justify-center gap-2 rounded-md border border-ink/20 px-6 py-3 text-sm font-medium transition hover:border-ink";

  return (
    <main className="flex-1 bg-paper pb-20 text-ink md:pb-0">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-line bg-paper/90 backdrop-blur">
        <div className={`${container} relative flex h-16 items-center justify-between gap-6`}>
          <Link href="/" className="flex items-baseline gap-2">
            <span className="font-display text-3xl italic text-brand">Paradiso</span>
            <span className="hidden text-[10px] font-medium uppercase tracking-[0.3em] text-muted sm:inline">Hairstyling</span>
          </Link>
          <nav className="hidden items-center gap-8 text-sm text-ink/70 md:flex">
            {navLinks.map(([href, label]) => (
              <a key={href} href={href} className="transition hover:text-ink">
                {label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <LanguageSwitch locale={locale} />
            <Link
              href="/book"
              className="hidden rounded-md bg-brand px-5 py-2 text-sm font-medium text-white transition hover:bg-brand-dark md:inline-block"
            >
              {t.bookCta}
            </Link>
            {/* Phones: menu button with a vertical list */}
            <details className="group md:hidden">
              <summary
                aria-label={t.menu}
                className="flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-md border border-line text-lg [&::-webkit-details-marker]:hidden"
              >
                <span className="group-open:hidden">☰</span>
                <span className="hidden group-open:inline">✕</span>
              </summary>
              <nav className="absolute inset-x-0 top-full border-b border-line bg-paper px-5 py-2 shadow-lg">
                {navLinks.map(([href, label]) => (
                  <a key={href} href={href} className="block border-b border-line py-4 font-display text-2xl last:border-0">
                    {label}
                  </a>
                ))}
              </nav>
            </details>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className={`${container} grid items-center gap-10 py-12 sm:py-16 md:grid-cols-12 md:py-20`}>
        <div className="md:col-span-7">
          <h1 className="font-display text-[5.5rem] italic leading-[0.85] text-brand sm:text-[8rem] lg:text-[9.5rem]">Paradiso</h1>
          <p className="font-display mt-6 max-w-md text-3xl leading-tight sm:text-4xl">{t.heroTagline}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/book" className={btnPrimary}>
              {t.heroBook}
            </Link>
            <a href={`tel:${PHONE_TEL}`} className={btnGhost}>
              <PhoneIcon className="h-4 w-4" />
              {PHONE_DISPLAY}
            </a>
          </div>
          <dl className="mt-10 grid max-w-lg grid-cols-2 border-t border-line pt-5 text-sm">
            <div className="pe-4">
              <dt className="text-muted">Google</dt>
              <dd className="mt-1">
                <a href={GOOGLE_MAPS_URL} target="_blank" rel="noopener noreferrer" className="hover:underline">
                  <span className="font-medium">{GOOGLE_RATING}</span> <Stars rating={ratingNum} className="text-xs" />{" "}
                  <span className="text-muted">({GOOGLE_REVIEW_COUNT})</span>
                </a>
              </dd>
            </div>
            <div className="border-s border-line ps-4">
              <dt className="text-muted">{t.today}</dt>
              <dd className="mt-1 font-medium">{todayHours ? `${fmtTime(todayHours.start)}–${fmtTime(todayHours.end)}` : t.closed}</dd>
            </div>
          </dl>
        </div>
        <figure className="md:col-span-5 md:justify-self-end">
          <div className="relative mx-auto aspect-[3/4] w-full max-w-sm overflow-hidden rounded-sm">
            <Image
              src={storefront}
              alt={t.storefrontAlt}
              fill
              preload
              placeholder="blur"
              sizes="(max-width: 768px) 100vw, 384px"
              className="object-cover"
            />
          </div>
          <figcaption className="mx-auto mt-3 max-w-sm text-xs uppercase tracking-[0.2em] text-muted">{ADDRESS}</figcaption>
        </figure>
      </section>

      {/* Prices */}
      <section id="preise" className="scroll-mt-16 border-t border-line bg-white">
        <div className={`${container} py-16 sm:py-24`}>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className={h2}>{t.servicesTitle}</h2>
            <Link href="/book" className="text-sm font-medium text-brand underline-offset-4 hover:underline">
              {t.allServices} →
            </Link>
          </div>
          <div className="mt-12 grid gap-12 md:grid-cols-3 md:gap-10">
            {priceCols.map((col) => (
              <div key={col.title}>
                <h3 className="flex items-baseline justify-between border-b border-ink pb-3">
                  <span className="font-display text-3xl">{col.title}</span>
                  {col.student && <span className="text-xs font-medium uppercase tracking-[0.2em] text-brand">{t.deal}</span>}
                </h3>
                <ul className="mt-4 space-y-3 text-[15px]">
                  {col.items.map((s) => (
                    <li key={s.id} className="flex items-baseline gap-2">
                      <span>{tName(s.name, locale, s.nameEn)}</span>
                      <span className="leader" aria-hidden />
                      <span className={`shrink-0 tabular-nums ${col.student ? "font-medium text-brand" : ""}`}>{priceOf(s)}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-5 text-sm leading-relaxed text-muted">{col.note}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Salon photos */}
      <section className="border-t border-line">
        <div className={`${container} py-16 sm:py-24`}>
          <h2 className={h2}>{t.salonTitle}</h2>
          <div className="mt-10 grid grid-cols-2 gap-3 sm:gap-4 md:h-80 md:grid-cols-[4fr_3fr_3fr_3fr]">
            {SALON_PHOTOS.map((p) => (
              <div key={p.alt} className={`relative overflow-hidden rounded-sm ${p.className}`}>
                <Image src={p.src} alt={t.salonAlts[p.alt]} fill placeholder="blur" sizes="(max-width: 768px) 50vw, 320px" className="object-cover" />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Team */}
      <section id="team" className="scroll-mt-16 border-t border-line bg-white">
        <div className={`${container} py-16 sm:py-24`}>
          <h2 className={h2}>{t.teamTitle}</h2>
          <ul className="mt-12 grid grid-cols-2 gap-x-6 gap-y-10 sm:gap-x-8 lg:grid-cols-5">
            {stylists.map((st) => {
              const count = st.reviews.length;
              const avg = count > 0 ? st.reviews.reduce((s, r) => s + r.rating, 0) / count : null;
              return (
                <li key={st.id} className="border-t border-ink pt-4">
                  {st.photoUrl && (
                    <div className="relative mb-4 aspect-square overflow-hidden rounded-sm bg-sand">
                      <Image src={st.photoUrl} alt={st.name} fill unoptimized sizes="240px" className="object-cover" />
                    </div>
                  )}
                  <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted">{st.gender === "MALE" ? t.men : t.women}</p>
                  <h3 className="font-display mt-1 text-3xl sm:text-4xl">{st.name}</h3>
                  {avg !== null && <Stars rating={avg} className="mt-1 block text-xs" />}
                  {st.bio && <p className="mt-3 text-sm leading-relaxed text-ink/75">{tName(st.bio, locale, st.bioEn)}</p>}
                </li>
              );
            })}
          </ul>
          <Link href="/book" className={`${btnPrimary} mt-12`}>
            {t.heroBook}
          </Link>
        </div>
      </section>

      {/* Reviews */}
      <section className="border-t border-line bg-sand">
        <div className={`${container} grid gap-12 py-16 sm:py-24 md:grid-cols-12`}>
          <div className="md:col-span-4">
            <Eyebrow>{t.reviewsTitle}</Eyebrow>
            <p className="font-display mt-4 text-8xl leading-none">{GOOGLE_RATING}</p>
            <Stars rating={ratingNum} className="mt-3 block text-lg" />
            <p className="mt-2 text-sm text-muted">
              {GOOGLE_REVIEW_COUNT} {t.reviewsOnGoogle}
            </p>
            <a
              href={GOOGLE_MAPS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-block text-sm font-medium text-brand underline-offset-4 hover:underline"
            >
              {t.readAllGoogle} →
            </a>
          </div>
          <div className="grid gap-10 md:col-span-8 md:grid-cols-2">
            {quotes.map((r) => (
              <figure key={r.name + r.text.slice(0, 20)} className="border-t border-ink pt-6">
                <blockquote className="font-display text-2xl leading-snug">„{r.text}“</blockquote>
                <figcaption className="mt-5 text-sm">
                  <span className="font-medium">{r.name}</span>
                  <span className="text-muted"> · {r.source}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="fragen" className="scroll-mt-16 border-t border-line">
        <div className={`${container} grid gap-10 py-16 sm:py-24 md:grid-cols-12`}>
          <h2 className={`${h2} md:col-span-4`}>{t.faqTitle}</h2>
          <div className="border-t border-ink md:col-span-8">
            {t.faq.map((f) => (
              <details key={f.q} className="group border-b border-line">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-lg [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <span className="text-2xl font-light text-brand transition-transform duration-200 group-open:rotate-45" aria-hidden>
                    +
                  </span>
                </summary>
                <p className="max-w-xl pb-6 leading-relaxed text-ink/75">{f.a.replace("{cutoff}", cutoffText)}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Directions */}
      <section id="anfahrt" className="scroll-mt-16 border-t border-line bg-white">
        <div className={`${container} py-16 sm:py-24`}>
          <h2 className={h2}>{t.contactTitle}</h2>
          <div className="mt-12 grid gap-10 md:grid-cols-3">
            <div className="border-t border-ink pt-4">
              <h3 className="text-xs font-medium uppercase tracking-[0.2em] text-muted">{t.address}</h3>
              <p className="font-display mt-3 text-2xl leading-snug">{ADDRESS}</p>
              <p className="mt-3 text-sm leading-relaxed text-ink/75">{t.transit}</p>
              <a
                href={GOOGLE_MAPS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-block text-sm font-medium text-brand underline-offset-4 hover:underline"
              >
                {t.route} →
              </a>
            </div>
            <div className="border-t border-ink pt-4">
              <h3 className="text-xs font-medium uppercase tracking-[0.2em] text-muted">{t.hours}</h3>
              <ul className="mt-3 space-y-1.5 text-[15px]">
                {[1, 2, 3, 4, 5, 6, 7].map((day) => {
                  const h = hoursByDay.get(day);
                  const isToday = day === todayWd;
                  return (
                    <li key={day} className={`flex justify-between gap-6 ${isToday ? "font-medium text-brand" : ""}`}>
                      <span>{weekdays[day]}</span>
                      <span className={`tabular-nums ${h || isToday ? "" : "text-muted"}`}>
                        {h ? `${fmtTime(h.start)}–${fmtTime(h.end)}` : t.closed}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
            <div className="border-t border-ink pt-4">
              <h3 className="text-xs font-medium uppercase tracking-[0.2em] text-muted">{t.contact}</h3>
              <a href={`tel:${PHONE_TEL}`} className="font-display mt-3 block text-2xl hover:text-brand">
                {PHONE_DISPLAY}
              </a>
              <a
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-2 text-sm text-ink/75 hover:text-ink"
              >
                <InstagramIcon className="h-4 w-4" />
                {INSTAGRAM_HANDLE}
              </a>
            </div>
          </div>
          <div className="mt-12 overflow-hidden rounded-sm border border-line">
            <ConsentMap
              title={t.mapTitle}
              src="https://www.google.com/maps?q=Hairstyling+Paradiso+Augustenstra%C3%9Fe+72+80333+M%C3%BCnchen&output=embed"
              loadLabel={t.mapLoad}
              className="h-64 w-full sm:h-80"
            />
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-ink text-paper">
        <div className={`${container} py-14`}>
          <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
            <div>
              <p className="font-display text-6xl italic text-paper sm:text-7xl">Paradiso</p>
              <p className="mt-2 text-[10px] font-medium uppercase tracking-[0.3em] text-paper/60">Hairstyling · München</p>
            </div>
            <div className="space-y-1 text-sm text-paper/80 md:text-end">
              <p>{ADDRESS}</p>
              <p>
                <a href={`tel:${PHONE_TEL}`} className="hover:text-paper">
                  {PHONE_DISPLAY}
                </a>
                {" · "}
                <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="hover:text-paper">
                  Instagram
                </a>
              </p>
            </div>
          </div>
          <p className="mt-10 border-t border-paper/15 pt-5 text-xs text-paper/50">
            © {new Date().getFullYear()} Hairstyling Paradiso ·{" "}
            <Link href="/impressum" className="hover:text-paper">
              {t.impressum}
            </Link>{" "}
            ·{" "}
            <Link href="/datenschutz" className="hover:text-paper">
              {t.privacy}
            </Link>
          </p>
        </div>
      </footer>

      {/* Phones: booking always one tap away */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t border-line bg-paper/95 p-3 backdrop-blur md:hidden">
        <Link href="/book" className={`${btnPrimary} flex-1`}>
          {t.heroBook}
        </Link>
        <a href={`tel:${PHONE_TEL}`} aria-label={t.phone} className="inline-flex w-12 items-center justify-center rounded-md border border-ink/20">
          <PhoneIcon className="h-5 w-5" />
        </a>
      </div>

      {/* Structured data so Google shows the salon with hours & rating context */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "HairSalon",
            name: "Hairstyling Paradiso",
            telephone: "+49 89 57933371",
            address: {
              "@type": "PostalAddress",
              streetAddress: "Augustenstraße 72",
              postalCode: "80333",
              addressLocality: "München",
              addressCountry: "DE",
            },
            url: siteUrl(),
            image: `${siteUrl()}/opengraph-image.jpg`,
            sameAs: [INSTAGRAM_URL],
            openingHoursSpecification: [...hoursByDay].map(([day, h]) => ({
              "@type": "OpeningHoursSpecification",
              dayOfWeek: SCHEMA_DAYS[day],
              opens: fmtTime(h.start),
              closes: fmtTime(h.end),
            })),
            priceRange: "€€",
          }),
        }}
      />
    </main>
  );
}
