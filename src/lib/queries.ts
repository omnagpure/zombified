// Database reads used by pages (server only).
import { cache } from "react";
import { STORY_SELECT, isUuid, type Story } from "@/lib/stories";
import { createClient } from "@/lib/supabase/server";

// Loads one story with its author. Returns null if it doesn't exist OR the
// visitor isn't allowed to see it (RLS hides other people's drafts).
// `cache` means calling it twice in one request (page + metadata) only
// queries the database once.
export const getStory = cache(async (id: string): Promise<Story | null> => {
  if (!isUuid(id)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("stories")
    .select(STORY_SELECT)
    .eq("id", id)
    .maybeSingle();
  if (error) console.error("getStory failed:", error.message);
  return (data as Story | null) ?? null;
});

// All stories by one author, newest first (drafts included if it's you).
export async function getStoriesByAuthor(authorId: string): Promise<Story[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("stories")
    .select(STORY_SELECT)
    .eq("author_id", authorId)
    .order("updated_at", { ascending: false });
  if (error) console.error("getStoriesByAuthor failed:", error.message);
  return (data as Story[] | null) ?? [];
}
