import type { DocumentRecord } from "../lib/content";
import MarkdownBody from "../components/MarkdownBody";
import { findNavItem } from "../lib/nav";
import {
  extractPurpose,
  stripLeadingH1,
  stripSection,
} from "../lib/docSections";

type MarkdownPageProps = {
  doc: DocumentRecord;
  onNavigate: (path: string) => void;
};

export default function MarkdownPage({ doc, onNavigate }: MarkdownPageProps) {
  const nav = findNavItem(doc.path);
  const lede = extractPurpose(doc.content);
  const body = stripSection(stripLeadingH1(doc.content), "Purpose");
  const title = nav?.label ?? doc.title;

  // Pages without an enhanced renderer fall back to the folder name as a
  // category label so something meaningful still renders.
  const prettyGroup = doc.folder.split("/")[0];

  return (
    <section className="page">
      <header className="page__header">
        <div className="page__eyebrow eyebrow">{prettyGroup}</div>
        <h1 className="page__title">{title}</h1>
        {lede && <p className="page__lede">{lede}</p>}
        <p className="page__source">
          Source: <code>{doc.path}</code>
        </p>
      </header>

      <MarkdownBody
        markdown={body}
        basePath={doc.path}
        onNavigate={onNavigate}
      />
    </section>
  );
}
