import { useState } from "react";
import type { DocumentRecord } from "../lib/content";
import { findNavItem } from "../lib/nav";
import { slugify } from "../lib/headings";
import {
  extractBulletSection,
  extractPurpose,
  extractSection,
} from "../lib/docSections";
import MarkdownBody from "../components/MarkdownBody";
import CopyCss from "../components/CopyCss";
import CssCodeBlock from "../components/CssCodeBlock";
import CopyMarkdownButton from "../components/CopyMarkdownButton";
import { getStandardMarkdown } from "../lib/markdownExport";

type LayoutPageProps = {
  doc: DocumentRecord;
  onNavigate: (path: string) => void;
};

/**
 * The Layout page is primarily visual — every spacing rule is shown at
 * actual size so a reader can feel the difference between, say, 16px and
 * 32px without having to read a number off a table.
 *
 * Source values (px) are parsed out of the markdown so the rendered page
 * can never disagree with /02-brand-system/layout.md.
 */

const SPACING_SCALE_FALLBACK = [4, 8, 12, 16, 24, 32, 48, 64, 80, 96];

type SectionRow = {
  label: string;
  desktop: number;
  mobile: number;
};

const SECTION_FALLBACK: SectionRow[] = [
  { label: "Compact", desktop: 48, mobile: 32 },
  { label: "Default", desktop: 80, mobile: 48 },
  { label: "Large",   desktop: 120, mobile: 64 },
];

function parseSpacingScale(markdown: string): number[] {
  const section = extractSection(markdown, "Spacing Scale");
  if (!section) return SPACING_SCALE_FALLBACK;
  const matches = section.match(/\d+/g);
  if (!matches) return SPACING_SCALE_FALLBACK;
  const values = matches
    .map((m) => Number.parseInt(m, 10))
    .filter((n) => Number.isFinite(n) && n > 0);
  return values.length ? values : SPACING_SCALE_FALLBACK;
}

function parseSectionSpacing(markdown: string): SectionRow[] {
  const section = extractSection(markdown, "Section Spacing");
  if (!section) return SECTION_FALLBACK;
  const out: SectionRow[] = [];
  for (const line of section.split(/\r?\n/)) {
    // Match "| Compact | 48px | 32px |" — body rows only.
    const match = line.match(
      /^\s*\|\s*([A-Za-z][\w\s-]+?)\s*\|\s*(\d+)\s*px\s*\|\s*(\d+)\s*px\s*\|\s*$/
    );
    if (!match) continue;
    out.push({
      label: match[1].trim(),
      desktop: Number.parseInt(match[2], 10),
      mobile: Number.parseInt(match[3], 10),
    });
  }
  return out.length ? out : SECTION_FALLBACK;
}

function parseCoreWidths(
  markdown: string
): { content: string; reading: string } | null {
  const section = extractSection(markdown, "Core Widths");
  if (!section) return null;
  const content = section.match(/Max content width:\s*`([^`]+)`/);
  const reading = section.match(/Readable text measure:\s*`([^`]+)`/);
  if (!content || !reading) return null;
  return { content: content[1], reading: reading[1] };
}

function parseDefaultGutter(markdown: string): string | null {
  const section = extractSection(markdown, "Composition Patterns");
  if (!section) return null;
  const match = section.match(/Default gutter:\s*`([^`]+)`/);
  return match ? match[1] : null;
}

function parseInternalPadding(
  markdown: string
): Array<{ label: string; value: string }> {
  const bullets = extractBulletSection(markdown, "Internal Padding");
  return bullets
    .map((bullet) => {
      const match = bullet.match(/^([^:]+):\s*`([^`]+)`/);
      return match ? { label: match[1].trim(), value: match[2] } : null;
    })
    .filter(
      (row): row is { label: string; value: string } => row !== null
    );
}


const DIVIDER_CSS = `.section-divider {
  height: 1px;
  margin: 48px 0;
}
.section-divider--dark {
  background: rgba(201, 169, 97, 0.16);
}
.section-divider--light {
  background: #C6CDCA;
}`;

