"use client";
// The "leave a comment" box under a story.
import { useActionState, useEffect, useRef, useState } from "react";
import type { CommentFormState } from "@/app/stories/comment-actions";
import { COMMENT_MAX } from "@/lib/comments";

type Props = {
  // addComment with the story id already filled in (bound on the server)
  action: (prev: CommentFormState, formData: FormData) => Promise<CommentFormState>;
};

export default function CommentForm({ action }: Props) {
  const [state, formAction, pending] = useActionState(action, { status: "idle" });
  const [body, setBody] = useState("");
  const lastPosted = useRef(0);

  // After a successful post, empty the box (once per post).
  useEffect(() => {
    if (state.status === "posted" && state.at !== lastPosted.current) {
      lastPosted.current = state.at;
      setBody("");
    }
  }, [state]);

  return (
    <form action={formAction} className="space-y-2">
      <label htmlFor="comment-body" className="sr-only">
        Your comment
      </label>
      <textarea
        id="comment-body"
        name="body"
        value={body}
        onChange={(e) => setBody(e.target.value)}
        maxLength={COMMENT_MAX}
        required
        rows={3}
        placeholder="Leave a note in the margin…"
        className="lined-dark w-full rounded-sm border border-edge px-4 py-3 font-serif text-[1.05rem] leading-8 outline-none transition-colors placeholder:text-muted/50 focus:border-blood"
      />
      <div className="flex flex-wrap items-center justify-end gap-3">
        {state.status === "error" && (
          <p role="alert" className="mr-auto font-type text-sm text-blood-bright">
            {state.message}
          </p>
        )}
        {body.length > COMMENT_MAX * 0.8 && (
          <span className="font-type text-xs text-muted">
            {body.length.toLocaleString("en")} / {COMMENT_MAX.toLocaleString("en")}
          </span>
        )}
        <button type="submit" disabled={pending || !body.trim()} className="btn-stamp disabled:opacity-50">
          {pending ? "Posting…" : "Post comment"}
        </button>
      </div>
    </form>
  );
}
