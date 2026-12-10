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

// --- Feeds -------------------------------------------------------------

export const FEEDS = ["popular", "new", "top"] as const;
export type Feed = (typeof FEEDS)[number];
export const PAGE_SIZE = 10;

// One page of published stories for a feed. `page` starts at 1.
// We ask for one extra story: if it comes back, there is a next page.
export async function getFeed(
  feed: Feed,
  page: number,
): Promise<{ stories: Story[]; hasMore: boolean }> {
  const supabase = await createClient();
  const from = (page - 1) * PAGE_SIZE;

  let query;
  if (feed === "popular") {
    // Ranking happens in the database (see popular_stories in the migrations).
    query = supabase
      .rpc("popular_stories", { page_size: PAGE_SIZE + 1, page_offset: from })
      .select(STORY_SELECT);
  } else {
    query = supabase
      .from("stories")
      .select(STORY_SELECT)
      .eq("status", "published");
    query =
      feed === "new"
        ? query.order("published_at", { ascending: false })
        : query
            .order("likes_count", { ascending: false })
            .order("published_at", { ascending: false });
    query = query.order("id").range(from, from + PAGE_SIZE); // PAGE_SIZE + 1 rows
  }

  const { data, error } = await query;
  if (error) {
    console.error(`getFeed(${feed}) failed:`, error.message);
    throw new Error("Couldn't load stories.");
  }

  const rows = (data as unknown as Story[]) ?? [];
  return { stories: rows.slice(0, PAGE_SIZE), hasMore: rows.length > PAGE_SIZE };
}

// Has this user liked this story?
export async function hasLiked(storyId: string, userId: string): Promise<boolean> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("likes")
    .select("story_id")
    .eq("story_id", storyId)
    .eq("user_id", userId)
    .maybeSingle();
  return data !== null;
}
