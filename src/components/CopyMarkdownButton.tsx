import { useState } from "react";
import { copyToClipboard } from "../lib/clipboard";

type CopyMarkdownButtonProps = {
  /** Lazy so the markdown isn't constructed unless the button is clicked. */
  getMarkdown: () => string;
  /** Default: "Copy markdown for LLM" */
  label?: string;
  /** Default: "Copied" */
  copiedLabel?: string;
  /** Pill = small inline button; card = large CTA used on the homepage. */
  variant?: "pill" | "card" | "icon";
  /** Card variant only — small caption beneath the label (e.g. "38 KB"). */
  meta?: string;
  /** Card variant only — tagline shown above the button. */
  description?: string;
  /** Card variant only — section heading shown above the description. */
  heading?: string;
  /** Optional aria-label override (defaults to the visible label). */
  ariaLabel?: string;
  /** Optional class name override appended to the variant class. */
  className?: string;
};

const clipboardIcon = (
  <svg
    className="copy-md__icon"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
  >
    <rect x="9" y="3" width="6" height="3" rx="1" />
    <path d="M9 4.5H7a2 2 0 0 0-2 2V19a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V6.5a2 2 0 0 0-2-2h-2" />
  </svg>
);

const checkIcon = (
  <svg
    className="copy-md__icon"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
  >
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);

export default function CopyMarkdownButton({
  getMarkdown,
  label = "Copy markdown for LLM",
  copiedLabel = "Copied",
  variant = "pill",
  meta,
  description,
  heading,
  ariaLabel,
  className,
}: CopyMarkdownButtonProps) {
  const [copied, setCopied] = useState(false);

  const onClick = async () => {
    const text = getMarkdown();
    const ok = await copyToClipboard(text);
    if (!ok) return;
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  };

  const baseClass = `copy-md copy-md--${variant}`;
  const buttonClass = className ? `${baseClass} ${className}` : baseClass;
  const visibleLabel = copied ? copiedLabel : label;

  if (variant === "card") {
    return (
      <div className="copy-md-card">
        {heading && <p className="copy-md-card__eyebrow">{heading}</p>}
        {description && <p className="copy-md-card__desc">{description}</p>}
        <button
          type="button"
          className={buttonClass}
          data-copied={copied}
          onClick={onClick}
          aria-label={ariaLabel ?? label}
        >
          {copied ? checkIcon : clipboardIcon}
          <span className="copy-md__label">{visibleLabel}</span>
          {meta && !copied && <span className="copy-md__meta">{meta}</span>}
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      className={buttonClass}
      data-copied={copied}
      onClick={onClick}
      aria-label={ariaLabel ?? label}
    >
      {copied ? checkIcon : clipboardIcon}
      {variant !== "icon" && (
        <span className="copy-md__label">{visibleLabel}</span>
      )}
    </button>
  );
}
