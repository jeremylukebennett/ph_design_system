/**
 * Parse /04-microsite/content/typography.md into structured data.
 *
 * The file has:
 *   - a "## Type Scale" table with rows like "| Role | rem | px |"
 *   - a "## UI Roles" bullet list with one line per role describing
 *     the size / weight / tracking / case of each UI text role
 *   - other prose sections that we don't structure (rules, tool tips).
 */

export type TypeScaleRow = {
  role: string;
  rem: string;    // e.g. "5rem"
  px: string;     // e.g. "80px"
  category: "display" | "heading" | "body" | "meta";
  weight: number; // sensible default per role
  lineHeight: number;
  lineHeightLabel: string;
};

export type UIRole = {
  name: string;
  raw: string;    // full original bullet line minus the "Name: "
  size?: string;
  sizeNote?: string;       // qualifier next to the primary size, e.g. "canonical"
  altSize?: string;        // optional secondary size
  altSizeNote?: string;    // qualifier for the secondary size
  weight?: number;
  tracking?: string;
  lineHeight?: string;
  transform?: "none" | "uppercase";
};

export type TypographyData = {
  scale: TypeScaleRow[];
  uiRoles: UIRole[];
};

function categoryFor(role: string): TypeScaleRow["category"] {
  const r = role.toLowerCase();
  if (r === "display") return "display";
  if (/^h[1-4]$/.test(r)) return "heading";
  if (r.startsWith("body") || r === "small") return "body";
  return "meta";
}

function defaultWeight(role: string): number {
  const r = role.toLowerCase();
  if (r === "display") return 700;
  if (r === "h1") return 400;
  if (r === "h2" || r === "h3") return 400;
  if (r === "h4") return 500;
  if (r === "meta") return 500;
  return 400;
}

function lineHeightFor(role: string): {
  value: number;
  label: string;
} {
  const category = categoryFor(role);
  if (category === "display" || category === "heading") {
    return { value: 1.1, label: "1.1 lh" };
  }
  if (category === "meta") {
    return { value: 1.2, label: "1.2 lh" };
  }
  return { value: 1.3, label: "1.3 lh" };
}

export function parseTypography(markdown: string): TypographyData {
  const lines = markdown.split(/\r?\n/);
  const scale: TypeScaleRow[] = [];
  const uiRoles: UIRole[] = [];

  let section: "none" | "scale" | "ui" = "none";
  let headerSeen = false;
  let dividerSeen = false;

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();

    const h2 = line.match(/^##\s+(.+)$/);
    if (h2) {
      const heading = h2[1].trim().toLowerCase();
      if (heading === "type scale") {
        section = "scale";
        headerSeen = false;
        dividerSeen = false;
      } else if (heading === "ui roles") {
        section = "ui";
      } else {
        section = "none";
      }
      continue;
    }

    if (section === "scale") {
      if (!line.startsWith("|")) continue;
      const cells = line
        .split("|")
        .slice(1, -1)
        .map((c) => c.trim());
      if (cells.length < 3) continue;

      if (!headerSeen) {
        headerSeen = true;
        continue;
      }
      if (!dividerSeen) {
        if (cells.every((c) => /^:?-{2,}:?$/.test(c))) {
          dividerSeen = true;
        }
        continue;
      }

      const [role, rem, px] = cells;
      if (!role) continue;
      const lh = lineHeightFor(role);
      scale.push({
        role,
        rem,
        px,
        category: categoryFor(role),
        weight: defaultWeight(role),
        lineHeight: lh.value,
        lineHeightLabel: lh.label,
      });
      continue;
    }

    if (section === "ui") {
      const bullet = line.match(/^-\s+([^:]+):\s+(.+)$/);
      if (!bullet) continue;
      const name = bullet[1].trim();
      // Strip markdown backticks so the parser can match clean tokens.
      const raw = bullet[2].trim().replace(/`/g, "");

      // Parse comma-separated parts. A part may be a bare value like
      // "500" (weight) or a value with a trailing qualifier like
      // "11px canonical" (size + note). Match on prefix patterns so a
      // value with a qualifier still lands on the right field.
      const parts = raw.split(",").map((p) => p.trim()).filter(Boolean);
      const role: UIRole = { name, raw };

      for (const part of parts) {
        // Transform: stand-alone keywords
        if (/^(uppercase|normal case|none)$/i.test(part)) {
          role.transform = /^uppercase$/i.test(part) ? "uppercase" : "none";
          continue;
        }

        // Line-height: a number followed by "line-height" (or just a
        // unit-less number when context implies it).
        const lhMatch = part.match(
          /^(\d+(?:\.\d+)?)\s+line-height$/i
        );
        if (lhMatch) {
          role.lineHeight = lhMatch[1];
          continue;
        }

        // Size: a px or rem value at the start of the part, with any
        // remaining text treated as a qualifier note. Tracking (which
        // uses "em") is matched separately below.
        const sizeMatch = part.match(
          /^(\d+(?:\.\d+)?(?:px|rem))(?:\s+(.+))?$/
        );
        if (sizeMatch) {
          if (!role.size) {
            role.size = sizeMatch[1];
            role.sizeNote = sizeMatch[2] ?? undefined;
          } else if (!role.altSize) {
            role.altSize = sizeMatch[1];
            role.altSizeNote = sizeMatch[2] ?? undefined;
          }
          continue;
        }

        // Tracking: a value ending in "em" with optional sign (e.g.
        // 0.05em, -0.02em).
        if (/^-?\d*(?:\.\d+)?em$/.test(part)) {
          role.tracking = part;
          continue;
        }

        // Weight: a 3-digit number.
        if (/^\d{3}$/.test(part)) {
          role.weight = parseInt(part, 10);
          continue;
        }
      }

      uiRoles.push(role);
    }
  }

  return { scale, uiRoles };
}
