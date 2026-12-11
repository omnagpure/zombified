// Shared story code: the Story type, form validation, and cover-image helpers.
// Safe to use on the server and in the browser (no secrets here).

// Limits. The database enforces the same ones (see the stories migration).
export const TITLE_MAX = 150;
export const BODY_MAX = 100_000;
export const TAGS_MAX = 5;
export const TAG_LENGTH_MAX = 24;
export const COVER_MAX_BYTES = 2 * 1024 * 1024; // 2 MB
export const COVER_TYPES = ["image/jpeg", "image/png", "image/webp"];

// Ideas shown under the tags box (people can type any tag).
export const SUGGESTED_TAGS = [
  "outbreak",
  "survival",
  "horror",
  "apocalypse",
  "romance",
  "comedy",
  "short",
  "series",
];

export type StoryStatus = "draft" | "published";

// One row from the `stories` table, plus the author's profile.
export type Story = {
  id: string;
  author_id: string;
  title: string;
  body: string;
  tags: string[];
  cover_url: string | null;
  status: StoryStatus;
  likes_count: number;
  comments_count: number;
  hidden: boolean; // true = taken down after reports (only the author sees it)
  published_at: string | null;
  created_at: string;
  updated_at: string;
  author: { id: string; display_name: string; avatar_url: string | null } | null;
};

// The columns to select, including the author.
// "profiles!author_id" means "the profile linked through the author_id
// column". We must say which link, because stories and profiles are ALSO
// connected through the likes table (who liked what).
export const STORY_SELECT =
  "id, author_id, title, body, tags, cover_url, status, likes_count, comments_count, hidden, published_at, created_at, updated_at, author:profiles!author_id(id, display_name, avatar_url)";

// --- Validation -------------------------------------------------------

export type StoryInput = {
  title: string;
  body: string;
  tags: string[];
  coverUrl: string | null;
  status: StoryStatus;
};

export type ValidationResult =
  | { ok: true; data: StoryInput }
  | { ok: false; error: string };

// Turns "Outbreak, Survival Horror,  !!" into ["outbreak", "survival-horror"].
export function parseTags(raw: string): string[] {
  const tags = raw
    .split(",")
    .map((t) =>
      t
        .trim()
        .toLowerCase()
        .replace(/\s+/g, "-") // spaces become dashes
        .replace(/[^a-z0-9-]/g, "") // only letters, numbers, dashes
        .replace(/-+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, TAG_LENGTH_MAX),
    )
    .filter((t) => t.length > 0);
  return [...new Set(tags)]; // remove duplicates
}

// True if `tag` looks exactly like a tag parseTags would produce. Used to
// check the tag in a /tags/<tag> address before querying the database.
export function isValidTag(tag: string): boolean {
  return tag.length <= TAG_LENGTH_MAX && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(tag);
}

// Checks everything a user typed. Runs on the SERVER before saving, because
// anything coming from a browser could have been tampered with.
export function validateStoryForm(
  formData: FormData,
  userId: string,
): ValidationResult {
  const title = String(formData.get("title") ?? "").trim();
  // Normalise Windows line endings so length checks match the database.
  const body = String(formData.get("body") ?? "").replace(/\r\n/g, "\n").trim();
  const tags = parseTags(String(formData.get("tags") ?? ""));
  const coverRaw = String(formData.get("cover_url") ?? "").trim();
  const status: StoryStatus =
    formData.get("intent") === "publish" ? "published" : "draft";

  if (!title) return { ok: false, error: "Please give your story a title." };
  if (title.length > TITLE_MAX)
    return { ok: false, error: `Title must be ${TITLE_MAX} characters or less.` };
  if (!body) return { ok: false, error: "Your story needs some words." };
  if (body.length > BODY_MAX)
    return {
      ok: false,
      error: `Story is too long (max ${BODY_MAX.toLocaleString("en")} characters).`,
    };
  if (tags.length > TAGS_MAX)
    return { ok: false, error: `Use at most ${TAGS_MAX} tags.` };

  // A cover must be a file the user uploaded to THEIR folder in our bucket.
  let coverUrl: string | null = null;
  if (coverRaw) {
    if (!isOwnCoverUrl(coverRaw, userId)) {
      return { ok: false, error: "That cover image isn't valid. Please upload it again." };
    }
    coverUrl = coverRaw;
  }

  return { ok: true, data: { title, body, tags, coverUrl, status } };
}

