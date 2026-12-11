// Settings: /settings. Only for signed-in users.
//   1. Profile: pen name and bio (saved in the database)
//   2. Reading comfort: text size, font, effects (saved in this browser)
//   3. Danger zone: delete account
import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getProfile } from "@/lib/queries";
import { parsePrefs } from "@/lib/reading-prefs";
import DeleteAccountForm from "./DeleteAccountForm";
import ProfileForm from "./ProfileForm";
import ReadingSettings from "./ReadingSettings";

export const metadata: Metadata = {
  title: "Settings",
  robots: { index: false },
};

export default async function SettingsPage() {
  const user = await requireUser("/settings");
  const [profile, cookieStore] = await Promise.all([getProfile(user.id), cookies()]);
  const prefs = parsePrefs((name) => cookieStore.get(name)?.value);

  return (
    <div className="mx-auto max-w-2xl">
      <header className="mb-10 animate-rise">
        <p className="font-type text-xs uppercase tracking-[0.3em] text-toxic">● Survivor settings</p>
        <h1 className="mt-2 font-type text-3xl text-paper sm:text-4xl">Settings</h1>
        <Link href={`/authors/${user.id}`} className="font-hand text-xl text-muted hover:text-toxic">
          see how others see you →
        </Link>
      </header>

      <div className="space-y-14">
        <Section title="Your survivor file" note="what readers see on your stories and author page">
          <ProfileForm
            initialName={profile?.display_name ?? user.displayName}
            initialBio={profile?.bio ?? ""}
          />
        </Section>

        <Section title="Reading comfort" note="saved in this browser only">
          <ReadingSettings initial={prefs} />
        </Section>

        <Section title="Your stories" note="keep a copy somewhere safe">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="font-serif text-foreground/85">
              Download everything you&apos;ve written, drafts included, as one Markdown (.md) file.
              It opens in any text editor.
            </p>
            {/* A plain link: the server sends the file as a download. */}
            <a href="/api/my-stories/export" download className="btn-ghost shrink-0">
              ↓ Download my stories
            </a>
          </div>
        </Section>

        <Section title="Danger zone" note="there is no coming back from this one">
          <DeleteAccountForm />
        </Section>
      </div>
    </div>
  );
}

// A heading with a little handwritten note, then the section's content.
function Section({
  title,
  note,
  children,
}: {
  title: string;
  note: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h2 className="flex flex-wrap items-baseline gap-x-3 border-b border-dashed border-edge pb-2">
        <span className="font-type text-sm uppercase tracking-[0.25em] text-foreground">{title}</span>
        <span className="font-hand text-lg text-muted">{note}</span>
      </h2>
      <div className="mt-6">{children}</div>
    </section>
  );
}
