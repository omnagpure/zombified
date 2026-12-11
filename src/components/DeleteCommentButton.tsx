"use client";
// Small "delete" link on a comment (shown only to people allowed to delete it).
import { useState, useTransition } from "react";
import { deleteComment } from "@/app/stories/comment-actions";

export default function DeleteCommentButton({ commentId }: { commentId: string }) {
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);

  function handleClick() {
    if (!window.confirm("Delete this comment?")) return;
    setFailed(false);
    startTransition(async () => {
      const result = await deleteComment(commentId);
      if (!result.ok) setFailed(true);
      // On success the page refreshes itself and the comment disappears.
    });
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={pending}
      className="font-type text-[0.7rem] uppercase tracking-wider text-muted hover:text-blood-bright disabled:opacity-50"
    >
      {pending ? "deleting…" : failed ? "couldn't delete, retry" : "delete"}
    </button>
  );
}
