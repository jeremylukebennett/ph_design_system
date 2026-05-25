import { useEffect, useState } from "react";
import Sidebar from "./components/Sidebar";
import TopBar from "./components/TopBar";
import CommandPalette from "./components/CommandPalette";
import OnPageToc from "./components/OnPageToc";
import HomePage from "./pages/HomePage";
import NotFoundPage from "./pages/NotFoundPage";
import { getDoc } from "./lib/content";
import { useHashRoute } from "./lib/router";
import type { HeadingEntry } from "./lib/headings";
import { renderPage } from "./pageRegistry";

export default function App() {
  const [route, navigate] = useHashRoute();
  const [paletteOpen, setPaletteOpen] = useState(false);

  // Keyboard shortcut: Cmd-K / Ctrl-K toggles the palette
  useEffect(() => {
    const handle = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((open) => !open);
      }
    };
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, []);

  // On route or section change, either restore the requested in-page
  // anchor or reset to the top of the document.
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!route.path || !route.section) {
      window.scrollTo({ top: 0 });
      return;
    }

    const scrollToSection = () => {
      const target = document.getElementById(route.section);
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
      return target;
    };

    // Briefly wash the target with a gold highlight so the reader's eye
    // catches where the jump landed. The class is re-applied from a
    // clean state (remove + reflow) so it re-fires even on repeat jumps,
    // and removed again on animationend so it never lingers.
    const flash = (target: HTMLElement) => {
      target.classList.remove("ph-section-flash");
      void target.offsetWidth;
      target.addEventListener(
        "animationend",
        () => target.classList.remove("ph-section-flash"),
        { once: true }
      );
      target.classList.add("ph-section-flash");
    };

    let flashed = false;
    const raf = window.requestAnimationFrame(() => {
      scrollToSection();
      window.requestAnimationFrame(() => {
        const target = scrollToSection();
        if (target && !flashed) {
          flashed = true;
          flash(target);
        }
      });
    });

    return () => window.cancelAnimationFrame(raf);
  }, [route.path, route.section]);

  const doc = route.path ? getDoc(route.path) : undefined;

  // Derive the on-page TOC from the DOM, not the raw markdown. Enhanced
  // pages render a different heading structure than the source file, so
  // extracting from markdown produced phantom entries that scrolled to
  // nothing. This scans the rendered page after each route change.
  const [headings, setHeadings] = useState<HeadingEntry[]>([]);

  useEffect(() => {
    if (!doc) {
      setHeadings([]);
      return;
    }

    const scan = () => {
      const container = document.querySelector(".app__content .page");
      if (!container) return;
      const els = container.querySelectorAll<HTMLHeadingElement>(
        "h2[id], h3[id], h4[id]"
      );
      const list: HeadingEntry[] = Array.from(els).map((el) => {
        const level = parseInt(el.tagName.charAt(1), 10) as 2 | 3 | 4;
        return {
          level,
          text: (el.textContent ?? "").trim(),
          slug: el.id,
        };
      });
      setHeadings(list);
    };

    // Two passes: one right after commit, one on the next frame to catch
    // anything that mounts asynchronously (e.g. <details> content).
    const raf1 = window.requestAnimationFrame(() => {
      scan();
      const raf2 = window.requestAnimationFrame(scan);
      (raf1 as unknown as { next?: number }).next = raf2;
    });

    return () => {
      window.cancelAnimationFrame(raf1);
      const next = (raf1 as unknown as { next?: number }).next;
      if (typeof next === "number") window.cancelAnimationFrame(next);
    };
  }, [route.path, doc]);

  let pageContent;
  if (!route.path) {
    pageContent = <HomePage onNavigate={navigate} />;
  } else if (doc) {
    pageContent = renderPage({ doc, onNavigate: navigate });
  } else {
    pageContent = (
      <NotFoundPage path={route.path} onHome={() => navigate("")} />
    );
  }

  return (
    <div className="app">
      <Sidebar currentPath={route.path} onNavigate={navigate} />

      <div className="app__main">
        <TopBar
          currentPath={route.path}
          onOpenPalette={() => setPaletteOpen(true)}
          onNavigate={navigate}
        />
        <div className="app__content">
          {doc && (
            <OnPageToc
              headings={headings}
              currentPath={route.path}
              variant="inline"
            />
          )}
          {pageContent}
          {doc ? (
            <OnPageToc
              headings={headings}
              currentPath={route.path}
              variant="sticky"
            />
          ) : (
            <div />
          )}
        </div>
      </div>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onNavigate={navigate}
      />
    </div>
  );
}
