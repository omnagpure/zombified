// Home page: the story feeds.
//   /              -> Popular (default)
//   /?feed=new     -> New
//   /?feed=top     -> Top all-time
//   /?feed=following -> authors you follow (signed in)
//   &page=2        -> next page
import Link from "next/link";
import { redirect } from "next/navigation";
import Pagination, { parsePage } from "@/components/Pagination";
import Sidebar from "@/components/Sidebar";
import StoryCard from "@/components/StoryCard";
import { getCurrentUser } from "@/lib/auth";
import { FEEDS, PAGE_SIZE, getFeed, type Feed } from "@/lib/queries";
import { daysSinceOutbreak } from "@/lib/site";

// Each feed is a paper index tab: a label plus a scribbled note.
const TABS: Record<Feed, { label: string; note: string }> = {
  popular: { label: "Popular", note: "spreading fast" },
  new: { label: "New", note: "fresh bites" },
  top: { label: "Top", note: "never forgotten" },
  following: { label: "Following", note: "your people" },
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
  const page = parsePage(params.page);

  // The Following feed needs to know who you are.
  if (feed === "following" && !(await getCurrentUser())) {
    redirect(`/login?next=${encodeURIComponent("/?feed=following")}`);
  }

  const { stories, hasMore } = await getFeed(feed, page);
  // Rank numbers only make sense for ranked feeds.
  const ranked = feed === "popular" || feed === "top";

  return (
    <div>
      {/* Shown once, right after someone deletes their account */}
      {params.farewell === "1" && (
        <p role="status" className="mb-8 rounded-sm border border-dashed border-edge px-4 py-3 text-center font-hand text-2xl text-muted">
          Your account and stories are gone. Stay safe out there, survivor.
        </p>
      )}

      {page === 1 && <Hero />}

      {/* Two columns on wide screens (stories | sidebar), one on phones.
          minmax(0,1fr) stops long words from stretching the story column. */}
      <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start">
        <div>
          {/* Feed tabs, like the divider tabs sticking out of a binder */}
          <nav aria-label="Story feeds" className="relative z-10 flex items-end gap-1.5 px-2 sm:gap-2">
            {FEEDS.map((f, i) => {
              const active = f === feed;
              return (
                <Link
                  key={f}
                  href={feedHref(f)}
                  aria-current={active ? "page" : undefined}
                  className={`group relative rounded-t-md px-3 pt-2 pb-2.5 transition-all duration-300 sm:px-5 ${
                    active
                      ? "paper -mb-px pb-3.5 text-ink"
                      : "bg-paper-dark/25 text-muted hover:-translate-y-1 hover:bg-paper-dark/40 hover:text-foreground"
                  }`}
                  style={{ transform: active ? `rotate(${i - 1}deg)` : undefined }}
                >
                  <span className="block font-type text-sm uppercase tracking-widest sm:text-base">
                    {TABS[f].label}
                  </span>
                  {/* The note is hidden on small phones so four tabs fit */}
                  <span
                    className={`hidden font-hand text-base leading-none sm:block ${active ? "text-blood" : "text-muted/80"}`}
                  >
                    {TABS[f].note}
                  </span>
                </Link>
              );
            })}
          </nav>

          {/* The "desk" area the cards lie on */}
          <section className="rounded-md border border-edge bg-surface/60 px-3 pb-8 pt-10 shadow-[inset_0_2px_30px_rgb(0_0_0/0.6)] sm:px-8">
            {stories.length === 0 ? (
              feed === "following" && page === 1 ? (
            <EmptyFollowing />
          ) : (
            <EmptyFeed firstPage={page === 1} backHref={feedHref(feed)} />
          )
            ) : (
              <div className="space-y-10">
                {stories.map((story, i) => (
                  <StoryCard
                    key={story.id}
                    story={story}
                    index={i}
                    rank={ranked ? (page - 1) * PAGE_SIZE + i + 1 : undefined}
                  />
                ))}
              </div>
            )}

            <Pagination page={page} hasMore={hasMore} hrefFor={(p) => feedHref(feed, p)} />
          </section>
        </div>

        <Sidebar />
      </div>
    </div>
  );
}

