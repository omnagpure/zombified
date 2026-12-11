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

export const FEEDS = ["popular", "new", "top", "following"] as const;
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
  } else if (feed === "following") {
    // Stories by authors the signed-in visitor follows (following_stories).
    query = supabase
      .rpc("following_stories", { page_size: PAGE_SIZE + 1, page_offset: from })
      .select(STORY_SELECT);
  } else {
    query = supabase
      .from("stories")
      .select(STORY_SELECT)
      .eq("status", "published")
      .eq("hidden", false); // authors can see their own hidden stories, but not in feeds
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

// --- Authors -------------------------------------------------------------

export type Profile = {
  id: string;
  display_name: string;
  avatar_url: string | null;
  bio: string | null;
  created_at: string;
};

// One author's public profile, or null if there's no such user.
export const getProfile = cache(async (id: string): Promise<Profile | null> => {
  if (!isUuid(id)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, display_name, avatar_url, bio, created_at")
    .eq("id", id)
    .maybeSingle();
  if (error) console.error("getProfile failed:", error.message);
  return data;
});

// Published story count + total likes (see author_stats in the migrations).
export async function getAuthorStats(
  authorId: string,
): Promise<{ storyCount: number; totalLikes: number }> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .rpc("author_stats", { author: authorId })
    .single<{ story_count: number; total_likes: number }>();
  if (error) console.error("getAuthorStats failed:", error.message);
  return {
    storyCount: Number(data?.story_count ?? 0),
    totalLikes: Number(data?.total_likes ?? 0),
  };
}

// One page of an author's PUBLISHED stories, newest first.
export async function getAuthorStories(
  authorId: string,
  page: number,
): Promise<{ stories: Story[]; hasMore: boolean }> {
  const supabase = await createClient();
  const from = (page - 1) * PAGE_SIZE;
  const { data, error } = await supabase
    .from("stories")
    .select(STORY_SELECT)
    .eq("author_id", authorId)
    .eq("status", "published")
    .eq("hidden", false)
    .order("published_at", { ascending: false })
    .order("id")
    .range(from, from + PAGE_SIZE); // one extra row tells us if there's more
  if (error) {
    console.error("getAuthorStories failed:", error.message);
    throw new Error("Couldn't load stories.");
  }
  const rows = (data as unknown as Story[]) ?? [];
  return { stories: rows.slice(0, PAGE_SIZE), hasMore: rows.length > PAGE_SIZE };
}

// --- Tags ----------------------------------------------------------------

// One page of published stories with this tag, newest first.
// (`tag` must already be checked with isValidTag.)
export async function getTagStories(
  tag: string,
  page: number,
): Promise<{ stories: Story[]; hasMore: boolean }> {
  const supabase = await createClient();
  const from = (page - 1) * PAGE_SIZE;
  const { data, error } = await supabase
    .from("stories")
    .select(STORY_SELECT)
    .contains("tags", [tag]) // tags array includes this tag (uses the GIN index)
    .eq("status", "published")
    .eq("hidden", false)
    .order("published_at", { ascending: false })
    .order("id")
    .range(from, from + PAGE_SIZE); // one extra row tells us if there's more
  if (error) {
    console.error("getTagStories failed:", error.message);
    throw new Error("Couldn't load stories.");
  }
  const rows = (data as unknown as Story[]) ?? [];
  return { stories: rows.slice(0, PAGE_SIZE), hasMore: rows.length > PAGE_SIZE };
}

// --- Sidebar -------------------------------------------------------------

// The most-used tags, with how many stories use each.
// For now we count tags in the newest 500 published stories here in the
// app, which is plenty while the site is small. (When it grows, this could
// move into a SQL function.)
export async function getPopularTags(limit = 12): Promise<{ tag: string; count: number }[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("stories")
    .select("tags")
    .eq("status", "published")
    .eq("hidden", false)
    .order("published_at", { ascending: false })
    .limit(500);
  if (error) {
    console.error("getPopularTags failed:", error.message);
    return [];
  }
  const counts = new Map<string, number>();
  for (const row of data ?? []) {
    for (const tag of (row.tags as string[] | null) ?? []) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  return [...counts]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
    .slice(0, limit);
}

// Site-wide numbers for the sidebar: published stories, writers, likes.
// `head: true` asks only for the count, not the rows themselves.
export async function getSiteStats(): Promise<{ stories: number; writers: number; likes: number }> {
  const supabase = await createClient();
  const [stories, writers, likes] = await Promise.all([
    supabase.from("stories").select("id", { count: "exact", head: true })
      .eq("status", "published").eq("hidden", false),
    supabase.from("profiles").select("id", { count: "exact", head: true }),
    supabase.from("likes").select("story_id", { count: "exact", head: true }),
  ]);
  return {
    stories: stories.count ?? 0,
    writers: writers.count ?? 0,
    likes: likes.count ?? 0,
  };
}

// --- Search --------------------------------------------------------------

// One page of search results, best matches first (see search_stories in
// the migrations). `q` must already be cleaned with cleanSearch
// (src/lib/search.ts).
export async function searchStories(
  q: string,
  page: number,
): Promise<{ stories: Story[]; hasMore: boolean }> {
  const supabase = await createClient();
  const from = (page - 1) * PAGE_SIZE;
  const { data, error } = await supabase
    .rpc("search_stories", { q, page_size: PAGE_SIZE + 1, page_offset: from })
    .select(STORY_SELECT);
  if (error) {
    console.error("searchStories failed:", error.message);
    throw new Error("Couldn't search right now.");
  }
  const rows = (data as unknown as Story[]) ?? [];
  return { stories: rows.slice(0, PAGE_SIZE), hasMore: rows.length > PAGE_SIZE };
}

// --- Admin ---------------------------------------------------------------

// Is the signed-in visitor an admin? (Asks the database; see is_admin in
// the migrations. Signed-out visitors always get false.)
export async function isAdmin(): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("is_admin");
  if (error) {
    console.error("isAdmin failed:", error.message);
    return false;
  }
  return data === true;
}

export type QueueItem = {
  story_id: string;
  title: string;
  author_id: string;
  author_name: string | null;
  status: "draft" | "published";
  hidden: boolean;
  report_count: number;
  last_reported_at: string | null;
  reasons: string[];
};

// Reported and hidden stories, for the admin page. Only works for admins.
export async function getReportQueue(): Promise<QueueItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_report_queue");
  if (error) {
    console.error("getReportQueue failed:", error.message);
    throw new Error("Couldn't load the moderation queue.");
  }
  return ((data as QueueItem[] | null) ?? []).map((row) => ({
    ...row,
    report_count: Number(row.report_count),
  }));
}

