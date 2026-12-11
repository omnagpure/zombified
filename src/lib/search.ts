// Search text helpers. Safe to use on the server and in the browser.

export const SEARCH_MAX = 100; // longest search text we accept

// Cleans what someone typed: one line, no extra spaces, at most SEARCH_MAX.
export function cleanSearch(raw: string | string[] | undefined): string {
  const text = Array.isArray(raw) ? raw[0] : raw;
  return (text ?? "").replace(/\s+/g, " ").trim().slice(0, SEARCH_MAX);
}
