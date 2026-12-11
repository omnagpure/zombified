"use client";
// Follow / Following button. Updates at once, then saves on the server
// (and switches back if saving fails).
import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { setFollow } from "@/app/authors/follow-actions";
import { RATE_LIMIT_MESSAGES } from "@/lib/rate-limit";

type Props = {
  authorId: string;
  initialFollowing: boolean;
  signedIn: boolean;
  size?: "small" | "normal";
  onPaper?: boolean; // dark-ink colours for light paper backgrounds
};

export default function FollowButton({ authorId, initialFollowing, signedIn, size = "normal", onPaper = false }: Props) {
  const [following, setFollowing] = useState(initialFollowing);
  const [error, setError] = useState<string | null>(null);
  const [hover, setHover] = useState(false);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const pathname = usePathname();

  function handleClick() {
    if (!signedIn) {
      router.push(`/login?next=${encodeURIComponent(pathname)}`);
      return;
    }
    const next = !following;
    setFollowing(next);
    setError(null);
    startTransition(async () => {
      const result = await setFollow(authorId, next);
      if (result.ok) return;
      setFollowing(!next); // undo
      if (result.error === "signed_out") router.push(`/login?next=${encodeURIComponent(pathname)}`);
      else setError(result.error === "rate_limited" ? RATE_LIMIT_MESSAGES.follows : "couldn't save, try again");
    });
  }

  const small = size === "small";
  // When following, hovering shows "Unfollow" so it's clear what a click does.
  const label = following ? (hover ? "Unfollow" : "Following") : "+ Follow";

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={handleClick}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        disabled={pending}
        aria-pressed={following}
        className={`rounded-full border font-type uppercase tracking-wider transition-colors disabled:opacity-60 ${
          small ? "px-3 py-0.5 text-[0.7rem]" : "px-4 py-1.5 text-xs"
        } ${
          following
            ? onPaper
              ? "border-ink/50 text-ink hover:border-blood hover:text-blood"
              : "border-toxic/60 text-toxic hover:border-blood hover:text-blood-bright"
            : "border-blood bg-blood text-paper hover:bg-blood-bright"
        }`}
      >
        {label}
      </button>
      {error && (
        <span role="alert" className={`font-hand text-lg ${onPaper ? "text-blood" : "text-blood-bright"}`}>
          {error}
        </span>
      )}
    </span>
  );
}
