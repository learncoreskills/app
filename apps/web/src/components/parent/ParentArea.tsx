import { Link } from "react-router-dom";

import "../../docs.css";
import { useProfiles } from "../../hooks/useProfiles.js";
import { BuildInfo } from "../BuildInfo.js";
import { AdvancementReport } from "./AdvancementReport.js";
import { CompetencyReference } from "./CompetencyReference.js";
import { ExportChildButton } from "./ExportChildButton.js";
import { ImportChildButton } from "./ImportChildButton.js";

/**
 * The parent-facing area (/parent) — advancement report and data export/import for the active
 * child. Reuses docs.css's professional theme (010-docs-and-blog), not the child-facing playful
 * one. The advancement report and export require an active child profile; import does not — a
 * parent restoring a backup onto a brand-new device has zero profiles yet (spec User Story 2,
 * AS-2: "a device with zero or more existing child profiles"), so ImportChildButton must stay
 * reachable even in that state.
 */
export function ParentArea() {
  const { activeChildId, refresh } = useProfiles();

  return (
    <div className="docs-theme">
      <nav className="docs-nav" aria-label="Parent area navigation">
        <span>Parent Area</span>
        <Link to="/" className="docs-nav-back">
          Back to practice app
        </Link>
      </nav>
      <main className="docs-main">
        {activeChildId === null ? (
          <div>
            <p>
              No active child profile yet. <Link to="/">Create a child profile first</Link>, or
              import a previously exported child below.
            </p>
            <ImportChildButton onImported={refresh} />
          </div>
        ) : (
          <section aria-label="Active child">
            <AdvancementReport childId={activeChildId} />
            <ExportChildButton childId={activeChildId} />
            <ImportChildButton onImported={refresh} />
          </section>
        )}
        <CompetencyReference />
      </main>
      <BuildInfo />
    </div>
  );
}
