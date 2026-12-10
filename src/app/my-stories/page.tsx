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
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold">My stories</h1>
          <Link href={`/authors/${user.id}`} className="text-sm text-muted hover:text-toxic hover:underline">
            View my public page →
          </Link>
        </div>
        <Link
          href="/write"
          className="rounded-md bg-blood px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blood-bright"
        >
          New story
        </Link>
      </div>

      {stories.length === 0 ? (
        <div className="rounded-lg border border-dashed border-edge py-16 text-center">
          <p className="text-muted">You haven&apos;t written anything yet.</p>
          <Link href="/write" className="mt-3 inline-block text-toxic hover:underline">
            Write your first story →
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {stories.map((story) => (
            <StoryCard key={story.id} story={story} showStatus />
          ))}
        </div>
      )}
    </section>
  );
}
