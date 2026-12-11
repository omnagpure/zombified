// Comments: limits and validation. Safe on the server and in the browser.

export const COMMENT_MAX = 2000; // same as the database check

// Tidies a comment: Windows line endings -> \n, at most one blank line in
// a row, no spaces at the ends. Returns an error message if it's not OK.
export function cleanComment(raw: string): { ok: true; body: string } | { ok: false; error: string } {
  const body = raw.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  if (!body) return { ok: false, error: "Write something first." };
  if (body.length > COMMENT_MAX)
    return { ok: false, error: `Comments can be at most ${COMMENT_MAX.toLocaleString("en")} characters.` };
  return { ok: true, body };
}
