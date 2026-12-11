// The story reading page: /stories/<id>
// Anyone can read published stories. Drafts are only visible to their author
// (the database's RLS rules hide them from everyone else).
//
// Design: the text stays light-on-dark for comfortable reading (especially on
// phones at night), framed by journal details: a typed entry header, the
// cover as a taped polaroid, stamps, and a big red first letter.
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { reportStory } from "@/app/stories/report-actions";
import Avatar from "@/components/Avatar";
import Comments from "@/components/Comments";
import DeleteStoryButton from "@/components/DeleteStoryButton";
import FollowButton from "@/components/FollowButton";
import LikeButton from "@/components/LikeButton";
import ReportButton from "@/components/ReportButton";
import StoryBody from "@/components/StoryBody";
import { getCurrentUser } from "@/lib/auth";
import { getStory, hasLiked, isAdmin, isFollowing } from "@/lib/queries";
import { OG_IMAGE, hashString } from "@/lib/site";
import { formatDate, plainExcerpt, readingMinutes, safeCoverUrl } from "@/lib/stories";

export async function generateMetadata({
  params,
}: PageProps<"/stories/[id]">): Promise<Metadata> {
  const { id } = await params;
  const story = await getStory(id);
  if (!story) return { title: "Story not found" };

  const description = plainExcerpt(story.body, 155);
  const author = story.author?.display_name;
  // Share image: the story's cover photo if it has one, otherwise the
  // site-wide Zombified image (public/og-image.png).
  const cover = safeCoverUrl(story.cover_url);
  const images = cover ? [{ url: cover, alt: story.title }] : [OG_IMAGE];
  return {
    title: story.title,
    description,
    authors: author ? [{ name: author, url: `/authors/${story.author_id}` }] : undefined,
    alternates: { canonical: `/stories/${story.id}` },
    // Keep drafts out of search engines.
    robots:
      story.status === "draft" || story.hidden ? { index: false, follow: false } : undefined,
    // Share previews (title, description and image).
    openGraph: {
      type: "article",
      title: story.title,
      description,
      url: `/stories/${story.id}`,
      publishedTime: story.published_at ?? undefined,
      authors: author ? [author] : undefined,
      tags: story.tags,
      images,
    },
    twitter: { card: "summary_large_image", title: story.title, description, images },
  };
}

