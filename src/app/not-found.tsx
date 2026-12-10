// Shown for unknown pages and for stories that don't exist (or are private).
import Link from "next/link";

export default function NotFound() {
  return (
    <section className="flex flex-col items-center py-12 text-center sm:py-20">
      {/* A torn-out page: only the ragged stub is left */}
      <div className="paper torn-bottom relative w-full max-w-sm rotate-2 animate-rise px-6 pb-10 pt-8">
        <span aria-hidden="true" className="tape -top-3 left-1/2 -translate-x-1/2 -rotate-2" />
        <p className="font-type text-7xl text-blood">404</p>
        <p className="mt-2 font-type text-lg uppercase tracking-widest text-ink">Page torn out</p>
        <p className="mt-3 font-hand text-2xl leading-tight text-ink-muted">
          someone ripped this page from the journal. or something ate it.
        </p>
      </div>
      <Link href="/" className="btn-stamp mt-10">
        ← Back to safety
      </Link>
    </section>
  );
}
