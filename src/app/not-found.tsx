// Shown for unknown pages and for stories that don't exist (or are private).
import Link from "next/link";

export default function NotFound() {
  return (
    <section className="py-20 text-center">
      <p className="font-serif text-6xl font-bold text-blood">404</p>
      <h1 className="mt-4 font-serif text-2xl font-bold">Nothing here but bones.</h1>
      <p className="mt-2 text-muted">This page doesn&apos;t exist, or it was eaten.</p>
      <Link href="/" className="mt-6 inline-block text-toxic hover:underline">
        ← Back to safety
      </Link>
    </section>
  );
}
