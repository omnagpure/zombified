// Next.js "proxy" (this used to be called middleware): code that runs on the
// server before each matching request. We use it only to refresh the
// Supabase login session. See src/lib/supabase/proxy.ts.
import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: [
    // Run on every path EXCEPT static files and images
    // (they don't need a login session, and skipping them saves CPU time).
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
