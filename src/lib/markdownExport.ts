import { documents, getDoc, generatedAt, logoAssets, type LogoAsset } from "./content";

/**
 * Markdown export helpers for the LLM-forward Copy buttons.
 *
 * The per-page Copy buttons hand designers the canonical
 * /02-brand-system/<topic>.md file as a self-contained spec they can
 * paste into an LLM. The global homepage / topbar Copy button hands them
 * a single bundle of every brand-system file with a short generated
 * preamble so the LLM has a navigable index.
 */

const BRAND_SYSTEM_PREFIX = "02-brand-system/";

/** Order chosen so the bundle reads top-down from foundations → tokens →
 *  patterns → applied rules. Imagery is last because it is the least
 *  finalized of the standards. */
const BUNDLE_ORDER = [
  "principles.md",
  "colors.md",
  "typography.md",
  "layout.md",
  "logo-usage.md",
  "components.md",
  "imagery.md",
];

export type MarkdownBundle = {
  markdown: string;
  bytes: number;
  words: number;
  /** Count of brand-system markdown files included in the bundle. */
  fileCount: number;
  /** Count of logo SVG assets embedded in the appendix. */
  svgCount: number;
};

/** Returns the raw markdown for a single brand-system file, or null if
 *  no such standard exists yet. */
export function getStandardMarkdown(fileName: string): string | null {
  const doc = getDoc(`${BRAND_SYSTEM_PREFIX}${fileName}`);
  return doc?.content ?? null;
}

/** True when `/02-brand-system/<fileName>` exists as a bundled doc. */
export function hasStandard(fileName: string): boolean {
  return getStandardMarkdown(fileName) !== null;
}

function countWords(text: string): number {
  const matches = text.match(/\S+/g);
  return matches ? matches.length : 0;
}

/** Short usage caption per logo asset, derived from the asset id so it
 *  stays correct if the marketing team adds new variants. */
function captionForLogo(asset: LogoAsset): string {
  const id = asset.id.toLowerCase();
  const isLight = id.includes("white") || id.includes("light");
  if (asset.group === "secondary") {
    return isLight
      ? "Standalone mark for tight spaces — light variant for dark surfaces."
      : "Standalone mark for tight spaces — dark variant for light surfaces.";
  }
  return isLight
    ? "Full wordmark — light variant for dark surfaces."
    : "Full wordmark — dark variant for light surfaces.";
}

/** Build the Logo SVG appendix. Each asset is fenced as ```svg so the
 *  LLM (and the markdown renderer) treats it as code, not as content to
 *  parse. The XML declaration is preserved as-is — every consumer this
 *  reaches handles it fine, and stripping it would diverge from the
 *  source files designers can also download from the Logo page. */
function formatLogoAppendix(): string {
  const assets = logoAssets.filter((a) => a.svgSource);
  if (assets.length === 0) return "";

  const intro = [
    "## Logo SVG sources",
    "",
    "Drop these directly into HTML or JSX. Each variant is the canonical SVG file shipped in the brand asset set; pick the one that matches your surface.",
    "",
  ].join("\n");

  const sections = assets.map((asset) => {
    const caption = captionForLogo(asset);
    return [
      `### ${asset.id}`,
      "",
      caption,
      "",
      "```svg",
      asset.svgSource!.trim(),
      "```",
    ].join("\n");
  });

  return [intro, ...sections].join("\n");
}

function preamble(fileNames: string[], includeLogos: boolean): string {
  const generated = generatedAt
    ? new Date(generatedAt).toISOString().slice(0, 10)
    : "";
  const indexLines = fileNames
    .map((name) => {
      const doc = getDoc(`${BRAND_SYSTEM_PREFIX}${name}`);
      const title = doc?.title ?? name.replace(/\.md$/, "");
      return `- ${title} (${name})`;
    });
  if (includeLogos) {
    indexLines.push("- Logo SVG sources (appendix)");
  }

  return [
    "# Purity Health design system",
    "",
    `Single-file export of the complete brand standard${
      generated ? `, generated ${generated}` : ""
    }. Paste into an LLM as context for generating on-brand components, page mockups, or new ideas.`,
    "",
    "## Contents",
    "",
    indexLines.join("\n"),
    "",
  ].join("\n");
}

/** Concatenate every brand-system markdown file (minus README.md, which
 *  is a folder map rather than a standard) into a single LLM-ready
 *  string. Files are ordered by `BUNDLE_ORDER`; any new files dropped
 *  into /02-brand-system/ are appended in alphabetical order so the
 *  export stays current without code changes. */
export function getDesignSystemBundle(): MarkdownBundle {
  const seen = new Set<string>();
  const ordered: string[] = [];

  for (const name of BUNDLE_ORDER) {
    if (hasStandard(name)) {
      ordered.push(name);
      seen.add(name);
    }
  }

  // Catch any future brand-system files not in BUNDLE_ORDER.
  const extras = documents
    .filter((doc) => doc.path.startsWith(BRAND_SYSTEM_PREFIX))
    .map((doc) => doc.path.slice(BRAND_SYSTEM_PREFIX.length))
    .filter((name) => name !== "README.md" && !seen.has(name))
    .sort((a, b) => a.localeCompare(b, "en"));

  for (const name of extras) {
    ordered.push(name);
    seen.add(name);
  }

  const sections = ordered.map((name) => {
    const body = getStandardMarkdown(name) ?? "";
    return [`<!-- /02-brand-system/${name} -->`, body.trim()].join("\n\n");
  });

  const logoAppendix = formatLogoAppendix();
  const includeLogos = logoAppendix.length > 0;
  const all: string[] = [preamble(ordered, includeLogos), ...sections];
  if (includeLogos) all.push(logoAppendix);

  const markdown = all.join("\n---\n\n").trim() + "\n";

  return {
    markdown,
    bytes: new TextEncoder().encode(markdown).length,
    words: countWords(markdown),
    fileCount: ordered.length,
    svgCount: logoAssets.filter((a) => a.svgSource).length,
  };
}

/** Format byte count for display (e.g. "38 KB"). */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return `${Math.round(bytes / 1024)} KB`;
}

/** Format a word count for display (e.g. "~9,200 words"). */
export function formatWordCount(words: number): string {
  if (words < 1000) return `~${words} words`;
  // Round to nearest 100 for the "~" estimate to feel honest.
  const rounded = Math.round(words / 100) * 100;
  return `~${rounded.toLocaleString("en-US")} words`;
}
