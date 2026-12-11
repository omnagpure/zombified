// The column next to the story list on wide screens (below it on phones).
// Three scraps pinned to the desk: tags to browse, site stats, and a nudge
// to write. ("Survivors" = everyone who has signed up.)
import Link from "next/link";
import { getPopularTags, getSiteStats } from "@/lib/queries";

export default async function Sidebar({ currentTag }: { currentTag?: string }) {
  // Both queries at the same time.
  const [tags, stats] = await Promise.all([getPopularTags(), getSiteStats()]);

  return (
    // On wide screens it stays in view while you scroll the stories
    // (top-24 = just below the sticky header).
    <aside className="space-y-10 lg:sticky lg:top-24">
      {/* Browse by tag */}
      <section className="paper relative rotate-1 rounded-sm px-5 pb-5 pt-6 animate-rise">
        <span aria-hidden="true" className="tape -top-3 left-8 -rotate-3" />
        <h2 className="font-type text-xs uppercase tracking-[0.25em] text-ink-muted">Pick your nightmare</h2>
        {tags.length === 0 ? (
          <p className="mt-3 font-hand text-xl text-ink-muted">no tags yet…</p>
        ) : (
          <ul className="mt-3 flex flex-wrap gap-2">
            {tags.map(({ tag, count }) => {
              const active = tag === currentTag;
              return (
                <li key={tag}>
                  <Link
                    href={`/tags/${tag}`}
                    aria-current={active ? "page" : undefined}
                    className={`inline-flex items-baseline gap-1 rounded-sm border px-2 py-0.5 font-type text-xs transition-colors ${
                      active
                        ? "border-blood bg-blood text-paper"
                        : "border-ink/25 text-ink hover:border-blood hover:text-blood"
                    }`}
                  >
                    #{tag}
                    <span className={active ? "text-paper/80" : "text-ink-muted"}>{count}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Survivor stats, as a typed census sheet */}
      <section
        className="paper paper-manila relative -rotate-1 rounded-sm px-5 pb-5 pt-6 animate-rise"
        style={{ animationDelay: "100ms" }}
      >
        <span aria-hidden="true" className="tape -top-3 right-8 rotate-6" />
        <h2 className="font-type text-xs uppercase tracking-[0.25em] text-ink-muted">Survivor census</h2>
        <dl className="mt-3 space-y-2 font-type text-sm text-ink">
          <Stat label="Stories" value={stats.stories} />
          <Stat label="Survivors" value={stats.writers} />
          <Stat label="Hearts" value={stats.likes} />
        </dl>
      </section>

      {/* Nudge to write */}
      <section
        className="relative rounded-sm border border-dashed border-edge px-5 py-6 text-center animate-rise"
        style={{ animationDelay: "200ms" }}
      >
        <p className="font-hand text-2xl leading-tight text-foreground/85">
          Every survivor has a story. Nobody will remember yours unless you write it down.
        </p>
        <Link href="/write" className="btn-stamp mt-4">
          Write a story
        </Link>
      </section>
    </aside>
  );
}

// One "LABEL ........ 123" line.
function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-baseline gap-2">
      <dt className="text-ink-muted">{label.toUpperCase()}</dt>
      <span aria-hidden="true" className="flex-1 border-b border-dotted border-ink/40" />
      <dd className="text-lg">{value.toLocaleString("en")}</dd>
    </div>
  );
}
