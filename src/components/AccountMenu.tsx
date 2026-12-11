"use client";
// The avatar button in the top bar (bigger screens). Click it to open a
// small menu: My journal, My public page, Settings, Sign out.
// Closes when you click outside it, press Escape, or pick an item.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { signOut } from "@/app/auth/actions";
import Avatar from "@/components/Avatar";

export type MenuUser = {
  id: string;
  name: string;
  avatarUrl: string | null;
  isAdmin: boolean;
  unread: number; // unread notifications
  drafts: number; // unpublished stories
};

export default function AccountMenu({ user }: { user: MenuUser }) {
  const [open, setOpen] = useState(false);
  const wrapper = useRef<HTMLDivElement>(null);

  // While open: listen for outside clicks and the Escape key.
  useEffect(() => {
    if (!open) return;
    function onPointer(e: PointerEvent) {
      if (!wrapper.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <div ref={wrapper} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Account menu"
        className="flex items-center gap-2 rounded-full py-0.5 pl-0.5 pr-2 transition-colors hover:bg-surface"
      >
        <Avatar name={user.name} url={user.avatarUrl} size={32} />
        {/* Name only on wide screens; the bar gets crowded otherwise */}
        <span className="hidden max-w-[9rem] truncate font-hand text-lg leading-none text-foreground xl:inline">
          {user.name}
        </span>
        <span aria-hidden="true" className={`text-xs text-muted transition-transform ${open ? "rotate-180" : ""}`}>
          ▾
        </span>
      </button>

      {open && (
        // A scrap of paper hanging from the top bar
        <div
          role="menu"
          className="paper absolute right-0 top-full mt-3 w-56 rotate-1 animate-rise rounded-sm py-2 font-type text-sm text-ink"
        >
          <span aria-hidden="true" className="tape -top-3 left-1/2 w-14 -translate-x-1/2" />
          <MenuLink href="/my-stories" onClick={close}>
            My journal
            <DraftBadge count={user.drafts} />
          </MenuLink>
          <MenuLink href={`/authors/${user.id}`} onClick={close}>My public page</MenuLink>
          <MenuLink href="/settings" onClick={close}>Settings</MenuLink>
          {user.isAdmin && (
            <MenuLink href="/admin" onClick={close}>
              <span className="text-blood">⚑ Admin</span>
            </MenuLink>
          )}
          <div className="my-1 border-t border-dashed border-ink/25" />
          <form action={signOut}>
            <button type="submit" role="menuitem" className="block w-full px-4 py-2 text-left text-blood hover:bg-ink/5">
              Sign out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

// "2 drafts" label, shown only if there are any.
export function DraftBadge({ count }: { count: number }) {
  if (count === 0) return null;
  return (
    <span className="ml-2 rounded-sm border border-current px-1.5 py-px font-hand text-base normal-case tracking-normal opacity-80">
      {count} {count === 1 ? "draft" : "drafts"}
    </span>
  );
}

function MenuLink({ href, onClick, children }: { href: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <Link href={href} role="menuitem" onClick={onClick} className="block px-4 py-2 hover:bg-ink/5 hover:text-blood">
      {children}
    </Link>
  );
}
