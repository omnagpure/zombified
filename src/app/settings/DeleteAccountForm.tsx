"use client";
// "Delete my account". The person has to type DELETE before the button
// works; the server checks that again before deleting anything.
import { useActionState, useState } from "react";
import { deleteAccount, type DeleteState } from "@/app/settings/actions";

export default function DeleteAccountForm() {
  const [state, formAction, pending] = useActionState<DeleteState, FormData>(deleteAccount, {
    error: null,
  });
  const [confirm, setConfirm] = useState("");
  const ready = confirm.trim() === "DELETE";

  return (
    <form action={formAction} className="rounded-sm border border-blood/60 bg-blood/10 px-5 py-5">
      <p className="font-serif text-foreground/90">
        This permanently deletes your account, <strong>all your stories</strong> (drafts too),
        their cover images, and your likes. It can&apos;t be undone, so download your stories first
        if you want to keep them.
      </p>

      <label htmlFor="confirm" className="mt-5 block font-type text-xs uppercase tracking-[0.2em] text-muted">
        Type <span className="text-blood-bright">DELETE</span> to confirm
      </label>
      <div className="mt-2 flex flex-col gap-3 sm:flex-row">
        <input
          id="confirm"
          name="confirm"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          autoComplete="off"
          spellCheck={false}
          className="flex-1 rounded-sm border border-edge bg-background px-3 py-2 font-type text-foreground outline-none focus:border-blood"
        />
        <button
          type="submit"
          disabled={!ready || pending}
          className="btn-stamp disabled:cursor-not-allowed disabled:opacity-40"
        >
          {pending ? "Deleting…" : "Delete my account"}
        </button>
      </div>

      {state.error && (
        <p role="alert" className="mt-3 font-type text-sm text-blood-bright">
          {state.error}
        </p>
      )}
    </form>
  );
}
