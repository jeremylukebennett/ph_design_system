import { useMemo, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { DocumentRecord } from "../lib/content";
import { parseDecisions, type Decision } from "../lib/parseDecisions";
import { findNavItem } from "../lib/nav";

type DecisionsPageProps = {
  doc: DocumentRecord;
};

type Filter = "active" | "superseded" | "all";

const SUMMARY_FIELDS: Array<keyof Decision["sections"]> = [
  "Decision",
  "Rationale",
  "Supersedes",
  "Implications",
];

function formatDate(iso: string): string {
  if (iso === "TEMPLATE") return "Template";
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function DecisionsPage({ doc }: DecisionsPageProps) {
  const nav = findNavItem(doc.path);
  const allDecisions = useMemo(
    () => parseDecisions(doc.content).filter((d) => !d.isTemplate),
    [doc.content]
  );

  const [filter, setFilter] = useState<Filter>("active");

  const filtered = useMemo(() => {
    // Sort newest first by date
    const sorted = [...allDecisions].sort((a, b) =>
      a.date < b.date ? 1 : a.date > b.date ? -1 : 0
    );
    if (filter === "all") return sorted;
    if (filter === "active") return sorted.filter((d) => !d.supersededBy);
    return sorted.filter((d) => d.supersededBy);
  }, [allDecisions, filter]);

  const activeCount = allDecisions.filter((d) => !d.supersededBy).length;
  const supersededCount = allDecisions.length - activeCount;

  return (
    <section className="page page--wide">
      <header className="page__header">
        <h1 className="page__title">{nav?.label ?? doc.title}</h1>
        <p className="page__lede">
          Append-only decision log. Each decision is final unless a later entry
          explicitly supersedes it.
        </p>
      </header>

      <div className="decisions-toolbar">
        <button
          type="button"
          className="filter-chip"
          aria-pressed={filter === "active"}
          onClick={() => setFilter("active")}
        >
          Active · {activeCount}
        </button>
        <button
          type="button"
          className="filter-chip"
          aria-pressed={filter === "superseded"}
          onClick={() => setFilter("superseded")}
        >
          Superseded · {supersededCount}
        </button>
        <button
          type="button"
          className="filter-chip"
          aria-pressed={filter === "all"}
          onClick={() => setFilter("all")}
        >
          All · {allDecisions.length}
        </button>
        <span className="decisions-toolbar__count">
          Showing {filtered.length} of {allDecisions.length}
        </span>
      </div>

      {filtered.length === 0 ? (
        <div className="empty">No decisions match this filter.</div>
      ) : (
        <div className="decisions">
          {filtered.map((decision) => (
            <article className="decision" key={decision.id}>
              <div className="decision__head">
                <span className="decision__date">
                  {formatDate(decision.date)}
                </span>
                <h2 className="decision__title">{decision.title}</h2>
                {decision.supersededBy ? (
                  <span className="decision__status decision__status--superseded">
                    Superseded
                  </span>
                ) : (
                  <span className="decision__status decision__status--active">
                    Active
                  </span>
                )}
              </div>
              <dl className="decision__body">
                {SUMMARY_FIELDS.map((field) => {
                  const value = decision.sections[field];
                  if (!value) return null;
                  return (
                    <FragmentDef key={field} label={field} value={value} />
                  );
                })}
              </dl>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

function FragmentDef({ label, value }: { label: string; value: string }) {
  return (
    <>
      <dt>{label}</dt>
      <dd>
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{value}</ReactMarkdown>
      </dd>
    </>
  );
}