// --- Comments --------------------------------------------------------------

export type Comment = {
  id: string;
  story_id: string;
  author_id: string;
  body: string;
  created_at: string;
  author: { id: string; display_name: string; avatar_url: string | null } | null;
};

const COMMENT_SELECT =
  "id, story_id, author_id, body, created_at, author:profiles!author_id(id, display_name, avatar_url)";

// The comments on one story, oldest first (a conversation reads top to
// bottom). Capped at 200 for now, which is plenty while the site is small.
export async function getComments(storyId: string): Promise<Comment[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("comments")
    .select(COMMENT_SELECT)
    .eq("story_id", storyId)
    .order("created_at", { ascending: true })
    .limit(200);
  if (error) {
    console.error("getComments failed:", error.message);
    return [];
  }
  return (data as unknown as Comment[]) ?? [];
}

// The newest comments on the whole site, with their story's title, for the
// admin page.
export async function getRecentComments(
  limit = 30,
): Promise<(Comment & { story: { id: string; title: string } | null })[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("comments")
    .select(`${COMMENT_SELECT}, story:stories!story_id(id, title)`)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) {
    console.error("getRecentComments failed:", error.message);
    return [];
  }
  return (data as unknown as (Comment & { story: { id: string; title: string } | null })[]) ?? [];
}

// --- Follows ---------------------------------------------------------------

// How many people follow this author, and how many they follow.
export async function getFollowCounts(
  profileId: string,
): Promise<{ followers: number; following: number }> {
  const supabase = await createClient();
  const [followers, following] = await Promise.all([
    supabase.from("follows").select("follower_id", { count: "exact", head: true }).eq("followee_id", profileId),
    supabase.from("follows").select("followee_id", { count: "exact", head: true }).eq("follower_id", profileId),
  ]);
  return { followers: followers.count ?? 0, following: following.count ?? 0 };
}

// Does `followerId` follow `followeeId`?
export async function isFollowing(followerId: string, followeeId: string): Promise<boolean> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("follows")
    .select("followee_id")
    .eq("follower_id", followerId)
    .eq("followee_id", followeeId)
    .maybeSingle();
  return data !== null;
}

// --- Notifications -----------------------------------------------------------

export type Notification = {
  id: string;
  type: "like" | "comment" | "follow" | "new_story";
  read_at: string | null;
  created_at: string;
  actor: { id: string; display_name: string; avatar_url: string | null } | null;
  story: { id: string; title: string } | null; // null if gone or hidden
  comment: { body: string } | null;
};

// Number of unread notifications for the bell (RLS: only your own).
export async function getUnreadCount(): Promise<number> {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .is("read_at", null);
  if (error) {
    console.error("getUnreadCount failed:", error.message);
    return 0;
  }
  return count ?? 0;
}

// Your latest notifications, newest first.
export async function getNotifications(limit = 50): Promise<Notification[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("notifications")
    .select(
      "id, type, read_at, created_at, actor:profiles!actor_id(id, display_name, avatar_url), story:stories!story_id(id, title), comment:comments!comment_id(body)",
    )
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) {
    console.error("getNotifications failed:", error.message);
    throw new Error("Couldn't load notifications.");
  }
  return (data as unknown as Notification[]) ?? [];
}

// How many drafts (unpublished stories) this user has, for the menu badge.
export async function getDraftCount(userId: string): Promise<number> {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("stories")
    .select("id", { count: "exact", head: true })
    .eq("author_id", userId)
    .eq("status", "draft");
  if (error) {
    console.error("getDraftCount failed:", error.message);
    return 0;
  }
  return count ?? 0;
}
