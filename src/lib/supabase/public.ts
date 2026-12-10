// A Supabase client with NO login session, for reading public data
// (published stories, profiles) where we don't care who the visitor is:
// the sitemap and the share-preview images.
import { createClient } from "@supabase/supabase-js";
import { getSupabaseEnv } from "./env";

export function createPublicClient() {
  const env = getSupabaseEnv();
  if (!env) return null;
  return createClient(env.url, env.anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
