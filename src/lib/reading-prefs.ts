// Reading comfort settings: text size, story font, and background effects.
//
// They are stored in small cookies in the visitor's browser (no account
// needed, nothing saved in the database). The root layout reads them on
// the server and puts them on the <html> tag as data attributes, e.g.
// <html data-text="lg" data-font="sans" data-fx="off">, and globals.css
// does the rest. Because the server already knows them, the page never
// "flashes" the default style first.
//
// Safe to use on the server and in the browser.

export const TEXT_SIZES = ["sm", "md", "lg", "xl"] as const;
export const FONTS = ["serif", "sans"] as const;
export const EFFECTS = ["on", "off"] as const;

export type TextSize = (typeof TEXT_SIZES)[number];
export type Font = (typeof FONTS)[number];
export type Effects = (typeof EFFECTS)[number];

export type ReadingPrefs = { text: TextSize; font: Font; fx: Effects };

export const DEFAULT_PREFS: ReadingPrefs = { text: "md", font: "serif", fx: "on" };

// Cookie names. Each one is also the data attribute name on <html>.
export const PREF_COOKIES = { text: "zf_text", font: "zf_font", fx: "zf_fx" } as const;

// Turns raw cookie values into safe settings: anything unexpected becomes
// the default (so a tampered cookie can't inject anything into the page).
export function parsePrefs(get: (name: string) => string | undefined): ReadingPrefs {
  const pick = <T extends string>(allowed: readonly T[], value: string | undefined, fallback: T): T =>
    allowed.includes(value as T) ? (value as T) : fallback;
  return {
    text: pick(TEXT_SIZES, get(PREF_COOKIES.text), DEFAULT_PREFS.text),
    font: pick(FONTS, get(PREF_COOKIES.font), DEFAULT_PREFS.font),
    fx: pick(EFFECTS, get(PREF_COOKIES.fx), DEFAULT_PREFS.fx),
  };
}

// The data attributes for <html>. Defaults are left out to keep it tidy.
export function prefsToDataAttributes(prefs: ReadingPrefs): Record<string, string> {
  const attrs: Record<string, string> = {};
  if (prefs.text !== DEFAULT_PREFS.text) attrs["data-text"] = prefs.text;
  if (prefs.font !== DEFAULT_PREFS.font) attrs["data-font"] = prefs.font;
  if (prefs.fx !== DEFAULT_PREFS.fx) attrs["data-fx"] = prefs.fx;
  return attrs;
}
