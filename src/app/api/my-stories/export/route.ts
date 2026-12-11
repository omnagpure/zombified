// Download all your stories as one Markdown file:
// GET /api/my-stories/export  ->  zombified-stories-2026-12-11.md
// Only your own stories (drafts included); signed-out visitors get 401.
import { getCurrentUser } from "@/lib/auth";
import { formatDate, safeCoverUrl } from "@/lib/stories";
import { createClient } from "@/lib/supabase/server";

type Row = {
  title: string;
  body: string;
  tags: string[] | null;
  status: string;
  cover_url: string | null;
  likes_count: number;
  comments_count: number;
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return new Response("Please sign in to download your stories.", { status: 401 });
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("stories")
    .select("title, body, tags, status, cover_url, likes_count, comments_count, published_at, created_at, updated_at")
    .eq("author_id", user.id)
    .order("created_at", { ascending: true });

  if (error) {
    console.error("export failed:", error.message);
    return new Response("Couldn't load your stories. Please try again.", { status: 500 });
  }

  const stories = (data as Row[] | null) ?? [];
  const today = new Date().toISOString().slice(0, 10);

  // Build the file: a short header, then each story separated by a line.
  const parts: string[] = [
    `# My Zombified stories`,
    ``,
    `Author: ${user.displayName}  `,
    `Downloaded: ${formatDate(new Date().toISOString())}  `,
    `Stories: ${stories.length}`,
  ];

  for (const s of stories) {
    const details = [
      `Status: ${s.status === "published" ? "Published" : "Draft"}`,
      s.published_at ? `Published: ${formatDate(s.published_at)}` : `Started: ${formatDate(s.created_at)}`,
      `Last edited: ${formatDate(s.updated_at)}`,
      s.tags?.length ? `Tags: ${s.tags.map((t) => `#${t}`).join(" ")}` : null,
      s.status === "published" ? `Likes: ${s.likes_count} · Comments: ${s.comments_count}` : null,
      safeCoverUrl(s.cover_url) ? `Cover: ${s.cover_url}` : null,
    ].filter(Boolean);

    parts.push(
      ``,
      `---`,
      ``,
      `## ${s.title}`,
      ``,
      // Two spaces at the end of a line = a line break in Markdown.
      details.map((d) => `${d}  `).join("\n"),
      ``,
      s.body,
    );
  }

  if (stories.length === 0) parts.push(``, `(You haven't written any stories yet.)`);

  return new Response(parts.join("\n") + "\n", {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      // "attachment" = the browser saves it as a file instead of showing it.
      "Content-Disposition": `attachment; filename="zombified-stories-${today}.md"`,
      // Personal data: never store it in any cache.
      "Cache-Control": "private, no-store",
    },
  });
}
