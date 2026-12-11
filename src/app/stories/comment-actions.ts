"use server";
// Server Actions for comments: post one, delete one.
// RLS in the database is the final guard (who may post where, who may
// delete what); these just check the basics and give friendly messages.
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { cleanComment } from "@/lib/comments";
import { RATE_LIMIT_MESSAGES, isRateLimited } from "@/lib/rate-limit";
import { isUuid } from "@/lib/stories";
import { createClient } from "@/lib/supabase/server";

export type CommentFormState =
  | { status: "idle" }
  | { status: "posted"; at: number } // `at` changes each time, so the form knows to clear
  | { status: "error"; message: string };

// `storyId` is bound in advance: addComment.bind(null, story.id)
export async function addComment(
  storyId: string,
  _prev: CommentFormState,
  formData: FormData,
): Promise<CommentFormState> {
  const user = await getCurrentUser();
  if (!user) return { status: "error", message: "Please sign in to comment." };
  if (!isUuid(storyId)) return { status: "error", message: "Story not found." };

  const result = cleanComment(String(formData.get("body") ?? ""));
  if (!result.ok) return { status: "error", message: result.error };

  const supabase = await createClient();
  const { error } = await supabase
    .from("comments")
    .insert({ story_id: storyId, author_id: user.id, body: result.body });

  if (isRateLimited(error)) return { status: "error", message: RATE_LIMIT_MESSAGES.comments };
  if (error) {
    console.error("addComment failed:", error.message);
    return { status: "error", message: "Couldn't post your comment. Please try again." };
  }

  revalidatePath(`/stories/${storyId}`);
  return { status: "posted", at: Date.now() };
}

export async function deleteComment(commentId: string): Promise<{ ok: boolean }> {
  const user = await getCurrentUser();
  if (!user || !isUuid(commentId)) return { ok: false };

  const supabase = await createClient();
  // RLS decides whether this user may delete it. `count: "exact"` tells us
  // whether a row was actually deleted (0 = not allowed or already gone).
  const { error, count } = await supabase
    .from("comments")
    .delete({ count: "exact" })
    .eq("id", commentId);

  if (error || !count) {
    if (error) console.error("deleteComment failed:", error.message);
    return { ok: false };
  }

  // The comment could be on any story, and also on the admin page.
  revalidatePath("/", "layout");
  return { ok: true };
}
