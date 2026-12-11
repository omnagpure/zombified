// A story preview, drawn as a scrap of paper on the desk.
// Cards alternate between three kinds of paper so a list never looks like
// a stack of identical boxes:
//   0. index card      (ruled lines, red margin, typewriter title)
//   1. notebook page   (spiral holes, torn bottom, handwritten title)
//   2. case file       (manila folder with a tab and typed fields)
// Each card also gets its own small tilt, worked out from the story id so
// it stays the same every time the page loads.
import Link from "next/link";
import HeartIcon from "@/components/HeartIcon";
import { hashString } from "@/lib/site";
import { formatDate, plainExcerpt, readingMinutes, safeCoverUrl, type Story } from "@/lib/stories";

type Props = {
  story: Story;
  index?: number; // position in the list: picks the paper type and entrance delay
  rank?: number; // 1, 2, 3... shows a red circled number for the top stories
  showStatus?: boolean; // show a Draft/Published stamp (author's own list)
};

export default function StoryCard({ story, index = 0, rank, showStatus = false }: Props) {
  const variant = index % 3;
  const hash = hashString(story.id);
  const tilt = ((hash % 33) / 10 - 1.6).toFixed(2); // between -1.6° and +1.6°
  const caseNo = String(hash % 10000).padStart(4, "0");
  const cover = safeCoverUrl(story.cover_url);
  const excerpt = plainExcerpt(story.body, 200);
  const author = story.author?.display_name ?? "Unknown survivor";
  const date = story.published_at ? formatDate(story.published_at) : `edited ${formatDate(story.updated_at)}`;

  const paperClass =
    variant === 0
      ? "paper paper-index pl-14 pr-5 pt-2 pb-5"
      : variant === 1
        ? "paper paper-notebook torn-bottom pl-10 pr-5 pt-5 pb-7"
        : "paper paper-manila mt-6 px-5 pt-5 pb-5";

  return (
    // Outer wrapper: the slide-in animation (staggered by position).
    <div className="animate-rise" style={{ animationDelay: `${Math.min(index, 8) * 70}ms` }}>
      <article
        className={`scrap relative rounded-[3px] ${paperClass}`}
        style={{ "--tilt": `${tilt}deg` } as React.CSSProperties}
      >
        {/* Tape holding the card down (position varies by card) */}
        <span
          aria-hidden="true"
          className="tape"
          style={{
            top: "-0.7rem",
            left: variant === 1 ? "auto" : `${20 + (hash % 40)}%`,
            right: variant === 1 ? "12%" : "auto",
            transform: `rotate(${(hash % 9) - 4}deg)`,
          }}
        />

        {/* Manila folder tab with a case number */}
        {variant === 2 && (
          <span className="paper-manila absolute -top-6 left-4 rounded-t-md px-3 pt-1 pb-2 font-type text-xs tracking-widest text-ink-muted">
            CASE #{caseNo}
          </span>
        )}

        {/* Top stories get a red marker circle */}
        {rank !== undefined && rank <= 3 && (
          <span
            aria-label={`Number ${rank}`}
            className="absolute -right-2 -top-4 z-10 flex h-12 w-12 rotate-12 items-center justify-center rounded-full border-[3px] border-blood font-hand text-2xl font-bold text-blood"
          >
            #{rank}
          </span>
        )}

        <Link
          href={`/stories/${story.id}`}
          className="block outline-none after:absolute after:inset-0 after:content-['']"
          // The ::after layer makes the whole card clickable.
        >
          {cover && (
            // Cover as a taped polaroid, floating to the right of the text.
            <span
              className="polaroid relative float-right mb-2 ml-3 mt-3 block w-24 sm:w-32"
              style={{ transform: `rotate(${(hash % 7) - 1}deg)` }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={cover} alt="" loading="lazy" className="aspect-square w-full object-cover grayscale-[35%] sepia-[20%]" />
            </span>
          )}

          {variant === 0 && (
            <>
              {/* Title sits on the top line, above the red line */}
              <h2 className="pr-6 font-type text-lg leading-[2.15rem] sm:text-xl">
                <span className="line-clamp-1">{story.title}</span>
              </h2>
              <p className="mt-3 font-serif text-[0.95rem] leading-[1.6rem] text-ink/85">
                <span className="line-clamp-3">{excerpt}</span>
              </p>
            </>
          )}

          {variant === 1 && (
            <>
              <h2 className="pr-6 font-hand text-3xl font-bold leading-tight text-ink">{story.title}</h2>
              <p className="mt-2 font-serif text-[0.95rem] leading-relaxed text-ink/85">
                <span className="line-clamp-3">{excerpt}</span>
              </p>
            </>
          )}

          {variant === 2 && (
            <dl className="space-y-1.5 font-type text-sm">
              <div className="flex gap-2">
                <dt className="shrink-0 text-ink-muted">SUBJECT:</dt>
                <dd className="text-base leading-snug text-ink">{story.title}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="shrink-0 text-ink-muted">REPORT:</dt>
                <dd className="font-serif text-[0.95rem] leading-relaxed text-ink/85">
                  <span className="line-clamp-3">{excerpt}</span>
                </dd>
              </div>
            </dl>
          )}
        </Link>

        {/* Footer: author, date, reading time, likes */}
        <div className="clear-both mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-dashed border-ink/25 pt-3 font-type text-xs text-ink-muted">
          <span className="text-ink">{variant === 2 ? `FILED BY: ${author}` : author}</span>
          <span aria-hidden="true">·</span>
          <span>{date}</span>
          <span aria-hidden="true">·</span>
          <span>{readingMinutes(story.body)} min read</span>
          {story.status === "published" && story.comments_count > 0 && (
            <span className="ml-auto inline-flex items-center gap-1">
              {/* speech bubble */}
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinejoin="round">
                <path d="M4 5h16v11H9l-5 4V5z" />
              </svg>
              {story.comments_count.toLocaleString("en")}
              <span className="sr-only">comments</span>
            </span>
          )}
          {story.status === "published" && (
            <span className={`${story.comments_count > 0 ? "" : "ml-auto "}inline-flex items-center gap-1 text-blood`}>
              <HeartIcon filled className="h-4 w-4" />
              {story.likes_count.toLocaleString("en")}
              <span className="sr-only">likes</span>
            </span>
          )}
        </div>

        {/* Tags. "relative z-10" lifts them above the invisible layer that
            makes the whole card clickable, so they can be clicked on their own. */}
        {story.tags.length > 0 && (
          <ul className="relative z-10 mt-2 flex flex-wrap gap-x-3 gap-y-1 font-type text-xs">
            {story.tags.slice(0, 3).map((tag) => (
              <li key={tag}>
                <Link href={`/tags/${tag}`} className="text-ink-muted hover:text-blood hover:underline">
                  #{tag}
                </Link>
              </li>
            ))}
          </ul>
        )}

        {showStatus && (
          <span
            className={`stamp absolute bottom-10 right-4 -rotate-12 text-sm ${
              story.status === "published" && !story.hidden ? "text-emerald-800" : "text-blood"
            }`}
          >
            {story.hidden ? "Hidden" : story.status === "published" ? "Published" : "Draft"}
          </span>
        )}
      </article>
    </div>
  );
}
