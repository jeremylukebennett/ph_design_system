import { Fragment } from "react";
import { breadcrumbs } from "../lib/nav";
import { buildHref } from "../lib/router";
import { getDesignSystemBundle } from "../lib/markdownExport";
import CopyMarkdownButton from "./CopyMarkdownButton";
import ThemeToggle from "./ThemeToggle";
import Tooltip from "./Tooltip";

type TopBarProps = {
  currentPath: string;
  onOpenPalette: () => void;
  onNavigate: (path: string) => void;
};

const searchIcon = (
  <svg
    className="topbar__search-icon"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
  >
    <circle cx="11" cy="11" r="7" />
    <path d="M21 21l-4.3-4.3" />
  </svg>
);

const homeIcon = (
  <svg
    className="topbar__home-icon"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
  >
    <path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" />
  </svg>
);

export default function TopBar({
  currentPath,
  onOpenPalette,
  onNavigate,
}: TopBarProps) {
  const crumbs = breadcrumbs(currentPath);

  const isMac =
    typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);
  const shortcut = isMac ? "⌘K" : "Ctrl K";

  return (
    <header className="app__topbar">
      <nav className="topbar__crumbs" aria-label="Breadcrumb">
        {crumbs.map((crumb, index) => {
          const last = index === crumbs.length - 1;
          const isLink = typeof crumb.path === "string" && !last;
          const isHome = crumb.home === true;
          const content = isHome ? homeIcon : crumb.label;

          const crumbEl = isLink ? (
            <a
              className={
                isHome
                  ? "topbar__crumb topbar__crumb--link topbar__crumb--home"
                  : "topbar__crumb topbar__crumb--link"
              }
              href={buildHref(crumb.path!)}
              onClick={(event) => {
                event.preventDefault();
                onNavigate(crumb.path!);
              }}
              aria-label={isHome ? "Home" : undefined}
            >
              {content}
            </a>
          ) : (
            <span
              className={
                last
                  ? "topbar__crumb topbar__crumb--current"
                  : "topbar__crumb"
              }
              aria-label={isHome ? "Home" : undefined}
            >
              {content}
            </span>
          );

          return (
            <Fragment key={`${crumb.label}-${index}`}>
              {isHome && isLink ? (
                <Tooltip align="left" label="Back to the standards home">
                  {crumbEl}
                </Tooltip>
              ) : (
                crumbEl
              )}
              {!last && <span className="topbar__sep">/</span>}
            </Fragment>
          );
        })}
      </nav>

      <div className="topbar__spacer" />

      <Tooltip
        align="right"
        label={`Search standards by title, heading, or content. Press ${shortcut}.`}
      >
        <button
          type="button"
          className="topbar__search"
          onClick={onOpenPalette}
          aria-label="Search"
        >
          {searchIcon}
          <span className="topbar__search-label">Search standards</span>
          <span className="kbd">{shortcut}</span>
        </button>
      </Tooltip>

      <Tooltip
        align="right"
        label="Copy the whole design system as Markdown — ready to paste into an LLM."
      >
        <CopyMarkdownButton
          variant="icon"
          getMarkdown={() => getDesignSystemBundle().markdown}
          label="Copy design system markdown for LLM"
          copiedLabel="Copied"
          ariaLabel="Copy design system markdown for LLM"
        />
      </Tooltip>

      <ThemeToggle />
    </header>
  );
}
