import { useState } from "react";
import type { DocumentRecord } from "../lib/content";
import { findNavItem } from "../lib/nav";
import { slugify } from "../lib/headings";
import CopyCss from "../components/CopyCss";
import CssCodeBlock from "../components/CssCodeBlock";
import CopyMarkdownButton from "../components/CopyMarkdownButton";
import {
  extractPurpose,
  extractSourceOfTruth,
} from "../lib/docSections";
import {
  parseCards,
  type CardSpecRow,
  type CardVariant,
} from "../lib/parseCards";



type CardsPageProps = {
  doc: DocumentRecord;
};

type SurfaceCell =
  | { kind: "color"; color: string; label: string; hex?: string }
  | { kind: "border"; color?: string; label: string }
  | { kind: "cta"; variant: "primary" | "secondary"; label: string }
  | { kind: "text"; label: string };

const DEMO_CARDS = [
  {
    eyebrow: "Monitoring",
    title: "Real-time site visibility",
    body: "Continuous data capture across enrolled facilities with automated exception flagging.",
  },
  {
    eyebrow: "Reporting",
    title: "Structured outcome data",
    body: "Standardized templates that reduce manual work and support compliance documentation.",
  },
  {
    eyebrow: "Care coordination",
    title: "Centralized patient records",
    body: "Unified access to patient history and care plans across your network of sites.",
  },
];