// --- Cover images -----------------------------------------------------

// Every public cover URL starts with this.
function coversBaseUrl(): string {
  const base = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/+$/, "");
  return `${base}/storage/v1/object/public/covers/`;
}

// The path inside the bucket ("<user id>/<file>.jpg") if the URL is one of
// our cover URLs, otherwise null.
export function coverPathFromUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const base = coversBaseUrl();
  if (!url.startsWith(base)) return null;
  const path = url.slice(base.length);
  // Only "folder/file.ext" with safe characters (no "..", no extra folders).
  if (!/^[0-9a-f-]{36}\/[A-Za-z0-9_-]+\.(jpg|jpeg|png|webp)$/.test(path)) return null;
  return path;
}

// Every image file starts with a few "magic" bytes that say what it really
// is, whatever its name or claimed type. Give this the first 12+ bytes of a
// file; it returns "image/jpeg", "image/png", "image/webp", or null if the
// file is something else (e.g. a renamed PDF or program).
export function detectImageType(bytes: Uint8Array): "image/jpeg" | "image/png" | "image/webp" | null {
  const at = (i: number, ...values: number[]) => values.every((v, j) => bytes[i + j] === v);
  if (at(0, 0xff, 0xd8, 0xff)) return "image/jpeg";
  if (at(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return "image/png";
  // WebP: "RIFF" ....  "WEBP"
  if (at(0, 0x52, 0x49, 0x46, 0x46) && at(8, 0x57, 0x45, 0x42, 0x50)) return "image/webp";
  return null;
}

// Server check when a story is saved: downloads the first bytes of the
// cover from storage and makes sure it really is an image of the type its
// file name says. This also catches files uploaded around the website,
// straight to Supabase. Returns true if the cover is fine.
export async function coverIsRealImage(url: string): Promise<boolean> {
  const path = coverPathFromUrl(url);
  if (!path) return false;
  try {
    // Range: ask for just the first 32 bytes, not the whole image.
    const res = await fetch(url, { headers: { Range: "bytes=0-31" }, cache: "no-store" });
    if (!res.ok) return false; // 200 or 206 are fine; 404 = no such file
    const bytes = new Uint8Array(await res.arrayBuffer()).slice(0, 32);
    const type = detectImageType(bytes);
    const ext = path.split(".").pop();
    const expected = ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";
    return type === expected;
  } catch (err) {
    console.error("coverIsRealImage failed:", err);
    return false;
  }
}

// True if the URL points into this user's own folder in the covers bucket.
export function isOwnCoverUrl(url: string, userId: string): boolean {
  const path = coverPathFromUrl(url);
  return path !== null && path.startsWith(`${userId}/`);
}

// Only show cover images that live in our bucket. (Users could put any URL
// in cover_url through the API; this stops us showing images from other sites.)
export function safeCoverUrl(url: string | null | undefined): string | null {
  return coverPathFromUrl(url) ? url! : null;
}

// --- Small display helpers ------------------------------------------

// Story ids are UUIDs. Checking the format first avoids a database error
// when someone types a random address like /stories/hello.
export function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

export function formatDate(iso: string | null): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

// About 230 words per minute.
export function readingMinutes(body: string): number {
  const words = body.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 230));
}

// --- Reports -----------------------------------------------------------

// Reasons shown in the "Report story" form. `value` is what gets saved.
export const REPORT_REASONS = [
  { value: "spam", label: "Spam or advertising" },
  { value: "hate", label: "Hateful or harassing" },
  { value: "sexual", label: "Sexual or explicit content" },
  { value: "violence-real", label: "Threats or real-world violence" },
  { value: "plagiarism", label: "Copied from someone else" },
  { value: "other", label: "Something else" },
] as const;

export const REPORT_DETAILS_MAX = 500;

// Story text as one plain line (Markdown symbols removed), cut to `max`
// characters. Used for search engine descriptions and share previews.
export function plainExcerpt(body: string, max: number): string {
  const text = body
    .replace(/[#*_>`~\[\]()]/g, "")
    .replace(/^-{3,}$/gm, "")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}
