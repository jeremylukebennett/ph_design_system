import { useState } from "react";
import type { DocumentRecord } from "../lib/content";
import { logoAssets, publicAssetUrl, type LogoAsset } from "../lib/content";
import { copyToClipboard } from "../lib/clipboard";
import { findNavItem } from "../lib/nav";
import { slugify } from "../lib/headings";
import {
  extractBulletSection,
  extractPurpose,
  extractSection,
  extractSourceOfTruth,
} from "../lib/docSections";
import CopyMarkdownButton from "../components/CopyMarkdownButton";
import { getStandardMarkdown } from "../lib/markdownExport";

type LogoPageProps = {
  doc: DocumentRecord;
};

/**
 * Group the four approved assets into a logotype (primary wordmark)
 * and a mark (icon-only), each with a "dark on light" and "light on dark"
 * pairing drawn from the actual files on disk.
 */
type LogoPair = {
  title: string;
  description: string;
  dark: LogoAsset | undefined;
  light: LogoAsset | undefined;
  /** Maximum rendered height inside each stage (keeps proportions). */
  previewHeight: number;
  /** "wordmark" | "mark" — used to style the stage. */
  kind: "wordmark" | "mark";
};

type LogoFill = {
  hex: string;
  token: string;
};

/** The fill colors used inside the SVGs themselves, cross-referenced to
 *  the brand neutral scale so users can tie a logo back to the palette. */
const FILL_DARK: LogoFill = { hex: "#1B2430", token: "Neutral 900" };
const FILL_LIGHT: LogoFill = { hex: "#FCFBF8", token: "Neutral 0" };

function findAsset(group: string, base: string): LogoAsset | undefined {
  return logoAssets.find((a) => a.group === group && a.base === base);
}

