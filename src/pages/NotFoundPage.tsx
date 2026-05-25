type NotFoundPageProps = {
  path: string;
  onHome: () => void;
};

export default function NotFoundPage({ path, onHome }: NotFoundPageProps) {
  return (
    <section className="page">
      <header className="page__header">
        <div className="page__eyebrow eyebrow">Not found</div>
        <h1 className="page__title">No document at that path</h1>
        <p className="page__lede">
          We couldn&rsquo;t find <code>{path}</code> in the generated content
          index. It may have been renamed or moved.
        </p>
        <p className="page__source">
          <button
            type="button"
            className="filter-chip"
            onClick={onHome}
            aria-pressed="false"
          >
            Return home
          </button>
        </p>
      </header>
    </section>
  );
}