function cleanValue(value: string): string {
  return value.replace(/`/g, "").trim();
}

function rowsToMap(rows: CardSpecRow[]): Map<string, string> {
  return new Map(rows.map((row) => [row.key.toLowerCase(), row.value]));
}

function extractColor(value: string): string | undefined {
  const cleaned = cleanValue(value);
  const rgba = cleaned.match(/rgba\([^)]+\)/i);
  if (rgba) return rgba[0];
  const hex = cleaned.match(/#[0-9a-f]{3,8}/i);
  return hex?.[0];
}

function extractLabel(value: string): string {
  return cleanValue(value).replace(/\s*\([^)]+\)/g, "").trim();
}

function buildSurfaceCell(property: string, value: string | undefined): SurfaceCell {
  const cleaned = cleanValue(value ?? "");
  if (!cleaned) return { kind: "text", label: "—" };

  if (property.toLowerCase() === "cta") {
    const lower = cleaned.toLowerCase();
    return {
      kind: "cta",
      variant: lower.includes("secondary") ? "secondary" : "primary",
      label: cleaned,
    };
  }

  if (property.toLowerCase() === "border") {
    if (/^none$/i.test(cleaned)) return { kind: "border", label: "None" };
    return {
      kind: "border",
      color: extractColor(cleaned),
      label: cleaned,
    };
  }

  const color = extractColor(cleaned);
  if (color) {
    return {
      kind: "color",
      color,
      label: extractLabel(cleaned),
      hex: color,
    };
  }

  return { kind: "text", label: cleaned };
}

function buildReferenceCss(
  anatomy: Map<string, string>,
  dark: Map<string, string>,
  light: Map<string, string>
): string {
  const radius = cleanValue(anatomy.get("border radius") ?? "10px");
  const padding = cleanValue(anatomy.get("padding") ?? "20px");
  const eyebrow = cleanValue(anatomy.get("eyebrow") ?? "11px / weight 500 / uppercase / 0.06em tracking");
  const title = cleanValue(anatomy.get("title") ?? "15px / weight 500");
  const body = cleanValue(anatomy.get("body") ?? "13px / weight 400");
  const divider = cleanValue(anatomy.get("internal divider") ?? "1px solid rgba(201,169,97,0.35)");

  const eyebrowColorDark = extractColor(dark.get("eyebrow") ?? "") ?? "#C9A961";
  const eyebrowColorLight = extractColor(light.get("eyebrow") ?? "") ?? "#4A5B68";
  const titleColorDark = extractColor(dark.get("title") ?? "") ?? "#FFFFFF";
  const titleColorLight = extractColor(light.get("title") ?? "") ?? "#1B2430";
  const bodyColorDark = extractColor(dark.get("body") ?? "") ?? "rgba(255,255,255,0.55)";
  const bodyColorLight = extractColor(light.get("body") ?? "") ?? "#657784";
  const backgroundDark = extractColor(dark.get("background") ?? "") ?? "#123D6B";
  const backgroundLight = extractColor(light.get("background") ?? "") ?? "#FCFBF8";
  const borderLight = cleanValue(light.get("border") ?? "1px solid #C6CDCA");

  return `.card {
  border-radius: ${radius};
  padding: ${padding};
}

.card__eyebrow {
  font-size: ${eyebrow.match(/^\d+px/i)?.[0] ?? "11px"};
  font-weight: 500;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  padding-bottom: 10px;
  border-bottom: ${divider};
  margin-bottom: 12px;
}

.card__title {
  font-size: ${title.match(/^\d+px/i)?.[0] ?? "15px"};
  font-weight: 500;
  line-height: 1.3;
  margin-bottom: 8px;
}

.card__body {
  font-size: ${body.match(/^\d+px/i)?.[0] ?? "13px"};
  font-weight: 400;
  line-height: 1.5;
}

.card--dark {
  background: ${backgroundDark};
}

.card--dark .card__eyebrow { color: ${eyebrowColorDark}; }
.card--dark .card__title   { color: ${titleColorDark}; }
.card--dark .card__body    { color: ${bodyColorDark}; }

.card--light {
  background: ${backgroundLight};
  border: ${borderLight};
}

.card--light .card__eyebrow { color: ${eyebrowColorLight}; }
.card--light .card__title   { color: ${titleColorLight}; }
.card--light .card__body    { color: ${bodyColorLight}; }`;
}

function SurfaceCellContent({ cell }: { cell: SurfaceCell }) {
  if (cell.kind === "text") {
    return <span>{cell.label}</span>;
  }

  if (cell.kind === "color") {
    return (
      <span className="spec-color">
        <span className="spec-chip-wrap" aria-hidden>
          <span className="spec-chip" style={{ background: cell.color }} />
        </span>
        <span className="spec-color__label">{cell.label}</span>
        {cell.hex && <code className="spec-color__hex">{cell.hex}</code>}
      </span>
    );
  }

  if (cell.kind === "border") {
    if (!cell.color) return <span className="spec-none">None</span>;
    return (
      <span className="spec-color">
        <span className="spec-chip-wrap" aria-hidden>
          <span
            className="spec-chip spec-chip--border-only"
            style={{ borderColor: cell.color }}
          />
        </span>
        <span className="spec-color__label">{cell.label}</span>
      </span>
    );
  }

  const isPrimary = cell.variant === "primary";
  return (
    <span className="spec-cta">
      <span
        className={
          isPrimary
            ? "spec-cta__pill spec-cta__pill--primary"
            : "spec-cta__pill spec-cta__pill--secondary"
        }
        aria-hidden
      >
        CTA
      </span>
      <span className="spec-color__label">{cell.label}</span>
    </span>
  );
}

export default function CardsPage({ doc }: CardsPageProps) {
  const nav = findNavItem(doc.path);
  const purpose = extractPurpose(doc.content);
  const source = extractSourceOfTruth(doc.content);
  const { anatomy, usage, notes, variants } = parseCards(doc.content);
  const [cssOpen, setCssOpen] = useState(false);

  const darkVariant = variants.find(
    (variant) => variant.name.toLowerCase() === "dark surface card"
  );
  const lightVariant = variants.find(
    (variant) => variant.name.toLowerCase() === "light surface card"
  );

  const darkMap = rowsToMap(darkVariant?.rows ?? []);
  const lightMap = rowsToMap(lightVariant?.rows ?? []);
  const anatomyMap = rowsToMap(anatomy);

  const properties = Array.from(
    new Set([
      ...(darkVariant?.rows ?? []).map((row) => row.key),
      ...(lightVariant?.rows ?? []).map((row) => row.key),
    ])
  );

  const referenceCss = buildReferenceCss(anatomyMap, darkMap, lightMap);

  void source;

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

      {anatomy.length > 0 && (
        <section>
          <h2 id={slugify("Shared anatomy")} className="section-title">
            Shared anatomy
          </h2>
          <p className="section-lede">
            All structural and typographic properties are identical across both variants. Only surface colors differ.
          </p>
          <div className="anatomy">
            <div className="anatomy__sample anatomy__sample--dark">
              <div className="demo-card demo-card--dark">
                <div className="demo-card__eyebrow">Monitoring</div>
                <div className="demo-card__title">Real-time site visibility</div>
                <div className="demo-card__body">
                  Continuous data capture across enrolled facilities.
                </div>
              </div>
            </div>
            <dl className="anatomy__rules anatomy__rules--stacked">
              {anatomy.map((row) => {
                const parts = row.value.includes(" / ")
                  ? row.value.split(" / ").map((p) => p.trim())
                  : null;
                return (
                  <div className="anatomy__row" key={row.key}>
                    <dt>{row.key}</dt>
                    <dd>
                      {parts ? (
                        <ul className="anatomy__values">
                          {parts.map((p, i) => (
                            <li key={i}>{p}</li>
                          ))}
                        </ul>
                      ) : (
                        row.value
                      )}
                    </dd>
                  </div>
                );
              })}
            </dl>
          </div>
        </section>
      )}

      {properties.length > 0 && (
        <section>
          <h2 id={slugify("Surface variants")} className="section-title">
            Surface variants
          </h2>
          <p className="section-lede">
            Choose the variant based on the section background, not the page type.
          </p>
          <div className="variant-table-wrap">
            <table className="variant-table variant-table--cards">
              <thead>
                <tr>
                  <th scope="col">Property</th>
                  <th scope="col">Dark surface</th>
                  <th scope="col">Light surface</th>
                </tr>
              </thead>
              <tbody>
                {properties.map((property) => (
                  <tr key={property}>
                    <th scope="row" className="variant-table__name">
                      {property}
                    </th>
                    <td>
                      <SurfaceCellContent
                        cell={buildSurfaceCell(property, darkMap.get(property.toLowerCase()))}
                      />
                    </td>
                    <td>
                      <SurfaceCellContent
                        cell={buildSurfaceCell(property, lightMap.get(property.toLowerCase()))}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section>
        <h2 id={slugify("In context")} className="section-title">
          In context
        </h2>
        <p className="section-lede">
          Both variants shown in their correct section backgrounds.
        </p>
        <div className="surface-demo-grid surface-demo-grid--stacked">
          <div className="surface-demo surface-demo--dark">
            <div className="surface-demo__eyebrow">
              {darkVariant?.intro ?? "Dark section"}
            </div>
            <div className="card-demo-row">
              {DEMO_CARDS.map((card) => (
                <div key={card.eyebrow} className="demo-card demo-card--dark">
                  <div className="demo-card__eyebrow">{card.eyebrow}</div>
                  <div className="demo-card__title">{card.title}</div>
                  <div className="demo-card__body">{card.body}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="surface-demo surface-demo--light">
            <div className="surface-demo__eyebrow">
              {lightVariant?.intro ?? "Light section"}
            </div>
            <div className="card-demo-row">
              {DEMO_CARDS.map((card) => (
                <div key={card.eyebrow} className="demo-card demo-card--light">
                  <div className="demo-card__eyebrow">{card.eyebrow}</div>
                  <div className="demo-card__title">{card.title}</div>
                  <div className="demo-card__body">{card.body}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {usage.length > 0 && (
        <section>
          <h2 id={slugify("Usage")} className="section-title">
            Usage
          </h2>
          <ul className="rule-list">
            {usage.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
        </section>
      )}

      {notes.length > 0 && (
        <section>
          <h2 id={slugify("Notes")} className="section-title">
            Notes
          </h2>
          <ul className="rule-list">
            {notes.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2 id={slugify("Reference CSS")} className="section-title">
          Reference CSS
        </h2>
        <p className="section-lede">Shared base and both surface variants.</p>
        <div className="implementation-bar">
          <CopyCss css={referenceCss} label="full card CSS" />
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
            <CssCodeBlock code={referenceCss} />
          </div>
        )}
      </section>

    </section>
  );
}