export default async function StoryPage({ params }: PageProps<"/stories/[id]">) {
  const { id } = await params;
  const [story, user] = await Promise.all([getStory(id), getCurrentUser()]);
  if (!story) notFound();

  const isAuthor = user?.id === story.author_id;
  // Hidden stories behave like drafts: no likes, no reports.
  const isPublished = story.status === "published" && !story.hidden;
  const [liked, viewerIsAdmin, followingAuthor] = await Promise.all([
    user && isPublished ? hasLiked(story.id, user.id) : false,
    user ? isAdmin() : false,
    user && !isAuthor ? isFollowing(user.id, story.author_id) : false,
  ]);
  const cover = safeCoverUrl(story.cover_url);
  const authorName = story.author?.display_name ?? "Unknown survivor";
  const entryNo = String(hashString(story.id) % 10000).padStart(4, "0");

  return (
    // max-w-2xl keeps lines short enough to read comfortably (~65 characters).
    <article className="mx-auto max-w-2xl">
      {/* Back link */}
      <Link href="/" className="font-type text-xs uppercase tracking-[0.25em] text-muted hover:text-toxic">
        ← Back to the journal
      </Link>

      {/* Only the author (and admins) can see a hidden story. */}
      {story.hidden && (
        <p
          role="status"
          className="mt-6 rounded-sm border-l-4 border-blood bg-blood/15 px-4 py-3 font-type text-sm text-blood-bright"
        >
          {isAuthor
            ? "This story was hidden after several readers reported it. Only you can see it while it is reviewed."
            : "Hidden from readers. You can see it because you're an admin (review it on the admin page)."}
        </p>
      )}

      {story.status === "draft" && (
        <p className="stamp mt-6 -rotate-2 text-base text-blood-bright">Draft · Eyes only</p>
      )}

      <header className="relative mt-6 animate-rise">
        {/* Typed entry line */}
        <p className="font-type text-xs uppercase tracking-[0.3em] text-toxic">
          Entry #{entryNo}
          {story.published_at && <> · {formatDate(story.published_at)}</>}
        </p>

        <h1 className="mt-3 font-type text-3xl leading-tight text-paper sm:text-[2.75rem]">
          {story.title}
        </h1>

        {/* Author + reading time */}
        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
          <Link
            href={`/authors/${story.author_id}`}
            className="group flex items-center gap-3"
          >
            <Avatar name={authorName} url={story.author?.avatar_url ?? null} size={40} />
            <span>
              <span className="block font-hand text-sm leading-none text-muted">written by</span>
              <span className="font-type text-foreground group-hover:text-toxic group-hover:underline">
                {authorName}
              </span>
            </span>
          </Link>
          {!isAuthor && (
            <FollowButton
              authorId={story.author_id}
              initialFollowing={followingAuthor}
              signedIn={user !== null}
              size="small"
            />
          )}
          <span className="font-hand text-xl text-muted">
            ~ {readingMinutes(story.body)} min read
          </span>
        </div>

        {story.tags.length > 0 && (
          <ul className="mt-5 flex flex-wrap gap-2">
            {story.tags.map((tag, i) => (
              // Tags look like little paper labels; each opens its tag page.
              <li key={tag} style={{ transform: `rotate(${(i % 3) - 1}deg)` }}>
                <Link
                  href={`/tags/${tag}`}
                  className="paper block rounded-sm px-2.5 py-0.5 font-type text-xs text-ink transition-transform hover:-translate-y-0.5"
                >
                  #{tag}
                </Link>
              </li>
            ))}
          </ul>
        )}

        {isAuthor && (
          <div className="mt-6 flex gap-2">
            <Link href={`/stories/${story.id}/edit`} className="btn-ghost">
              ✎ Edit
            </Link>
            <DeleteStoryButton storyId={story.id} />
          </div>
        )}
      </header>

      {cover && (
        // Cover as a big taped polaroid
        <figure className="polaroid relative mx-auto mt-10 max-w-xl -rotate-1 animate-rise" style={{ animationDelay: "120ms" }}>
          <span aria-hidden="true" className="tape -top-3 left-6 -rotate-6" />
          <span aria-hidden="true" className="tape -top-3 right-6 rotate-6" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={cover} alt="" className="aspect-[2/1] w-full object-cover" />
        </figure>
      )}

      <div className="mt-10 animate-rise" style={{ animationDelay: "200ms" }}>
        <StoryBody markdown={story.body} dropCap />
      </div>

      {/* End of the story */}
      <div className="mt-14 flex items-center gap-4" aria-hidden="true">
        <span className="h-px flex-1 bg-gradient-to-r from-transparent to-edge" />
        <span className="font-type text-xs uppercase tracking-[0.35em] text-muted">End of entry</span>
        <span className="h-px flex-1 bg-gradient-to-l from-transparent to-edge" />
      </div>

      {/* Likes (only published stories can be liked) */}
      {isPublished && (
        <footer className="mt-8 flex flex-col items-center gap-3 text-center">
          <p className="font-hand text-2xl text-muted">did this one get under your skin?</p>
          <LikeButton
            storyId={story.id}
            initialLiked={liked}
            initialCount={story.likes_count}
            signedIn={user !== null}
          />
          {/* A quiet nudge to support the site (no pop-ups, just one line) */}
          <p className="mt-2 font-type text-xs text-muted">
            Enjoyed it?{" "}
            <Link href="/support" className="underline decoration-dotted underline-offset-4 hover:text-toxic">
              Support Zombified
            </Link>{" "}
            to keep it free.
          </p>
        </footer>
      )}

      {/* Comments (only on published, visible stories) */}
      {isPublished && (
        <Comments
          storyId={story.id}
          storyAuthorId={story.author_id}
          viewerId={user?.id ?? null}
          viewerIsAdmin={viewerIsAdmin}
        />
      )}

      {/* Report (not on your own stories) */}
      {isPublished && !isAuthor && (
        <div className="mt-12 border-t border-dashed border-edge pt-6">
          <ReportButton signedIn={user !== null} action={reportStory.bind(null, story.id)} />
        </div>
      )}
    </article>
  );
}
