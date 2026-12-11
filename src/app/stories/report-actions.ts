"use server";
// Server Action for the "Report story" form.
import { getCurrentUser } from "@/lib/auth";
import { REPORT_DETAILS_MAX, REPORT_REASONS, isUuid } from "@/lib/stories";
import { RATE_LIMIT_MESSAGES, isRateLimited } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";

export type ReportState =
  | { status: "idle" }
  | { status: "done" }
  | { status: "error"; message: string };

// `storyId` is bound in advance: reportStory.bind(null, story.id)
export async function reportStory(
  storyId: string,
  _prev: ReportState,
  formData: FormData,
): Promise<ReportState> {
  const user = await getCurrentUser();
  if (!user) return { status: "error", message: "Please sign in to report a story." };
  if (!isUuid(storyId)) return { status: "error", message: "Story not found." };

  // Validate: the reason must be one from our list; details are optional.
  const reasonKey = String(formData.get("reason") ?? "");
  const reason = REPORT_REASONS.find((r) => r.value === reasonKey);
  if (!reason) return { status: "error", message: "Please choose a reason." };

  const details = String(formData.get("details") ?? "").trim().slice(0, REPORT_DETAILS_MAX);
  // Stored as e.g. "spam: link to a casino site"
  const text = details ? `${reason.value}: ${details}` : reason.value;

  const supabase = await createClient();
  const { error } = await supabase
    .from("reports")
    .insert({ story_id: storyId, reporter_id: user.id, reason: text });

  if (isRateLimited(error)) return { status: "error", message: RATE_LIMIT_MESSAGES.reports };

  // 23505 = "already exists": this person already reported this story.
  // That's fine; we just thank them again.
  if (error && error.code !== "23505") {
    console.error("reportStory failed:", error.message);
    return { status: "error", message: "Couldn't send your report. Please try again." };
  }

  return { status: "done" };
}