export default function LayoutPage({ doc, onNavigate }: LayoutPageProps) {
  const nav = findNavItem(doc.path);
  const purpose = extractPurpose(doc.content);

  const scale = parseSpacingScale(doc.content);
  const sections = parseSectionSpacing(doc.content);
  const widths = parseCoreWidths(doc.content);
  const gutter = parseDefaultGutter(doc.content);
  const padding = parseInternalPadding(doc.content);

  const [dividerCssOpen, setDividerCssOpen] = useState(false);

  const compositionRules = extractBulletSection(
    doc.content,
    "Composition Patterns"
  );
  const alignmentRules = extractBulletSection(doc.content, "Alignment");
  const breakpointRules = extractBulletSection(doc.content, "Breakpoints");
  const guardrails = extractBulletSection(
    doc.content,
    "Implementation Guardrails"
  );

  // The Breakpoints section also contains a "Responsive behavior:" prose
  // block that isn't a bullet — pass that part through MarkdownBody so it
  // still renders.
  const breakpointSection = extractSection(doc.content, "Breakpoints") ?? "";
  const responsiveProse = breakpointSection
    .split(/\r?\n/)
    .filter((line) => !line.trim().startsWith("- "))
    .filter((line) => !/^\s*-?\s*(Desktop|Tablet|Mobile):/i.test(line))
    .join("\n")
    .trim();

  return (
    <section className="page page--wide">
      <header className="page__header">
        <div className="page__header-row">
          <h1 className="page__title">{nav?.label ?? doc.title}</h1>
          <div className="page__header-actions">
            <CopyMarkdownButton
              getMarkdown={() => getStandardMarkdown("layout.md") ?? ""}
            />
          </div>
        </div>
        {purpose && <p className="page__lede">{purpose}</p>}
      </header>

      {/* ---------- Core widths ---------- */}
      {widths && (
        <section>
          <h2 id={slugify("Core widths")} className="section-title">
            Core widths
          </h2>
          <p className="section-lede">
            Maximum widths that govern every page. Section structure caps at{" "}
            <code>{widths.content}</code>; reading-heavy text narrows further to{" "}
            <code>{widths.reading}</code> to protect line length.
          </p>
          <CoreWidthsDemo content={widths.content} reading={widths.reading} />
        </section>
      )}

      {/* ---------- Spacing scale ---------- */}
      <section>
        <h2 id={slugify("Spacing scale")} className="section-title">
          Spacing scale
        </h2>
        <p className="section-lede">
          The full set of approved spacing values, rendered at actual size.
          Below the ruler, the same UI is shown at three different gaps so
          the effect on hierarchy and grouping is visible at a glance.
        </p>

        <SpacingRuler values={scale} />

        <h3 id={slugify("Spacing in context")} className="subsection-title">
          The same UI at three gaps
        </h3>
        <p className="subsection-lede">
          One card; three vertical rhythms. As the gap grows, individual
          elements separate from each other and the card stops feeling like a
          wall of text.
        </p>
        <div className="spacing-context-grid">
          <SpacingContextCard gap={8} />
          <SpacingContextCard gap={16} />
          <SpacingContextCard gap={32} />
        </div>

        <h3 id={slugify("Grouping")} className="subsection-title">
          Grouping with the same scale
        </h3>
        <p className="subsection-lede">
          Items closer together read as one group. Doubling the gap from
          8&nbsp;px to 32&nbsp;px is enough to separate two groups without any
          divider.
        </p>
        <div className="spacing-grouping-grid">
          <GroupingDemo gap={8} label="8 px — reads as one group" />
          <GroupingDemo gap={16} label="16 px — reads as four items" />
          <GroupingDemo gap={32} label="32 px — reads as two groups" />
        </div>
      </section>

      {/* ---------- Section spacing ---------- */}
      <section>
        <h2 id={slugify("Section spacing")} className="section-title">
          Section spacing
        </h2>
        <p className="section-lede">
          Vertical space between top-level sections on a page. Each row shows
          the gap rendered at actual size on a desktop and a mobile frame, so
          the difference between Compact, Default, and Large is visible
          rather than abstract.
        </p>

        <div className="section-spacing-stack">
          {sections.map((row) => (
            <SectionSpacingRow key={row.label} row={row} />
          ))}
        </div>
      </section>


      {/* ---------- Section dividers ---------- */}
      <section>
        <h2 id={slugify("Section dividers")} className="section-title">
          Section dividers
        </h2>
        <p className="section-lede">
          A 1&nbsp;px rule used to separate major sections when spacing alone
          is insufficient. Color is surface-specific so the line never competes
          with card-level accents.
        </p>
        <div className="divider-demo-grid">
          <div className="divider-demo divider-demo--dark">
            <div className="divider-demo__eyebrow">Dark surface</div>
            <div className="divider-demo__block" />
            <div className="divider-demo__spacing">
              <div className="divider-demo__rule divider-demo__rule--dark" />
            </div>
            <div className="divider-demo__block" />
            <div className="divider-demo__bar" />
            <dl className="divider-demo__spec">
              <div className="divider-demo__spec-row">
                <dt>Thickness</dt>
                <dd>1px</dd>
              </div>
              <div className="divider-demo__spec-row">
                <dt>Color</dt>
                <dd>rgba(201, 169, 97, 0.16)</dd>
              </div>
              <div className="divider-demo__spec-row">
                <dt>Spacing</dt>
                <dd>48px above · 48px below</dd>
              </div>
            </dl>
          </div>
          <div className="divider-demo divider-demo--light">
            <div className="divider-demo__eyebrow">Light surface</div>
            <div className="divider-demo__block" />
            <div className="divider-demo__spacing">
              <div className="divider-demo__rule divider-demo__rule--light" />
            </div>
            <div className="divider-demo__block" />
            <div className="divider-demo__bar" />
            <dl className="divider-demo__spec">
              <div className="divider-demo__spec-row">
                <dt>Thickness</dt>
                <dd>1px</dd>
              </div>
              <div className="divider-demo__spec-row">
                <dt>Color</dt>
                <dd>#C6CDCA (Neutral 300)</dd>
              </div>
              <div className="divider-demo__spec-row">
                <dt>Spacing</dt>
                <dd>48px above · 48px below</dd>
              </div>
            </dl>
          </div>
        </div>
        <div className="implementation-bar">
          <CopyCss css={DIVIDER_CSS} label="section divider CSS" />
          <button
            type="button"
            className="implementation-bar__toggle"
            aria-expanded={dividerCssOpen}
            onClick={() => setDividerCssOpen((v) => !v)}
          >
            {dividerCssOpen ? "Hide CSS" : "Show CSS"}
          </button>
        </div>
        {dividerCssOpen && (
          <div className="implementation-css">
            <CssCodeBlock code={DIVIDER_CSS} />
          </div>
        )}
      </section>

      {/* ---------- Composition + gutter ---------- */}
      {compositionRules.length > 0 && (
        <section>
          <h2 id={slugify("Composition")} className="section-title">
            Composition
          </h2>
          <p className="section-lede">
            Three approved column layouts. Default gutter between columns is{" "}
            <code>{gutter ?? "24px"}</code>.
          </p>
          <div className="composition-grid">
            <CompositionFrame columns={1} label="Single-column" gutter={gutter} />
            <CompositionFrame columns={2} label="Two-column" gutter={gutter} />
            <CompositionFrame columns={3} label="Three-column" gutter={gutter} />
          </div>
        </section>
      )}

      {/* ---------- Internal padding ---------- */}
      {padding.length > 0 && (
        <section>
          <h2 id={slugify("Internal padding")} className="section-title">
            Internal padding
          </h2>
          <p className="section-lede">
            Padding inside containers — cards, panels, modals — sized by the
            container's role. Each tile shows the inset rendered at actual
            size around its content.
          </p>
          <div className="padding-grid">
            {padding.map((row) => (
              <PaddingTile key={row.label} label={row.label} value={row.value} />
            ))}
          </div>
        </section>
      )}

      {/* ---------- Alignment ---------- */}
      {alignmentRules.length > 0 && (
        <section>
          <h2 id={slugify("Alignment")} className="section-title">
            Alignment
          </h2>
          <ul className="rule-list">
            {alignmentRules.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
        </section>
      )}

      {/* ---------- Breakpoints ---------- */}
      {breakpointRules.length > 0 && (
        <section>
          <h2 id={slugify("Breakpoints")} className="section-title">
            Breakpoints
          </h2>
          <ul className="rule-list">
            {breakpointRules.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
          {responsiveProse && (
            <MarkdownBody
              markdown={responsiveProse}
              basePath={doc.path}
              onNavigate={onNavigate}
            />
          )}
        </section>
      )}

      {/* ---------- Guardrails ---------- */}
      {guardrails.length > 0 && (
        <section>
          <h2 id={slugify("Guardrails")} className="section-title">
            Implementation guardrails
          </h2>
          <ul className="rule-list">
            {guardrails.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
        </section>
      )}
    </section>
  );
}

/* =========================================================
   Visual building blocks
   ========================================================= */

/** Horizontal "ruler" of every spacing value at actual size. */
function SpacingRuler({ values }: { values: number[] }) {
  return (
    <div className="spacing-ruler" role="img" aria-label="Spacing scale">
      {values.map((value) => (
        <div className="spacing-ruler__cell" key={value}>
          <div
            className="spacing-ruler__bar"
            style={{ width: `${value}px` }}
            aria-hidden
          />
          <div className="spacing-ruler__label">{value}px</div>
        </div>
      ))}
    </div>
  );
}

/** Same card content rendered with three different vertical gaps. */
function SpacingContextCard({ gap }: { gap: number }) {
  return (
    <article className="spacing-context-card">
      <div className="spacing-context-card__head">
        <span className="spacing-context-card__gap">{gap}px gap</span>
      </div>
      <div
        className="spacing-context-card__body"
        style={{ rowGap: `${gap}px` }}
      >
        <div className="spacing-context-card__eyebrow">SERVICE</div>
        <h4 className="spacing-context-card__title">
          Primary care, on your schedule
        </h4>
        <p className="spacing-context-card__copy">
          Same-day visits with a clinician who knows you. Most appointments
          start within 15 minutes of arrival.
        </p>
        <div className="spacing-context-card__cta">Learn more →</div>
      </div>
    </article>
  );
}

/** Four dots — first two close, second two close, gap between groups
 *  varies. Demonstrates that the same scale can read as one group, four
 *  items, or two groups depending on the gap. */
function GroupingDemo({ gap, label }: { gap: number; label: string }) {
  // Inner pair gap is fixed small; outer gap is the demo variable.
  const innerGap = 8;
  return (
    <div className="grouping-demo">
      <div className="grouping-demo__row" style={{ columnGap: `${gap}px` }}>
        <div
          className="grouping-demo__pair"
          style={{ columnGap: `${innerGap}px` }}
        >
          <span className="grouping-demo__dot" />
          <span className="grouping-demo__dot" />
        </div>
        <div
          className="grouping-demo__pair"
          style={{ columnGap: `${innerGap}px` }}
        >
          <span className="grouping-demo__dot" />
          <span className="grouping-demo__dot" />
        </div>
      </div>
      <div className="grouping-demo__label">{label}</div>
    </div>
  );
}

/** A row showing a section break at the given gap, on desktop and mobile
 *  frames at actual size. */
function SectionSpacingRow({ row }: { row: SectionRow }) {
  return (
    <article className="section-spacing-row">
      <header className="section-spacing-row__head">
        <h3 className="section-spacing-row__name">{row.label}</h3>
        <div className="section-spacing-row__values">
          <span>
            <strong>{row.desktop}px</strong> desktop
          </span>
          <span aria-hidden>·</span>
          <span>
            <strong>{row.mobile}px</strong> mobile
          </span>
        </div>
      </header>

      <div className="section-spacing-row__frames">
        <SectionSpacingFrame variant="desktop" gap={row.desktop} />
        <SectionSpacingFrame variant="mobile" gap={row.mobile} />
      </div>
    </article>
  );
}

function SectionSpacingFrame({
  variant,
  gap,
}: {
  variant: "desktop" | "mobile";
  gap: number;
}) {
  return (
    <div className={`section-frame section-frame--${variant}`}>
      <div className="section-frame__bar" aria-hidden>
        <span className="section-frame__dot" />
        <span className="section-frame__dot" />
        <span className="section-frame__dot" />
      </div>
      <div className="section-frame__body">
        <SectionFrameBlock height={variant === "desktop" ? 96 : 72} />
        <div
          className="section-frame__gap"
          style={{ height: `${gap}px` }}
          aria-label={`${gap}px gap`}
        >
          <span className="section-frame__gap-label">{gap}</span>
        </div>
        <SectionFrameBlock height={variant === "desktop" ? 64 : 48} />
      </div>
      <div className="section-frame__label">
        {variant === "desktop" ? "Desktop" : "Mobile"}
      </div>
    </div>
  );
}

function SectionFrameBlock({ height }: { height: number }) {
  return (
    <div
      className="section-frame__block"
      style={{ height: `${height}px` }}
      aria-hidden
    >
      <span className="section-frame__line section-frame__line--title" />
      <span className="section-frame__line section-frame__line--text" />
      <span className="section-frame__line section-frame__line--text" />
      <span className="section-frame__line section-frame__line--text-short" />
    </div>
  );
}

function CoreWidthsDemo({
  content,
  reading,
}: {
  content: string;
  reading: string;
}) {
  // Render the bands inside an implied 1440px laptop viewport so the
  // 1200px content cap reads as a real cap — empty margins outside the
  // band communicate "this stops short of the screen edge". 1440 is a
  // common 13" laptop logical width; not a brand decision, just scale.
  const contentPx = Number.parseInt(content, 10) || 1200;
  const readingPx = Number.parseInt(reading, 10) || 720;
  const viewportPx = 1440;
  const contentShare = Math.min(0.96, contentPx / viewportPx);
  const readingShare = Math.min(0.96, readingPx / viewportPx);

  return (
    <figure className="core-widths">
      <div className="core-widths__laptop" aria-hidden>
        <div className="core-widths__lid">
          <span className="core-widths__camera" />
          <div className="core-widths__screen">
            <span className="core-widths__viewport-label">
              {viewportPx}px viewport
            </span>
            <div className="core-widths__bands">
              <div
                className="core-widths__band core-widths__band--content"
                style={{ width: `${(contentShare * 100).toFixed(2)}%` }}
              >
                <span className="core-widths__band-label">
                  Content · <strong>{content}</strong>
                </span>
              </div>
              <div
                className="core-widths__band core-widths__band--reading"
                style={{ width: `${(readingShare * 100).toFixed(2)}%` }}
              >
                <span className="core-widths__band-label">
                  Reading · <strong>{reading}</strong>
                </span>
              </div>
            </div>
          </div>
        </div>
        <div className="core-widths__base">
          <span className="core-widths__hinge" />
        </div>
      </div>
      <figcaption className="core-widths__caption">
        Inside a typical {viewportPx}&nbsp;px laptop viewport, content caps at{" "}
        <strong>{content}</strong> and reading-heavy text narrows further to{" "}
        <strong>{reading}</strong>.
      </figcaption>
    </figure>
  );
}

function CompositionFrame({
  columns,
  label,
  gutter,
}: {
  columns: 1 | 2 | 3;
  label: string;
  gutter: string | null;
}) {
  const cells = Array.from({ length: columns });
  return (
    <article className="composition-frame">
      <div className="composition-frame__name">{label}</div>
      <div
        className="composition-frame__grid"
        style={{
          gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
          columnGap: gutter ?? "24px",
        }}
        aria-hidden
      >
        {cells.map((_, i) => (
          <div className="composition-frame__col" key={i}>
            <span className="composition-frame__line composition-frame__line--title" />
            <span className="composition-frame__line composition-frame__line--text" />
            <span className="composition-frame__line composition-frame__line--text" />
            <span className="composition-frame__line composition-frame__line--text-short" />
          </div>
        ))}
      </div>
      <div className="composition-frame__meta">
        Gutter <code>{gutter ?? "24px"}</code>
      </div>
    </article>
  );
}

function PaddingTile({ label, value }: { label: string; value: string }) {
  // Render the inset at the literal pixel value declared in the markdown.
  const px = Number.parseInt(value, 10) || 24;
  return (
    <article className="padding-tile">
      <div className="padding-tile__head">
        <span className="padding-tile__name">{label}</span>
        <code className="padding-tile__value">{value}</code>
      </div>
      <div className="padding-tile__frame" style={{ padding: `${px}px` }}>
        <div className="padding-tile__inner">
          <span className="padding-tile__line padding-tile__line--title" />
          <span className="padding-tile__line padding-tile__line--text" />
          <span className="padding-tile__line padding-tile__line--text-short" />
        </div>
      </div>
    </article>
  );
}
