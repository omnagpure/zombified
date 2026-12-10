"use client";
// Heart button with a like counter.
// It updates the screen immediately ("optimistic update") and then saves on
// the server. If saving fails, it switches back.
import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { setLike } from "@/app/stories/like-actions";
import HeartIcon from "@/components/HeartIcon";

type Props = {
  storyId: string;
  initialLiked: boolean;
  initialCount: number;
  signedIn: boolean;
};

export default function LikeButton({ storyId, initialLiked, initialCount, signedIn }: Props) {
  const [liked, setLiked] = useState(initialLiked);
  const [count, setCount] = useState(initialCount);
  const [error, setError] = useState(false);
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
    setError(false);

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
        setError(true);
      }
    });
  }

  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={handleClick}
        disabled={pending}
        aria-pressed={liked}
        aria-label={liked ? "Unlike this story" : "Like this story"}
        className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
          liked
            ? "border-blood bg-blood/15 text-blood-bright"
            : "border-edge text-muted hover:border-blood hover:text-foreground"
        }`}
      >
        <HeartIcon filled={liked} />
        <span>{count.toLocaleString("en")}</span>
        <span className="sr-only">likes</span>
      </button>
      {error && <span className="text-sm text-blood-bright">Couldn&apos;t save. Try again.</span>}
    </div>
  );
}
