import { useState } from "react";
import type { DocumentRecord } from "../lib/content";
import { parseColorSections } from "../lib/parseColors";
import Swatch from "../components/Swatch";
import CopyCss from "../components/CopyCss";
import CssCodeBlock from "../components/CssCodeBlock";
import MarkdownBody from "../components/MarkdownBody";
import { slugify } from "../lib/headings";
import { findNavItem } from "../lib/nav";
import { extractPurpose, extractSourceOfTruth } from "../lib/docSections";
import CopyMarkdownButton from "../components/CopyMarkdownButton";
import { getStandardMarkdown } from "../lib/markdownExport";

type ColorsPageProps = {
  doc: DocumentRecord;
  onNavigate: (path: string) => void;
};

function extractQuickCopy(markdown: string): string | null {
  const match = markdown.match(/```css\s*\n([\s\S]*?)```/);
  return match ? match[1].trim() : null;
}

export default function ColorsPage({ doc, onNavigate }: ColorsPageProps) {
  const nav = findNavItem(doc.path);
  const sections = parseColorSections(doc.content);
  const purpose = extractPurpose(doc.content);
  const source = extractSourceOfTruth(doc.content);
  const quickCopy = extractQuickCopy(doc.content);
  const [cssOpen, setCssOpen] = useState(false);

  // `source` is intentionally unused in the rendered output — the
  // source-of-truth path is not surfaced in the microsite.
  void source;

  return (
    <section className="page page--wide">
      <header className="page__header">
        <div className="page__header-row">
          <h1 className="page__title">{nav?.label ?? doc.title}</h1>
          <div className="page__header-actions">
            <CopyMarkdownButton
              getMarkdown={() => getStandardMarkdown("colors.md") ?? ""}
            />
          </div>
        </div>
        {purpose && <p className="page__lede">{purpose}</p>}
      </header>

      {sections.map((section) => (
        <section key={section.heading}>
          <h2 id={slugify(section.heading)} className="section-title">
            {section.heading}
          </h2>
          {section.intro && <p className="section-lede">{section.intro}</p>}

          <div className="swatch-grid">
            {section.tokens.map((token) => (
              <Swatch key={`${section.heading}-${token.name}`} token={token} />
            ))}
          </div>

          {section.notes && (
            <MarkdownBody
              markdown={section.notes}
              basePath={doc.path}
              onNavigate={onNavigate}
            />
          )}
        </section>
      ))}

      {quickCopy && (
        <section>
          <h2 id={slugify("Reference CSS")} className="section-title">
            Reference CSS
          </h2>
          <p className="section-lede">
            CSS custom properties covering the full system.
          </p>
          <div className="implementation-bar">
            <CopyCss css={quickCopy} label="CSS token block" />
            <button
              type="button"
              className="implementation-bar__toggle"
              aria-expanded={cssOpen}
              onClick={() => setCssOpen((v) => !v)}
            >
              {cssOpen ? "Hide CSS" : "Show CSS"}
            </button>
          </div>
          {cssOpen && (
            <div className="implementation-css">
              <CssCodeBlock code={quickCopy} />
            </div>
          )}
        </section>
      )}
    </section>
  );
}
