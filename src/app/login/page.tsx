// The sign-in page: one "Continue with Google" button.
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { signInWithGoogle } from "@/app/auth/actions";
import { getCurrentUser, safeNextPath } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Sign in",
};

// Friendly text for each error code we put in the URL (?error=...).
const ERROR_MESSAGES: Record<string, string> = {
  not_configured:
    "Sign-in isn't set up yet: the Supabase settings in .env.local are empty.",
  start_failed: "Couldn't reach Google. Please try again.",
  callback_failed: "Sign-in was cancelled or expired. Please try again.",
};

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const next = safeNextPath(typeof params.next === "string" ? params.next : null);
  const errorCode = typeof params.error === "string" ? params.error : null;
  const errorMessage = errorCode
    ? (ERROR_MESSAGES[errorCode] ?? "Something went wrong. Please try again.")
    : null;

  // Already signed in? Skip this page.
  if (await getCurrentUser()) {
    redirect(next);
  }

  return (
    <section className="mx-auto max-w-sm py-16 text-center">
      <h1 className="font-serif text-3xl font-bold">Join the survivors</h1>
      <p className="mt-3 text-muted">
        Sign in to write stories and like your favourites.
      </p>

      {errorMessage && (
        <p
          role="alert"
          className="mt-6 rounded-md border border-blood/50 bg-blood/10 px-4 py-3 text-sm text-blood-bright"
        >
          {errorMessage}
        </p>
      )}

      <form action={signInWithGoogle} className="mt-8">
        {/* Where to go after signing in */}
        <input type="hidden" name="next" value={next} />
        <button
          type="submit"
          className="inline-flex w-full items-center justify-center gap-3 rounded-md bg-foreground px-4 py-3 font-medium text-background transition-opacity hover:opacity-90"
        >
          <GoogleIcon />
          Continue with Google
        </button>
      </form>

      <p className="mt-6 text-xs text-muted">
        We only use your Google name and picture for your author profile.
      </p>
    </section>
  );
}

// Google's multi-colour "G" logo.
function GoogleIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className="h-5 w-5">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}
