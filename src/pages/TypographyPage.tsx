import type { DocumentRecord } from "../lib/content";
import { parseTypography, type TypeScaleRow, type UIRole } from "../lib/parseTypography";
import MarkdownBody from "../components/MarkdownBody";
import CopyCss from "../components/CopyCss";
import { findNavItem } from "../lib/nav";
import { slugify } from "../lib/headings";
import {
  extractPurpose,
  extractSection,
  extractSourceOfTruth,
} from "../lib/docSections";
import CopyMarkdownButton from "../components/CopyMarkdownButton";
import { getStandardMarkdown } from "../lib/markdownExport";

type TypographyPageProps = {
  doc: DocumentRecord;
  onNavigate: (path: string) => void;
};

const SAMPLE_SENTENCE = "Modern healthcare, clearly presented.";
const SAMPLE_PARAGRAPH =
  "Clear typography makes standards usable. Roboto, sized consistently and tracked -0.02em, carries every reference page on this site.";
const TYPEFACE = "Roboto";
const FONT_FAMILY_CSS = `font-family: "Roboto", Helvetica, Arial, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;`;

function extractRules(markdown: string): string {
  const rules = extractSection(markdown, "Content Rules");
  const tool = extractSection(markdown, "Tool-Friendly Defaults");
  const parts: string[] = [];
  if (rules) parts.push("## Content rules\n" + rules);
  if (tool) parts.push("## Tool-friendly defaults\n" + tool);
  return parts.join("\n\n");
}

function scaleRowCss(row: TypeScaleRow): string {
  return [
    `font-size: ${row.rem}; /* ${row.px} */`,
    `font-weight: ${row.weight};`,
    `line-height: ${row.lineHeight};`,
    `letter-spacing: -0.02em;`,
  ].join("\n");
}

function uiRoleCss(role: UIRole): string {
  const lines: string[] = [];
  if (role.size) lines.push(`font-size: ${role.size};`);
  if (typeof role.weight === "number") lines.push(`font-weight: ${role.weight};`);
  if (role.tracking) lines.push(`letter-spacing: ${role.tracking};`);
  if (role.lineHeight) lines.push(`line-height: ${role.lineHeight};`);
  if (role.transform) lines.push(`text-transform: ${role.transform};`);
  return lines.join("\n");
}

