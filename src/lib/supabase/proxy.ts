// Runs inside src/proxy.ts before every page request.
// Its job: keep the user's login session fresh. Supabase login tokens expire
// after a while; this quietly swaps an expired token for a new one and saves
// it in the browser's cookies, so users stay signed in.
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseEnv } from "./env";

// Pages that need sign-in (each path and everything under it)...
const PROTECTED_PATHS = ["/write", "/my-stories", "/settings", "/admin", "/notifications"];
// ...plus story edit pages: /stories/<id>/edit
const PROTECTED_PATTERN = /^\/stories\/[^/]+\/edit$/;

export async function updateSession(request: NextRequest) {
  // The response we will send on (unchanged, except for refreshed cookies).
  let response = NextResponse.next({ request });

  const env = getSupabaseEnv();
  if (!env) {
    // Supabase isn't configured yet (no .env.local): just show the page.
    return response;
  }

  const supabase = createServerClient(env.url, env.anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        // 1. Update the cookies on the incoming request, so the page that is
        //    about to render sees the fresh session...
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value),
        );
        response = NextResponse.next({ request });
        // 2. ...and on the response, so the browser stores them.
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
        // 3. Headers Supabase asks for (they stop caches from storing a
        //    response that contains someone's session).
        Object.entries(headers).forEach(([key, value]) =>
          response.headers.set(key, value),
        );
      },
    },
  });

  // IMPORTANT: this call is what triggers the refresh. Keep it right here,
  // with no other code between createServerClient and getClaims().
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims ?? null;

  // Signed-out visitors who open a protected page go to /login first, and come
  // back here afterwards (?next=...). Pages also check this themselves with
  // requireUser(); this is just the fast first line of defence.
  const path = request.nextUrl.pathname;
  const isProtected =
    PROTECTED_PATHS.some((p) => path === p || path.startsWith(`${p}/`)) ||
    PROTECTED_PATTERN.test(path);
  if (!user && isProtected) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.search = `?next=${encodeURIComponent(path + request.nextUrl.search)}`;
    return NextResponse.redirect(loginUrl);
  }

  return response;
}
