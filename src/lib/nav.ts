import { hasDoc } from "./content";

/**
 * Navigation model.
 *
 * The microsite surfaces a single curated set of reference pages — the
 * standards a designer or collaborator uses day-to-day. Source-of-truth
 * markdown, formal decision history, and project admin still live in the
 * repository (and in the generated content index, so the Copy-markdown
 * export keeps working) but are intentionally not exposed in the
 * microsite's navigation, search, or pages.
 */

export type NavBucket = "reference";

export type NavItem = {
  path: string;
  label: string;
  description?: string;
  bucket: NavBucket;
};

export function navBucketLabel(_item: NavItem): string {
  return "Reference";
}

const reference: NavItem[] = [
  {
    path: "04-microsite/content/colors.md",
    label: "Colors",
    description: "Palette, tones, utility gold",
    bucket: "reference",
  },
  {
    path: "04-microsite/content/typography.md",
    label: "Typography",
    description: "Type scale, roles, rules",
    bucket: "reference",
  },
  {
    path: "04-microsite/content/layout.md",
    label: "Layout",
    description: "Spacing, composition, breakpoints",
    bucket: "reference",
  },
  {
    path: "04-microsite/content/logo.md",
    label: "Logo",
    description: "Approved files and usage",
    bucket: "reference",
  },
  {
    path: "04-microsite/content/components.md",
    label: "Buttons",
    description: "Anatomy, variants, and surface rules",
    bucket: "reference",
  },
  {
    path: "04-microsite/content/cards.md",
    label: "Cards",
    description: "Dark and light surface card variants",
    bucket: "reference",
  },
  {
    path: "04-microsite/content/forms.md",
    label: "Forms",
    description: "Dark-context form spec, anatomy and states",
    bucket: "reference",
  },
  {
    path: "04-microsite/content/downloads.md",
    label: "Downloads",
    description: "Approved assets",
    bucket: "reference",
  },
  {
    path: "04-microsite/content/tool-guidance.md",
    label: "Tool guidance",
    description: "Canva, PowerPoint, Word",
    bucket: "reference",
  },
  {
    path: "04-microsite/content/squarespace-guide.md",
    label: "Squarespace guide",
    description: "How the live site is built and maintained",
    bucket: "reference",
  },
];

/** The full, ordered set of pages the microsite exposes. */
export const navItems: NavItem[] = reference.filter((item) => hasDoc(item.path));

export function referenceNav(): NavItem[] {
  return navItems;
}

export function findNavItem(path: string): NavItem | undefined {
  return navItems.find((item) => item.path === path);
}

function humanizeSegment(segment: string): string {
  return segment
    .replace(/^[0-9]+-/, "")
    .replace(/\.md$/, "")
    .replace(/[-_]/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export type Crumb = {
  label: string;
  path?: string;
  /** True for the "Home" crumb, so the renderer can swap in a house icon
   *  in place of the label text. */
  home?: boolean;
};

/**
 * Two-layer breadcrumb trail:
 *   - "Home" is always first and navigates to the empty route.
 *   - The current page is the only other crumb and is non-clickable.
 */
export function breadcrumbs(currentPath: string): Crumb[] {
  const crumbs: Crumb[] = [{ label: "Home", path: "", home: true }];
  if (!currentPath) return crumbs;

  // Prefer an explicit nav label when we have one, so renamed entries
  // (e.g. components.md → "Buttons") read correctly in the trail.
  const nav = navItems.find((item) => item.path === currentPath);
  const segments = currentPath.split("/");
  const last = segments[segments.length - 1] ?? currentPath;
  crumbs.push({ label: nav?.label ?? humanizeSegment(last) });

  return crumbs;
}

export function crumbsFor(path: string): string[] {
  return path.split("/").map(humanizeSegment);
}
