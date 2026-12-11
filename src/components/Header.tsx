// The top bar shown on every page.
// Signed out: shows a "Sign in" stamp button.
// Signed in: shows your Google avatar (linking to "My stories") and "Sign out".
import Link from "next/link";
import { signOut } from "@/app/auth/actions";
import Avatar from "@/components/Avatar";
import { getCurrentUser } from "@/lib/auth";

export default async function Header() {
  const user = await getCurrentUser();

  return (
    <header className="sticky top-0 z-30 border-b border-edge bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
        {/* Logo: typewriter letters with a blood smear behind them, and a
            light that flickers now and then */}
        <Link href="/" className="group relative flex items-center gap-2" aria-label="Zombified home">
          <span
            aria-hidden="true"
            className="absolute -inset-x-2 top-1/2 h-4 -translate-y-1/2 -skew-x-12 rounded-sm bg-blood/70 blur-[1px] transition-all duration-300 group-hover:bg-blood-bright/80 group-hover:-inset-x-3"
          />
          <span className="relative animate-flicker font-type text-xl uppercase tracking-[0.18em] text-paper sm:text-2xl">
            Zombified
          </span>
        </Link>

        <nav className="flex items-center gap-2 sm:gap-4">
          <Link
            href="/write"
            className="group flex items-center gap-1.5 rounded px-2 py-1 font-type text-sm uppercase tracking-wider text-muted transition-colors hover:text-toxic"
          >
            <PencilIcon />
            <span>Write</span>
          </Link>

          {user ? (
            <>
              {/* Your avatar links to your stories (drafts included) */}
              <Link
                href="/my-stories"
                title="My journal"
                className="flex items-center gap-2 rounded-full py-0.5 pl-0.5 pr-0.5 transition-colors hover:bg-surface sm:pr-3"
              >
                <Avatar name={user.displayName} url={user.avatarUrl} size={32} />
                <span className="hidden font-hand text-lg leading-none text-foreground sm:inline">
                  my journal
                </span>
              </Link>
              <form action={signOut}>
                <button type="submit" className="btn-ghost !px-2.5 !py-1.5 !text-xs">
                  Sign out
                </button>
              </form>
            </>
          ) : (
            <Link href="/login" className="btn-stamp !px-3 !py-1.5 text-xs">
              Sign in
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}

function PencilIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-4 w-4 transition-transform duration-300 group-hover:-rotate-12"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M16.9 3.6a2 2 0 0 1 2.8 0l.7.7a2 2 0 0 1 0 2.8L8.6 18.9 4 20l1.1-4.6L16.9 3.6z" />
      <path d="M14.5 6l3.5 3.5" />
    </svg>
  );
}
