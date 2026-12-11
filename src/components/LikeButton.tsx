"use client";
// Heart button with a like counter.
// It updates the screen immediately ("optimistic update") and then saves on
// the server. If saving fails, it switches back.
// Liking also plays a little animation: the heart pops and blood drops fly out.
import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { setLike } from "@/app/stories/like-actions";
import HeartIcon from "@/components/HeartIcon";
import { RATE_LIMIT_MESSAGES } from "@/lib/rate-limit";

type Props = {
  storyId: string;
  initialLiked: boolean;
  initialCount: number;
  signedIn: boolean;
};

// Directions (in degrees) the drops fly out in.
const DROP_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

export default function LikeButton({ storyId, initialLiked, initialCount, signedIn }: Props) {
  const [liked, setLiked] = useState(initialLiked);
  const [count, setCount] = useState(initialCount);
  const [error, setError] = useState<string | null>(null);
  // Changing this number restarts the animation (React re-creates the drops).
  const [burst, setBurst] = useState(0);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const pathname = usePathname();

  function handleClick() {
    // Signed out: go and sign in, then come back to this story.
    if (!signedIn) {
      router.push(`/login?next=${encodeURIComponent(pathname)}`);
      return;
    }

    const next = !liked;
    const before = { liked, count };
    // Update the screen right away...
    setLiked(next);
    setCount((c) => Math.max(0, c + (next ? 1 : -1)));
    setError(null);
    if (next) setBurst((b) => b + 1);

    // ...then save.
    startTransition(async () => {
      const result = await setLike(storyId, next);
      if (result.ok) {
        setLiked(result.liked);
        setCount(result.likesCount); // the real number from the database
      } else if (result.error === "signed_out") {
        router.push(`/login?next=${encodeURIComponent(pathname)}`);
      } else {
        setLiked(before.liked);
        setCount(before.count);
        setError(result.error === "rate_limited" ? RATE_LIMIT_MESSAGES.likes : "couldn't save, try again");
      }
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={handleClick}
        disabled={pending}
        aria-pressed={liked}
        aria-label={liked ? "Unlike this story" : "Like this story"}
        className={`group inline-flex items-center gap-2.5 rounded-full border-2 px-5 py-2.5 font-type text-sm uppercase tracking-wider transition-all duration-200 active:scale-95 ${
          liked
            ? "border-blood bg-blood/20 text-blood-bright shadow-[0_0_24px_-4px_rgb(224_53_59/0.6)]"
            : "border-edge text-muted hover:border-blood hover:text-foreground"
        }`}
      >
        <span className="relative inline-flex">
          <HeartIcon
            key={burst} // new key = animation plays again
            filled={liked}
            className={`h-6 w-6 transition-transform group-hover:scale-110 ${burst > 0 && liked ? "heart-pop" : ""}`}
          />
          {burst > 0 && liked && (
            <span key={`drops-${burst}`} aria-hidden="true">
              {DROP_ANGLES.map((a) => (
                <span key={a} className="drop" style={{ "--a": `${a}deg` } as React.CSSProperties} />
              ))}
            </span>
          )}
        </span>
        <span className="tabular-nums">{count.toLocaleString("en")}</span>
        <span className="sr-only">likes</span>
        <span aria-hidden="true">{liked ? "Liked" : "Like"}</span>
      </button>
      {error && <span role="alert" className="font-hand text-xl text-blood-bright">{error}</span>}
    </div>
  );
}
