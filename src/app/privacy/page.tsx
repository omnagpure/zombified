// Privacy Policy: /privacy
// Written to match how Zombified actually works. If you add a new service
// (analytics, ads, email...), update this page and LEGAL_UPDATED in
// src/lib/site.ts BEFORE it goes live.
import type { Metadata } from "next";
import Link from "next/link";
import LegalPage from "@/components/LegalPage";
import { CONTACT_EMAIL, MIN_AGE, SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: `How ${SITE_NAME} collects, uses and protects your information.`,
  alternates: { canonical: "/privacy" },
};

// Links to /contact (a mailto: link does nothing without an email app).
const mail = <Link href="/contact">{CONTACT_EMAIL}</Link>;

export default function PrivacyPage() {
  return (
    <LegalPage
      eyebrow="Survivor records"
      title="Privacy Policy"
      summary={
        <ul className="list-disc space-y-1 pl-5">
          <li>We only get your name, email and picture from Google when you sign in.</li>
          <li>Your pen name, picture, stories and comments are public. Your email never is.</li>
          <li>No ads, no tracking, no selling your data. We use only the cookies the site needs.</li>
          <li>You can change your profile or delete your account any time in Settings.</li>
        </ul>
      }
    >
      <p>
        {SITE_NAME} (&ldquo;we&rdquo;, &ldquo;us&rdquo;) is a community website where people write and share
        zombie stories. This policy explains what information we collect, why, and the choices you have.
        Questions? Write to {mail}.
      </p>

      <h2>1. What we collect</h2>
      <p>
        <strong>Reading needs no account.</strong> If you only read stories, we don&apos;t ask you for anything.
      </p>
      <p>
        <strong>When you sign in with Google</strong>, Google shares with us your name, email address, profile
        picture and a Google account ID. We don&apos;t receive your Google password, and we don&apos;t ask for
        access to anything else in your Google account.
      </p>
      <p>
        <strong>What you create on the site:</strong> your pen name and bio, the stories you write (including
        drafts and cover images), your comments, the stories you like, and any reports you send about stories.
      </p>
      <p>
        <strong>Technical information:</strong> like almost every website, our hosting providers automatically
        process technical data such as your IP address, browser type and the pages requested, to deliver the
        site, keep it secure and fix errors. These logs are kept for a short time.
      </p>

      <h2>2. What is public</h2>
      <ul>
        <li>Your pen name, profile picture and bio (on your author page and next to your stories and comments).</li>
        <li>Your published stories, their cover images, and your comments.</li>
        <li>Like counts (the number of likes, not who liked what).</li>
      </ul>
      <p>
        <strong>Never public:</strong> your email address, your drafts, and the reports you send. Your pen name
        doesn&apos;t have to be your real name; you can change it in <Link href="/settings">Settings</Link>.
      </p>

      <h2>3. How we use your information</h2>
      <ul>
        <li>To sign you in and keep you signed in.</li>
        <li>To show your stories, comments and author page to readers.</li>
        <li>To run features like likes, feeds, search and draft saving.</li>
        <li>To keep the community safe: handling reports, removing content that breaks our rules, and preventing spam and abuse.</li>
        <li>To answer you when you contact us.</li>
      </ul>
      <p>
        We do <strong>not</strong> sell your personal information, and we don&apos;t send marketing emails.
      </p>

      <h2>4. Cookies and browser storage</h2>
      <p>We use only what the site needs to work:</p>
      <ul>
        <li><strong>Sign-in cookies</strong> keep you logged in. Without them, you couldn&apos;t sign in.</li>
        <li>
          <strong>Reading settings cookies</strong> (<code>zf_text</code>, <code>zf_font</code>, <code>zf_fx</code>)
          remember your text size, font and effects choices.
        </li>
        <li>
          <strong>Draft saving</strong>: while you write, a copy of your text is kept in your browser&apos;s local
          storage so it isn&apos;t lost if the page closes. It never leaves your device until you save.
        </li>
      </ul>
      <p>
        We don&apos;t use analytics or advertising cookies, and our fonts are served from our own site (no
        requests to Google Fonts). If we ever add advertising or analytics, we will update this policy
        <em> before</em> it starts and ask for your consent where the law requires it.
      </p>

      <h2>5. Services we rely on</h2>
      <p>We use a few trusted providers to run the site. They process data on our behalf:</p>
      <ul>
        <li><strong>Google</strong>: sign-in.</li>
        <li><strong>Supabase</strong>: our database, sign-in system and image storage.</li>
        <li><strong>Cloudflare</strong>: hosting and delivering the website.</li>
      </ul>
      <p>
        These providers may store data on servers in other countries. They protect it with their own
        security measures and legal safeguards.
      </p>

      <h2>6. How long we keep it</h2>
      <p>
        We keep your information while your account exists. When you delete your account (in{" "}
        <Link href="/settings">Settings</Link>), we delete your profile, stories, drafts, cover images, comments
        and likes. Reports you sent are kept without your name, so moderation history stays intact. Copies may
        remain in our providers&apos; backups and logs for a short time before they are overwritten.
      </p>

      <h2>7. Your choices and rights</h2>
      <ul>
        <li><strong>Change</strong> your pen name and bio any time in Settings.</li>
        <li><strong>Delete</strong> any story or comment you wrote, or your whole account, yourself.</li>
        <li><strong>Get a copy</strong> of your information, or ask us to correct or delete it, by emailing {mail}.</li>
      </ul>
      <p>
        Depending on where you live, you may have further rights under data protection laws (for example to
        object to or restrict processing, or to complain to your local data protection authority). We&apos;ll
        respond to requests within 30 days.
      </p>

      <h2>8. Children</h2>
      <p>
        You must be at least {MIN_AGE} years old to create an account. If you live somewhere that requires
        parental consent at an older age, you need your parent or guardian&apos;s permission. Stories here are
        horror fiction and may include violence and frightening themes. If you believe a child under {MIN_AGE}{" "}
        has an account, contact us and we will delete it.
      </p>

      <h2>9. Security</h2>
      <p>
        We protect your data with encrypted connections (HTTPS), database access rules that limit who can see
        and change what, and sign-in handled by Google. No system is perfectly secure, so please tell us at{" "}
        {mail} if you find a problem.
      </p>

      <h2>10. Changes to this policy</h2>
      <p>
        If we change this policy, we&apos;ll update the date at the top. For important changes, we&apos;ll put a
        notice on the site.
      </p>

      <h2>11. Contact</h2>
      <p>For anything about your privacy, write to {mail}.</p>
    </LegalPage>
  );
}
