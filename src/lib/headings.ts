/**
 * Extract a flat list of headings from markdown for the on-page TOC.
 * Returns H2 and H3 (H4 optional) with a slugged id.
 */

export type HeadingEntry = {
  level: 2 | 3 | 4;
  text: string;
  slug: string;
};

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/`/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export function extractHeadings(markdown: string): HeadingEntry[] {
  const lines = markdown.split(/\r?\n/);
  const out: HeadingEntry[] = [];
  let inFence = false;

  for (const line of lines) {
    if (/^```/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;

    const match = line.match(/^(#{2,4})\s+(.+?)\s*$/);
    if (!match) continue;
    const level = match[1].length as 2 | 3 | 4;
    const text = match[2].replace(/#+$/, "").trim();
    out.push({ level, text, slug: slugify(text) });
  }

  return out;
}
