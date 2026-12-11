// Edit page: /stories/<id>/edit. Only the story's author can open it.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { updateStory } from "@/app/stories/actions";
import StoryForm from "@/components/StoryForm";
import { requireUser } from "@/lib/auth";
import { getStory } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Edit story",
  robots: { index: false },
};

export default async function EditStoryPage({
  params,
}: PageProps<"/stories/[id]/edit">) {
  const { id } = await params;
  const user = await requireUser(`/stories/${id}/edit`);

  const story = await getStory(id);
  // Missing, or someone else's story: pretend it doesn't exist.
  if (!story || story.author_id !== user.id) notFound();

  // .bind fills in the first argument (the story id) ahead of time.
  const action = updateStory.bind(null, story.id);

  return (
    <section className="mx-auto max-w-3xl">
      <header className="mb-8 animate-rise">
        <p className="font-type text-xs uppercase tracking-[0.3em] text-toxic">● Revising entry</p>
        <h1 className="mt-2 font-type text-3xl text-paper sm:text-4xl">Edit story</h1>
        <p className="mt-1 font-hand text-xl text-muted">forgot something? add it before it fades…</p>
      </header>
      <StoryForm userId={user.id} action={action} story={story} />
    </section>
  );
}
