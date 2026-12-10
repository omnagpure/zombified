// GET /api/keep-alive
//
// Free Supabase projects pause after 7 days without activity. A Cloudflare
// Cron Trigger (see custom-worker.ts and wrangler.jsonc) calls this route
// once a day; it runs one tiny database query, which counts as activity.
//
// It's safe for anyone to call: it only reads one public story id, which is
// less work than loading the home page.
import { createPublicClient } from "@/lib/supabase/public";

// Always run on request (never cached), or the database wouldn't be touched.
export const dynamic = "force-dynamic";

export async function GET() {
  const supabase = createPublicClient();
  if (!supabase) {
    return Response.json({ ok: false, error: "Supabase is not configured" }, { status: 500 });
  }

  const { error } = await supabase.from("stories").select("id").limit(1);
  if (error) {
    console.error("keep-alive query failed:", error.message);
    return Response.json({ ok: false, error: "Database query failed" }, { status: 502 });
  }

  return Response.json(
    { ok: true, at: new Date().toISOString() },
    { headers: { "Cache-Control": "no-store" } },
  );
}
