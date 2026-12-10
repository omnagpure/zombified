// sitemap.xml: a list of public pages, so search engines can find every story.
import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { createPublicClient } from "@/lib/supabase/public";

// Build the list fresh on each request (new stories appear right away).
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: MetadataRoute.Sitemap = [
    { url: SITE_URL, changeFrequency: "hourly", priority: 1 },
  ];

  const supabase = createPublicClient();
  if (!supabase) return pages;

  // The 1,000 newest published stories (plenty for now).
  const { data, error } = await supabase
    .from("stories")
    .select("id, author_id, updated_at")
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .limit(1000);

  if (error) {
    console.error("sitemap failed:", error.message);
    return pages;
  }

  const authors = new Set<string>();
  for (const story of data ?? []) {
    pages.push({
      url: `${SITE_URL}/stories/${story.id}`,
      lastModified: story.updated_at,
      changeFrequency: "weekly",
      priority: 0.8,
    });
    authors.add(story.author_id);
  }
  // Author pages of everyone who has published something.
  for (const id of authors) {
    pages.push({ url: `${SITE_URL}/authors/${id}`, changeFrequency: "weekly", priority: 0.5 });
  }

  return pages;
}
