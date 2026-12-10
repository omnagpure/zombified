// A small preview of a story, used in lists ("My stories", and the feeds in
// Phase 4).
import Link from "next/link";
import HeartIcon from "@/components/HeartIcon";
import { formatDate, readingMinutes, safeCoverUrl, type Story } from "@/lib/stories";

export default function StoryCard({
  story,
  showStatus = false,
}: {
  story: Story;
  showStatus?: boolean; // show "Draft" / "Published" (for the author's own list)
}) {
  const cover = safeCoverUrl(story.cover_url);
  // First ~160 characters of the text, with Markdown symbols removed.
  const excerpt = story.body
    .replace(/[#*_>`~\[\]()-]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 160);

  return (
    <article className="overflow-hidden rounded-lg border border-edge bg-surface transition-colors hover:border-blood/60">
      <Link href={`/stories/${story.id}`} className="flex flex-col sm:flex-row">
        {cover && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={cover}
            alt=""
            loading="lazy"
            className="aspect-[2/1] w-full object-cover sm:aspect-auto sm:w-48"
          />
        )}
        <div className="flex-1 p-4">
          <div className="flex items-start justify-between gap-3">
            <h2 className="font-serif text-xl font-bold leading-snug">{story.title}</h2>
            {showStatus && (
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${
                  story.status === "published"
                    ? "bg-toxic/15 text-toxic"
                    : "bg-edge text-muted"
                }`}
              >
                {story.status === "published" ? "Published" : "Draft"}
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-muted">
            {story.author?.display_name ?? "Unknown"} ·{" "}
            {story.published_at
              ? formatDate(story.published_at)
              : `Edited ${formatDate(story.updated_at)}`}{" "}
            · {readingMinutes(story.body)} min read
            {story.status === "published" && (
              <>
                {" · "}
                <span className="inline-flex items-center gap-1 align-middle">
                  <HeartIcon filled className="h-3.5 w-3.5 text-blood-bright" />
                  {story.likes_count.toLocaleString("en")}
                  <span className="sr-only">likes</span>
                </span>
              </>
            )}
          </p>
          {excerpt && (
            <p className="mt-2 line-clamp-2 text-sm text-foreground/80">{excerpt}…</p>
          )}
        </div>
      </Link>
    </article>
  );
}
