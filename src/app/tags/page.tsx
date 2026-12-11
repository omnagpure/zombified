// All tags: /tags. Every tag in use, biggest first, each linking to its page.
import type { Metadata } from "next";
import Link from "next/link";
import { getPopularTags } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Tags",
  description: "Browse zombie stories by tag: outbreak, survival, horror and more.",
  alternates: { canonical: "/tags" },
};

export default async function TagsPage() {
  const tags = await getPopularTags(200);
  const most = tags[0]?.count ?? 1;

  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-12 animate-rise">
        <p className="font-type text-xs uppercase tracking-[0.3em] text-toxic">● The filing cabinet</p>
        <h1 className="mt-2 font-type text-3xl text-paper sm:text-4xl">Pick your nightmare</h1>
        <p className="mt-1 font-hand text-xl text-muted">every story, sorted into drawers.</p>
      </header>

      {tags.length === 0 ? (
        <div className="paper mx-auto max-w-md rotate-1 px-6 py-8 text-center">
          <p className="font-hand text-2xl text-ink-muted">no tags yet. the cabinet is empty.</p>
          <Link href="/write" className="btn-stamp mt-6">
            Write the first story
          </Link>
        </div>
      ) : (
        // Paper labels; more-used tags are a little bigger.
        <ul className="paper relative flex flex-wrap items-baseline gap-3 rounded-sm px-6 pb-8 pt-8 animate-rise">
          <span aria-hidden="true" className="tape -top-3 left-10 -rotate-3" />
          <span aria-hidden="true" className="tape -top-3 right-10 rotate-6" />
          {tags.map(({ tag, count }, i) => {
            const size = count / most > 0.66 ? "text-xl" : count / most > 0.33 ? "text-base" : "text-sm";
            return (
              <li key={tag} style={{ transform: `rotate(${(i % 5) - 2}deg)` }}>
                <Link
                  href={`/tags/${tag}`}
                  className={`inline-flex items-baseline gap-1.5 rounded-sm border border-ink/25 px-3 py-1 font-type text-ink transition-colors hover:border-blood hover:text-blood ${size}`}
                >
                  #{tag}
                  <span className="text-xs text-ink-muted">
                    {count} {count === 1 ? "story" : "stories"}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
