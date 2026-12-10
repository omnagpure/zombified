"use client";
// Shown when something goes wrong while loading a page (for example the
// database is unreachable). Error pages must be Client Components.
export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <section className="py-20 text-center">
      <p className="font-serif text-5xl font-bold text-blood">Ugh…</p>
      <h1 className="mt-4 font-serif text-2xl font-bold">Something bit us.</h1>
      <p className="mt-2 text-muted">We couldn&apos;t load this page. Please try again.</p>
      <button
        type="button"
        onClick={() => retry()} // loads the page again
        className="mt-6 rounded-md bg-blood px-4 py-2 font-medium text-white hover:bg-blood-bright"
      >
        Try again
      </button>
    </section>
  );
}
