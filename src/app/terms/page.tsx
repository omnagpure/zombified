// Terms of Use: /terms
// The rules for using Zombified. If you change the rules, update this page
// and LEGAL_UPDATED in src/lib/site.ts.
import type { Metadata } from "next";
import Link from "next/link";
import LegalPage from "@/components/LegalPage";
import { CONTACT_EMAIL, MIN_AGE, SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms of Use",
  description: `The rules for reading and writing on ${SITE_NAME}.`,
  alternates: { canonical: "/terms" },
};

// Links to /contact (a mailto: link does nothing without an email app).
const mail = <Link href="/contact">{CONTACT_EMAIL}</Link>;

export default function TermsPage() {
  return (
    <LegalPage
      eyebrow="Camp rules"
      title="Terms of Use"
      summary={
        <ul className="list-disc space-y-1 pl-5">
          <li>Your stories stay yours. You let us show them on the site.</li>
          <li>Gore and horror are welcome, as fiction. Real threats, hate, sexual content involving minors and stolen work are not.</li>
          <li>Be decent in the comments. We can remove content and accounts that break the rules.</li>
          <li>The site is free and provided as it is.</li>
        </ul>
      }
    >
      <p>
        Welcome to {SITE_NAME}. By using the site, you agree to these terms and to our{" "}
        <Link href="/privacy">Privacy Policy</Link>. If you don&apos;t agree, please don&apos;t use the site.
      </p>

      <h2>1. Who can use {SITE_NAME}</h2>
      <p>
        Anyone can read published stories. To create an account you must be at least {MIN_AGE} years old, and
        if the law where you live requires it, have your parent or guardian&apos;s permission. Stories are
        horror fiction and may contain violence, gore and disturbing themes.
      </p>

      <h2>2. Your account</h2>
      <p>
        You sign in with your Google account. You&apos;re responsible for what happens under your account, so
        keep your Google account secure. One person, one account: don&apos;t share it or impersonate anyone.
        You can delete your account any time in <Link href="/settings">Settings</Link>.
      </p>

      <h2>3. Your stories belong to you</h2>
      <p>
        You keep the rights to everything you write and upload. By publishing on {SITE_NAME}, you give us
        permission to store, display and share it on the site and in previews (for example, when someone shares
        a link to your story). This permission is worldwide, free of charge, and lasts until you delete the
        content (allowing a short time for copies in caches and backups to clear). We won&apos;t sell your
        stories or publish them elsewhere without asking you.
      </p>
      <p>
        You promise that you have the right to post what you post: it&apos;s your own work, or you have
        permission, and cover images are yours or free to use.
      </p>

      <h2>4. Community rules</h2>
      <p>
        Zombie stories are scary by nature. Violence, gore and dark themes are fine <em>as fiction</em>. Tags
        help readers know what they&apos;re getting into. The following are <strong>not allowed</strong>:
      </p>
      <ul>
        <li>Sexual content involving minors, in any form. Zero tolerance; we report it to the authorities.</li>
        <li>Graphic sexual content.</li>
        <li>Threats or encouragement of real-world violence, self-harm or terrorism.</li>
        <li>Hate speech or harassment of real people or groups.</li>
        <li>Posting other people&apos;s private information.</li>
        <li>Copying someone else&apos;s work and passing it off as yours.</li>
        <li>Spam, advertising, scams, or links to malware.</li>
        <li>Anything illegal, or attempts to break, overload or abuse the site (including getting around rate limits).</li>
      </ul>

      <h2>5. Reports and moderation</h2>
      <p>
        Anyone signed in can report a story. A story reported by several different people is hidden
        automatically until we review it. We may hide or remove content, or suspend or delete accounts, that
        break these rules, at our discretion and without notice where needed to protect the community. Story
        authors can remove comments on their own stories.
      </p>

      <h2>6. Copyright complaints</h2>
      <p>
        If you believe something on {SITE_NAME} copies your work, email {mail} with: a link to the content,
        a description of your original work, and a statement that you own the rights. We&apos;ll review it and
        remove content that infringes.
      </p>

      <h2>7. The service</h2>
      <p>
        {SITE_NAME} is free. We may add features, change or remove them, show advertising in the future, or
        stop running the site. We do our best to keep it running and your work safe, but we can&apos;t promise
        it will always be available or error-free, so keep your own copies of stories you care about.
      </p>

      <h2>8. Disclaimer and limitation of liability</h2>
      <p>
        The site is provided &ldquo;as is&rdquo;, without warranties of any kind. Stories and comments are
        written by users and express their views, not ours. To the extent the law allows, we&apos;re not
        responsible for user content, or for indirect losses arising from your use of the site. Nothing in
        these terms limits rights you have under laws that can&apos;t be waived.
      </p>

      <h2>9. Changes to these terms</h2>
      <p>
        We may update these terms. We&apos;ll change the date at the top, and for important changes put a
        notice on the site. If you keep using {SITE_NAME} after a change, you accept the new terms.
      </p>

      <h2>10. Contact</h2>
      <p>Questions about these terms? Write to {mail}.</p>
    </LegalPage>
  );
}
