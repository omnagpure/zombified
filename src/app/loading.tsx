// Shown instantly while a page is loading its data (Next.js shows this file
// automatically). Faint paper outlines "searching the ruins" for stories.
export default function Loading() {
  return (
    <div className="mx-auto max-w-3xl py-6" role="status" aria-live="polite">
      <p className="mb-10 font-type text-sm uppercase tracking-[0.3em] text-muted">
        Searching the ruins
        <span className="animate-blink text-toxic">_</span>
      </p>
      <div className="space-y-10">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="rounded-sm border border-edge bg-surface/80 p-5"
            style={{ transform: `rotate(${[-1, 0.8, -0.5][i]}deg)` }}
          >
            <div className="shimmer h-6 w-2/3 rounded-sm" />
            <div className="shimmer mt-4 h-4 w-full rounded-sm" />
            <div className="shimmer mt-2 h-4 w-5/6 rounded-sm" />
            <div className="shimmer mt-6 h-3 w-1/3 rounded-sm" />
          </div>
        ))}
      </div>
      <span className="sr-only">Loading…</span>
    </div>
  );
}
