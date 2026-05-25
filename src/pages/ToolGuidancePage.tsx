import type { DocumentRecord } from "../lib/content";
import { findNavItem } from "../lib/nav";
import { slugify } from "../lib/headings";
import {
  extractBulletSection,
  extractPurpose,
  extractSection,
  stripLeadingH1,
} from "../lib/docSections";
import MarkdownBody from "../components/MarkdownBody";
import CopyMarkdownButton from "../components/CopyMarkdownButton";

type ToolGuidancePageProps = {
  doc: DocumentRecord;
  onNavigate: (path: string) => void;
};

/**
 * Tool guidance is one of the most-visited pages by non-designer
 * collaborators (PMs, marketers, ops). The page used to render via the
 * generic MarkdownPage fallback as a wall of bullet lists. This
 * enhanced version structures the same source-of-truth markdown into
 * scannable per-tool cards with the property-panel rhythm used
 * elsewhere in the system.
 */

type ToolBlock = {
  name: string;
  bullets: string[];
};

const TOOL_NAMES = ["Canva", "PowerPoint", "Word"] as const;

function parseTools(content: string): ToolBlock[] {
  return TOOL_NAMES.map((name) => ({
    name,
    bullets: extractBulletSection(content, `${name} workflow`),
  })).filter((tool) => tool.bullets.length > 0);
}

/** Strip the leading "Core standards" / tool / quick-reference / placeholder
 *  sections from the doc so we can render any remaining prose via
 *  MarkdownBody without duplicating what we already laid out as cards. */
function extractRemaining(content: string): string {
  let working = stripLeadingH1(content);
  const sectionsToStrip = [
    "Purpose",
    "Canva workflow",
    "PowerPoint workflow",
    "Word workflow",
    "Button and form direction (quick reference)",
    "Placeholder notes",
  ];
  for (const heading of sectionsToStrip) {
    const section = extractSection(working, heading);
    if (section === null) continue;
    // Find the heading line and strip from there until the next H2 (or EOF).
    const headingLine = `## ${heading}`;
    const idx = working.indexOf(headingLine);
    if (idx === -1) continue;
    const after = working.slice(idx + headingLine.length);
    const nextHeadingMatch = after.match(/\n## /);
    const end =
      nextHeadingMatch && nextHeadingMatch.index !== undefined
        ? idx + headingLine.length + nextHeadingMatch.index
        : working.length;
    working = working.slice(0, idx) + working.slice(end);
  }
  return working.trim();
}

export default function ToolGuidancePage({
  doc,
  onNavigate,
}: ToolGuidancePageProps) {
  const nav = findNavItem(doc.path);
  const purpose = extractPurpose(doc.content);
  const tools = parseTools(doc.content);
  const quickRefBullets = extractBulletSection(
    doc.content,
    "Button and form direction (quick reference)"
  );
  const placeholderSection = extractSection(doc.content, "Placeholder notes");
  const remaining = extractRemaining(doc.content);

  return (
    <section className="page page--wide">
      <header className="page__header">
        <div className="page__header-row">
          <h1 className="page__title">{nav?.label ?? doc.title}</h1>
          <div className="page__header-actions">
            <CopyMarkdownButton getMarkdown={() => doc.content} />
          </div>
        </div>
        {purpose && <p className="page__lede">{purpose}</p>}
      </header>

      {/* ---------- Tool workflows ---------- */}
      {tools.length > 0 && (
        <section>
          <h2 id={slugify("Tool workflows")} className="section-title">
            Tool workflows
          </h2>
          <p className="section-lede">
            Per-tool checklists for applying the brand standards in
            day-to-day production work. Each item is a rule to verify
            before the deliverable goes out.
          </p>
          <div className="tool-card-grid">
            {tools.map((tool) => (
              <article
                className="tool-card"
                key={tool.name}
                /* Anchor matches the slug of the source markdown heading
                   ("## Canva workflow" → "canva-workflow") so command-
                   palette section deep-links land on the right card. */
                id={slugify(`${tool.name} workflow`)}
              >
                <header className="tool-card__head">
                  <span className="tool-card__name">{tool.name}</span>
                  <span className="tool-card__count">
                    {tool.bullets.length}{" "}
                    {tool.bullets.length === 1 ? "rule" : "rules"}
                  </span>
                </header>
                <ol className="tool-card__rules">
                  {tool.bullets.map((bullet, i) => (
                    <li key={i}>
                      <MarkdownBody
                        markdown={bullet}
                        basePath={doc.path}
                        onNavigate={onNavigate}
                      />
                    </li>
                  ))}
                </ol>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* ---------- Quick reference (Buttons + Forms) ---------- */}
      {quickRefBullets.length > 0 && (
        <section>
          <h2
            id={slugify("Button and form direction quick reference")}
            className="section-title"
          >
            Quick reference
          </h2>
          <p className="section-lede">
            The one-screen summary of button and form direction across
            the system. For full detail, follow the links above to the
            Buttons and Forms reference pages.
          </p>
          <div className="tool-quickref">
            <ul className="tool-quickref__list">
              {quickRefBullets.map((bullet, i) => (
                <li key={i} className="tool-quickref__item">
                  <MarkdownBody
                    markdown={bullet}
                    basePath={doc.path}
                    onNavigate={onNavigate}
                  />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* ---------- Placeholder notes ---------- */}
      {placeholderSection && (
        <section>
          <h2
            id={slugify("Placeholder notes")}
            className="section-title"
          >
            Pending notes
          </h2>
          <div className="tool-placeholder">
            <MarkdownBody
              markdown={placeholderSection}
              basePath={doc.path}
              onNavigate={onNavigate}
            />
          </div>
        </section>
      )}

      {/* Any remaining prose the helpers didn't strip */}
      {remaining && (
        <section>
          <MarkdownBody
            markdown={remaining}
            basePath={doc.path}
            onNavigate={onNavigate}
          />
        </section>
      )}
    </section>
  );
}
