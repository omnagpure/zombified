// The Cloudflare Worker's entry point.
//
// The Cloudflare adapter builds the whole Next.js site into
// .open-next/worker.js. We wrap it here only to add one thing: a
// `scheduled` handler, which Cloudflare runs on the timetable set in
// wrangler.jsonc ("triggers" -> "crons").
//
// Once a day it calls our own /api/keep-alive route, which runs a tiny
// Supabase query so the free Supabase project never pauses.
//
// (This file is bundled by wrangler, not by Next.js, so it is excluded in
// tsconfig.json.)

// .open-next/worker.js only exists after `opennextjs-cloudflare build`.
import { default as handler } from "./.open-next/worker.js";

// Minimal types, so we don't need extra packages.
type Ctx = { waitUntil(promise: Promise<unknown>): void };
type NextHandler = { fetch(request: Request, env: unknown, ctx: Ctx): Promise<Response> };
const next = handler as NextHandler;

const worker = {
  // Normal website requests go straight to Next.js.
  fetch(request: Request, env: unknown, ctx: Ctx) {
    return next.fetch(request, env, ctx);
  },

  // Runs on the cron schedule.
  async scheduled(_event: unknown, env: unknown, ctx: Ctx) {
    // Ask the Next.js app directly (no trip over the internet). The host name
    // doesn't matter here; only the path is used.
    const request = new Request("https://keep-alive.internal/api/keep-alive");
    ctx.waitUntil(
      next.fetch(request, env, ctx).then(async (res) => {
        // Shows up in Cloudflare's logs (Workers -> zombified -> Logs).
        console.log(`keep-alive: ${res.status} ${await res.text()}`);
      }),
    );
  },
};

export default worker;

// The adapter also exports these helper classes; Cloudflare needs them to be
// re-exported from the entry point.
export { DOQueueHandler, DOShardedTagCache, BucketCachePurge } from "./.open-next/worker.js";
