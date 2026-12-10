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
      <h1 className="mb-6 font-serif text-3xl font-bold">Edit story</h1>
      <StoryForm userId={user.id} action={action} story={story} />
    </section>
  );
}
