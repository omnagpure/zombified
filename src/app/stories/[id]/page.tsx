// The story reading page: /stories/<id>
// Anyone can read published stories. Drafts are only visible to their author
// (the database's RLS rules hide them from everyone else).
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Avatar from "@/components/Avatar";
import DeleteStoryButton from "@/components/DeleteStoryButton";
import LikeButton from "@/components/LikeButton";
import ReportButton from "@/components/ReportButton";
import StoryBody from "@/components/StoryBody";
import { reportStory } from "@/app/stories/report-actions";
import { getCurrentUser } from "@/lib/auth";
import { getStory, hasLiked } from "@/lib/queries";
import { formatDate, readingMinutes, safeCoverUrl } from "@/lib/stories";

export async function generateMetadata({
  params,
}: PageProps<"/stories/[id]">): Promise<Metadata> {
  const { id } = await params;
  const story = await getStory(id);
  if (!story) return { title: "Story not found" };
  return {
    title: story.title,
    description: story.body.replace(/[#*_>`~]/g, "").slice(0, 155),
    // Keep drafts out of search engines.
    robots: story.status === "draft" ? { index: false } : undefined,
  };
}

export default async function StoryPage({ params }: PageProps<"/stories/[id]">) {
  const { id } = await params;
  const [story, user] = await Promise.all([getStory(id), getCurrentUser()]);
  if (!story) notFound();

  const isAuthor = user?.id === story.author_id;
  const isPublished = story.status === "published";
  const liked = user && isPublished ? await hasLiked(story.id, user.id) : false;
  const cover = safeCoverUrl(story.cover_url);
  const authorName = story.author?.display_name ?? "Unknown author";

  return (
    // max-w-2xl keeps lines short enough to read comfortably (~65 characters).
    <article className="mx-auto max-w-2xl">
      {story.status === "draft" && (
        <p className="mb-6 rounded-md border border-edge bg-surface px-4 py-2 text-sm text-muted">
          🔒 This is a draft. Only you can see it.
        </p>
      )}

      {cover && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={cover}
          alt=""
          className="mb-8 aspect-[2/1] w-full rounded-lg border border-edge object-cover"
        />
      )}

      <header className="mb-8">
        <h1 className="font-serif text-3xl font-bold leading-tight sm:text-4xl">
          {story.title}
        </h1>

        <div className="mt-4 flex items-center gap-3 text-sm text-muted">
          <Avatar name={authorName} url={story.author?.avatar_url ?? null} size={36} />
          <div>
            {/* Author name links to their public page */}
            <Link
              href={`/authors/${story.author_id}`}
              className="font-medium text-foreground hover:text-toxic hover:underline"
            >
              {authorName}
            </Link>
            <p>
              {story.published_at ? formatDate(story.published_at) : "Not published"} ·{" "}
              {readingMinutes(story.body)} min read
            </p>
          </div>
        </div>

        {story.tags.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-2">
            {story.tags.map((tag) => (
              <li
                key={tag}
                className="rounded-full border border-edge px-2.5 py-0.5 text-xs text-toxic"
              >
                #{tag}
              </li>
            ))}
          </ul>
        )}

        {isAuthor && (
          <div className="mt-6 flex gap-2">
            <Link
              href={`/stories/${story.id}/edit`}
              className="rounded-md border border-edge px-3 py-1.5 text-sm text-muted transition-colors hover:border-toxic hover:text-foreground"
            >
              Edit
            </Link>
            <DeleteStoryButton storyId={story.id} />
          </div>
        )}
      </header>

      <StoryBody markdown={story.body} />

      {/* Likes (only published stories can be liked) */}
      {isPublished && (
        <footer className="mt-12 flex items-center gap-4 border-t border-edge pt-6">
          <LikeButton
            storyId={story.id}
            initialLiked={liked}
            initialCount={story.likes_count}
            signedIn={user !== null}
          />
          <p className="text-sm text-muted">Enjoyed it? Let {authorName} know.</p>
        </footer>
      )}

      {/* Report (not on your own stories) */}
      {isPublished && !isAuthor && (
        <div className="mt-8">
          <ReportButton signedIn={user !== null} action={reportStory.bind(null, story.id)} />
        </div>
      )}
    </article>
  );
}
