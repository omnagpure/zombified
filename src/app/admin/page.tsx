// Admin moderation page: /admin. Only for admins (see the admins table in
// the migrations). Everyone else gets a normal "not found" page, so the
// page doesn't even admit it exists.
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import DeleteCommentButton from "@/components/DeleteCommentButton";
import { getRecentComments, getReportQueue, isAdmin } from "@/lib/queries";
import { REPORT_REASONS, formatDate } from "@/lib/stories";
import ModerationButtons from "./ModerationButtons";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

// Reports are saved as "spam" or "spam: extra details". This turns them
// into the readable label plus the details.
function describeReason(raw: string): { label: string; details: string | null } {
  const [key, ...rest] = raw.split(":");
  const known = REPORT_REASONS.find((r) => r.value === key.trim());
  const details = rest.join(":").trim() || null;
  return known ? { label: known.label, details } : { label: raw, details: null };
}

export default async function AdminPage() {
  await requireUser("/admin");
  if (!(await isAdmin())) notFound();

  const [queue, comments] = await Promise.all([getReportQueue(), getRecentComments(30)]);
  const hiddenCount = queue.filter((q) => q.hidden).length;

  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-10 animate-rise">
        <p className="font-type text-xs uppercase tracking-[0.3em] text-blood-bright">● Restricted · Admins only</p>
        <h1 className="mt-2 font-type text-3xl text-paper sm:text-4xl">Moderation</h1>
        <p className="mt-2 font-type text-sm text-muted">
          {queue.length} {queue.length === 1 ? "story needs" : "stories need"} a look · {hiddenCount} hidden
        </p>
      </header>

      {/* What the buttons do */}
      <details className="mb-10 rounded-sm border border-dashed border-edge px-4 py-3 text-sm text-muted">
        <summary className="cursor-pointer font-type text-xs uppercase tracking-[0.2em]">What do the buttons do?</summary>
        <ul className="mt-3 list-disc space-y-1 pl-5">
          <li><strong className="text-foreground">Hide</strong>: only the author can see it.</li>
          <li><strong className="text-foreground">Restore</strong>: visible again, and its reports are cleared.</li>
          <li><strong className="text-foreground">Dismiss reports</strong>: the story was fine; clear the reports.</li>
          <li><strong className="text-foreground">Delete</strong>: gone for good, with its likes and cover image.</li>
        </ul>
        <p className="mt-2">Stories are hidden automatically after 3 reports from different people.</p>
      </details>

      {queue.length === 0 ? (
        <div className="paper mx-auto max-w-md rotate-1 px-6 py-10 text-center">
          <p className="font-type text-lg text-ink">All quiet.</p>
          <p className="mt-2 font-hand text-2xl text-ink-muted">no reports. the survivors are behaving.</p>
        </div>
      ) : (
        <ul className="space-y-8">
          {queue.map((item) => (
            <li key={item.story_id} className="paper paper-manila relative rounded-sm px-5 pb-5 pt-5">
              {/* Status stamp */}
              <span
                className={`stamp absolute right-4 top-4 rotate-6 text-sm ${item.hidden ? "text-blood" : "text-emerald-800"}`}
              >
                {item.hidden ? "Hidden" : "Visible"}
              </span>

              <h2 className="pr-24 font-type text-lg leading-snug text-ink">
                {/* Admins can open hidden stories to read them */}
                {item.status === "published" ? (
                  <Link href={`/stories/${item.story_id}`} className="hover:text-blood hover:underline">
                    {item.title}
                  </Link>
                ) : (
                  item.title
                )}
              </h2>
              <p className="mt-1 font-type text-xs text-ink-muted">
                by{" "}
                <Link href={`/authors/${item.author_id}`} className="underline hover:text-blood">
                  {item.author_name ?? "unknown"}
                </Link>
                {" · "}
                {item.report_count} {item.report_count === 1 ? "report" : "reports"}
                {item.last_reported_at && <> · last {formatDate(item.last_reported_at)}</>}
                {item.status === "draft" && " · now a draft"}
              </p>

              {item.reasons.length > 0 && (
                <ul className="mt-4 space-y-1.5 border-t border-dashed border-ink/25 pt-3 text-sm text-ink">
                  {item.reasons.slice(0, 10).map((raw, i) => {
                    const { label, details } = describeReason(raw);
                    return (
                      <li key={i}>
                        <span className="font-type text-xs uppercase tracking-wider text-blood">{label}</span>
                        {details && <span className="ml-2 text-ink/80">&ldquo;{details}&rdquo;</span>}
                      </li>
                    );
                  })}
                  {item.reasons.length > 10 && (
                    <li className="font-hand text-lg text-ink-muted">…and {item.reasons.length - 10} more</li>
                  )}
                </ul>
              )}

              <div className="mt-4 border-t border-dashed border-ink/25 pt-4">
                <ModerationButtons storyId={item.story_id} hidden={item.hidden} />
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* Newest comments on the whole site, to spot spam quickly */}
      <h2 className="mb-6 mt-16 flex items-center gap-4 font-type text-xs uppercase tracking-[0.3em] text-muted">
        <span>Recent comments</span>
        <span aria-hidden="true" className="h-px flex-1 bg-edge" />
      </h2>
      {comments.length === 0 ? (
        <p className="font-hand text-xl text-muted">no comments yet.</p>
      ) : (
        <ul className="divide-y divide-dashed divide-edge rounded-sm border border-edge">
          {comments.map((c) => (
            <li key={c.id} className="px-4 py-3">
              <p className="flex flex-wrap items-baseline gap-x-2 font-type text-xs text-muted">
                <Link href={`/authors/${c.author_id}`} className="text-foreground hover:text-toxic">
                  {c.author?.display_name ?? "unknown"}
                </Link>
                <span>on</span>
                {c.story ? (
                  <Link href={`/stories/${c.story.id}`} className="truncate text-foreground hover:text-toxic">
                    {c.story.title}
                  </Link>
                ) : (
                  <span>(story unavailable)</span>
                )}
                <span>· {formatDate(c.created_at)}</span>
                <span className="ml-auto">
                  <DeleteCommentButton commentId={c.id} />
                </span>
              </p>
              <p className="mt-1 line-clamp-3 whitespace-pre-line break-words text-sm text-foreground/85">{c.body}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
