// Tag page: /tags/<tag>, e.g. /tags/outbreak
// Lists every published story with that tag, newest first.
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Pagination, { parsePage } from "@/components/Pagination";
import Sidebar from "@/components/Sidebar";
import StoryCard from "@/components/StoryCard";
import { getTagStories } from "@/lib/queries";
import { isValidTag } from "@/lib/stories";

// Reads the tag from the address. Browsers send special characters encoded
// (%20 etc.), so decode first; anything that isn't a real tag shape -> 404.
async function readTag(params: Promise<{ tag: string }>): Promise<string | null> {
  const { tag: raw } = await params;
  let tag: string;
  try {
    tag = decodeURIComponent(raw).toLowerCase();
  } catch {
    return null; // broken encoding like "%E0%A4"
  }
  return isValidTag(tag) ? tag : null;
}

export async function generateMetadata({ params }: PageProps<"/tags/[tag]">): Promise<Metadata> {
  const tag = await readTag(params);
  if (!tag) return { title: "Tag not found" };
  return {
    title: `#${tag} stories`,
    description: `Zombie stories tagged #${tag} on Zombified.`,
    alternates: { canonical: `/tags/${tag}` },
  };
}

export default async function TagPage({ params, searchParams }: PageProps<"/tags/[tag]">) {
  const tag = await readTag(params);
  if (!tag) notFound();
  const page = parsePage((await searchParams).page);

  const { stories, hasMore } = await getTagStories(tag, page);

  return (
    // Stories on the left, sidebar on the right (below on phones).
    <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start">
      <div>
        <Link href="/" className="font-type text-xs uppercase tracking-[0.25em] text-muted hover:text-toxic">
          ← Back to the journal
        </Link>

        {/* Heading: the tag as a big paper label */}
        <header className="mb-12 mt-8 animate-rise">
          <p className="font-type text-xs uppercase tracking-[0.3em] text-toxic">Entries filed under</p>
          <h1 className="paper mt-3 inline-block -rotate-1 rounded-sm px-4 py-1 font-type text-3xl text-ink sm:text-4xl">
            #{tag}
          </h1>
        </header>

        {stories.length === 0 ? (
          <div className="paper mx-auto max-w-md rotate-1 px-6 py-8 text-center">
            <p className="font-hand text-2xl text-ink-muted">
              {page === 1 ? `Nobody has written about #${tag} yet.` : "No more stories here."}
            </p>
            <Link href={page === 1 ? "/write" : `/tags/${tag}`} className="btn-stamp mt-6">
              {page === 1 ? "Be the first" : "Back to page 1"}
            </Link>
          </div>
        ) : (
          <div className="space-y-10">
            {stories.map((story, i) => (
              <StoryCard key={story.id} story={story} index={i} />
            ))}
          </div>
        )}

        <Pagination
          page={page}
          hasMore={hasMore}
          hrefFor={(p) => (p > 1 ? `/tags/${tag}?page=${p}` : `/tags/${tag}`)}
        />
      </div>

      <Sidebar currentTag={tag} />
    </div>
  );
}
