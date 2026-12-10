"use client";
// "Report story" link that opens a small form underneath it.
import { usePathname, useRouter } from "next/navigation";
import { useActionState, useState } from "react";
import type { ReportState } from "@/app/stories/report-actions";
import { REPORT_DETAILS_MAX, REPORT_REASONS } from "@/lib/stories";

type Props = {
  signedIn: boolean;
  // reportStory with the story id already filled in (bound on the server)
  action: (prev: ReportState, formData: FormData) => Promise<ReportState>;
};

export default function ReportButton({ signedIn, action }: Props) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(action, { status: "idle" });
  const router = useRouter();
  const pathname = usePathname();

  if (state.status === "done") {
    return (
      <p className="text-sm text-toxic" role="status">
        Thanks for letting us know. We&apos;ll take a look.
      </p>
    );
  }

  function handleOpen() {
    if (!signedIn) {
      router.push(`/login?next=${encodeURIComponent(pathname)}`);
      return;
    }
    setOpen((o) => !o);
  }

  return (
    <div className="w-full">
      <button
        type="button"
        onClick={handleOpen}
        aria-expanded={open}
        className="text-sm text-muted underline-offset-4 hover:text-blood-bright hover:underline"
      >
        ⚑ Report story
      </button>

      {open && (
        <form action={formAction} className="mt-4 space-y-4 rounded-lg border border-edge bg-surface p-4">
          <fieldset>
            <legend className="mb-2 text-sm font-medium">What&apos;s wrong with this story?</legend>
            <div className="space-y-2">
              {REPORT_REASONS.map((r) => (
                <label key={r.value} className="flex items-center gap-2 text-sm">
                  <input type="radio" name="reason" value={r.value} required className="accent-blood" />
                  {r.label}
                </label>
              ))}
            </div>
          </fieldset>

          <div>
            <label htmlFor="report-details" className="mb-1 block text-sm font-medium">
              Details <span className="text-muted">(optional)</span>
            </label>
            <textarea
              id="report-details"
              name="details"
              rows={3}
              maxLength={REPORT_DETAILS_MAX}
              className="w-full rounded-md border border-edge bg-background px-3 py-2 text-sm outline-none focus:border-toxic"
            />
          </div>

          {state.status === "error" && (
            <p role="alert" className="text-sm text-blood-bright">
              {state.message}
            </p>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-md px-3 py-1.5 text-sm text-muted hover:text-foreground"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={pending}
              className="rounded-md bg-blood px-4 py-1.5 text-sm font-medium text-white hover:bg-blood-bright disabled:opacity-50"
            >
              {pending ? "Sending…" : "Send report"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
