// The sign-in page: one "Continue with Google" button.
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { signInWithGoogle } from "@/app/auth/actions";
import { getCurrentUser, safeNextPath } from "@/lib/auth";
import { MIN_AGE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Sign in",
};

// Friendly text for each error code we put in the URL (?error=...).
const ERROR_MESSAGES: Record<string, string> = {
  not_configured:
    "Sign-in isn't set up yet: the Supabase settings in .env.local are empty.",
  start_failed: "Couldn't reach Google. The lines might be down; please try again.",
  callback_failed: "Sign-in was cancelled or took too long. Please try again.",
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
    // Designed as a "survivor registration card" from a relief camp.
    <section className="mx-auto max-w-md py-8 sm:py-14">
      <div className="paper relative -rotate-1 animate-rise rounded-sm px-6 pb-8 pt-10 sm:px-8">
        <span aria-hidden="true" className="tape -top-3 left-8 -rotate-3" />
        <span aria-hidden="true" className="tape -top-3 right-8 rotate-6" />

        <p className="font-type text-xs uppercase tracking-[0.3em] text-ink-muted">
          Relief camp · Form Z-1
        </p>
        <h1 className="mt-2 font-type text-2xl text-ink sm:text-3xl">Survivor registration</h1>

        {/* Fake form lines, just for looks */}
        <div aria-hidden="true" className="mt-6 flex gap-4">
          {/* Empty photo box with a "PENDING" stamp across it */}
          <div className="relative flex h-20 w-16 shrink-0 items-center justify-center border-2 border-dashed border-ink/30 font-hand text-ink-muted">
            photo
            <span className="stamp absolute -rotate-[18deg] bg-paper/60 text-[0.6rem] text-blood">Pending</span>
          </div>
          <div className="flex-1 space-y-3 pt-1 font-type text-xs text-ink-muted">
            <p className="border-b border-ink/30 pb-1">NAME: ____________</p>
            <p className="border-b border-ink/30 pb-1">STATUS: not bitten (yet)</p>
            <p className="border-b border-ink/30 pb-1">SKILLS: storytelling</p>
          </div>
        </div>

        <p className="mt-6 font-serif text-ink/85">
          Register to write your own stories, keep drafts, and leave a heart on the ones
          that kept you up at night. Reading is always free, no sign-in needed.
        </p>

        {errorMessage && (
          <p
            role="alert"
            className="mt-5 border-l-4 border-blood bg-blood/10 px-4 py-3 font-type text-sm text-blood"
          >
            {errorMessage}
          </p>
        )}

        <form action={signInWithGoogle} className="mt-6">
          {/* Where to go after signing in */}
          <input type="hidden" name="next" value={next} />
          <button
            type="submit"
            className="group inline-flex w-full items-center justify-center gap-3 rounded-sm border-2 border-ink bg-white px-4 py-3 font-type text-sm uppercase tracking-wider text-ink shadow-[4px_4px_0_var(--color-ink)] transition-all hover:-translate-y-0.5 hover:shadow-[6px_6px_0_var(--color-blood)] active:translate-y-0.5 active:shadow-[1px_1px_0_var(--color-ink)]"
          >
            <GoogleIcon />
            Continue with Google
          </button>
        </form>

        <p className="mt-5 font-type text-xs leading-relaxed text-ink-muted">
          By continuing, you confirm you are {MIN_AGE} or older and agree to our{" "}
          <Link href="/terms" className="underline hover:text-blood">Terms</Link> and{" "}
          <Link href="/privacy" className="underline hover:text-blood">Privacy Policy</Link>.
        </p>
        <p className="mt-3 font-hand text-lg leading-tight text-ink-muted">
          your email stays private. you can pick a pen name in settings.
        </p>
      </div>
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
