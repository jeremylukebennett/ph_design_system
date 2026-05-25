import { useEffect, useRef, useState, type ReactNode } from "react";

type TooltipAlign = "left" | "center" | "right";

type TooltipProps = {
  /** Short explanation shown in the tooltip. */
  label: string;
  /** Horizontal anchoring relative to the wrapped control. Use "left" for
   *  controls near the left edge and "right" for controls near the right
   *  edge so the tooltip never runs off-screen. */
  align?: TooltipAlign;
  children: ReactNode;
};

/**
 * Custom, on-brand tooltip for the microsite top bar.
 *
 * Why not the native `title` attribute: the browser tooltip is slow
 * (~1s), unstyled, and can't be themed. This one appears quickly, uses
 * the brand navy/gold, and works in both light and dark themes.
 *
 * It renders with `position: fixed` so it escapes any `overflow: hidden`
 * ancestor (the breadcrumb row clips overflow), and `pointer-events:
 * none` so it never intercepts the cursor. Right-aligned tooltips anchor
 * via the CSS `right` property — anchoring a fixed, auto-width box with
 * `left` near the viewport edge would crush its width.
 */

/** Delay before showing — much faster than the native ~1s tooltip, but
 *  long enough not to flicker as the cursor passes over a control. */
const SHOW_DELAY = 150;

type Pos = { top: number; left?: number; right?: number };

export default function Tooltip({ label, align = "center", children }: TooltipProps) {
  const anchorRef = useRef<HTMLSpanElement>(null);
  const timerRef = useRef<number | undefined>(undefined);
  const [pos, setPos] = useState<Pos | null>(null);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  const show = () => {
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      const el = anchorRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const top = r.bottom + 8;
      if (align === "right") {
        setPos({ top, right: Math.max(8, window.innerWidth - r.right) });
      } else if (align === "left") {
        setPos({ top, left: Math.max(8, r.left) });
      } else {
        setPos({ top, left: r.left + r.width / 2 });
      }
    }, SHOW_DELAY);
  };

  const hide = () => {
    window.clearTimeout(timerRef.current);
    setPos(null);
  };

  return (
    <span
      ref={anchorRef}
      className="ph-tip-anchor"
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
      onClick={hide}
    >
      {children}
      {pos && (
        <span
          className={`ph-tip ph-tip--${align}`}
          style={{
            top: `${pos.top}px`,
            left: pos.left !== undefined ? `${pos.left}px` : undefined,
            right: pos.right !== undefined ? `${pos.right}px` : undefined,
          }}
        >
          <span role="tooltip" className="ph-tip__inner">
            {label}
          </span>
        </span>
      )}
    </span>
  );
}
