"use server";
// Server Action for the Follow button.
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { isRateLimited } from "@/lib/rate-limit";
import { isUuid } from "@/lib/stories";
import { createClient } from "@/lib/supabase/server";

export type FollowResult =
  | { ok: true; following: boolean }
  | { ok: false; error: "signed_out" | "failed" | "rate_limited" | "self" };

// Sets the follow to exactly `follow` (true = follow, false = unfollow).
// Like the like button: asking for the final state means double-clicks
// can't undo themselves.
export async function setFollow(authorId: string, follow: boolean): Promise<FollowResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "signed_out" };
  if (!isUuid(authorId) || typeof follow !== "boolean") return { ok: false, error: "failed" };
  if (authorId === user.id) return { ok: false, error: "self" };

  const supabase = await createClient();
  const { error } = follow
    ? await supabase
        .from("follows")
        .upsert(
          { follower_id: user.id, followee_id: authorId },
          { onConflict: "follower_id,followee_id", ignoreDuplicates: true },
        )
    : await supabase.from("follows").delete().eq("follower_id", user.id).eq("followee_id", authorId);

  if (isRateLimited(error)) return { ok: false, error: "rate_limited" };
  if (error) {
    console.error("setFollow failed:", error.message);
    return { ok: false, error: "failed" };
  }

  // Follower counts on the author page, and your Following feed.
  revalidatePath(`/authors/${authorId}`);
  revalidatePath("/");
  return { ok: true, following: follow };
}
