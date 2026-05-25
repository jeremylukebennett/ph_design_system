import type { JSX } from "react";
import type { DocumentRecord } from "./lib/content";
import ColorsPage from "./pages/ColorsPage";
import DecisionsPage from "./pages/DecisionsPage";
import TypographyPage from "./pages/TypographyPage";
import ComponentsPage from "./pages/ComponentsPage";
import CardsPage from "./pages/CardsPage";
import LogoPage from "./pages/LogoPage";
import LayoutPage from "./pages/LayoutPage";
import FormsPage from "./pages/FormsPage";
import ToolGuidancePage from "./pages/ToolGuidancePage";
import MarkdownPage from "./pages/MarkdownPage";

/**
 * Map a document path to an enhanced page component. Everything not listed
 * here falls through to MarkdownPage, which renders the raw markdown with
 * tasteful typography.
 */

type RenderArgs = {
  doc: DocumentRecord;
  onNavigate: (path: string) => void;
};

type PageRenderer = (args: RenderArgs) => JSX.Element;

const registry: Record<string, PageRenderer> = {
  "04-microsite/content/colors.md": ({ doc, onNavigate }) => (
    <ColorsPage doc={doc} onNavigate={onNavigate} />
  ),
  "04-microsite/content/typography.md": ({ doc, onNavigate }) => (
    <TypographyPage doc={doc} onNavigate={onNavigate} />
  ),
  "04-microsite/content/layout.md": ({ doc, onNavigate }) => (
    <LayoutPage doc={doc} onNavigate={onNavigate} />
  ),
  "04-microsite/content/components.md": ({ doc }) => (
    <ComponentsPage doc={doc} />
  ),
  "04-microsite/content/cards.md": ({ doc }) => (
    <CardsPage doc={doc} />
  ),
  "04-microsite/content/forms.md": ({ doc, onNavigate }) => (
    <FormsPage doc={doc} onNavigate={onNavigate} />
  ),
  "04-microsite/content/tool-guidance.md": ({ doc, onNavigate }) => (
    <ToolGuidancePage doc={doc} onNavigate={onNavigate} />
  ),
  "04-microsite/content/logo.md": ({ doc }) => <LogoPage doc={doc} />,
  "06-decisions/decisions.md": ({ doc }) => <DecisionsPage doc={doc} />,
};

export function renderPage(args: RenderArgs): JSX.Element {
  const renderer = registry[args.doc.path];
  if (renderer) return renderer(args);
  return <MarkdownPage doc={args.doc} onNavigate={args.onNavigate} />;
}
