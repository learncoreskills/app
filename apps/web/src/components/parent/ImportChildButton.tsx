import type { ParsedChildExport } from "@learncoreskills/child-export";
import { useRef, useState, type ChangeEvent } from "react";

import { importChild, type ImportResult } from "../../io/importChild.js";
import { ImportConflictDialog } from "./ImportConflictDialog.js";

export interface ImportChildButtonProps {
  onImported: () => void;
}

type ImportErrorReason = Extract<ImportResult, { status: "error" }>["reason"];

/**
 * One distinct, specific message per failure reason (contracts/child-export-file.md's four
 * `reason` values, plus "unreadable"; quickstart.md Scenario 4) — never a generic/blank error
 * (FR-007).
 */
function importErrorMessage(reason: ImportErrorReason): string {
  switch (reason) {
    case "unreadable":
      return "That file couldn't be read. Make sure you selected a valid export file.";
    case "invalid-shape":
      return "That file isn't a valid child export.";
    case "unsupported-newer-version":
      return "That file was exported by a newer version of the app. Update the app to import it.";
    case "unsupported-older-version":
      return "That file is from a version of the app that's no longer supported for import.";
  }
}

/**
 * File picker + import flow (research.md Decision 4 — a hidden native file input). On success,
 * calls `onImported` so the caller can refresh the profile list/active child (contracts/screen-flow.md).
 * On a profile-id conflict, shows `ImportConflictDialog` instead of writing anything (FR-008).
 */
export function ImportChildButton({ onImported }: ImportChildButtonProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [conflict, setConflict] = useState<ParsedChildExport | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>): Promise<void> {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setError(null);
    const result = await importChild(file);

    if (result.status === "imported") {
      onImported();
    } else if (result.status === "conflict") {
      setConflict(result.parsed);
    } else {
      setError(importErrorMessage(result.reason));
    }
  }

  return (
    <div>
      <button type="button" onClick={() => inputRef.current?.click()}>
        Import a child's data
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="application/json"
        hidden
        aria-label="Import a child export file"
        onChange={(event) => {
          void handleFileChange(event);
        }}
      />
      {error !== null && <p role="alert">{error}</p>}
      {conflict !== null && (
        <ImportConflictDialog
          parsed={conflict}
          onResolved={() => {
            setConflict(null);
            onImported();
          }}
          onCancel={() => setConflict(null)}
        />
      )}
    </div>
  );
}
