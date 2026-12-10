"use client";
// "Delete" button that asks "Are you sure?" before deleting.
import { useTransition } from "react";
import { deleteStory } from "@/app/stories/actions";

export default function DeleteStoryButton({ storyId }: { storyId: string }) {
  const [pending, startTransition] = useTransition();

  function handleClick() {
    if (!window.confirm("Burn this story forever? This can't be undone.")) return;
    startTransition(async () => {
      await deleteStory(storyId);
    });
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={pending}
      className="btn-ghost hover:!border-blood hover:!text-blood-bright disabled:opacity-50"
    >
      {pending ? "Burning…" : "✕ Delete"}
    </button>
  );
}
