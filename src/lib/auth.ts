// Small helpers for "who is signed in?" on the SERVER.
// Use these in Server Components, Server Actions and Route Handlers.
// (It uses server-only APIs like cookies, so it can't be imported in
// "use client" components.)
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export type CurrentUser = {
  id: string;
  email: string | null;
  displayName: string;
  avatarUrl: string | null;
};

// Returns the signed-in user (with their profile), or null if signed out.
export async function getCurrentUser(): Promise<CurrentUser | null> {
  // The answer is different for every visitor, so never build this ahead of
  // time: always wait for a real request.
  await connection();

  // Supabase not configured yet (empty .env.local): treat everyone as signed out.
  if (!getSupabaseEnv()) return null;

  const supabase = await createClient();

  // getClaims() checks the login token is genuine. Never trust
  // getSession() on the server for this: it doesn't verify the token.
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims) return null;

  // Google's name/photo, used as a fallback if the profile row is missing.
  const meta = (claims.user_metadata ?? {}) as Record<string, unknown>;

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, avatar_url")
    .eq("id", claims.sub)
    .maybeSingle();

  return {
    id: claims.sub,
    email: typeof claims.email === "string" ? claims.email : null,
    displayName:
      profile?.display_name ??
      (typeof meta.full_name === "string" ? meta.full_name : null) ??
      "Survivor",
    avatarUrl:
      profile?.avatar_url ??
      (typeof meta.avatar_url === "string" ? meta.avatar_url : null),
  };
}

// For pages that need a signed-in user. If nobody is signed in, sends them to
// the login page, and back to `returnTo` afterwards.
export async function requireUser(returnTo: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect(`/login?next=${encodeURIComponent(returnTo)}`);
  }
  return user;
}

// Only allow redirects to pages on OUR site (e.g. "/write"), never to another
// website ("https://evil.com" or "//evil.com"). Anything else goes home.
export function safeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) {
    return "/";
  }
  return next;
}
