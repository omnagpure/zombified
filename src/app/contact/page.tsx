// Contact: /contact
// A plain "mailto:" link does nothing on computers without an email app, so
// this page shows the address with a Copy button, a button that opens
// Gmail in the browser, and the mailto link for people who do have an app.
import type { Metadata } from "next";
import CopyEmailButton from "@/components/CopyEmailButton";
import { CONTACT_EMAIL, SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact",
  description: `How to reach the ${SITE_NAME} team.`,
  alternates: { canonical: "/contact" },
};

// Opens Gmail's "new message" screen in the browser, address filled in.
const gmailHref = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(CONTACT_EMAIL)}&su=${encodeURIComponent(`${SITE_NAME}: `)}`;

export default function ContactPage() {
  return (
    <section className="mx-auto max-w-lg py-6 sm:py-12">
      <div className="paper relative -rotate-1 animate-rise rounded-sm px-6 pb-8 pt-10 text-ink sm:px-8">
        <span aria-hidden="true" className="tape -top-3 left-8 -rotate-3" />
        <span aria-hidden="true" className="tape -top-3 right-8 rotate-6" />

        <p className="font-type text-xs uppercase tracking-[0.3em] text-ink-muted">Radio channel open</p>
        <h1 className="mt-2 font-type text-3xl">Contact us</h1>
        <p className="mt-4 font-serif leading-relaxed text-ink/85">
          Questions, privacy requests, copyright complaints, or a bug to report? Send a message to:
        </p>

        {/* The address itself, easy to select and copy by hand too */}
        <p className="mt-5 select-all break-all rounded-sm border-2 border-dashed border-ink/30 px-4 py-3 text-center font-type text-lg">
          {CONTACT_EMAIL}
        </p>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <CopyEmailButton email={CONTACT_EMAIL} />
          <a href={gmailHref} target="_blank" rel="noopener noreferrer" className="btn-stamp flex-1">
            Open in Gmail
          </a>
        </div>
        <p className="mt-3 text-center font-type text-xs text-ink-muted">
          Use a mail app?{" "}
          <a href={`mailto:${CONTACT_EMAIL}`} className="underline hover:text-blood">
            Open it here
          </a>
          .
        </p>

        <p className="mt-6 font-hand text-xl leading-tight text-ink-muted">
          we read everything. replies usually within a few days.
        </p>
      </div>
    </section>
  );
}
