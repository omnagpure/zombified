// Search: /search?q=zombie+dog&page=2
// The form is a plain GET form, so it works even before JavaScript loads.
import type { Metadata } from "next";
import Link from "next/link";
import Pagination, { parsePage } from "@/components/Pagination";
import SearchForm from "@/components/SearchForm";
import StoryCard from "@/components/StoryCard";
import { searchStories } from "@/lib/queries";
import { cleanSearch } from "@/lib/search";

export async function generateMetadata({ searchParams }: PageProps<"/search">): Promise<Metadata> {
  const q = cleanSearch((await searchParams).q);
  return {
    title: q ? `“${q}”: search` : "Search",
    // Search result pages shouldn't appear in Google themselves.
    robots: { index: false, follow: true },
  };
}

// Builds a link to a results page.
function searchHref(q: string, page = 1) {
  const params = new URLSearchParams({ q });
  if (page > 1) params.set("page", String(page));
  return `/search?${params}`;
}

export default async function SearchPage({ searchParams }: PageProps<"/search">) {
  const params = await searchParams;
  const q = cleanSearch(params.q);
  const page = parsePage(params.page);

  // Only ask the database when there's something to search for.
  const results = q ? await searchStories(q, page) : null;

  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-10 animate-rise">
        <p className="font-type text-xs uppercase tracking-[0.3em] text-toxic">● Searching the archives</p>
        <h1 className="mt-2 font-type text-3xl text-paper sm:text-4xl">Search</h1>
        <div className="mt-6">
          <SearchForm defaultValue={q} size="large" autoFocus={!q} />
        </div>
        <p className="mt-2 font-hand text-lg text-muted">
          tip: use &ldquo;quotes&rdquo; for an exact phrase, or -word to leave a word out.
        </p>
      </header>

      {results === null ? null : results.stories.length === 0 ? (
        <div className="paper mx-auto max-w-md rotate-1 px-6 py-8 text-center">
          <p className="font-type text-lg text-ink">
            {page === 1 ? "Nothing found." : "No more results."}
          </p>
          <p className="mt-2 font-hand text-2xl text-ink-muted">
            {page === 1 ? "no survivor has written about that… yet." : "that's everything we dug up."}
          </p>
          <Link href={page === 1 ? "/tags" : searchHref(q)} className="btn-stamp mt-6">
            {page === 1 ? "Browse tags instead" : "Back to page 1"}
          </Link>
        </div>
      ) : (
        <>
          <p className="mb-8 font-type text-xs uppercase tracking-[0.25em] text-muted">
            Results for &ldquo;{q}&rdquo;{page > 1 && ` · page ${page}`}
          </p>
          <div className="space-y-10">
            {results.stories.map((story, i) => (
              <StoryCard key={story.id} story={story} index={i} />
            ))}
          </div>
          <Pagination page={page} hasMore={results.hasMore} hrefFor={(p) => searchHref(q, p)} />
        </>
      )}
    </div>
  );
}
