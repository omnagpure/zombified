"use server";
// Server Action for the like button.
import { getCurrentUser } from "@/lib/auth";
import { isUuid } from "@/lib/stories";
import { isRateLimited } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";

export type LikeResult =
  | { ok: true; liked: boolean; likesCount: number }
  | { ok: false; error: "signed_out" | "failed" | "rate_limited" };

// Sets the like to exactly `liked` (true = like, false = unlike).
// Asking for the final state, instead of "toggle", means a double-click or
// a slow network can't accidentally undo itself.
export async function setLike(storyId: string, liked: boolean): Promise<LikeResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "signed_out" };
  if (!isUuid(storyId) || typeof liked !== "boolean") return { ok: false, error: "failed" };

  const supabase = await createClient();

  const { error } = liked
    ? // "ignoreDuplicates" = if the like already exists, do nothing.
      await supabase
        .from("likes")
        .upsert(
          { user_id: user.id, story_id: storyId },
          { onConflict: "user_id,story_id", ignoreDuplicates: true },
        )
    : await supabase
        .from("likes")
        .delete()
        .eq("user_id", user.id)
        .eq("story_id", storyId);

  if (isRateLimited(error)) return { ok: false, error: "rate_limited" };
  if (error) {
    console.error("setLike failed:", error.message);
    return { ok: false, error: "failed" };
  }

  // Read the new count (the database trigger has already updated it).
  const { data } = await supabase
    .from("stories")
    .select("likes_count")
    .eq("id", storyId)
    .maybeSingle();

  return { ok: true, liked, likesCount: data?.likes_count ?? 0 };
}
