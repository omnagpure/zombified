// The root layout wraps EVERY page: it sets fonts, colors and the header.
import type { Metadata } from "next";
import { Inter, Lora } from "next/font/google";
import Header from "@/components/Header";
import "./globals.css";

// Clean sans-serif for the interface (buttons, menus, labels).
// next/font downloads fonts at build time and serves them from our own site,
// so there are no requests to Google when people visit.
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

// Readable serif for story text.
const lora = Lora({
  variable: "--font-lora",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Zombified: zombie stories by the community",
    template: "%s · Zombified", // e.g. "My Story · Zombified"
  },
  description:
    "Write and share zombie stories. Read the most popular tales of the undead.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${lora.variable} h-full`}>
      <body className="flex min-h-full flex-col font-sans antialiased">
        <Header />
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
          {children}
        </main>
        <footer className="border-t border-edge py-6 text-center text-sm text-muted">
          © {new Date().getFullYear()} Zombified. Stay alive out there.
        </footer>
      </body>
    </html>
  );
}
