// The top bar shown on every page.
// In Phase 2 the "Sign in" button will become real Google sign-in,
// and show your avatar when you are signed in.
import Link from "next/link";

export default function Header() {
  return (
    <header className="sticky top-0 z-10 border-b border-edge bg-surface/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
        {/* Logo */}
        <Link
          href="/"
          className="font-serif text-xl font-bold tracking-wide text-blood transition-colors hover:text-blood-bright"
        >
          Zombified
        </Link>

        <nav className="flex items-center gap-3 text-sm sm:gap-4">
          <Link
            href="/write"
            className="text-muted transition-colors hover:text-toxic"
          >
            Write
          </Link>
          {/* Placeholder until Phase 2 (Auth) */}
          <button
            type="button"
            disabled
            title="Coming in Phase 2"
            className="rounded-md bg-blood px-3 py-1.5 font-medium text-white opacity-60"
          >
            Sign in
          </button>
        </nav>
      </div>
    </header>
  );
}
