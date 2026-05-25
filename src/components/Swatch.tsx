import { useState } from "react";
import { copyToClipboard } from "../lib/clipboard";
import type { ColorToken } from "../lib/parseColors";

type SwatchProps = {
  token: ColorToken;
};

function needsBorder(value: string): boolean {
  // Pale colors need a subtle border so they don't disappear against the page
  const rgb = hexToRgb(value);
  if (!rgb) return false;
  const brightness =
    (rgb.r * 299 + rgb.g * 587 + rgb.b * 114) / 1000;
  return brightness > 232;
}

function hexToRgb(value: string): { r: number; g: number; b: number } | null {
  const match = value.trim().match(/^#?([a-fA-F0-9]{6})$/);
  if (!match) return null;
  const n = parseInt(match[1], 16);
  return {
    r: (n >> 16) & 0xff,
    g: (n >> 8) & 0xff,
    b: n & 0xff,
  };
}

export default function Swatch({ token }: SwatchProps) {
  const [copied, setCopied] = useState(false);

  const onClick = async () => {
    const ok = await copyToClipboard(token.value);
    if (!ok) return;
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1200);
  };

  const bordered = needsBorder(token.value);

  return (
    <button
      type="button"
      className="swatch"
      data-copied={copied}
      onClick={onClick}
      aria-label={`Copy ${token.name} value ${token.value}`}
    >
      <div
        className={bordered ? "swatch__chip swatch__chip--bordered" : "swatch__chip"}
        style={{ background: token.value }}
      />
      <div className="swatch__meta">
        <span className="swatch__name">{token.name}</span>
        <span className="swatch__value">
          <code>{token.value}</code>
          <span className="swatch__status" aria-live="polite">
            {copied ? "copied" : ""}
          </span>
        </span>
        {token.description && (
          <span className="swatch__desc">{token.description}</span>
        )}
      </div>
    </button>
  );
}
