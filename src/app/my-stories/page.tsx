// "My stories": the signed-in user's drafts and published stories.
import type { Metadata } from "next";
import Link from "next/link";
import StoryCard from "@/components/StoryCard";
import { requireUser } from "@/lib/auth";
import { getStoriesByAuthor } from "@/lib/queries";

export const metadata: Metadata = {
  title: "My stories",
  robots: { index: false },
};

export default async function MyStoriesPage() {
  const user = await requireUser("/my-stories");
  const stories = await getStoriesByAuthor(user.id);

  return (
    <section className="mx-auto max-w-3xl">
      <header className="mb-10 flex flex-wrap items-end justify-between gap-4 animate-rise">
        <div>
          <p className="font-type text-xs uppercase tracking-[0.3em] text-toxic">● Your journal</p>
          <h1 className="mt-2 font-type text-3xl text-paper sm:text-4xl">My stories</h1>
          <Link href={`/authors/${user.id}`} className="font-hand text-xl text-muted hover:text-toxic">
            see my public survivor file →
          </Link>
        </div>
        <Link href="/write" className="btn-stamp">
          + New entry
        </Link>
      </header>

      {stories.length === 0 ? (
        <div className="paper mx-auto max-w-md rotate-1 px-6 py-10 text-center">
          <p className="font-type text-lg text-ink">Your journal is empty.</p>
          <p className="mt-2 font-hand text-2xl text-ink-muted">every survivor has a story. what&apos;s yours?</p>
          <Link href="/write" className="btn-stamp mt-6">
            Write your first story
          </Link>
        </div>
      ) : (
        <div className="space-y-10">
          {stories.map((story, i) => (
            <StoryCard key={story.id} story={story} index={i} showStatus />
          ))}
        </div>
      )}
    </section>
  );
}
