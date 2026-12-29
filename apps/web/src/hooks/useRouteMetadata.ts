import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

interface HeadSnapshot {
  title: string;
  description: string | null;
  canonical: string | null;
}

const cache = new Map<string, Promise<HeadSnapshot | null>>();

/** Reads title/description/canonical from the prerendered static page for `pathname` — the
 *  prerender (scripts/prerenderEntry.ts) already derived them per route, so the SPA reuses that
 *  instead of duplicating pageMetadataFor() (and its content) in the client bundle. A missing page
 *  (404) or one without a title resolves to null and leaves the current head untouched. */
function loadHeadSnapshot(pathname: string): Promise<HeadSnapshot | null> {
  const cached = cache.get(pathname);
  if (cached !== undefined) return cached;
  const request = fetch(pathname)
    .then(async (response) => {
      if (!response.ok) return null;
      const doc = new DOMParser().parseFromString(await response.text(), "text/html");
      const title = doc.querySelector("title")?.textContent?.trim();
      if (title === undefined || title === "") return null;
      return {
        title,
        description: doc.querySelector('meta[name="description"]')?.getAttribute("content") ?? null,
        canonical: doc.querySelector('link[rel="canonical"]')?.getAttribute("href") ?? null,
      };
    })
    .catch(() => null);
  cache.set(pathname, request);
  return request;
}

function setHeadElement(
  selector: string,
  tag: "meta" | "link",
  identity: [string, string],
  attr: string,
  value: string | null,
): void {
  if (value === null) return;
  let element = document.head.querySelector(selector);
  if (element === null) {
    element = document.createElement(tag);
    element.setAttribute(identity[0], identity[1]);
    document.head.appendChild(element);
  }
  element.setAttribute(attr, value);
}

/** Keeps `document.title`, the meta description and the canonical link in step with the current
 *  client-side route. The first render is skipped: a hard load already serves the prerendered head. */
export function useRouteMetadata(): void {
  const { pathname } = useLocation();
  const initialPath = useRef(pathname);

  useEffect(() => {
    if (pathname === initialPath.current) return;
    let cancelled = false;
    void loadHeadSnapshot(pathname).then((snapshot) => {
      if (cancelled || snapshot === null) return;
      document.title = snapshot.title;
      setHeadElement('meta[name="description"]', "meta", ["name", "description"], "content", snapshot.description);
      setHeadElement('link[rel="canonical"]', "link", ["rel", "canonical"], "href", snapshot.canonical);
    });
    return () => {
      cancelled = true;
    };
  }, [pathname]);
}
