import { documents } from "../lib/content";
import CopyMarkdownButton from "../components/CopyMarkdownButton";
import {
  getDesignSystemBundle,
  formatBytes,
  formatWordCount,
} from "../lib/markdownExport";
import { findNavItem } from "../lib/nav";
import { buildHref } from "../lib/router";

type HomePageProps = {
  onNavigate: (path: string) => void;
};

const featured: Array<{ path: string }> = [
  { path: "04-microsite/content/colors.md" },
  { path: "04-microsite/content/typography.md" },
  { path: "04-microsite/content/layout.md" },
  { path: "04-microsite/content/logo.md" },
  { path: "04-microsite/content/components.md" },
  { path: "04-microsite/content/cards.md" },
  { path: "04-microsite/content/forms.md" },
  { path: "04-microsite/content/downloads.md" },
  { path: "04-microsite/content/tool-guidance.md" },
];

export default function HomePage({ onNavigate }: HomePageProps) {
  const cards = featured
    .map((entry) => {
      const nav = findNavItem(entry.path);
      if (!nav) return null;
      return { ...entry, label: nav.label, description: nav.description ?? "" };
    })
    .filter((c): c is NonNullable<typeof c> => c !== null);

  void documents;

  const bundle = getDesignSystemBundle();
  const fileLabel = `${bundle.fileCount} ${
    bundle.fileCount === 1 ? "file" : "files"
  }`;
  const svgLabel =
    bundle.svgCount > 0
      ? ` + ${bundle.svgCount} ${bundle.svgCount === 1 ? "SVG" : "SVGs"}`
      : "";
  const bundleMeta = `${formatBytes(bundle.bytes)} · ${formatWordCount(
    bundle.words
  )} · ${fileLabel}${svgLabel}`;

  return (
    <section className="page">
      <header className="page__header">
        <h1 className="page__title">Standards reference</h1>
        <p className="page__lede">
          Approved colors, type, layout, and assets for everyday use across
          Canva, PowerPoint, Word, and the marketing website.
        </p>
      </header>

      <h2 className="section-title">Quick facts</h2>
      <p className="section-lede">The locked primitives.</p>
      <div className="home-quickfacts">
        <a
          className="home-quickfact"
          href={buildHref("04-microsite/content/colors.md", "brand-colors")}
        >
          <span className="home-quickfact__label">Primary navy</span>
          <span className="home-quickfact__value">
            <span
              className="home-quickfact__chip"
              style={{ background: "#032A57" }}
            />
            #032A57
          </span>
        </a>
        <a
          className="home-quickfact"
          href={buildHref("04-microsite/content/colors.md", "brand-colors")}
        >
          <span className="home-quickfact__label">Primary gold</span>
          <span className="home-quickfact__value">
            <span
              className="home-quickfact__chip"
              style={{ background: "#C9A961" }}
            />
            #C9A961
          </span>
        </a>
        <a
          className="home-quickfact"
          href={buildHref("04-microsite/content/typography.md", "typeface")}
        >
          <span className="home-quickfact__label">Typeface</span>
          <span className="home-quickfact__value">Roboto</span>
        </a>
      </div>

      <h2 className="section-title">Use with an LLM</h2>
      <p className="section-lede">
        Paste the full design system into Claude or ChatGPT to generate
        on-brand components, page mockups, or new ideas.
      </p>
      <CopyMarkdownButton
        variant="card"
        heading="LLM prompt"
        description="A single-file export of every brand-system standard, with a navigable index, ready to drop into any LLM."
        getMarkdown={() => bundle.markdown}
        label="Copy design system markdown"
        meta={bundleMeta}
      />

      <h2 className="section-title">Jump to</h2>
      <p className="section-lede">Everyday reference pages.</p>
      <div className="home-grid">
        {cards.map((card) => (
          <a
            key={card.path}
            className="home-card"
            href={buildHref(card.path)}
            onClick={(event) => {
              event.preventDefault();
              onNavigate(card.path);
            }}
          >
            <span className="home-card__title">{card.label}</span>
            {card.description && (
              <span className="home-card__desc">{card.description}</span>
            )}
          </a>
        ))}
      </div>
    </section>
  );
}
