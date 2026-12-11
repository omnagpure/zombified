// The top bar shown on every page.
//   Bigger screens: logo · Popular New Top Tags · search · Write · avatar menu (or Sign in)
//   Phones:         logo · Write · ☰ menu (with everything else inside)
import Link from "next/link";
import AccountMenu from "@/components/AccountMenu";
import MobileMenu from "@/components/MobileMenu";
import { NAV_LINKS } from "@/components/nav-links";
import SearchForm from "@/components/SearchForm";
import { getCurrentUser } from "@/lib/auth";
import { getDraftCount, getUnreadCount, isAdmin } from "@/lib/queries";

export default async function Header() {
  const user = await getCurrentUser();
  // Only ask the database about admin status, unread notifications and
  // drafts for signed-in visitors (all at once).
  const [admin, unread, drafts] = user
    ? await Promise.all([isAdmin(), getUnreadCount(), getDraftCount(user.id)])
    : [false, 0, 0];
  const menuUser = user
    ? { id: user.id, name: user.displayName, avatarUrl: user.avatarUrl, isAdmin: admin, unread, drafts }
    : null;

  return (
    <header className="sticky top-0 z-30 border-b border-edge bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
        <div className="flex items-center gap-8">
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

          {/* Main links (hidden on phones: they're in the ☰ menu there) */}
          <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
            {NAV_LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="rounded px-2.5 py-1 font-type text-sm uppercase tracking-wider text-muted transition-colors hover:text-foreground"
              >
                {l.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2 sm:gap-4">
          {/* Search: a box on wide screens, a magnifier link on medium ones */}
          <div className="hidden w-44 lg:block">
            <SearchForm />
          </div>
          <Link
            href="/search"
            aria-label="Search"
            className="hidden rounded p-1.5 text-muted transition-colors hover:text-toxic md:block lg:hidden"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
          </Link>

          {/* Support (wide screens only, to keep the bar uncluttered; it's
              also in the phone menu, the footer and at the end of stories) */}
          <Link
            href="/support"
            className="hidden rounded px-2 py-1 font-type text-sm uppercase tracking-wider text-muted transition-colors hover:text-blood-bright lg:block"
          >
            Support
          </Link>

          <Link
            href="/write"
            className="group flex items-center gap-1.5 rounded px-2 py-1 font-type text-sm uppercase tracking-wider text-muted transition-colors hover:text-toxic"
          >
            <PencilIcon />
            {/* On medium screens only the pencil shows, so everything fits */}
            <span className="md:sr-only lg:not-sr-only">Write</span>
          </Link>

          {/* Notification bell (signed in only), with the unread count */}
          {menuUser && (
            <Link
              href="/notifications"
              aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
              className="relative rounded p-1.5 text-muted transition-colors hover:text-toxic"
            >
              <BellIcon />
              {unread > 0 && (
                <span className="absolute -right-1 -top-0.5 flex h-[1.1rem] min-w-[1.1rem] items-center justify-center rounded-full bg-blood-bright px-1 font-type text-[0.65rem] leading-none text-paper">
                  {unread > 99 ? "99+" : unread}
                </span>
              )}
            </Link>
          )}

          {/* Bigger screens: avatar menu or Sign in */}
          <div className="hidden md:block">
            {menuUser ? (
              <AccountMenu user={menuUser} />
            ) : (
              <Link href="/login" className="btn-stamp !px-3 !py-1.5 text-xs">
                Sign in
              </Link>
            )}
          </div>

          {/* Phones: the ☰ menu */}
          <div className="md:hidden">
            <MobileMenu user={menuUser} />
          </div>
        </div>
      </div>
    </header>
  );
}

function BellIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </svg>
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
