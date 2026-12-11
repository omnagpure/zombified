// A search box that goes to /search?q=... (a normal GET form: no
// JavaScript needed). Used in the top bar, the phone menu and the search page.
import { SEARCH_MAX } from "@/lib/search";

export default function SearchForm({
  defaultValue = "",
  size = "small",
  autoFocus = false,
}: {
  defaultValue?: string;
  size?: "small" | "large";
  autoFocus?: boolean;
}) {
  const large = size === "large";
  return (
    <form action="/search" method="get" role="search" className="relative">
      <label htmlFor={large ? "search-large" : undefined} className="sr-only">
        Search stories
      </label>
      <input
        id={large ? "search-large" : undefined}
        type="search"
        name="q"
        defaultValue={defaultValue}
        maxLength={SEARCH_MAX}
        autoFocus={autoFocus}
        aria-label={large ? undefined : "Search stories"}
        placeholder={large ? "Search titles and stories…" : "Search…"}
        className={`w-full rounded-sm border border-edge bg-surface/80 pr-10 text-foreground outline-none transition-colors placeholder:text-muted/60 focus:border-toxic ${
          large ? "px-4 py-3 font-serif text-lg" : "px-3 py-1.5 font-type text-sm"
        }`}
      />
      <button
        type="submit"
        aria-label="Search"
        className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted hover:text-toxic"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className={large ? "h-5 w-5" : "h-4 w-4"} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
      </button>
    </form>
  );
}
