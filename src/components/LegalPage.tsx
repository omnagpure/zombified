// Shared frame for the Privacy Policy and Terms pages: a heading, the
// "last updated" date, and the text in the comfortable story-reading style.
import Link from "next/link";
import { LEGAL_UPDATED } from "@/lib/site";

export default function LegalPage({
  eyebrow,
  title,
  summary,
  children,
}: {
  eyebrow: string;
  title: string;
  summary: React.ReactNode; // short plain-language version, shown first
  children: React.ReactNode;
}) {
  return (
    <article className="mx-auto max-w-2xl">
      <Link href="/" className="font-type text-xs uppercase tracking-[0.25em] text-muted hover:text-toxic">
        ← Back to the journal
      </Link>

      <header className="mt-6 animate-rise">
        <p className="font-type text-xs uppercase tracking-[0.3em] text-toxic">● {eyebrow}</p>
        <h1 className="mt-3 font-type text-3xl leading-tight text-paper sm:text-4xl">{title}</h1>
        <p className="mt-2 font-type text-xs uppercase tracking-[0.2em] text-muted">Last updated: {LEGAL_UPDATED}</p>
      </header>

      {/* The short version, on a taped note */}
      <aside className="paper relative mt-8 -rotate-[0.5deg] rounded-sm px-5 pb-5 pt-6 text-ink">
        <span aria-hidden="true" className="tape -top-3 left-8 -rotate-3" />
        <p className="font-type text-xs uppercase tracking-[0.25em] text-ink-muted">The short version</p>
        <div className="mt-2 font-serif leading-relaxed">{summary}</div>
      </aside>

      {/* story-body gives headings, lists and links their reading styles */}
      <div className="story-body legal mt-10">{children}</div>
    </article>
  );
}
