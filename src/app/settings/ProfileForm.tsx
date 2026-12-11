"use client";
// Pen name + bio form. Saved by the updateProfile Server Action, which
// checks everything again on the server.
import { useActionState, useState } from "react";
import { updateProfile, type ProfileFormState } from "@/app/settings/actions";
import { BIO_MAX, PEN_NAME_MAX, PEN_NAME_MIN } from "@/lib/profile";

export default function ProfileForm({
  initialName,
  initialBio,
}: {
  initialName: string;
  initialBio: string;
}) {
  const [state, formAction, pending] = useActionState<ProfileFormState, FormData>(
    updateProfile,
    { status: "idle" },
  );
  const [name, setName] = useState(initialName);
  const [bio, setBio] = useState(initialBio);

  return (
    <form action={formAction} className="space-y-6">
      <div>
        <label htmlFor="display_name" className="mb-1 block font-type text-xs uppercase tracking-[0.25em] text-muted">
          Pen name
        </label>
        <input
          id="display_name"
          name="display_name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          minLength={PEN_NAME_MIN}
          maxLength={PEN_NAME_MAX}
          required
          autoComplete="nickname"
          className="w-full border-0 border-b-2 border-dashed border-edge bg-transparent px-0 py-2 font-type text-2xl text-paper outline-none transition-colors focus:border-blood focus-visible:outline-none"
        />
        <p className="mt-1 font-hand text-lg text-muted">
          doesn&apos;t have to be your real name. many survivors don&apos;t use theirs.
        </p>
      </div>

      <div>
        <label htmlFor="bio" className="mb-1 block font-type text-xs uppercase tracking-[0.25em] text-muted">
          Bio <span className="normal-case tracking-normal">(optional)</span>
        </label>
        <textarea
          id="bio"
          name="bio"
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          maxLength={BIO_MAX}
          rows={3}
          placeholder="Night-shift nurse. Writes outbreak stories by torchlight."
          className="lined-dark w-full rounded-sm border border-edge px-4 py-3 font-serif text-[1.05rem] leading-8 outline-none transition-colors placeholder:text-muted/50 focus:border-blood"
        />
        <p className="mt-1 text-right font-type text-xs text-muted">
          {bio.length} / {BIO_MAX}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-4">
        {state.status === "saved" && !pending && (
          <p role="status" className="font-hand text-xl text-toxic">
            saved. your file is up to date.
          </p>
        )}
        {state.status === "error" && (
          <p role="alert" className="font-type text-sm text-blood-bright">
            {state.message}
          </p>
        )}
        <button type="submit" disabled={pending} className="btn-stamp">
          {pending ? "Saving…" : "Save profile"}
        </button>
      </div>
    </form>
  );
}
