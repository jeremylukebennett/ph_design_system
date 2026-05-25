import { useState } from "react";
import { copyToClipboard } from "../lib/clipboard";

type CopyableProps = {
  value: string;
  label?: string;
};

export default function Copyable({ value, label }: CopyableProps) {
  const [copied, setCopied] = useState(false);

  const onClick = async () => {
    const ok = await copyToClipboard(value);
    if (!ok) return;
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1200);
  };

  return (
    <button
      type="button"
      className="copyable"
      data-copied={copied}
      onClick={onClick}
      aria-label={`Copy ${label ?? value}`}
      title="Click to copy"
    >
      <code>{value}</code>
      <span aria-hidden>{copied ? "✓" : "⧉"}</span>
    </button>
  );
}
