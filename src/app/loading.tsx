// Shown instantly while a public page loads. Having this boundary also lets
// Next.js prefetch dynamic pages in the background, so clicks feel immediate.
export default function Loading() {
  return (
    <main className="flex-1 bg-neutral-950 text-neutral-100" aria-busy="true" aria-live="polite">
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <p className="text-xs font-medium uppercase tracking-[0.3em] text-orange-400">Hairstyling</p>
        <p className="font-display text-2xl font-semibold tracking-tight">Paradiso</p>
        <div className="mt-10 space-y-3">
          <div className="h-12 animate-pulse rounded-xl bg-neutral-900" />
          <div className="h-12 animate-pulse rounded-xl bg-neutral-900" />
          <div className="h-12 animate-pulse rounded-xl bg-neutral-900" />
        </div>
        <span className="sr-only">Lädt …</span>
      </div>
    </main>
  );
}
