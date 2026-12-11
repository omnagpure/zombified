"use client";
// The ☰ button in the top bar on phones. Opens a panel under the bar with
// every link: feeds, tags, writing, and your account.
import Link from "next/link";
import { useEffect, useState } from "react";
import { signOut } from "@/app/auth/actions";
import { DraftBadge, type MenuUser } from "@/components/AccountMenu";
import Avatar from "@/components/Avatar";
import { NAV_LINKS } from "@/components/nav-links";
import SearchForm from "@/components/SearchForm";

export default function MobileMenu({ user }: { user: MenuUser | null }) {
  const [open, setOpen] = useState(false);

  // Escape closes it.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const close = () => setOpen(false);
  const linkClass =
    "block rounded-sm px-3 py-2.5 font-type text-base uppercase tracking-wider text-foreground hover:bg-surface hover:text-toxic";

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={open ? "Close menu" : "Open menu"}
        className="flex h-10 w-10 items-center justify-center rounded text-foreground hover:bg-surface"
      >
        {/* Three lines that turn into an X */}
        <span aria-hidden="true" className="relative block h-4 w-5">
          <span className={`absolute left-0 h-0.5 w-5 bg-current transition-all ${open ? "top-[7px] rotate-45" : "top-0"}`} />
          <span className={`absolute left-0 top-[7px] h-0.5 w-5 bg-current transition-opacity ${open ? "opacity-0" : ""}`} />
          <span className={`absolute left-0 h-0.5 w-5 bg-current transition-all ${open ? "top-[7px] -rotate-45" : "top-[14px]"}`} />
        </span>
      </button>

      {open && (
        <>
          {/* Dark backdrop: tap it to close */}
          <div aria-hidden="true" onClick={close} className="fixed inset-0 top-16 z-20 bg-black/60" />

          <nav
            id="mobile-menu"
            aria-label="Menu"
            className="absolute inset-x-0 top-16 z-30 max-h-[calc(100dvh-4rem)] animate-rise overflow-y-auto border-b border-edge bg-background px-4 pb-6 pt-3"
          >
            <div className="mb-3">
              <SearchForm />
            </div>
            <ul>
              {NAV_LINKS.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} onClick={close} className={linkClass}>
                    {l.label} <span className="ml-1 font-hand text-lg normal-case tracking-normal text-muted">{l.note}</span>
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/write" onClick={close} className={`${linkClass} text-toxic`}>
                  ✎ Write a story
                </Link>
              </li>
              <li>
                <Link href="/support" onClick={close} className={linkClass}>
                  Support <span className="ml-1 font-hand text-lg normal-case tracking-normal text-muted">keep the lights on</span>
                </Link>
              </li>
            </ul>

            <div className="mt-3 border-t border-dashed border-edge pt-3">
              {user ? (
                <>
                  <div className="flex items-center gap-3 px-3 py-2">
                    <Avatar name={user.name} url={user.avatarUrl} size={36} />
                    <span className="truncate font-hand text-xl text-foreground">{user.name}</span>
                  </div>
                  <ul>
                    <li>
                      <Link href="/notifications" onClick={close} className={linkClass}>
                        Notifications
                        {user.unread > 0 && (
                          <span className="ml-2 rounded-full bg-blood-bright px-2 py-0.5 text-xs text-paper">{user.unread}</span>
                        )}
                      </Link>
                    </li>
                    <li>
                      <Link href="/my-stories" onClick={close} className={linkClass}>
                        My journal
                        <DraftBadge count={user.drafts} />
                      </Link>
                    </li>
                    <li><Link href={`/authors/${user.id}`} onClick={close} className={linkClass}>My public page</Link></li>
                    <li><Link href="/settings" onClick={close} className={linkClass}>Settings</Link></li>
                    {user.isAdmin && (
                      <li><Link href="/admin" onClick={close} className={`${linkClass} text-blood-bright`}>⚑ Admin</Link></li>
                    )}
                  </ul>
                  <form action={signOut}>
                    <button type="submit" className={`${linkClass} w-full text-left text-blood-bright`}>
                      Sign out
                    </button>
                  </form>
                </>
              ) : (
                <Link href="/login" onClick={close} className="btn-stamp w-full">
                  Sign in
                </Link>
              )}
            </div>
          </nav>
        </>
      )}
    </>
  );
}
