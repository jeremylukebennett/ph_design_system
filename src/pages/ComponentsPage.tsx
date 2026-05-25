import { useState } from "react";
import type { DocumentRecord } from "../lib/content";
import {
  parseComponents,
  type ButtonVariant,
  type ComponentSpec,
} from "../lib/parseComponents";
import CopyCss from "../components/CopyCss";
import CssCodeBlock from "../components/CssCodeBlock";
import { findNavItem } from "../lib/nav";
import { slugify } from "../lib/headings";
import { extractPurpose, extractSourceOfTruth } from "../lib/docSections";
import CopyMarkdownButton from "../components/CopyMarkdownButton";
import { getStandardMarkdown } from "../lib/markdownExport";

type ComponentsPageProps = {
  doc: DocumentRecord;
};

/* =========================================================
   Helpers — convert parsed spec values into the presentation
   Jeremy asked for (friendly color names, directive rules,
   compact anatomy summary).
   ========================================================= */

function shortVariantName(name: string): string {
  // "Ghost / Dark Surface" → "Ghost Dark"
  const cleaned = name
    .replace(/\s*\/\s*/g, " ")
    .replace(/\s*Surface\s*$/i, "")
    .trim()
    .replace(/\s+/g, " ");
  return cleaned;
}

function useOnFor(v: ButtonVariant): string {
  if (v.name.toLowerCase() === "primary") return "Dark brand surfaces";
  if (v.surface === "dark") return "Dark surfaces";
  return "Light surfaces";
}

function near(a: number, b: number): boolean {
  return Math.abs(a - b) <= 3;
}

/** Map brand hex / rgba values to readable names (Gold, Navy, etc.). */
function colorName(raw: string): string {
  const value = (raw ?? "").trim();
  const lower = value.toLowerCase();
  if (!value) return "—";
  if (lower === "transparent") return "Transparent";
  if (lower === "#c9a961") return "Gold";
  if (lower === "#b59657") return "Gold (hover)";
  if (lower === "#032a57") return "Navy";
  if (lower === "#0a3a6a") return "Navy (hover)";
  if (lower === "#ffffff" || lower === "#fff" || lower === "white") return "White";

  const rgba = lower.match(
    /^rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*([\d.]+)\s*\)$/
  );
  if (rgba) {
    const r = parseInt(rgba[1], 10);
    const g = parseInt(rgba[2], 10);
    const b = parseInt(rgba[3], 10);
    const pct = Math.round(parseFloat(rgba[4]) * 100);
    if (near(r, 201) && near(g, 169) && near(b, 97)) return `Gold ${pct}%`;
    if (near(r, 3) && near(g, 42) && near(b, 87)) return `Navy ${pct}%`;
  }

  return value;
}

/** Extract just the color portion of a "1px solid rgba(...)" border spec. */
function borderColumn(border: string): string {
  const value = (border ?? "").trim();
  if (!value) return "None";
  if (/^none\b/i.test(value)) return "None";
  const rgbaMatch = value.match(/rgba\([^)]+\)/i);
  if (rgbaMatch) return colorName(rgbaMatch[0]);
  const parts = value.split(/\s+/);
  const last = parts[parts.length - 1] ?? value;
  return colorName(last);
}

const WEIGHT_LABELS: Record<string, string> = {
  "400": "Regular",
  "500": "Medium",
  "700": "Bold",
};

type AnatomyRow = { label: string; value: string };

function buildAnatomy(coreStyle: ComponentSpec[]): AnatomyRow[] {
  const map = new Map(coreStyle.map((s) => [s.key.toLowerCase(), s.value]));

  const missing = "—";
  const typeface = map.get("typeface") ?? missing;
  const weight = map.get("weight") ?? "500";
  const weightLabel = WEIGHT_LABELS[weight] ?? weight;
  const border = (map.get("border") ?? "none").replace(/\s*by default\s*$/i, "");

  return [
    { label: "Font", value: `${typeface} ${weightLabel}` },
    { label: "Size", value: map.get("size") ?? missing },
    { label: "Letter spacing", value: map.get("letter spacing") ?? missing },
    { label: "Line height", value: map.get("line height") ?? missing },
    { label: "Text transform", value: map.get("text transform") ?? missing },
    { label: "Radius", value: map.get("border radius") ?? missing },
    { label: "Padding", value: map.get("padding") ?? missing },
    // Only show border if it's a non-"none" value (keeps the list short)
    ...(/^none$/i.test(border) ? [] : [{ label: "Border", value: border }]),
  ];
}

