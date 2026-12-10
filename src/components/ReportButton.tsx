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
      <p className="font-hand text-2xl text-toxic" role="status">
        thanks, survivor. we&apos;ll take a look.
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
        className="font-type text-xs uppercase tracking-[0.2em] text-muted underline-offset-4 hover:text-blood-bright hover:underline"
      >
        ⚑ Report story
      </button>

      {open && (
        <form action={formAction} className="paper paper-manila mt-4 animate-rise space-y-4 rounded-sm p-5 text-ink">
          <fieldset>
            <legend className="mb-3 font-type text-sm uppercase tracking-wider">Incident report: what&apos;s wrong?</legend>
            <div className="space-y-2">
              {REPORT_REASONS.map((r) => (
                <label key={r.value} className="flex cursor-pointer items-center gap-2 text-sm">
                  <input type="radio" name="reason" value={r.value} required className="accent-blood" />
                  {r.label}
                </label>
              ))}
            </div>
          </fieldset>

          <div>
            <label htmlFor="report-details" className="mb-1 block font-type text-sm uppercase tracking-wider">
              Details <span className="normal-case text-ink-muted">(optional)</span>
            </label>
            <textarea
              id="report-details"
              name="details"
              rows={3}
              maxLength={REPORT_DETAILS_MAX}
              className="w-full rounded-sm border border-ink/30 bg-paper/70 px-3 py-2 text-sm text-ink outline-none focus:border-blood"
            />
          </div>

          {state.status === "error" && (
            <p role="alert" className="text-sm font-medium text-blood">
              {state.message}
            </p>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-3 py-1.5 font-type text-xs uppercase tracking-wider text-ink-muted hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={pending}
              className="btn-stamp !py-1.5 text-xs"
            >
              {pending ? "Sending…" : "Send report"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
