// Home page: the story feeds.
//   /              -> Popular (default)
//   /?feed=new     -> New
//   /?feed=top     -> Top all-time
//   &page=2        -> next page
import Link from "next/link";
import StoryCard from "@/components/StoryCard";
import { FEEDS, getFeed, type Feed } from "@/lib/queries";

const TAB_LABELS: Record<Feed, string> = {
  popular: "Popular",
  new: "New",
  top: "Top",
};

// Builds a link to a feed + page, leaving out the defaults for tidy URLs.
function feedHref(feed: Feed, page = 1) {
  const params = new URLSearchParams();
  if (feed !== "popular") params.set("feed", feed);
  if (page > 1) params.set("page", String(page));
  const qs = params.toString();
  return qs ? `/?${qs}` : "/";
}

export default async function HomePage({ searchParams }: PageProps<"/">) {
  const params = await searchParams;

  // Read ?feed= and ?page= safely: anything unexpected falls back to defaults.
  const feed: Feed = FEEDS.includes(params.feed as Feed) ? (params.feed as Feed) : "popular";
  const pageNum = Number(params.page);
  const page = Number.isInteger(pageNum) && pageNum >= 1 && pageNum <= 1000 ? pageNum : 1;

  const { stories, hasMore } = await getFeed(feed, page);

  return (
    <div className="mx-auto max-w-3xl">
      {/* Intro, only on the first page */}
      {page === 1 && (
        <section className="py-8 text-center sm:py-12">
          <h1 className="font-serif text-4xl font-bold sm:text-5xl">
            The dead are <span className="text-blood">rising</span>.
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-lg text-muted">
            Write your zombie story. Read the most popular tales from survivors
            around the world.
          </p>
        </section>
      )}

      {/* Feed tabs */}
      <nav aria-label="Story feeds" className="mb-6 flex gap-1 border-b border-edge">
        {FEEDS.map((f) => (
          <Link
            key={f}
            href={feedHref(f)}
            aria-current={f === feed ? "page" : undefined}
            className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium transition-colors ${
              f === feed
                ? "border-blood text-foreground"
                : "border-transparent text-muted hover:text-foreground"
            }`}
          >
            {TAB_LABELS[f]}
          </Link>
        ))}
      </nav>

      {stories.length === 0 ? (
        <div className="rounded-lg border border-dashed border-edge py-16 text-center">
          <p className="text-muted">
            {page === 1 ? "No stories yet. The streets are quiet… too quiet." : "No more stories here."}
          </p>
          <Link href={page === 1 ? "/write" : feedHref(feed)} className="mt-3 inline-block text-toxic hover:underline">
            {page === 1 ? "Be the first to write one →" : "← Back to the first page"}
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {stories.map((story) => (
            <StoryCard key={story.id} story={story} />
          ))}
        </div>
      )}

      {/* Pagination */}
      {(page > 1 || hasMore) && (
        <nav aria-label="Pages" className="mt-8 flex items-center justify-between text-sm">
          {page > 1 ? (
            <Link href={feedHref(feed, page - 1)} className="rounded-md border border-edge px-4 py-2 hover:border-toxic">
              ← Previous
            </Link>
          ) : (
            <span />
          )}
          <span className="text-muted">Page {page}</span>
          {hasMore ? (
            <Link href={feedHref(feed, page + 1)} className="rounded-md border border-edge px-4 py-2 hover:border-toxic">
              Next →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </div>
  );
}
