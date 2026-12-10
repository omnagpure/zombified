// "Write a story" page. Only for signed-in users.
// The real story editor arrives in Phase 3; for now this page proves that
// protected routes work.
import type { Metadata } from "next";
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
    <section className="py-16 text-center">
      <h1 className="font-serif text-3xl font-bold">
        Welcome, <span className="text-toxic">{user.displayName}</span>
      </h1>
      <p className="mt-4 text-muted">
        The story editor is coming in the next phase. Sharpen your pencil.
      </p>
    </section>
  );
}
