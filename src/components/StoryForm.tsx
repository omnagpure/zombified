"use client";
// The form used on both the "Write" page and the "Edit" page.
// It sends everything to a Server Action (createStory or updateStory), which
// validates it again and saves it.
import { useActionState, useState } from "react";
import type { StoryFormState } from "@/app/stories/actions";
import CoverUpload from "@/components/CoverUpload";
import StoryBody from "@/components/StoryBody";
import {
  BODY_MAX,
  SUGGESTED_TAGS,
  TAGS_MAX,
  TITLE_MAX,
  parseTags,
  type Story,
} from "@/lib/stories";

type Props = {
  userId: string;
  action: (prev: StoryFormState, formData: FormData) => Promise<StoryFormState>;
  story?: Story; // given when editing
};

export default function StoryForm({ userId, action, story }: Props) {
  // useActionState runs `action` on submit and gives us its result
  // (an error message) and whether it is still running (`pending`).
  const [state, formAction, pending] = useActionState(action, { error: null });

  // "Controlled" inputs: React keeps the values, so nothing you typed is lost
  // if saving fails.
  const [title, setTitle] = useState(story?.title ?? "");
  const [body, setBody] = useState(story?.body ?? "");
  const [tags, setTags] = useState(story?.tags.join(", ") ?? "");
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [uploading, setUploading] = useState(false);

  const busy = pending || uploading;
  const currentTags = parseTags(tags);

  function addTag(tag: string) {
    if (currentTags.includes(tag) || currentTags.length >= TAGS_MAX) return;
    setTags([...currentTags, tag].join(", "));
  }

  return (
    <form action={formAction} className="space-y-6">
      {state.error && (
        <p
          role="alert"
          className="animate-rise rounded-sm border-l-4 border-blood bg-blood/15 px-4 py-3 font-type text-sm text-blood-bright"
        >
          {state.error}
        </p>
      )}

      {/* Title */}
      <div>
        <label htmlFor="title" className="mb-1 block font-type text-xs uppercase tracking-[0.25em] text-muted">
          Title of entry
        </label>
        <input
          id="title"
          name="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={TITLE_MAX}
          required
          placeholder="The Last Bus Out of Town"
          className="w-full border-0 border-b-2 border-dashed border-edge bg-transparent px-0 py-2 font-type text-2xl text-paper outline-none transition-colors placeholder:text-muted/50 focus:border-blood focus-visible:outline-none sm:text-3xl"
        />
      </div>

      {/* Cover */}
      <CoverUpload
        userId={userId}
        initialUrl={story?.cover_url ?? null}
        onUploadingChange={setUploading}
      />

      {/* Body, with Write / Preview tabs */}
      <div>
        <div className="mb-1 flex items-end justify-between">
          <label htmlFor="body" className="font-type text-xs uppercase tracking-[0.25em] text-muted">
            Your story
          </label>
          <div className="flex gap-1 text-sm" role="tablist">
            {(["write", "preview"] as const).map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={`rounded-t-md px-3 py-1 font-type text-xs uppercase tracking-wider transition-colors ${
                  tab === t ? "paper text-ink" : "text-muted hover:text-foreground"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {/* The textarea stays in the page (just hidden) during preview, so
            its value is still sent with the form. */}
        <textarea
          id="body"
          name="body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          maxLength={BODY_MAX}
          required
          rows={18}
          placeholder={"It started with the sirens…\n\nTip: use **bold**, *italic*, and ## for headings."}
          className={`lined-dark w-full rounded-sm border border-edge px-4 py-3 font-serif text-[1.05rem] leading-8 outline-none transition-colors placeholder:text-muted/50 focus:border-blood ${
            tab === "preview" ? "hidden" : ""
          }`}
        />
        {tab === "preview" && (
          <div className="min-h-[20rem] rounded-sm border border-edge bg-surface px-4 py-4">
            {body.trim() ? (
              <StoryBody markdown={body} />
            ) : (
              <p className="text-muted">Nothing to preview yet.</p>
            )}
          </div>
        )}
        <p className="mt-1 text-right font-type text-xs text-muted">
          {body.length.toLocaleString("en")} / {BODY_MAX.toLocaleString("en")} · Markdown supported
        </p>
      </div>

      {/* Tags */}
      <div>
        <label htmlFor="tags" className="mb-1 block font-type text-xs uppercase tracking-[0.25em] text-muted">
          Tags <span className="normal-case tracking-normal">(up to {TAGS_MAX}, separated by commas)</span>
        </label>
        <input
          id="tags"
          name="tags"
          value={tags}
          onChange={(e) => setTags(e.target.value)}
          placeholder="outbreak, survival"
          className="w-full border-0 border-b-2 border-dashed border-edge bg-transparent px-0 py-2 font-type text-foreground outline-none transition-colors placeholder:text-muted/50 focus:border-blood focus-visible:outline-none"
        />
        <div className="mt-2 flex flex-wrap gap-2">
          {SUGGESTED_TAGS.filter((t) => !currentTags.includes(t)).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => addTag(t)}
              className="paper rounded-sm px-2.5 py-0.5 font-type text-xs text-ink transition-transform hover:-translate-y-0.5 hover:rotate-[-2deg]"
            >
              + {t}
            </button>
          ))}
        </div>
      </div>

      {/* Buttons. The clicked button's name/value ("intent") tells the server
          whether to publish or keep it as a draft. */}
      <div className="flex flex-col-reverse gap-3 border-t border-dashed border-edge pt-6 sm:flex-row sm:items-center sm:justify-end">
        <button
          type="submit"
          name="intent"
          value="draft"
          disabled={busy}
          className="btn-ghost disabled:opacity-50"
        >
          {story?.status === "published" ? "Unpublish (save as draft)" : "Save draft"}
        </button>
        <button
          type="submit"
          name="intent"
          value="publish"
          disabled={busy}
          className="btn-stamp"
        >
          {pending ? "Saving…" : story?.status === "published" ? "Save changes" : "Publish"}
        </button>
      </div>
    </form>
  );
}