/* =========================================================
   Reference CSS generation (unchanged: builds the full
   implementation stylesheet covering core + all variants).
   ========================================================= */

function cssPropertyFor(key: string): string | null {
  const lower = key.toLowerCase();
  const map: Record<string, string> = {
    typeface: "font-family",
    weight: "font-weight",
    size: "font-size",
    "letter spacing": "letter-spacing",
    "line height": "line-height",
    "text transform": "text-transform",
    "border radius": "border-radius",
    border: "border",
    padding: "padding",
  };
  return map[lower] ?? null;
}

function normalizeValueForCss(property: string, value: string): string {
  const trimmed = value.trim();
  if (property === "font-family") {
    if (/^roboto$/i.test(trimmed)) {
      return "\"Roboto\", Helvetica, Arial, -apple-system, BlinkMacSystemFont, \"Segoe UI\", sans-serif";
    }
    return trimmed;
  }
  if (property === "border") {
    const match = trimmed.match(/^(none|[^\s]+\s+solid\s+[^\s]+|[^\s]+)/i);
    if (match && /^none/i.test(match[0])) return "none";
    return trimmed.replace(/\s+by\s+default.*$/i, "");
  }
  return trimmed;
}

function buildReferenceCss(
  coreStyle: ComponentSpec[],
  variants: ButtonVariant[]
): string {
  if (variants.length === 0) return "";

  const lines: string[] = [];
  lines.push(`.button {`);
  lines.push(`  display: inline-flex;`);
  lines.push(`  align-items: center;`);
  lines.push(`  justify-content: center;`);
  for (const spec of coreStyle) {
    const property = cssPropertyFor(spec.key);
    if (!property) continue;
    const value = normalizeValueForCss(property, spec.value);
    lines.push(`  ${property}: ${value};`);
  }
  lines.push(`  cursor: pointer;`);
  lines.push(`}`);
  lines.push("");

  const slug = (name: string) =>
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");

  for (const variant of variants) {
    const className = `.button-${slug(variant.name)}`;
    lines.push(`${className} {`);
    lines.push(`  background: ${variant.background};`);
    lines.push(`  color: ${variant.text};`);
    if (variant.border && variant.border.toLowerCase() !== "none") {
      lines.push(`  border: ${variant.border};`);
    }
    lines.push(`}`);
    lines.push(`${className}:hover {`);
    lines.push(`  background: ${variant.hover};`);
    lines.push(`}`);
    lines.push("");
  }

  return lines.join("\n").trimEnd();
}

/** Build a style object of CSS custom properties that drive every
 *  interaction state of a .demo-button: base, hover, and the optional
 *  border (for ghost variants). Using CSS custom properties keeps the
 *  :hover / :active / :focus-visible rules in one place, regardless of
 *  variant. */
function buttonStyleForVariant(variant: ButtonVariant): React.CSSProperties {
  const props: Record<string, string> = {
    "--btn-bg": variant.background,
    "--btn-color": variant.text,
    "--btn-bg-hover": variant.hover,
  };
  if (variant.border && variant.border.toLowerCase() !== "none") {
    props["--btn-border"] = variant.border;
  }
  return props as React.CSSProperties;
}

/* =========================================================
   Page
   ========================================================= */

