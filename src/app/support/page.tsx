// Support Zombified: /support
// Readers can send a little money by UPI to help keep the site running.
//   Phones:    a button that opens their UPI app (Google Pay, PhonePe...)
//   Computers: a QR code to scan with their phone
//   Both:      the UPI ID with a Copy button, for typing it in by hand
//
// The QR image is a fixed file, public/support-upi-qr.svg. If UPI_ID changes
// (src/lib/site.ts), make a new one by running this in the project folder
// (one line; put the new ID after pa=):
//   npx -y -p qrcode@1.5.4 qrcode -t svg -e M -m 2 -d "#1a1410" -l "#f3ead8" -o public/support-upi-qr.svg "upi://pay?pa=NEW_ID&pn=Zombified&cu=INR"
import type { Metadata } from "next";
import CopyEmailButton from "@/components/CopyEmailButton";
import { SITE_NAME, UPI_ID, UPI_NAME, UPI_PAY_LINK } from "@/lib/site";

export const metadata: Metadata = {
  title: "Support Zombified",
  description: `${SITE_NAME} is free to read and free to write. Chip in by UPI to help keep the lights on.`,
  alternates: { canonical: "/support" },
};

export default function SupportPage() {
  return (
    <section className="mx-auto max-w-lg py-6 sm:py-12">
      <div className="paper relative rotate-1 animate-rise rounded-sm px-6 pb-8 pt-10 text-ink sm:px-8">
        <span aria-hidden="true" className="tape -top-3 left-8 -rotate-3" />
        <span aria-hidden="true" className="tape -top-3 right-8 rotate-6" />

        <p className="font-type text-xs uppercase tracking-[0.3em] text-ink-muted">Supply drop</p>
        <h1 className="mt-2 font-type text-3xl">Support {SITE_NAME}</h1>
        <p className="mt-4 font-serif leading-relaxed text-ink/85">
          {SITE_NAME} is free to read and free to write, with no paywalls. If a story kept you up at
          night, you can chip in any amount to help keep the lights on. Every bit helps, and it&apos;s
          completely optional.
        </p>

        {/* Phones: opens Google Pay / PhonePe / any UPI app, payee filled in.
            (On computers nothing can open this link, so it's hidden there.) */}
        <a href={UPI_PAY_LINK} className="btn-stamp mt-6 w-full md:hidden">
          Pay with a UPI app
        </a>

        {/* Computers (and phones too, below the button): scan the code */}
        <figure className="mt-6 flex flex-col items-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/support-upi-qr.svg"
            alt={`UPI QR code to pay ${UPI_NAME}`}
            width={220}
            height={220}
            className="h-[220px] w-[220px] rounded-sm border-2 border-dashed border-ink/30 p-2"
          />
          <figcaption className="mt-2 font-type text-xs uppercase tracking-[0.2em] text-ink-muted">
            Scan with any UPI app
          </figcaption>
        </figure>

        {/* The UPI ID itself, to type in by hand */}
        <p className="mt-6 select-all break-all rounded-sm border-2 border-dashed border-ink/30 px-4 py-3 text-center font-type text-lg">
          {UPI_ID}
        </p>
        <div className="mt-3 flex">
          <CopyEmailButton email={UPI_ID} label="Copy UPI ID" />
        </div>

        <p className="mt-6 font-type text-xs leading-relaxed text-ink-muted">
          UPI works with Indian UPI apps such as Google Pay, PhonePe, Paytm and BHIM. Your app
          shows the account holder&apos;s name before you pay; that&apos;s normal. Support is a
          gift: it doesn&apos;t buy anything, and it can&apos;t be refunded.
        </p>

        <p className="mt-6 font-hand text-xl leading-tight text-ink-muted">
          thank you, survivor. we&apos;ll keep the radio on.
        </p>
      </div>
    </section>
  );
}
