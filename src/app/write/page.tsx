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
      <h1 className="mb-6 font-serif text-3xl font-bold">Write a story</h1>
      <StoryForm userId={user.id} action={createStory} />
    </section>
  );
}
