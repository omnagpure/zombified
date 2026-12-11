"use server";
// Server Actions for creating, editing and deleting stories.
// Everything here runs on the server. Row Level Security in the database is
// the final guard, but we still check the user and validate input here.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { RATE_LIMIT_MESSAGES, isRateLimited } from "@/lib/rate-limit";
import { coverIsRealImage, coverPathFromUrl, isUuid, validateStoryForm } from "@/lib/stories";
import { createClient } from "@/lib/supabase/server";

// What the form shows after a failed save.
export type StoryFormState = { error: string | null };

const BAD_COVER =
  "Your cover image couldn't be checked or isn't a real JPG, PNG or WebP. Please remove it and upload it again.";

// Deletes a cover file from storage (best effort: a leftover file is harmless).
async function removeCover(
  supabase: Awaited<ReturnType<typeof createClient>>,
  url: string | null,
) {
  const path = coverPathFromUrl(url);
  if (!path) return;
  const { error } = await supabase.storage.from("covers").remove([path]);
  if (error) console.error("Could not delete old cover:", error.message);
}

// --- Create -----------------------------------------------------------
export async function createStory(
  _prev: StoryFormState,
  formData: FormData,
): Promise<StoryFormState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Your session expired. Please sign in again." };

  const result = validateStoryForm(formData, user.id);
  if (!result.ok) return { error: result.error };
  const { title, body, tags, coverUrl, status } = result.data;

  const supabase = await createClient();

  // Make sure the cover really is an image (see coverIsRealImage).
  if (coverUrl && !(await coverIsRealImage(coverUrl))) {
    await removeCover(supabase, coverUrl);
    return { error: BAD_COVER };
  }

  const { data, error } = await supabase
    .from("stories")
    .insert({ author_id: user.id, title, body, tags, cover_url: coverUrl, status })
    .select("id")
    .single();

  if (isRateLimited(error)) return { error: RATE_LIMIT_MESSAGES.stories };
  if (error || !data) {
    console.error("Create story failed:", error);
    return { error: "Couldn't save your story. Please try again." };
  }

  revalidatePath("/my-stories");
  redirect(`/stories/${data.id}`);
}

// --- Update -----------------------------------------------------------
// `storyId` is bound in advance: updateStory.bind(null, story.id)
export async function updateStory(
  storyId: string,
  _prev: StoryFormState,
  formData: FormData,
): Promise<StoryFormState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Your session expired. Please sign in again." };
  if (!isUuid(storyId)) return { error: "Story not found." };

  const result = validateStoryForm(formData, user.id);
  if (!result.ok) return { error: result.error };
  const { title, body, tags, coverUrl, status } = result.data;

  const supabase = await createClient();

  // Look up the current cover so we can delete it if it was replaced.
  const { data: existing } = await supabase
    .from("stories")
    .select("cover_url")
    .eq("id", storyId)
    .eq("author_id", user.id)
    .maybeSingle();
  if (!existing) return { error: "Story not found." };

  // A NEW cover must really be an image (an unchanged one was checked before).
  if (coverUrl && coverUrl !== existing.cover_url && !(await coverIsRealImage(coverUrl))) {
    await removeCover(supabase, coverUrl);
    return { error: BAD_COVER };
  }

  const { error } = await supabase
    .from("stories")
    .update({ title, body, tags, cover_url: coverUrl, status })
    .eq("id", storyId)
    .eq("author_id", user.id);

  if (error) {
    console.error("Update story failed:", error);
    return { error: "Couldn't save your changes. Please try again." };
  }

  if (existing.cover_url && existing.cover_url !== coverUrl) {
    await removeCover(supabase, existing.cover_url);
  }

  revalidatePath(`/stories/${storyId}`);
  revalidatePath("/my-stories");
  redirect(`/stories/${storyId}`);
}

// --- Delete -----------------------------------------------------------
export async function deleteStory(storyId: string) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!isUuid(storyId)) redirect("/my-stories");

  const supabase = await createClient();
  // .select() returns the deleted row, so we know its cover URL.
  const { data, error } = await supabase
    .from("stories")
    .delete()
    .eq("id", storyId)
    .eq("author_id", user.id)
    .select("cover_url")
    .maybeSingle();

  if (error) {
    console.error("Delete story failed:", error);
    throw new Error("Couldn't delete the story. Please try again.");
  }

  if (data?.cover_url) await removeCover(supabase, data.cover_url);

  revalidatePath("/my-stories");
  redirect("/my-stories");
}
