import { serializeChildExport } from "@learncoreskills/child-export";
import { listChildProfiles } from "@learncoreskills/profiles";

import { readMasterySignals } from "../storage/masterySignals.js";

/**
 * Exports one child's profile + full mastery-signal history to a downloaded JSON file, via a
 * Blob + object URL + programmatically-clicked <a download> (research.md Decision 4 — native
 * browser APIs only, no new dependency). Throws if childId doesn't match an existing local
 * profile.
 */
export function exportChild(childId: string): void {
  const profile = listChildProfiles(window.localStorage).find((child) => child.id === childId);
  if (!profile) {
    throw new Error(`no such child profile: ${childId}`);
  }

  const exportFile = serializeChildExport(profile, readMasterySignals(childId));
  const blob = new Blob([JSON.stringify(exportFile, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);

  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${profile.alias.trim() || "child"}-export.json`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