export default function ComponentsPage({ doc }: ComponentsPageProps) {
  const nav = findNavItem(doc.path);
  const { coreStyle, variants, usageNotes } = parseComponents(doc.content);
  const purpose = extractPurpose(doc.content);
  const source = extractSourceOfTruth(doc.content);
  const [cssOpen, setCssOpen] = useState(false);

  const anatomy = buildAnatomy(coreStyle);
  const referenceCss = buildReferenceCss(coreStyle, variants);

  // Resolve variants once into a lookup so the surface-examples section
  // can render a real live button per variant role without duplicating.
  const byName = new Map(
    variants.map((v) => [v.name.toLowerCase(), v] as const)
  );
  const primary = byName.get("primary");
  const secondary = byName.get("secondary");
  const ghostDark = byName.get("ghost / dark surface");
  const ghostLight = byName.get("ghost / light surface");

  void source;

  return (
    <section className="page page--wide">
      <header className="page__header">
        <div className="page__header-row">
          <h1 className="page__title">{nav?.label ?? doc.title}</h1>
          <div className="page__header-actions">
            <CopyMarkdownButton
              getMarkdown={() => getStandardMarkdown("components.md") ?? ""}
            />
          </div>
        </div>
        {purpose && <p className="page__lede">{purpose}</p>}
      </header>

      {/* 1 — Shared button style */}
      <section>
        <h2 id={slugify("Shared button style")} className="section-title">
          Shared button style
        </h2>
        <p className="section-lede">
          Universal rules applied to every variant. Hierarchy comes from color,
          not shape.
        </p>
        <div className="anatomy">
          <div className="anatomy__sample">
            <button
              type="button"
              className="demo-button"
              style={primary ? buttonStyleForVariant(primary) : undefined}
            >
              Learn more
            </button>
          </div>
          <dl className="anatomy__rules">
            {anatomy.map((row) => (
              <div className="anatomy__row" key={row.label}>
                <dt>{row.label}</dt>
                <dd>{row.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* 2 — Variant cards */}
      {variants.length > 0 && (
        <section>
          <h2 id={slugify("Variants")} className="section-title">
            Variants
          </h2>
          <p className="section-lede">
            Pick a variant by surface contrast, not by page type. Each
            card shows the live button at top with its specific values
            below.
          </p>
          <div className="variant-card-grid">
            {variants.map((variant) => {
              const isDarkSurface =
                /dark/i.test(variant.name) ||
                variant.background === "#C9A961" ||
                variant.background === "#032A57";
              return (
                <article className="variant-card" key={variant.name}>
                  <header className="variant-card__head">
                    <span className="variant-card__name">
                      {shortVariantName(variant.name)}
                    </span>
                  </header>
                  <div
                    className={`variant-card__stage variant-card__stage--${
                      isDarkSurface ? "dark" : "light"
                    }`}
                  >
                    <button
                      type="button"
                      className="demo-button"
                      style={buttonStyleForVariant(variant)}
                    >
                      Learn more
                    </button>
                  </div>
                  <dl className="variant-card__props">
                    <div className="variant-card__row">
                      <dt>Use on</dt>
                      <dd>{useOnFor(variant)}</dd>
                    </div>
                    <div className="variant-card__row">
                      <dt>Background</dt>
                      <dd>{colorName(variant.background)}</dd>
                    </div>
                    <div className="variant-card__row">
                      <dt>Text</dt>
                      <dd>{colorName(variant.text)}</dd>
                    </div>
                    <div className="variant-card__row">
                      <dt>Border</dt>
                      <dd>{borderColumn(variant.border)}</dd>
                    </div>
                  </dl>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* 3 — Surface examples */}
      <section>
        <h2 id={slugify("Surface examples")} className="section-title">
          Surface examples
        </h2>
        <p className="section-lede">The same system shown in context.</p>
        <div className="surface-demo-grid">
          <div className="surface-demo surface-demo--dark">
            <div className="surface-demo__eyebrow">Dark surface</div>
            <div className="surface-demo__row">
              {primary && (
                <button
                  type="button"
                  className="demo-button"
                  style={buttonStyleForVariant(primary)}
                >
                  Learn more
                </button>
              )}
              {ghostDark && (
                <button
                  type="button"
                  className="demo-button"
                  style={buttonStyleForVariant(ghostDark)}
                >
                  Learn more
                </button>
              )}
            </div>
          </div>
          <div className="surface-demo surface-demo--light">
            <div className="surface-demo__eyebrow">Light surface</div>
            <div className="surface-demo__row">
              {secondary && (
                <button
                  type="button"
                  className="demo-button"
                  style={buttonStyleForVariant(secondary)}
                >
                  Learn more
                </button>
              )}
              {ghostLight && (
                <button
                  type="button"
                  className="demo-button"
                  style={buttonStyleForVariant(ghostLight)}
                >
                  Learn more
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 4 — Usage */}
      {usageNotes.length > 0 && (
        <section>
          <h2 id={slugify("Usage")} className="section-title">
            Usage
          </h2>
          <ul className="rule-list">
            {usageNotes.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
        </section>
      )}

      {/* 5 — Reference CSS */}
      {referenceCss && (
        <section>
          <h2 id={slugify("Reference CSS")} className="section-title">
            Reference CSS
          </h2>
          <p className="section-lede">
            Implementation-ready stylesheet covering the shared style and all
            variants.
          </p>
          <div className="implementation-bar">
            <CopyCss css={referenceCss} label="full button CSS" />
            <button
              type="button"
              className="implementation-bar__toggle"
              aria-expanded={cssOpen}
              onClick={() => setCssOpen((value) => !value)}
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
      )}
    </section>
  );
}