// Big headline, the outbreak day counter and the call to action.
function Hero() {
  const day = daysSinceOutbreak();
  return (
    <section className="relative mb-12 grid items-center gap-8 pt-4 sm:grid-cols-[1fr_auto] sm:pt-8">
      <div className="animate-rise">
        <p className="font-type text-xs uppercase tracking-[0.35em] text-toxic">
          ● Broadcasting · Survivors reporting in
        </p>
        <h1 className="mt-4 font-type text-[2.6rem] leading-[1.05] text-paper sm:text-6xl">
          The dead are{" "}
          <span className="relative inline-block text-blood-bright">
            rising
            {/* hand-drawn underline */}
            <svg
              aria-hidden="true"
              viewBox="0 0 200 20"
              preserveAspectRatio="none"
              className="absolute -bottom-2 left-0 h-3 w-full text-blood"
            >
              <path d="M2 14 C 40 4, 80 18, 120 9 S 185 6, 198 12" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
            </svg>
          </span>
          .
        </h1>
        <p className="mt-6 max-w-md font-serif text-lg leading-relaxed text-foreground/80">
          The power&apos;s out. The radio&apos;s dead. All that&apos;s left are the notebooks
          survivors leave behind. Read their stories, or write down your own before
          nightfall.
        </p>
        <div className="mt-7 flex flex-wrap items-center gap-4">
          <Link href="/write" className="btn-stamp">
            Write your story
          </Link>
          <span className="-rotate-3 font-hand text-2xl text-muted">← all you need is a pencil</span>
        </div>
      </div>

      {/* Day counter: a scrap of paper taped to the desk */}
      <div
        className="paper relative mx-auto w-52 -rotate-3 px-5 pb-5 pt-6 text-center animate-rise sm:mx-0"
        style={{ animationDelay: "150ms" }}
      >
        <span aria-hidden="true" className="tape -top-3 left-1/2 -translate-x-1/2 rotate-2" />
        <p className="font-type text-xs uppercase tracking-[0.25em] text-ink-muted">Day</p>
        <p className="font-type text-5xl text-blood">{day.toLocaleString("en")}</p>
        <p className="mt-1 font-type text-[0.65rem] uppercase tracking-[0.2em] text-ink-muted">
          since the outbreak
        </p>
        {/* Tally marks drawn with lines */}
        <div aria-hidden="true" className="mt-3 flex justify-center gap-3">
          {[0, 1, 2].map((g) => (
            <span key={g} className="relative flex gap-[3px]">
              {[0, 1, 2, 3].map((l) => (
                <span key={l} className="h-6 w-[2px] rounded bg-ink/70" />
              ))}
              <span className="absolute left-[-3px] top-1/2 h-[2px] w-[calc(100%+6px)] -rotate-[25deg] rounded bg-blood/80" />
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

// Following feed with nothing in it: you follow nobody yet, or they
// haven't published anything.
function EmptyFollowing() {
  return (
    <div className="paper mx-auto max-w-md -rotate-1 px-6 py-10 text-center">
      <p className="font-type text-lg text-ink">Nothing from your people yet.</p>
      <p className="mt-2 font-hand text-2xl text-ink-muted">
        follow authors you like, and their new stories land here.
      </p>
      <Link href="/" className="btn-stamp mt-6">
        Find authors in Popular
      </Link>
    </div>
  );
}

function EmptyFeed({ firstPage, backHref }: { firstPage: boolean; backHref: string }) {
  return (
    <div className="paper mx-auto max-w-md -rotate-1 px-6 py-10 text-center">
      <p className="font-type text-lg text-ink">
        {firstPage ? "No entries yet." : "No more pages here."}
      </p>
      <p className="mt-2 font-hand text-2xl text-ink-muted">
        {firstPage ? "the streets are quiet… too quiet." : "the rest were lost."}
      </p>
      <Link href={firstPage ? "/write" : backHref} className="btn-stamp mt-6">
        {firstPage ? "Write the first one" : "Back to page 1"}
      </Link>
    </div>
  );
}
