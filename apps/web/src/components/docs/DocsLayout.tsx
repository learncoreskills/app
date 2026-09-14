import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import "../../docs.css";
import { BuildInfo } from "../BuildInfo.js";

export interface DocsLayoutProps {
  children: ReactNode;
}

/** Shared shell for /docs and /blog — the professional/calm theme (docs.css), FR-007. */
export function DocsLayout({ children }: DocsLayoutProps) {
  return (
    <div className="docs-theme">
      <nav className="docs-nav" aria-label="Documentation navigation">
        <Link to="/docs">Documentation</Link>
        <Link to="/blog">Blog</Link>
        <Link to="/" className="docs-nav-back">
          Back to practice app
        </Link>
      </nav>
      <main className="docs-main">{children}</main>
      <BuildInfo />
    </div>
  );
}
