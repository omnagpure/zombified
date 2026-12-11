// The comments section at the bottom of a story page.
// Comments are shown as plain text: React escapes everything, so a comment
// can never inject HTML or scripts. Line breaks are kept (whitespace-pre-line).
import Link from "next/link";
import { addComment } from "@/app/stories/comment-actions";
import Avatar from "@/components/Avatar";
import CommentForm from "@/components/CommentForm";
import DeleteCommentButton from "@/components/DeleteCommentButton";
import { getComments } from "@/lib/queries";
import { formatDate } from "@/lib/stories";

type Props = {
  storyId: string;
  storyAuthorId: string;
  viewerId: string | null; // the signed-in visitor, if any
  viewerIsAdmin: boolean;
};

export default async function Comments({ storyId, storyAuthorId, viewerId, viewerIsAdmin }: Props) {
  const comments = await getComments(storyId);
  // Story authors may delete any comment on their own story.
  const viewerOwnsStory = viewerId !== null && viewerId === storyAuthorId;

  return (
    <section aria-labelledby="comments-heading" className="mt-14">
      <h2 id="comments-heading" className="flex items-center gap-4 font-type text-xs uppercase tracking-[0.3em] text-muted">
        <span>
          Notes in the margin{comments.length > 0 && ` · ${comments.length}`}
        </span>
        <span aria-hidden="true" className="h-px flex-1 bg-edge" />
      </h2>

      {comments.length === 0 ? (
        <p className="mt-6 font-hand text-xl text-muted">no notes yet. be the first to leave one.</p>
      ) : (
        <ol className="mt-6 space-y-6">
          {comments.map((c) => {
            const name = c.author?.display_name ?? "Unknown survivor";
            const canDelete = viewerId !== null && (c.author_id === viewerId || viewerOwnsStory || viewerIsAdmin);
            return (
              <li key={c.id} className="flex gap-3">
                <Link href={`/authors/${c.author_id}`} className="shrink-0" aria-label={name}>
                  <Avatar name={name} url={c.author?.avatar_url ?? null} size={36} />
                </Link>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-baseline gap-x-2 font-type text-xs text-muted">
                    <Link href={`/authors/${c.author_id}`} className="text-foreground hover:text-toxic hover:underline">
                      {name}
                    </Link>
                    {c.author_id === storyAuthorId && (
                      <span className="rounded-sm bg-blood/25 px-1.5 text-[0.65rem] uppercase tracking-wider text-blood-bright">
                        author
                      </span>
                    )}
                    <span>{formatDate(c.created_at)}</span>
                    {canDelete && (
                      <span className="ml-auto">
                        <DeleteCommentButton commentId={c.id} />
                      </span>
                    )}
                  </p>
                  <p className="mt-1 whitespace-pre-line break-words font-serif leading-relaxed text-foreground/90">
                    {c.body}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      )}

      <div className="mt-8">
        {viewerId ? (
          <CommentForm action={addComment.bind(null, storyId)} />
        ) : (
          <p className="font-type text-sm text-muted">
            <Link href={`/login?next=${encodeURIComponent(`/stories/${storyId}`)}`} className="text-toxic underline-offset-4 hover:underline">
              Sign in
            </Link>{" "}
            to leave a note.
          </p>
        )}
      </div>
    </section>
  );
}
