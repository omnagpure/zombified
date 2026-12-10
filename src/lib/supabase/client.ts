// Supabase client for code that runs in the BROWSER ("use client" components),
// e.g. the like button or the sign-in button.
import { createBrowserClient } from "@supabase/ssr";
import { requireSupabaseEnv } from "./env";

export function createClient() {
  const { url, anonKey } = requireSupabaseEnv();
  // createBrowserClient stores the login session in cookies, so the server
  // can see who is signed in too.
  return createBrowserClient(url, anonKey);
}
