// Public author page: /authors/<id>
// Shows the author's profile, their stats, and their published stories.
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Avatar from "@/components/Avatar";
import HeartIcon from "@/components/HeartIcon";
import Pagination, { parsePage } from "@/components/Pagination";
import StoryCard from "@/components/StoryCard";
import { getCurrentUser } from "@/lib/auth";
import { getAuthorStats, getAuthorStories, getProfile } from "@/lib/queries";
import { formatDate } from "@/lib/stories";

export async function generateMetadata({
  params,
}: PageProps<"/authors/[id]">): Promise<Metadata> {
  const { id } = await params;
  const profile = await getProfile(id);
  if (!profile) return { title: "Author not found" };
  return {
    title: profile.display_name,
    description: `Zombie stories by ${profile.display_name} on Zombified.`,
  };
}

export default async function AuthorPage({ params, searchParams }: PageProps<"/authors/[id]">) {
  const { id } = await params;
  const page = parsePage((await searchParams).page);

  const profile = await getProfile(id);
  if (!profile) notFound();

  // These three don't depend on each other, so load them at the same time.
  const [stats, { stories, hasMore }, user] = await Promise.all([
    getAuthorStats(profile.id),
    getAuthorStories(profile.id, page),
    getCurrentUser(),
  ]);
  const isMe = user?.id === profile.id;

  return (
    <div className="mx-auto max-w-3xl">
      {/* Profile header */}
      <header className="mb-8 flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
        <Avatar name={profile.display_name} url={profile.avatar_url} size={88} />
        <div className="flex-1">
          <h1 className="font-serif text-3xl font-bold">{profile.display_name}</h1>
          <p className="mt-1 text-sm text-muted">Survivor since {formatDate(profile.created_at)}</p>

          <dl className="mt-3 flex justify-center gap-6 text-sm sm:justify-start">
            <div>
              <dt className="sr-only">Stories</dt>
              <dd>
                <span className="font-bold text-foreground">{stats.storyCount.toLocaleString("en")}</span>{" "}
                <span className="text-muted">{stats.storyCount === 1 ? "story" : "stories"}</span>
              </dd>
            </div>
            <div>
              <dt className="sr-only">Total likes</dt>
              <dd className="inline-flex items-center gap-1">
                <HeartIcon filled className="h-4 w-4 text-blood-bright" />
                <span className="font-bold text-foreground">{stats.totalLikes.toLocaleString("en")}</span>{" "}
                <span className="text-muted">{stats.totalLikes === 1 ? "like" : "likes"}</span>
              </dd>
            </div>
          </dl>
        </div>

        {isMe && (
          <Link
            href="/my-stories"
            className="rounded-md border border-edge px-3 py-1.5 text-sm text-muted transition-colors hover:border-toxic hover:text-foreground"
          >
            Manage my stories
          </Link>
        )}
      </header>

      <h2 className="mb-4 border-b border-edge pb-2 text-sm font-medium uppercase tracking-wider text-muted">
        Published stories
      </h2>

      {stories.length === 0 ? (
        <p className="rounded-lg border border-dashed border-edge py-12 text-center text-muted">
          {page === 1
            ? isMe
              ? "You haven't published anything yet."
              : `${profile.display_name} hasn't published any stories yet.`
            : "No more stories here."}
        </p>
      ) : (
        <div className="space-y-4">
          {stories.map((story) => (
            <StoryCard key={story.id} story={story} />
          ))}
        </div>
      )}

      <Pagination
        page={page}
        hasMore={hasMore}
        hrefFor={(p) => (p > 1 ? `/authors/${profile.id}?page=${p}` : `/authors/${profile.id}`)}
      />
    </div>
  );
}