export default function TypographyPage({ doc, onNavigate }: TypographyPageProps) {
  const nav = findNavItem(doc.path);
  const { scale, uiRoles } = parseTypography(doc.content);
  const purpose = extractPurpose(doc.content);
  const source = extractSourceOfTruth(doc.content);
  const rulesMarkdown = extractRules(doc.content);

  void source;

  return (
    <section className="page page--wide">
      <header className="page__header">
        <div className="page__header-row">
          <h1 className="page__title">{nav?.label ?? doc.title}</h1>
          <div className="page__header-actions">
            <CopyMarkdownButton
              getMarkdown={() => getStandardMarkdown("typography.md") ?? ""}
            />
          </div>
        </div>
        {purpose && <p className="page__lede">{purpose}</p>}
      </header>

      {/* ---------- Typeface showcase ---------- */}
      <section>
        <h2 id={slugify("Typeface")} className="section-title">
          Typeface
        </h2>
        <p className="section-lede">
          Primary typeface. Sans-serif only. Default letter-spacing −0.02em.
        </p>
        <div className="typeface-showcase">
          <div className="typeface-showcase__name">{TYPEFACE}</div>
          <div className="typeface-showcase__fallback">
            <code>
              "Roboto", Helvetica, Arial, -apple-system, BlinkMacSystemFont,
              "Segoe UI", sans-serif
            </code>
          </div>
          <CopyCss css={FONT_FAMILY_CSS} label="font-family CSS" />
        </div>
      </section>

      {/* ---------- Weights ---------- */}
      <section>
        <h2 id={slugify("Weights")} className="section-title">
          Weights
        </h2>
        <p className="section-lede">Three weights carry the entire system.</p>
        <div className="weight-grid">
          {[
            { weight: 400, label: "Regular" },
            { weight: 500, label: "Medium" },
            { weight: 700, label: "Bold" },
          ].map((w) => (
            <div className="weight-card" key={w.weight}>
              <div className="weight-card__meta">
                <span className="weight-card__label">{w.label}</span>
                <span className="weight-card__value">{w.weight}</span>
              </div>
              <div
                className="weight-card__sample"
                style={{ fontWeight: w.weight }}
              >
                Purity Health
              </div>
              <CopyCss
                css={`font-weight: ${w.weight};`}
                label={`${w.label} weight CSS`}
              />
            </div>
          ))}
        </div>
      </section>

      {/* ---------- Type scale ---------- */}
      <section>
        <h2 id={slugify("Type scale")} className="section-title">
          Type scale
        </h2>
        <p className="section-lede">
          Every content role, shown at its real size. Click “Copy CSS” next to
          any role to get an implementation-ready block.
        </p>
        <div className="scale-list">
          {scale.map((row) => (
            <ScaleRow key={row.role} row={row} />
          ))}
        </div>
      </section>

      {/* ---------- UI roles ---------- */}
      {uiRoles.length > 0 && (
        <section>
          <h2 id={slugify("UI roles")} className="section-title">
            UI roles
          </h2>
          <p className="section-lede">
            Typography for navigation, calls to action, and form chrome.
          </p>
          <div className="ui-role-grid">
            {uiRoles.map((role) => (
              <article className="ui-role" key={role.name}>
                <div className="ui-role__head">
                  <span className="ui-role__name">{role.name}</span>
                </div>
                <UIRoleProps role={role} />
                <div className="ui-role__sample">
                  <UIRoleSample role={role} />
                </div>
                {uiRoleCss(role) && (
                  <CopyCss
                    css={uiRoleCss(role)}
                    label={`${role.name} CSS`}
                  />
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      {/* ---------- Hierarchy demo ---------- */}
      <section>
        <h2 id={slugify("Hierarchy")} className="section-title">
          Hierarchy in context
        </h2>
        <p className="section-lede">
          The six content levels stacked together, as they would appear on a
          marketing page.
        </p>
        <div className="hierarchy-demo">
          <p className="hierarchy-demo__eyebrow">Purity Health · Category</p>
          <h1 className="hierarchy-demo__h1">
            A credible, clinical presence for modern healthcare
          </h1>
          <p className="hierarchy-demo__lead">
            Body Large (20px) introduces a section with context and tone. It
            sets up the reader without asking for action.
          </p>
          <h2 className="hierarchy-demo__h2">How we work</h2>
          <p className="hierarchy-demo__body">{SAMPLE_PARAGRAPH}</p>
          <h3 className="hierarchy-demo__h3">Clarity over ornament</h3>
          <p className="hierarchy-demo__body">{SAMPLE_PARAGRAPH}</p>
          <h4 className="hierarchy-demo__h4">Small section label</h4>
          <p className="hierarchy-demo__body">{SAMPLE_PARAGRAPH}</p>
          <p className="hierarchy-demo__meta">
            META · SUPPORTING LABEL · 12PX · 500 · 0.05EM
          </p>
        </div>
      </section>

      {/* ---------- Rules (prose) ---------- */}
      {rulesMarkdown && (
        <section>
          <h2 id={slugify("Rules and guidance")} className="section-title">
            Rules and guidance
          </h2>
          <MarkdownBody
            markdown={rulesMarkdown}
            basePath={doc.path}
            onNavigate={onNavigate}
          />
        </section>
      )}
    </section>
  );
}

function ScaleRow({ row }: { row: TypeScaleRow }) {
  const maxRenderRem: Record<TypeScaleRow["category"], number> = {
    display: 4,
    heading: 3.5,
    body: 1.25,
    meta: 0.875,
  };
  const specRem = parseFloat(row.rem);
  const renderRem = Number.isFinite(specRem)
    ? Math.min(specRem, maxRenderRem[row.category])
    : specRem;

  return (
    <div className="scale-row" data-category={row.category}>
      <div className="scale-row__meta">
        <div className="scale-row__role">{row.role}</div>
        <div className="scale-row__size">
          <span>{row.rem}</span>
          <span className="scale-row__sep">·</span>
          <span>{row.px}</span>
        </div>
        <div className="scale-row__detail">
          <span>{row.weight}</span>
          <span className="scale-row__sep">·</span>
          <span>{row.lineHeightLabel}</span>
          <span className="scale-row__sep">·</span>
          <span>-0.02em</span>
        </div>
        <CopyCss css={scaleRowCss(row)} label={`${row.role} CSS`} />
      </div>
      <div
        className="scale-row__sample"
        style={{
          fontSize: `${renderRem}rem`,
          fontWeight: row.weight,
          lineHeight: row.lineHeight,
          letterSpacing: "-0.02em",
        }}
      >
        {SAMPLE_SENTENCE}
      </div>
    </div>
  );
}

function UIRoleSample({ role }: { role: UIRole }) {
  const name = role.name.toLowerCase();
  const style: React.CSSProperties = {
    fontSize: role.size,
    fontWeight: role.weight,
    letterSpacing: role.tracking,
    lineHeight: role.lineHeight,
    textTransform: role.transform,
  };

  if (name.includes("button") || name.includes("cta")) {
    const buttonStyle = {
      ...style,
      "--btn-bg": "#C9A961",
      "--btn-color": "#032A57",
      "--btn-bg-hover": "#B59657",
    } as React.CSSProperties;
    return (
      <button type="button" className="demo-button" style={buttonStyle}>
        Primary action
      </button>
    );
  }
  if (name.includes("navigation")) {
    return (
      <nav className="demo-nav" aria-label="Sample navigation">
        <a style={style} href="#/">About</a>
        <a style={style} href="#/" aria-current="page">Services</a>
        <a style={style} href="#/">Contact</a>
      </nav>
    );
  }
  if (name.includes("label")) {
    return (
      <div className="demo-form">
        <label className="demo-form__label" style={style} htmlFor="demo-input">
          Email address
        </label>
        <div className="demo-form__input-box">
          <span className="demo-form__input-text">hello@purity.health</span>
        </div>
      </div>
    );
  }
  if (name.includes("input")) {
    return (
      <div className="demo-form__input-box">
        <span className="demo-form__input-text" style={style}>
          hello@purity.health
        </span>
      </div>
    );
  }
  return <span style={style}>Sample text</span>;
}

/* =========================================================
   UI role property panel
   ---------------------------------------------------------
   Renders a clean label/value grid for each UI role's spec
   (size, weight, tracking, line-height, transform). Mono
   only on the values; labels stay sans for scan-ability. */
function UIRoleProps({ role }: { role: UIRole }) {
  const rows: Array<{ label: string; value: string }> = [];

  if (role.size) {
    rows.push({
      label: "Size",
      value: role.sizeNote ? `${role.size} (${role.sizeNote})` : role.size,
    });
  }
  if (role.altSize) {
    rows.push({
      label: "Alt size",
      value: role.altSizeNote
        ? `${role.altSize} (${role.altSizeNote})`
        : role.altSize,
    });
  }
  if (typeof role.weight === "number") {
    rows.push({ label: "Weight", value: String(role.weight) });
  }
  if (role.tracking) {
    rows.push({ label: "Tracking", value: role.tracking });
  }
  if (role.lineHeight) {
    rows.push({ label: "Line-height", value: role.lineHeight });
  }
  if (role.transform) {
    rows.push({ label: "Transform", value: role.transform });
  }

  if (rows.length === 0) return null;

  return (
    <dl className="ui-role__props">
      {rows.map(({ label, value }) => (
        <div className="ui-role__row" key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
