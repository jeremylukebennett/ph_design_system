import { useEffect, useState } from "react";

/**
 * Minimal hash-based router.
 * - "" / "#" / "#/" → home
 * - "#/<path>" → opens the document at that path
 * - "#/<path>?section=<slug>" → opens document + scrolls to heading
 */

export const HOME_ROUTE = "";

export type RouteState = {
  path: string;
  section: string;
};

function parseHash(): RouteState {
  if (typeof window === "undefined") return { path: "", section: "" };
  const raw = window.location.hash.replace(/^#\/?/, "");
  if (!raw) return { path: "", section: "" };
  const [pathPart, searchPart = ""] = raw.split("?");
  const params = new URLSearchParams(searchPart);
  return {
    path: pathPart,
    section: params.get("section") ?? "",
  };
}

export function useHashRoute(): [RouteState, (next: string, section?: string) => void] {
  const [route, setRoute] = useState<RouteState>(() => parseHash());

  useEffect(() => {
    const handle = () => setRoute(parseHash());
    window.addEventListener("hashchange", handle);
    return () => window.removeEventListener("hashchange", handle);
  }, []);

  const navigate = (next: string, section = "") => {
    const path = next.replace(/^\/+/, "");
    const params = new URLSearchParams();
    if (section) params.set("section", section);
    const query = params.toString();
    const normalized = path
      ? `#/${path}${query ? `?${query}` : ""}`
      : "#/";
    if (window.location.hash !== normalized) {
      window.location.hash = normalized;
    } else {
      const target = section ? document.getElementById(section) : null;
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      } else {
        window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
      }
    }
  };

  return [route, navigate];
}

export function buildHref(path: string, section = ""): string {
  const normalized = path.replace(/^\/+/, "");
  const params = new URLSearchParams();
  if (section) params.set("section", section);
  const query = params.toString();
  return `#/${normalized}${query ? `?${query}` : ""}`;
}
