import { useEffect, useRef, useState } from "react";
import Tooltip from "./Tooltip";

type Theme = "dark" | "light";

const STORAGE_KEY = "ph-viewer-theme";

function readStored(): Theme {
  if (typeof window === "undefined") return "dark";
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === "dark" || raw === "light") return raw;
  } catch {
    /* ignore */
  }
  return "dark";
}

function applyTheme(theme: Theme) {
  if (typeof document === "undefined") return;
  document.documentElement.setAttribute("data-theme", theme);
}

const sunIcon = (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
  >
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
  </svg>
);

const moonIcon = (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
  >
    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
  </svg>
);

export default function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(() => readStored());
  const animTimerRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    applyTheme(theme);
    try {
      window.localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      /* ignore */
    }
  }, [theme]);

  useEffect(() => () => window.clearTimeout(animTimerRef.current), []);

  const toggle = () => {
    // Cross-fade the theme only for the duration of the switch — the
    // .ph-theme-animating class enables the transition, then it is removed
    // so normal hover/focus transitions keep their own (faster) timing.
    const root = document.documentElement;
    root.classList.add("ph-theme-animating");
    window.clearTimeout(animTimerRef.current);
    animTimerRef.current = window.setTimeout(() => {
      root.classList.remove("ph-theme-animating");
    }, 320);
    setTheme((current) => (current === "dark" ? "light" : "dark"));
  };

  const nextLabel = theme === "dark" ? "Switch to light mode" : "Switch to dark mode";

  return (
    <Tooltip align="right" label={nextLabel}>
      <button
        type="button"
        className="topbar__iconbtn"
        onClick={toggle}
        aria-label={nextLabel}
      >
        {theme === "dark" ? sunIcon : moonIcon}
      </button>
    </Tooltip>
  );
}
