/**
 * Parse /04-microsite/content/components.md into structured data for
 * the Components visual page.
 */

export type ButtonVariant = {
  name: string;
  background: string;
  text: string;
  hover: string;
  border: string;
  surface: "dark" | "light";
};

export type ComponentSpec = {
  key: string;
  value: string;
};

export type ComponentsData = {
  coreStyle: ComponentSpec[];
  variants: ButtonVariant[];
  usageNotes: string[];
};

function stripCode(value: string): string {
  // Markdown inline-code markers can appear at either end or around a
  // fragment (e.g. "`none` by default"). Remove them all so the extracted
  // value reads cleanly.
  return value.replace(/`/g, "").trim();
}

function deriveSurface(name: string): "dark" | "light" {
  const lower = name.toLowerCase();
  if (lower.includes("light surface")) return "light";
  if (lower.includes("dark surface")) return "dark";
  if (lower === "primary") return "dark";
  if (lower === "secondary") return "light";
  return "dark";
}

export function parseComponents(markdown: string): ComponentsData {
  const lines = markdown.split(/\r?\n/);

  const coreStyle: ComponentSpec[] = [];
  const variants: ButtonVariant[] = [];
  const usageNotes: string[] = [];

  let section: "none" | "core" | "variants" | "usage" = "none";
  let tableHeaderSeen = false;
  let tableDividerSeen = false;

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();

    const h3 = line.match(/^###\s+(.+)$/);
    if (h3) {
      const heading = h3[1].trim().toLowerCase();
      if (heading === "core button style") {
        section = "core";
      } else if (heading === "variants") {
        section = "variants";
        tableHeaderSeen = false;
        tableDividerSeen = false;
      } else if (heading === "usage") {
        section = "usage";
      } else {
        section = "none";
      }
      continue;
    }

    if (/^##\s+/.test(line)) {
      section = "none";
      continue;
    }

    if (section === "core") {
      const bullet = line.match(/^-\s+([^:]+):\s+(.+)$/);
      if (bullet) {
        coreStyle.push({
          key: bullet[1].trim(),
          value: stripCode(bullet[2].trim()),
        });
      }
      continue;
    }

    if (section === "variants") {
      if (!line.startsWith("|")) continue;
      const cells = line
        .split("|")
        .slice(1, -1)
        .map((c) => c.trim());
      if (cells.length < 5) continue;

      if (!tableHeaderSeen) {
        tableHeaderSeen = true;
        continue;
      }
      if (!tableDividerSeen) {
        if (cells.every((c) => /^:?-{2,}:?$/.test(c))) {
          tableDividerSeen = true;
        }
        continue;
      }

      const [name, background, text, hover, border] = cells;
      if (!name) continue;
      variants.push({
        name: name.trim(),
        background: stripCode(background),
        text: stripCode(text),
        hover: stripCode(hover),
        border: stripCode(border),
        surface: deriveSurface(name),
      });
      continue;
    }

    if (section === "usage") {
      const bullet = line.match(/^-\s+(.+)$/);
      if (bullet) usageNotes.push(bullet[1].trim());
      continue;
    }
  }

  return { coreStyle, variants, usageNotes };
}
