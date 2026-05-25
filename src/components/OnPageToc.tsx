import { useEffect, useState } from "react";
import type { HeadingEntry } from "../lib/headings";
import { buildHref } from "../lib/router";

type OnPageTocProps = {
  headings: HeadingEntry[];
  currentPath: string;
  /** "sticky" renders the right-rail sidebar (shown ≥ 1200px).
   *  "inline" renders a collapsed <details> disclosure at the top of
   *  the content (shown 720–1200px). CSS handles show/hide per width. */
  variant?: "sticky" | "inline";
};

export default function OnPageToc({
  headings,
  currentPath,
  variant = "sticky",
}: OnPageTocProps) {
  const [activeSlug, setActiveSlug] = useState<string>("");

  useEffect(() => {
    if (headings.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSlug(entry.target.id);
            break;
          }
        }
      },
      { rootMargin: "-40% 0px -55% 0px", threshold: 0 }
    );

    const elements = headings
      .map((heading) => document.getElementById(heading.slug))
      .filter((el): el is HTMLElement => Boolean(el));

    for (const element of elements) observer.observe(element);

    return () => observer.disconnect();
  }, [headings]);

  if (headings.length === 0) {
    return variant === "sticky" ? <aside className="app__toc" aria-hidden /> : null;
  }

  const items = (
    <ul className="toc__list">
      {headings.map((heading) => (
        <li key={heading.slug}>
          <a
            className="toc__item"
            href={buildHref(currentPath, heading.slug)}
            data-level={heading.level}
            data-active={activeSlug === heading.slug}
            onClick={(event) => {
              const target = document.getElementById(heading.slug);
              if (!target) return;
              event.preventDefault();
              const next = buildHref(currentPath, heading.slug);
              if (window.location.hash === next) {
                target.scrollIntoView({ behavior: "smooth", block: "start" });
                return;
              }
              window.location.hash = next;
            }}
          >
            {heading.text}
          </a>
        </li>
      ))}
    </ul>
  );

  if (variant === "inline") {
    return (
      <details className="app__toc-inline">
        <summary className="app__toc-inline__summary">
          <span>On this page</span>
          <span className="app__toc-inline__count">{headings.length}</span>
        </summary>
        <nav className="toc toc--inline" aria-label="On this page">
          {items}
        </nav>
      </details>
    );
  }

  return (
    <aside className="app__toc" aria-label="On this page">
      <nav className="toc">
        <div className="toc__label">On this page</div>
        {items}
      </nav>
    </aside>
  );
}
