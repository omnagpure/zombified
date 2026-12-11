// Site-wide settings.

export const SITE_NAME = "Zombified";
export const SITE_DESCRIPTION =
  "Read and write zombie stories. A community journal of outbreak tales, survival horror and life after the dead rose. Free to read, free to write.";

// Public contact address for privacy requests, copyright notices and
// questions (shown on the Privacy and Terms pages and in the footer).
export const CONTACT_EMAIL = "zombified.contact@gmail.com";

// "Support Zombified" (the /support page): readers send money by UPI
// (Google Pay, PhonePe, Paytm, BHIM...). Works for anyone with an Indian
// UPI app. UPI_NAME is the label shown in the UPI app; the app also shows
// the real bank account name, which a website can't change.
// If you change UPI_ID, also make a new QR image (see the command in
// src/app/support/page.tsx), because the QR has the ID inside it.
export const UPI_ID = "omnagpure447447@oksbi";
export const UPI_NAME = "Zombified";

// The "upi://" link: tapping it on a phone opens a UPI app with the payee
// filled in; the reader types the amount. Only pa (who to pay), pn (name)
// and cu (currency) are set: extra fields can make some apps refuse it.
// The ID is used as-is (not encoded): some UPI apps don't understand "%40"
// in place of "@".
export const UPI_PAY_LINK = `upi://pay?pa=${UPI_ID}&pn=${encodeURIComponent(UPI_NAME)}&cu=INR`;

// Minimum age to create an account (reading is open to everyone).
export const MIN_AGE = 13;

// When the Privacy Policy / Terms last changed. Update this whenever you edit them.
export const LEGAL_UPDATED = "11 December 2026";

// The site's public address, used for share previews and the sitemap.
// Set NEXT_PUBLIC_SITE_URL in production (e.g. https://zombified.example.com).
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(
  /\/+$/,
  "",
);

// Default share-preview image (a static file in /public).
export const OG_IMAGE = "/og-image.png";

// The (fictional) day the outbreak began. The home page shows how many days
// have passed since then, so it changes every day.
const OUTBREAK_DATE = Date.UTC(2019, 9, 31); // 31 Oct 2019 (months start at 0)

export function daysSinceOutbreak(now = Date.now()): number {
  return Math.floor((now - OUTBREAK_DATE) / 86_400_000);
}

// A small, repeatable "random" number from a text (e.g. a story id), so a
// card always gets the same tilt and the same case number.
export function hashString(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0; // always positive
}
