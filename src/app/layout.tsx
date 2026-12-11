// The root layout wraps EVERY page: it sets fonts, colors, the header and footer.
import type { Metadata, Viewport } from "next";
import { Caveat, Inter, Lora, Special_Elite } from "next/font/google";
import { cookies } from "next/headers";
import Link from "next/link";
import Header from "@/components/Header";
import { parsePrefs, prefsToDataAttributes } from "@/lib/reading-prefs";
import { OG_IMAGE, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";
import "./globals.css";

// next/font downloads these fonts at build time and serves them from our own
// site, so visitors make no requests to Google.

// Clean sans-serif for small interface text (forms, hints).
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

// Readable serif for story text.
const lora = Lora({ variable: "--font-lora", subsets: ["latin"] });

// Typewriter: titles, labels, buttons, stamps.
const specialElite = Special_Elite({
  variable: "--font-special-elite",
  subsets: ["latin"],
  weight: "400",
});

// Handwriting: little notes scribbled in the margins.
const caveat = Caveat({ variable: "--font-caveat", subsets: ["latin"] });

export const metadata: Metadata = {
  // Lets Next.js turn relative image paths into full URLs for share previews.
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME}: zombie stories written by survivors`,
    template: `%s · ${SITE_NAME}`, // e.g. "My Story · Zombified"
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  // Share-preview image: public/og-image.png (1200×630). It's a plain file,
  // so Cloudflare serves it without running any code (free and instant).
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "en_US",
    images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: `${SITE_NAME}: a survivor's journal of zombie stories` }],
  },
  twitter: { card: "summary_large_image", images: [OG_IMAGE] },
};

export const viewport: Viewport = {
  themeColor: "#0c0b09", // colors the browser bar on phones
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Reading comfort settings (text size, font, effects) from the visitor's
  // cookies, as data attributes on <html>. See src/lib/reading-prefs.ts.
  const cookieStore = await cookies();
  const prefAttrs = prefsToDataAttributes(parsePrefs((name) => cookieStore.get(name)?.value));

  return (
    <html
      lang="en"
      {...prefAttrs}
      className={`${inter.variable} ${lora.variable} ${specialElite.variable} ${caveat.variable} h-full`}
    >
      {/* "atmosphere" adds the drifting fog and film grain (see globals.css) */}
      <body className="atmosphere relative flex min-h-full flex-col font-sans antialiased">
        {/* Lets keyboard users jump past the header */}
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-paper focus:px-3 focus:py-2 focus:text-ink"
        >
          Skip to content
        </a>
        <Header />
        <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:py-10">
          {children}
        </main>
        <footer className="mt-16 border-t border-dashed border-edge py-8 text-center">
          <p className="font-type text-xs uppercase tracking-[0.3em] text-muted">
            — Transmission ends —
          </p>
          <p className="mt-2 font-hand text-xl text-muted">
            stay quiet. stay alive. © {new Date().getFullYear()} Zombified
          </p>
          <nav aria-label="Legal" className="mt-4 flex justify-center gap-5 font-type text-xs uppercase tracking-[0.2em] text-muted">
            <Link href="/privacy" className="hover:text-toxic">Privacy</Link>
            <Link href="/terms" className="hover:text-toxic">Terms</Link>
            <Link href="/contact" className="hover:text-toxic">Contact</Link>
            <Link href="/support" className="hover:text-toxic">Support</Link>
          </nav>
        </footer>
      </body>
    </html>
  );
}