export default function LogoPage({ doc }: LogoPageProps) {
  const nav = findNavItem(doc.path);
  const purpose = extractPurpose(doc.content);
  const source = extractSourceOfTruth(doc.content);

  const usageRules = extractBulletSection(doc.content, "Approved use");
  const misuseRules = extractBulletSection(doc.content, "Misuse");
  const clearSpaceRules = extractBulletSection(doc.content, "Clear space");
  const minSizeRules = extractBulletSection(doc.content, "Minimum size");
  const lockupContent = (
    extractSection(doc.content, "Lockup variants") ?? ""
  ).trim();

  const pairs: LogoPair[] = [
    {
      title: "Primary logotype",
      description: "Default brand signature. Use unless space forces the mark.",
      dark: findAsset("primary", "logo-primary"),
      light: findAsset("primary", "logo-primary-white"),
      previewHeight: 64,
      kind: "wordmark",
    },
    {
      title: "Mark",
      description: "Compact symbol for constrained contexts (favicons, avatars).",
      dark: findAsset("secondary", "logo-mark"),
      light: findAsset("secondary", "logo-mark-light"),
      previewHeight: 96,
      kind: "mark",
    },
  ];

  void source;

  return (
    <section className="page page--wide">
      <header className="page__header">
        <div className="page__header-row">
          <h1 className="page__title">{nav?.label ?? doc.title}</h1>
          <div className="page__header-actions">
            <CopyMarkdownButton
              getMarkdown={() => getStandardMarkdown("logo-usage.md") ?? ""}
            />
          </div>
        </div>
        {purpose && <p className="page__lede">{purpose}</p>}
      </header>

      {pairs.map((pair) => (
        <section key={pair.title}>
          <h2 id={slugify(pair.title)} className="section-title">
            {pair.title}
          </h2>
          <p className="section-lede">{pair.description}</p>
          <div className="logo-pair">
            <LogoTile
              asset={pair.dark}
              surface="light"
              surfaceLabel="Dark on light"
              previewHeight={pair.previewHeight}
              kind={pair.kind}
              fill={FILL_DARK}
            />
            <LogoTile
              asset={pair.light}
              surface="dark"
              surfaceLabel="Light on dark"
              previewHeight={pair.previewHeight}
              kind={pair.kind}
              fill={FILL_LIGHT}
            />
          </div>
        </section>
      ))}

      {clearSpaceRules.length > 0 && (
        <section>
          <h2 id={slugify("Clear space")} className="section-title">
            Clear space
          </h2>
          <p className="section-lede">
            Empty area required around the logo so it reads clearly.
          </p>
          <ClearSpaceDemo />
          <ul className="rule-list">
            {clearSpaceRules.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
        </section>
      )}

      {minSizeRules.length > 0 && (
        <section>
          <h2 id={slugify("Minimum size")} className="section-title">
            Minimum size
          </h2>
          <p className="section-lede">
            Smallest acceptable rendered widths. Renders below are at the
            exact minimum size.
          </p>
          <MinSizeDemo />
          <ul className="rule-list">
            {minSizeRules.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
        </section>
      )}

      {usageRules.length > 0 && (
        <section>
          <h2 id={slugify("Approved use")} className="section-title">
            Approved use
          </h2>
          <ul className="rule-list">
            {usageRules.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
        </section>
      )}

      {misuseRules.length > 0 && (
        <section>
          <h2 id={slugify("Misuse")} className="section-title">
            Misuse
          </h2>
          <ul className="rule-list">
            {misuseRules.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
        </section>
      )}

      {lockupContent && (
        <section>
          <h2 id={slugify("Lockup variants")} className="section-title">
            Lockup variants
          </h2>
          <p className="rule-prose">{lockupContent}</p>
        </section>
      )}
    </section>
  );
}

type LogoTileProps = {
  asset: LogoAsset | undefined;
  surface: "dark" | "light";
  surfaceLabel: string;
  previewHeight: number;
  kind: "wordmark" | "mark";
  fill: LogoFill;
};

const copyIcon = (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
  >
    <rect x="9" y="9" width="11" height="11" rx="2" />
    <path d="M5 15V6a2 2 0 0 1 2-2h9" />
  </svg>
);

const checkIcon = (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.4"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
  >
    <path d="M4 12l5 5L20 6" />
  </svg>
);

const downloadIcon = (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
  >
    <path d="M12 3v12" />
    <path d="M7 10l5 5 5-5" />
    <path d="M5 21h14" />
  </svg>
);

/** Renders a wordmark in the variant that contrasts with the current
 *  theme: dark-fill on the light theme, white-fill on the dark theme. */
function ThemedWordmark({ width }: { width: number }) {
  return (
    <>
      <img
        className="themed-logo themed-logo--dark-fill"
        src={publicAssetUrl("/logos/primary/logo-primary.svg") ?? ""}
        alt=""
        style={{ width }}
      />
      <img
        className="themed-logo themed-logo--light-fill"
        src={publicAssetUrl("/logos/primary/logo-primary-white.svg") ?? ""}
        alt=""
        style={{ width }}
      />
    </>
  );
}

function ThemedMark({ width }: { width: number }) {
  return (
    <>
      <img
        className="themed-logo themed-logo--dark-fill"
        src={publicAssetUrl("/logos/secondary/logo-mark.svg") ?? ""}
        alt=""
        style={{ width, height: width }}
      />
      <img
        className="themed-logo themed-logo--light-fill"
        src={publicAssetUrl("/logos/secondary/logo-mark-light.svg") ?? ""}
        alt=""
        style={{ width, height: width }}
      />
    </>
  );
}

function ClearSpaceDemo() {
  return (
    <div className="logo-clearspace-demo">
      <div className="logo-clearspace-demo__zone">
        <ThemedWordmark width={240} />
      </div>
      <p className="logo-clearspace-demo__caption">
        The dashed boundary marks clear space at 1× the mark height,
        measured from the outer edges of the logo artwork. Approved logo
        files are transparent — the background surface is not part of the
        logo.
      </p>
    </div>
  );
}

function MinSizeDemo() {
  return (
    <div className="logo-minsize-demo">
      <div className="logo-minsize-demo__row">
        <div className="logo-minsize-demo__cell">
          <ThemedWordmark width={165} />
          <span className="logo-minsize-demo__label">Wordmark · 165 px</span>
        </div>
        <div className="logo-minsize-demo__cell">
          <ThemedMark width={24} />
          <span className="logo-minsize-demo__label">Mark · 24 px</span>
        </div>
      </div>
    </div>
  );
}

function LogoTile({
  asset,
  surface,
  surfaceLabel,
  previewHeight,
  kind,
  fill,
}: LogoTileProps) {
  const [copied, setCopied] = useState(false);

  if (!asset) {
    return (
      <div className="logo-tile logo-tile--missing">
        <div className="logo-tile__head">{surfaceLabel}</div>
        <div className="logo-tile__stage">
          <span className="logo-tile__missing">Asset missing</span>
        </div>
      </div>
    );
  }

  const onCopySvg = async () => {
    if (!asset.svgSource) return;
    const ok = await copyToClipboard(asset.svgSource);
    if (!ok) return;
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1200);
  };

  return (
    <article className="logo-tile" data-surface={surface}>
      <div className="logo-tile__head">
        <span className="logo-tile__surface">{surfaceLabel}</span>
        <span className="logo-tile__files">
          {asset.svgFileName && <code>{asset.svgFileName}</code>}
        </span>
      </div>
      <div
        className={`logo-tile__stage logo-tile__stage--${surface} logo-tile__stage--${kind}`}
      >
        {asset.svgUrl ? (
          <img
            src={asset.svgUrl}
            alt={`${asset.base} ${surfaceLabel.toLowerCase()}`}
            style={{ height: previewHeight, width: "auto", maxWidth: "100%" }}
          />
        ) : (
          <span className="logo-tile__missing">SVG missing</span>
        )}
      </div>
      <div className="logo-tile__fill">
        <span
          className="logo-tile__fill-chip"
          style={{ background: fill.hex }}
          aria-hidden
        />
        <span className="logo-tile__fill-label">Logo fill</span>
        <span className="logo-tile__fill-hex">{fill.hex}</span>
        <span className="logo-tile__fill-token">{fill.token}</span>
      </div>
      <div className="logo-tile__actions">
        <button
          type="button"
          className="logo-action"
          data-copied={copied}
          onClick={onCopySvg}
          disabled={!asset.svgSource}
          aria-label={`Copy ${asset.base} SVG to clipboard`}
          title={copied ? "Copied" : "Copy SVG markup"}
        >
          <span className="logo-action__icon">
            {copied ? checkIcon : copyIcon}
          </span>
          <span>{copied ? "Copied" : "Copy SVG"}</span>
        </button>

        {asset.svgUrl && asset.svgFileName && (
          <a
            className="logo-action"
            href={asset.svgUrl}
            download={asset.svgFileName}
            aria-label={`Download ${asset.svgFileName}`}
          >
            <span className="logo-action__icon">{downloadIcon}</span>
            <span>SVG</span>
          </a>
        )}

        {asset.pngUrl && asset.pngFileName && (
          <a
            className="logo-action"
            href={asset.pngUrl}
            download={asset.pngFileName}
            aria-label={`Download ${asset.pngFileName}`}
          >
            <span className="logo-action__icon">{downloadIcon}</span>
            <span>PNG</span>
          </a>
        )}
      </div>
    </article>
  );
}
