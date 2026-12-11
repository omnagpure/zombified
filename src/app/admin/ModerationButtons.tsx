"use client";
// The buttons under each story in the moderation queue.
import { useState, useTransition } from "react";
import { moderateStory, type ModerateAction } from "@/app/admin/actions";

// What each button says and (for risky ones) the question it asks first.
const BUTTONS: Record<ModerateAction, { label: string; confirm?: string; danger?: boolean }> = {
  hide: { label: "Hide" },
  restore: { label: "Restore" },
  dismiss: { label: "Dismiss reports" },
  delete: {
    label: "Delete",
    danger: true,
    confirm: "Delete this story for good? Its likes, reports and cover go too. This can't be undone.",
  },
};

export default function ModerationButtons({ storyId, hidden }: { storyId: string; hidden: boolean }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  // Hidden stories can be restored; visible ones can be hidden or cleared.
  const actions: ModerateAction[] = hidden ? ["restore", "delete"] : ["hide", "dismiss", "delete"];

  function run(action: ModerateAction) {
    const b = BUTTONS[action];
    if (b.confirm && !window.confirm(b.confirm)) return;
    setError(null);
    startTransition(async () => {
      const result = await moderateStory(storyId, action);
      if (!result.ok) setError(result.error);
      // On success the page refreshes itself (revalidatePath in the action).
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {actions.map((action) => (
        <button
          key={action}
          type="button"
          disabled={pending}
          onClick={() => run(action)}
          className={`rounded-sm border px-3 py-1 font-type text-xs uppercase tracking-wider transition-colors disabled:opacity-50 ${
            BUTTONS[action].danger
              ? "border-blood text-blood hover:bg-blood hover:text-paper"
              : "border-ink/30 text-ink hover:border-ink"
          }`}
        >
          {BUTTONS[action].label}
        </button>
      ))}
      {pending && <span className="font-hand text-lg text-ink-muted">working…</span>}
      {error && <span role="alert" className="font-type text-xs text-blood">{error}</span>}
    </div>
  );
}
