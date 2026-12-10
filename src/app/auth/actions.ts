"use server";
// Server Actions for signing in and out. They run on the server when a
// <form action={...}> is submitted, so no extra browser JavaScript is needed.
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { safeNextPath } from "@/lib/auth";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

// Step 1 of Google sign-in: ask Supabase for the Google login URL and send
// the browser there. Google then sends the user back to /auth/callback.
export async function signInWithGoogle(formData: FormData) {
  const next = safeNextPath(formData.get("next")?.toString());

  if (!getSupabaseEnv()) {
    redirect("/login?error=not_configured");
  }

  // Work out our own address (http://localhost:3000 locally, the real domain
  // in production) so Google returns to the right place.
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const protocol =
    h.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
  const origin = h.get("origin") ?? `${protocol}://${host}`;

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  });

  if (error || !data.url) {
    console.error("Google sign-in failed to start:", error);
    redirect("/login?error=start_failed");
  }

  redirect(data.url);
}

// Sign out: clears the session cookies, then goes to the home page.
export async function signOut() {
  if (getSupabaseEnv()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/");
}
