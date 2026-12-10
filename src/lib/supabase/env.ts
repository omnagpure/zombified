// Reads the two public Supabase settings from .env.local.
// They are "public" on purpose: the anon key is safe in the browser because
// Row Level Security in the database decides what each user may do.
// (NEVER put the service_role key here or anywhere in this app.)

export function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    return null;
  }
  return { url, anonKey };
}

// Same as above, but throws a friendly error if the settings are missing.
export function requireSupabaseEnv() {
  const env = getSupabaseEnv();
  if (!env) {
    throw new Error(
      "Missing Supabase settings. Copy .env.example to .env.local and fill in " +
        "NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.",
    );
  }
  return env;
}
