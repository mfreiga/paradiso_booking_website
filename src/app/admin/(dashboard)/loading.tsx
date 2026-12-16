// Shown inside the admin frame (header stays) while the next admin page loads.
export default function Loading() {
  return (
    <div aria-busy="true" aria-live="polite">
      <div className="h-7 w-48 animate-pulse rounded-lg bg-neutral-200" />
      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <div className="h-24 animate-pulse rounded-xl bg-neutral-200" />
        <div className="h-24 animate-pulse rounded-xl bg-neutral-200" />
        <div className="h-24 animate-pulse rounded-xl bg-neutral-200" />
      </div>
      <div className="mt-6 space-y-2">
        <div className="h-14 animate-pulse rounded-xl bg-neutral-200" />
        <div className="h-14 animate-pulse rounded-xl bg-neutral-200" />
        <div className="h-14 animate-pulse rounded-xl bg-neutral-200" />
      </div>
      <span className="sr-only">Lädt … · جارٍ التحميل …</span>
    </div>
  );
}
