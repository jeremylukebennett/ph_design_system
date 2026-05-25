import { useState } from "react";
import { copyToClipboard } from "../lib/clipboard";

type CopyCssProps = {
  /** Implementation-ready CSS block the user will paste into their own code. */
  css: string;
  /** Human label for aria + tooltip, e.g. "H1 CSS" or "Primary button CSS". */
  label: string;
  /** Visual prominence. "default" for card-footer usage, "inline" for in-row. */
  variant?: "default" | "inline";
};

const clipboardIcon = (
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

export default function CopyCss({ css, label, variant = "default" }: CopyCssProps) {
  const [copied, setCopied] = useState(false);

  const onClick = async () => {
    const ok = await copyToClipboard(css);
    if (!ok) return;
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1200);
  };

  const className = variant === "inline" ? "copy-css copy-css--inline" : "copy-css";

  return (
    <button
      type="button"
      className={className}
      data-copied={copied}
      onClick={onClick}
      aria-label={`Copy ${label} to clipboard`}
      title={copied ? "Copied" : `Copy ${label}`}
    >
      <span className="copy-css__icon">{copied ? checkIcon : clipboardIcon}</span>
      <span>{copied ? "Copied" : "Copy CSS"}</span>
    </button>
  );
}
