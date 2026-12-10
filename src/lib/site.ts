// Site-wide settings.

export const SITE_NAME = "Zombified";
export const SITE_DESCRIPTION =
  "A survivor's journal of zombie stories. Write your own tale of the undead and read the most popular stories from the community.";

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
