// Home page. For now it's a placeholder; the Popular / New / Top feeds
// arrive in Phase 4.
export default function HomePage() {
  return (
    <section className="py-16 text-center">
      <h1 className="font-serif text-4xl font-bold sm:text-5xl">
        The dead are <span className="text-blood">rising</span>.
      </h1>
      <p className="mx-auto mt-4 max-w-xl text-lg text-muted">
        Write your zombie story. Read the most popular tales from survivors
        around the world.
      </p>
      <p className="mt-10 text-sm text-toxic">
        Stories are coming soon…
      </p>
    </section>
  );
}
