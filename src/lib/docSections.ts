function normalizeHeading(text: string): string {
  return text.trim().toLowerCase();
}

function findSectionBounds(
  markdown: string,
  heading: string,
  level = 2
): { start: number; end: number } | null {
  const lines = markdown.split(/\r?\n/);
  const target = normalizeHeading(heading);
  let start = -1;

  for (let i = 0; i < lines.length; i += 1) {
    const match = lines[i].match(/^(#{1,6})\s+(.+?)\s*$/);
    if (!match) continue;
    if (match[1].length !== level) continue;
    if (normalizeHeading(match[2]) !== target) continue;
    start = i;
    break;
  }

  if (start === -1) return null;

  let end = lines.length;
  for (let i = start + 1; i < lines.length; i += 1) {
    const match = lines[i].match(/^(#{1,6})\s+(.+?)\s*$/);
    if (!match) continue;
    if (match[1].length <= level) {
      end = i;
      break;
    }
  }

  return { start, end };
}

export function extractSection(
  markdown: string,
  heading: string,
  level = 2
): string | null {
  const bounds = findSectionBounds(markdown, heading, level);
  if (!bounds) return null;
  const lines = markdown.split(/\r?\n/);
  return lines.slice(bounds.start + 1, bounds.end).join("\n").trim();
}

export function extractBulletSection(
  markdown: string,
  heading: string,
  level = 2
): string[] {
  const section = extractSection(markdown, heading, level);
  if (!section) return [];
  return section
    .split(/\r?\n/)
    .map((line) => line.match(/^\s*-\s+(.+)$/))
    .filter((match): match is RegExpMatchArray => match !== null)
    .map((match) => match[1].trim());
}

export function extractPurpose(markdown: string): string | null {
  const section = extractSection(markdown, "Purpose");
  if (!section) return null;
  return (
    section
      .split("\n\n")
      .map((part) => part.trim())
      .find((part) => part && !part.toLowerCase().startsWith("source of truth")) ??
    null
  );
}

export function extractSourceOfTruth(markdown: string): string | null {
  const match = markdown.match(/Source of truth:\s*\[`([^`]+)`\]\(([^)]+)\)/);
  return match ? match[1] : null;
}

export function stripLeadingH1(markdown: string): string {
  return markdown.replace(/^#\s+.*\n+/, "").trim();
}

export function stripSection(markdown: string, heading: string, level = 2): string {
  const bounds = findSectionBounds(markdown, heading, level);
  if (!bounds) return markdown.trim();
  const lines = markdown.split(/\r?\n/);
  lines.splice(bounds.start, bounds.end - bounds.start);
  return lines.join("\n").trim();
}
