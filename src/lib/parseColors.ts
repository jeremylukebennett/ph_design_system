/**
 * Parse /04-microsite/content/colors.md into structured swatch data.
 *
 * The file is organized as H2 sections that each contain:
 *   1. optional intro line
 *   2. a markdown table of `| Token | Value | [Use] |` rows
 *   3. optional trailing prose (usage rules, "Do not use" lists, etc.)
 *
 * We keep the trailing prose per section so the Colors page can surface
 * rules immediately next to the swatches they apply to.
 */

export type ColorToken = {
  name: string;
  value: string;
  description?: string;
};

export type ColorSection = {
  heading: string;
  intro?: string;
  tokens: ColorToken[];
  notes?: string; // markdown content after the table, before the next H2
};

function stripCodeFences(value: string): string {
  return value.replace(/`/g, "").trim();
}

function parseTableRow(row: string): string[] | null {
  if (!row.startsWith("|")) return null;
  const cells = row.split("|").slice(1, -1).map((c) => c.trim());
  return cells.length ? cells : null;
}

export function parseColorSections(markdown: string): ColorSection[] {
  const lines = markdown.split(/\r?\n/);
  const sections: ColorSection[] = [];
  let current: ColorSection | null = null;
  let phase: "pre-table" | "in-table-header" | "in-table-body" | "post-table" =
    "pre-table";
  const notesBuffer: string[] = [];

  const pushCurrent = () => {
    if (!current) return;
    if (notesBuffer.length) {
      current.notes = notesBuffer.join("\n").replace(/^\s+|\s+$/g, "") || undefined;
    }
    if (current.tokens.length > 0) sections.push(current);
    current = null;
    notesBuffer.length = 0;
    phase = "pre-table";
  };

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();

    const h2 = line.match(/^##\s+(.+)$/);
    if (h2) {
      pushCurrent();
      const heading = h2[1].trim();
      // Skip utility sections that are not a swatch set
      if (
        heading.toLowerCase() === "purpose" ||
        heading.toLowerCase() === "quick copy block"
      ) {
        current = null;
        continue;
      }
      current = { heading, tokens: [] };
      phase = "pre-table";
      continue;
    }

    if (!current) continue;

    const cells = parseTableRow(line);

    if (phase === "pre-table") {
      if (cells) {
        phase = "in-table-header";
        continue;
      }
      if (line && !current.intro) current.intro = line;
      continue;
    }

    if (phase === "in-table-header") {
      // Expect a divider row next
      if (cells && cells.every((c) => /^:?-{2,}:?$/.test(c))) {
        phase = "in-table-body";
        continue;
      }
      // Malformed table — abandon
      phase = "post-table";
      continue;
    }

    if (phase === "in-table-body") {
      if (cells) {
        const [name, value, use] = cells;
        if (name && value) {
          current.tokens.push({
            name: name.trim(),
            value: stripCodeFences(value),
            description: use ? use.trim() : undefined,
          });
        }
        continue;
      }
      // No more table rows — switch to post-table, but preserve this line
      phase = "post-table";
      if (line) notesBuffer.push(line);
      continue;
    }

    // post-table: collect prose until the next H2
    notesBuffer.push(rawLine);
  }

  pushCurrent();
  return sections;
}
