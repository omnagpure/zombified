"use client";
// Shown when something goes wrong while loading a page (for example the
// database is unreachable). Error pages must be Client Components.
export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <section className="flex flex-col items-center py-16 text-center sm:py-24">
      {/* "Signal lost" static box */}
      <div className="relative w-full max-w-sm overflow-hidden rounded-sm border border-edge bg-surface px-6 py-10">
        <div aria-hidden="true" className="shimmer absolute inset-0 opacity-60" />
        <p className="relative animate-flicker font-type text-3xl uppercase tracking-[0.2em] text-blood-bright">
          Signal lost
        </p>
        <p className="relative mt-3 font-hand text-2xl text-muted">
          something bit through the wires. we couldn&apos;t load this page.
        </p>
      </div>
      <button type="button" onClick={() => retry()} className="btn-stamp mt-8">
        ↻ Try again
      </button>
    </section>
  );
}
