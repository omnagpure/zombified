"use server";
// Marks all your unread notifications as read (called when you open the
// notifications page).
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function markAllRead(): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;
  const supabase = await createClient();
  // RLS limits this to your own notifications; the filter is just tidy.
  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", user.id)
    .is("read_at", null);
  if (error) console.error("markAllRead failed:", error.message);
  // The bell's number is on every page.
  revalidatePath("/", "layout");
}
