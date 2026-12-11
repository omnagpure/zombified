// Public author page: /authors/<id>
// Shows the author's profile, their stats, and their published stories.
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Avatar from "@/components/Avatar";
import FollowButton from "@/components/FollowButton";
import HeartIcon from "@/components/HeartIcon";
import Pagination, { parsePage } from "@/components/Pagination";
import StoryCard from "@/components/StoryCard";
import { getCurrentUser } from "@/lib/auth";
import { getAuthorStats, getAuthorStories, getFollowCounts, getProfile, isFollowing } from "@/lib/queries";
import { hashString } from "@/lib/site";
import { formatDate } from "@/lib/stories";

export async function generateMetadata({
  params,
}: PageProps<"/authors/[id]">): Promise<Metadata> {
  const { id } = await params;
  const profile = await getProfile(id);
  if (!profile) return { title: "Author not found" };
  return {
    title: profile.display_name,
    description: profile.bio
      ? `${profile.bio.slice(0, 150)} · Zombie stories by ${profile.display_name}.`
      : `Zombie stories by ${profile.display_name} on Zombified.`,
  };
}

export default async function AuthorPage({ params, searchParams }: PageProps<"/authors/[id]">) {
  const { id } = await params;
  const page = parsePage((await searchParams).page);

  const profile = await getProfile(id);
  if (!profile) notFound();

  // These don't depend on each other, so load them at the same time.
  const [stats, { stories, hasMore }, user, follows] = await Promise.all([
    getAuthorStats(profile.id),
    getAuthorStories(profile.id, page),
    getCurrentUser(),
    getFollowCounts(profile.id),
  ]);
  const isMe = user?.id === profile.id;
  const following = user && !isMe ? await isFollowing(user.id, profile.id) : false;

  return (
    <div className="mx-auto max-w-3xl">
      {/* Profile: a manila "survivor file" with the avatar as a taped photo */}
      <header className="paper paper-manila relative mb-14 mt-8 animate-rise rounded-sm px-5 pb-6 pt-8 sm:px-8">
        <span className="paper-manila absolute -top-6 left-5 rounded-t-md px-3 pt-1 pb-2 font-type text-xs tracking-widest text-ink-muted">
          SURVIVOR FILE #{String(hashString(profile.id) % 100000).padStart(5, "0")}
        </span>
        <span className="stamp absolute right-4 top-4 rotate-[10deg] text-base text-emerald-800 sm:right-8 sm:text-lg">
          Alive
        </span>

        <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
          {/* Photo */}
          <div className="polaroid relative mx-auto w-32 shrink-0 -rotate-3 sm:mx-0">
            <span aria-hidden="true" className="tape -top-3 left-1/2 w-16 -translate-x-1/2" />
            <Avatar name={profile.display_name} url={profile.avatar_url} size={112} square />
          </div>

          {/* Typed details */}
          <dl className="flex-1 space-y-2 font-type text-sm text-ink">
            <div className="flex gap-2">
              <dt className="w-24 shrink-0 text-ink-muted">NAME:</dt>
              <dd>
                <h1 className="text-2xl leading-tight sm:text-3xl">{profile.display_name}</h1>
              </dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-24 shrink-0 text-ink-muted">JOINED:</dt>
              <dd>{formatDate(profile.created_at)}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-24 shrink-0 text-ink-muted">ENTRIES:</dt>
              <dd>
                {stats.storyCount.toLocaleString("en")} {stats.storyCount === 1 ? "story" : "stories"}
              </dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-24 shrink-0 text-ink-muted">CIRCLE:</dt>
              <dd>
                {follows.followers.toLocaleString("en")} {follows.followers === 1 ? "follower" : "followers"} ·{" "}
                following {follows.following.toLocaleString("en")}
              </dd>
            </div>
            <div className="flex items-center gap-2">
              <dt className="w-24 shrink-0 text-ink-muted">HEARTS:</dt>
              <dd className="inline-flex items-center gap-1 text-blood">
                <HeartIcon filled className="h-4 w-4" />
                {stats.totalLikes.toLocaleString("en")} {stats.totalLikes === 1 ? "like" : "likes"}
              </dd>
            </div>
          </dl>
        </div>

        {!isMe && (
          <div className="mt-5 sm:pl-38">
            <FollowButton authorId={profile.id} initialFollowing={following} signedIn={user !== null} onPaper />
          </div>
        )}

        {/* Bio, as a handwritten note on the file. Plain text (React escapes
            it), with line breaks kept by whitespace-pre-line. */}
        {profile.bio && (
          <p className="mt-6 whitespace-pre-line border-t border-dashed border-ink/25 pt-4 font-hand text-2xl leading-snug text-ink">
            &ldquo;{profile.bio}&rdquo;
          </p>
        )}

        {isMe && (
          <div className="mt-6 flex flex-wrap justify-end gap-x-6 gap-y-1 border-t border-dashed border-ink/25 pt-4 text-right">
            <Link href="/settings" className="font-hand text-xl text-ink-muted hover:text-blood">
              edit pen name &amp; bio
            </Link>
            <Link href="/my-stories" className="font-hand text-xl text-ink-muted hover:text-blood">
              this is you → manage my stories
            </Link>
          </div>
        )}
      </header>

      <h2 className="mb-10 flex items-center gap-4 font-type text-xs uppercase tracking-[0.3em] text-muted">
        <span>Recovered entries</span>
        <span aria-hidden="true" className="h-px flex-1 bg-edge" />
      </h2>

      {stories.length === 0 ? (
        <p className="paper mx-auto max-w-md rotate-1 px-6 py-8 text-center font-hand text-2xl text-ink-muted">
          {page === 1
            ? isMe
              ? "You haven't published anything yet."
              : `${profile.display_name} hasn't published any stories yet.`
            : "No more stories here."}
        </p>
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
        hrefFor={(p) => (p > 1 ? `/authors/${profile.id}?page=${p}` : `/authors/${profile.id}`)}
      />
    </div>
  );
}
