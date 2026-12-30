// Shown instantly while a public page loads. Having this boundary also lets
// Next.js prefetch dynamic pages in the background, so clicks feel immediate.
export default function Loading() {
  return (
    <main className="flex-1 bg-paper text-ink" aria-busy="true" aria-live="polite">
      <div className="mx-auto max-w-md px-4 py-16 text-center">
                <p className="font-display text-4xl italic text-brand">Paradiso</p>
        <div className="mt-10 space-y-3">
          <div className="h-12 animate-pulse rounded-xl bg-white" />
          <div className="h-12 animate-pulse rounded-xl bg-white" />
          <div className="h-12 animate-pulse rounded-xl bg-white" />
        </div>
        <span className="sr-only">Lädt …</span>
      </div>
    </main>
  );
}
