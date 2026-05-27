import { publicAssetUrl } from "../lib/content";
import { referenceNav } from "../lib/nav";
import { buildHref } from "../lib/router";

type SidebarProps = {
  currentPath: string;
  onNavigate: (path: string) => void;
};

export default function Sidebar({ currentPath, onNavigate }: SidebarProps) {
  const primary = referenceNav();

  return (
    <aside className="app__sidebar">
      <div className="sidebar">
        <a
          className="sidebar__brand"
          href="#/"
          aria-label="Purity Health Standards reference — home"
          onClick={(event) => {
            event.preventDefault();
            onNavigate("");
          }}
        >
          <img
            className="sidebar__wordmark sidebar__wordmark--light"
            src={publicAssetUrl("/logos/primary/logo-primary-white.svg") ?? ""}
            alt=""
            aria-hidden
          />
          <img
            className="sidebar__wordmark sidebar__wordmark--dark"
            src={publicAssetUrl("/logos/primary/logo-primary.svg") ?? ""}
            alt=""
            aria-hidden
          />
        </a>

        <nav className="sidebar__nav" aria-label="Documents">
          <ul className="nav-list">
            {primary.map((item) => {
              const isCurrent = item.path === currentPath;
              return (
                <li key={item.path}>
                  <a
                    className="nav-item"
                    href={buildHref(item.path)}
                    aria-current={isCurrent ? "page" : undefined}
                    onClick={(event) => {
                      event.preventDefault();
                      onNavigate(item.path);
                    }}
                  >
                    <span>{item.label}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </aside>
  );
}
