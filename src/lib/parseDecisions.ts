/**
 * Parse /06-decisions/decisions.md into a structured decision log.
 *
 * Format (from the repo's decision template):
 *   ## YYYY-MM-DD — Decision Title
 *   ### Context
 *   ...
 *   ### Decision
 *   ...
 *   ### Supersedes
 *   <date> — <title>   (or "None")
 *
 * Supersession is resolved by matching "<date> — <title>" against known
 * decisions so a supersedeBy pointer can be attached to earlier entries.
 */

export type DecisionSections = Partial<
  Record<
    | "Status"
    | "Summary"
    | "Context"
    | "Decision"
    | "Rationale"
    | "Alternatives Considered"
    | "Supersedes"
    | "Implications"
    | "Reference Values for Later Evaluation",
    string
  >
>;

export type Decision = {
  id: string; // `${date}::${title}`
  date: string;
  title: string;
  sections: DecisionSections;
  supersedes: string | null; // id of the earlier decision, if any
  supersededBy: string | null; // id of later decision that replaces this one
  isTemplate: boolean;
};

const SECTION_ORDER = [
  "Status",
  "Summary",
  "Context",
  "Decision",
  "Rationale",
  "Alternatives Considered",
  "Supersedes",
  "Implications",
  "Reference Values for Later Evaluation",
] as const;

function makeId(date: string, title: string): string {
  return `${date}::${title}`;
}

export function parseDecisions(markdown: string): Decision[] {
  const lines = markdown.split(/\r?\n/);
  const starts: Array<{
    index: number;
    date: string;
    title: string;
    isTemplate: boolean;
  }> = [];

  // Detect template section (the "## Template" block uses `[DATE]` placeholder)
  let templateMode = false;

  lines.forEach((line, index) => {
    if (/^##\s+Template\s*$/.test(line)) {
      templateMode = true;
      return;
    }

    // H2 decision header: ## 2026-04-02 — Title   or   ## [DATE] — [Title]
    const dated = line.match(/^##\s+(\d{4}-\d{2}-\d{2})\s+[—-]\s+(.+)$/);
    if (dated) {
      templateMode = false;
      starts.push({
        index,
        date: dated[1],
        title: dated[2].trim(),
        isTemplate: false,
      });
      return;
    }

    const placeholder = line.match(/^##\s+\[DATE\]\s+[—-]\s+\[.+\]$/);
    if (placeholder && templateMode) {
      starts.push({
        index,
        date: "TEMPLATE",
        title: "Template",
        isTemplate: true,
      });
    }
  });

  const decisions: Decision[] = starts.map((start, idx) => {
    const end = idx + 1 < starts.length ? starts[idx + 1].index : lines.length;
    const block = lines.slice(start.index + 1, end);
    const sections: DecisionSections = {};
    let currentName: string | null = null;
    let buffer: string[] = [];

    const flush = () => {
      if (currentName) {
        const value = buffer.join("\n").replace(/^\s+|\s+$/g, "");
        if (value) sections[currentName as keyof DecisionSections] = value;
      }
      buffer = [];
    };

    for (const row of block) {
      const sectionMatch = row.match(/^###\s+(.+)$/);
      if (sectionMatch) {
        flush();
        currentName = sectionMatch[1].trim();
        continue;
      }
      if (/^---\s*$/.test(row)) continue; // horizontal rule between decisions
      if (currentName) buffer.push(row);
    }
    flush();

    return {
      id: makeId(start.date, start.title),
      date: start.date,
      title: start.title,
      sections,
      supersedes: null,
      supersededBy: null,
      isTemplate: start.isTemplate,
    };
  });

  // Resolve supersedes pointers
  const byId = new Map(decisions.map((d) => [d.id, d]));
  const byDateTitle = (raw: string): Decision | undefined => {
    // Match `YYYY-MM-DD — Title` or loosely `YYYY-MM-DD Title`
    const match = raw.match(/(\d{4}-\d{2}-\d{2})\s*[—-]?\s*(.*)/);
    if (!match) return undefined;
    const date = match[1];
    const titleFragment = match[2].trim();
    // Find a decision with the same date and a title containing the fragment
    return decisions.find(
      (d) =>
        d.date === date &&
        (!titleFragment ||
          d.title.toLowerCase().includes(titleFragment.toLowerCase()) ||
          titleFragment.toLowerCase().includes(d.title.toLowerCase()))
    );
  };

  for (const decision of decisions) {
    const raw = decision.sections.Supersedes;
    if (!raw) continue;
    const cleaned = raw.replace(/\[|\]/g, "").trim();
    if (!cleaned || /^none$/i.test(cleaned)) continue;
    const target = byDateTitle(cleaned);
    if (target && target.id !== decision.id) {
      decision.supersedes = target.id;
      const prior = byId.get(target.id);
      if (prior) prior.supersededBy = decision.id;
    }
  }

  return decisions;
}

export function sectionOrder(): readonly string[] {
  return SECTION_ORDER;
}
