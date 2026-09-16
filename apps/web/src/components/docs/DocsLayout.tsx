import type { ReactNode } from "react";

import "../../docs.css";
import { BuildInfo } from "../BuildInfo.js";

export interface DocsLayoutProps {
  children: ReactNode;
}

/** Shared shell for /docs and /blog — the professional/calm theme (docs.css), FR-007.
 *  023-persistent-nav-menu: the nav links (Documentation/Blog/back-to-app) formerly rendered here
 *  are now provided by the persistent AppNav (mounted in App.tsx), not duplicated here. */
export function DocsLayout({ children }: DocsLayoutProps) {
  return (
    <div className="docs-theme">
      <main className="docs-main">{children}</main>
      <BuildInfo />
    </div>
  );
}
