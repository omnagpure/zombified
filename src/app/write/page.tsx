// "Write a story" page. Only for signed-in users.
import type { Metadata } from "next";
import { createStory } from "@/app/stories/actions";
import StoryForm from "@/components/StoryForm";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Write a story",
};

export default async function WritePage() {
  // Signed out? requireUser sends you to /login and back here afterwards.
  // (The proxy already does this too; checking again here is the safe way,
  // because a page should never rely only on the proxy.)
  const user = await requireUser("/write");

  return (
    <section className="mx-auto max-w-3xl">
      <header className="mb-8 animate-rise">
        <p className="font-type text-xs uppercase tracking-[0.3em] text-toxic">● New entry</p>
        <h1 className="mt-2 font-type text-3xl text-paper sm:text-4xl">Write a story</h1>
        <p className="mt-1 font-hand text-xl text-muted">write it down before you forget…</p>
      </header>
      <StoryForm userId={user.id} action={createStory} />
    </section>
  );
}
