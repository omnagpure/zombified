// The top bar shown on every page.
// Signed out: shows a "Sign in" button.
// Signed in: shows your Google avatar, your name, and a "Sign out" button.
import Link from "next/link";
import { signOut } from "@/app/auth/actions";
import { getCurrentUser } from "@/lib/auth";

export default async function Header() {
  const user = await getCurrentUser();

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

          {user ? (
            <>
              <span className="flex items-center gap-2">
                <Avatar name={user.displayName} url={user.avatarUrl} />
                {/* Hide the name on small phones to save space */}
                <span className="hidden max-w-[10rem] truncate sm:inline">
                  {user.displayName}
                </span>
              </span>
              <form action={signOut}>
                <button
                  type="submit"
                  className="rounded-md border border-edge px-3 py-1.5 text-muted transition-colors hover:border-blood hover:text-foreground"
                >
                  Sign out
                </button>
              </form>
            </>
          ) : (
            <Link
              href="/login"
              className="rounded-md bg-blood px-3 py-1.5 font-medium text-white transition-colors hover:bg-blood-bright"
            >
              Sign in
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}

// Round profile picture, or the first letter of the name if there is no picture.
function Avatar({ name, url }: { name: string; url: string | null }) {
  if (url) {
    return (
      // A plain <img> is fine here: image optimization is switched off
      // (it's a paid feature on Cloudflare).
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={url}
        alt=""
        width={28}
        height={28}
        referrerPolicy="no-referrer" // Google avatars can fail to load without this
        className="h-7 w-7 rounded-full border border-edge object-cover"
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className="flex h-7 w-7 items-center justify-center rounded-full bg-blood text-xs font-bold text-white"
    >
      {name.charAt(0).toUpperCase()}
    </span>
  );
}
