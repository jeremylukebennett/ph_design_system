import { useEffect, useMemo, useRef, useState } from "react";
import { navBucketLabel, navItems, referenceNav } from "../lib/nav";
import { documents } from "../lib/content";
import { slugify } from "../lib/headings";

type CommandPaletteProps = {
  open: boolean;
  onClose: () => void;
  onNavigate: (path: string, section?: string) => void;
};

type Hit = {
  path: string;
  label: string;
  detail: string;
  bucket: string;
  score: number;
  /** When the query matches a sub-heading more strongly than the page
   *  itself, the slug of that heading so the result deep-links to it. */
  section?: string;
  /** The human-readable heading text behind `section`, shown in the
   *  result row so the reader sees where selecting it will land. */
  sectionLabel?: string;
};

function scoreMatch(query: string, haystack: string): number {
  if (!query) return 0;
  const q = query.toLowerCase();
  const h = haystack.toLowerCase();
  if (h === q) return 100;
  if (h.startsWith(q)) return 60;
  const idx = h.indexOf(q);
  if (idx >= 0) return 30 - Math.min(idx, 20);

  // Fuzzy: every query char must appear in order
  let pos = 0;
  for (const ch of q) {
    const found = h.indexOf(ch, pos);
    if (found === -1) return 0;
    pos = found + 1;
  }
  return 10;
}

export default function CommandPalette({
  open,
  onClose,
  onNavigate,
}: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [highlight, setHighlight] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery("");
      setHighlight(0);
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  const hits = useMemo<Hit[]>(() => {
    if (!query.trim()) {
      return referenceNav().map((item) => ({
        path: item.path,
        label: item.label,
        detail: item.description ?? item.path,
        bucket: navBucketLabel(item),
        score: 1,
      }));
    }

    const raw: Hit[] = documents
      .filter((doc) => navItems.some((n) => n.path === doc.path))
      .map((doc) => {
      const navMatch = navItems.find((n) => n.path === doc.path);
      const label = navMatch?.label ?? doc.title;
      const detail = navMatch?.description ?? doc.path;
      const bucket = navMatch ? navBucketLabel(navMatch) : "Document";

      const labelScore = scoreMatch(query, label);

      // Walk the document's sub-headings (its own H1 is skipped — that
      // is the page itself, not one of its sections). Two things come
      // out of this pass:
      //  - bestHeadingScore ranks the page. A precise per-heading match
      //    is a far sharper signal than fuzzy-matching every heading
      //    joined into one string, which floors unrelated docs at a
      //    similar score and buries the genuinely relevant page.
      //  - sectionHeading is the best heading that actually *contains*
      //    the query, used to deep-link the result straight to that
      //    section. Requiring containment (not just a score) keeps
      //    deep-links honest — a loose fuzzy match must not hijack
      //    navigation to an unrelated section.
      const queryLower = query.toLowerCase();
      let bestHeadingScore = 0;
      let sectionHeading = "";
      let sectionHeadingScore = 0;
      for (const heading of doc.headings) {
        if (heading === doc.title) continue;
        const headingScore = scoreMatch(query, heading);
        if (headingScore > bestHeadingScore) bestHeadingScore = headingScore;
        if (
          heading.toLowerCase().includes(queryLower) &&
          headingScore > sectionHeadingScore
        ) {
          sectionHeadingScore = headingScore;
          sectionHeading = heading;
        }
      }

      // Nav descriptions are short keyword lists ("Canva, PowerPoint,
      // Word"), so score the best-matching token as well as the whole
      // string — otherwise a keyword late in the list is unfairly
      // penalised by scoreMatch's position weighting.
      const description = navMatch?.description ?? "";
      const descTokens = description.split(/[\s,]+/).filter(Boolean);
      const descScore = Math.max(
        scoreMatch(query, description),
        ...descTokens.map((token) => scoreMatch(query, token))
      );

      const score =
        labelScore * 3 +
        scoreMatch(query, doc.title) * 2 +
        descScore * 2 +
        bestHeadingScore * 1.5 +
        scoreMatch(query, doc.headings.join(" ")) * 0.5 +
        scoreMatch(query, doc.path) +
        // light weight for full content so body matches still appear
        Math.min(scoreMatch(query, doc.content), 15);

      // Deep-link to a section only when the query matches a heading
      // more specifically than the page itself — otherwise a query that
      // is really the page name (e.g. "buttons") would jump past the
      // top of its own page. When it does, carry the heading text too
      // so the result row can show where selecting it will land.
      const section =
        sectionHeading && sectionHeadingScore > labelScore
          ? slugify(sectionHeading)
          : undefined;
      const sectionLabel = section ? sectionHeading : undefined;

      return {
        path: doc.path,
        label,
        detail,
        bucket,
        score,
        section,
        sectionLabel,
      };
    });

    return raw
      .filter((hit) => hit.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 20);
  }, [query]);

  useEffect(() => {
    if (highlight >= hits.length) setHighlight(0);
  }, [hits, highlight]);

  const choose = (hit: Hit) => {
    onNavigate(hit.path, hit.section);
    onClose();
  };

  if (!open) return null;

  return (
    <div
      className="palette-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Search standards"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="palette">
        <input
          ref={inputRef}
          type="text"
          className="palette__input"
          placeholder="Search by title, heading, or content…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setHighlight((h) => Math.min(h + 1, hits.length - 1));
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              setHighlight((h) => Math.max(h - 1, 0));
            } else if (event.key === "Enter") {
              event.preventDefault();
              const hit = hits[highlight];
              if (hit) choose(hit);
            }
          }}
        />

        {hits.length === 0 ? (
          <div className="palette__empty">No matches for “{query}”.</div>
        ) : (
          <ul className="palette__results" role="listbox">
            {hits.map((hit, index) => (
              <li
                key={hit.path}
                role="option"
                aria-selected={index === highlight}
                className="palette__result"
                onMouseEnter={() => setHighlight(index)}
                onClick={() => choose(hit)}
              >
                <div className="palette__result-top">
                  <span className="palette__result-title">
                    {hit.label}
                    {hit.sectionLabel && (
                      <span className="palette__result-section">
                        <span
                          className="palette__result-sep"
                          aria-hidden="true"
                        >
                          ›
                        </span>
                        {hit.sectionLabel}
                      </span>
                    )}
                  </span>
                  <span className="palette__badge">{hit.bucket}</span>
                </div>
                <small>{hit.detail}</small>
              </li>
            ))}
          </ul>
        )}

        <div className="palette__hint">
          <span>
            <span className="kbd">↑</span> <span className="kbd">↓</span> to navigate
          </span>
          <span>
            <span className="kbd">↵</span> to open
          </span>
          <span>
            <span className="kbd">Esc</span> to close
          </span>
        </div>
      </div>
    </div>
  );
}
