// "← Previous · Page 2 · Next →" links, used under story lists.
import Link from "next/link";

export default function Pagination({
  page,
  hasMore,
  hrefFor,
}: {
  page: number;
  hasMore: boolean;
  hrefFor: (page: number) => string; // builds the link for a page number
}) {
  if (page <= 1 && !hasMore) return null; // only one page: show nothing

  const linkClass = "btn-ghost";
  return (
    <nav aria-label="Pages" className="mt-10 flex items-center justify-between">
      {page > 1 ? (
        <Link href={hrefFor(page - 1)} className={linkClass}>
          ← Previous
        </Link>
      ) : (
        <span />
      )}
      <span className="font-hand text-2xl text-muted">page {page}</span>
      {hasMore ? (
        <Link href={hrefFor(page + 1)} className={linkClass}>
          Next →
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}

// Reads ?page= safely: anything odd (missing, negative, "abc") becomes 1.
export function parsePage(value: string | string[] | undefined): number {
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 && n <= 1000 ? n : 1;
}
