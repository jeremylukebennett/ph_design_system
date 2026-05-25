import { extractBulletSection, extractSection } from "./docSections";

export type CardSpecRow = {
  key: string;
  value: string;
};

export type CardVariant = {
  name: string;
  intro: string | null;
  rows: CardSpecRow[];
};

export type CardsData = {
  anatomy: CardSpecRow[];
  usage: string[];
  notes: string[];
  variants: CardVariant[];
};

function stripCode(value: string): string {
  return value.replace(/`/g, "").trim();
}

function parseTable(section: string | null): CardSpecRow[] {
  if (!section) return [];
  const lines = section.split(/\r?\n/);
  const rows: CardSpecRow[] = [];
  let headerSeen = false;
  let dividerSeen = false;

  for (const line of lines) {
    if (!line.trim().startsWith("|")) continue;
    const cells = line
      .split("|")
      .slice(1, -1)
      .map((cell) => cell.trim());
    if (cells.length < 2) continue;
    if (!headerSeen) {
      headerSeen = true;
      continue;
    }
    if (!dividerSeen) {
      if (cells.every((cell) => /^:?-{2,}:?$/.test(cell))) {
        dividerSeen = true;
      }
      continue;
    }
    rows.push({
      key: stripCode(cells[0]),
      value: stripCode(cells[1]),
    });
  }

  return rows;
}

function parseVariant(markdown: string, heading: string): CardVariant {
  const section = extractSection(markdown, heading, 3);
  const intro = section
    ?.split(/\r?\n\r?\n/)
    .map((part) => part.trim())
    .find((part) => part && !part.startsWith("|")) ?? null;

  return {
    name: heading,
    intro,
    rows: parseTable(section),
  };
}

export function parseCards(markdown: string): CardsData {
  return {
    anatomy: parseTable(extractSection(markdown, "Shared anatomy", 3)),
    usage: extractBulletSection(markdown, "Usage"),
    notes: extractBulletSection(markdown, "Notes"),
    variants: [
      parseVariant(markdown, "Dark surface card"),
      parseVariant(markdown, "Light surface card"),
    ].filter((variant) => variant.rows.length > 0),
  };
}
