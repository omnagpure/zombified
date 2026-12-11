"use server";
// Moderation actions for the admin page. The database functions check
// is_admin() themselves, so even a hand-crafted request from a normal user
// is refused; the checks here just give a friendly message early.
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { isAdmin } from "@/lib/queries";
import { coverPathFromUrl, isUuid } from "@/lib/stories";
import { createClient } from "@/lib/supabase/server";

export type ModerateResult = { ok: true } | { ok: false; error: string };

const ACTIONS = ["hide", "restore", "dismiss", "delete"] as const;
export type ModerateAction = (typeof ACTIONS)[number];

export async function moderateStory(
  storyId: string,
  action: ModerateAction,
): Promise<ModerateResult> {
  const user = await getCurrentUser();
  if (!user || !(await isAdmin())) return { ok: false, error: "Admins only." };
  if (!isUuid(storyId) || !ACTIONS.includes(action)) return { ok: false, error: "Invalid request." };

  const supabase = await createClient();

  if (action === "delete") {
    // Deletes the story and gives back its cover URL...
    const { data: coverUrl, error } = await supabase.rpc("admin_delete_story", { story: storyId });
    if (error) {
      console.error("admin delete failed:", error.message);
      return { ok: false, error: "Couldn't delete the story." };
    }
    // ...so we can delete the image file too (best effort).
    const path = coverPathFromUrl(typeof coverUrl === "string" ? coverUrl : null);
    if (path) {
      const { error: removeError } = await supabase.storage.from("covers").remove([path]);
      if (removeError) console.error("admin cover delete failed:", removeError.message);
    }
  } else {
    const { error } = await supabase.rpc("admin_moderate", { story: storyId, action });
    if (error) {
      console.error(`admin ${action} failed:`, error.message);
      return { ok: false, error: "That didn't work. Please try again." };
    }
  }

  // Feeds, tag pages, the story itself and the queue may all have changed.
  revalidatePath("/", "layout");
  return { ok: true };
}
