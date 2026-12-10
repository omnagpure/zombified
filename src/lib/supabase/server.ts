// Supabase client for code that runs on the SERVER:
// Server Components, Server Actions and Route Handlers.
// Create a new one for every request (don't share it between requests).
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { requireSupabaseEnv } from "./env";

export async function createClient() {
  const { url, anonKey } = requireSupabaseEnv();
  const cookieStore = await cookies();

  return createServerClient(url, anonKey, {
    cookies: {
      // Give Supabase the request's cookies (this is where the session lives).
      getAll() {
        return cookieStore.getAll();
      },
      // Let Supabase save refreshed session cookies.
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Server Components are not allowed to set cookies. That's fine:
          // the proxy (src/proxy.ts) refreshes the session on every request.
        }
      },
    },
  });
}
