import type { ParsedChildExport } from "@learncoreskills/child-export";
import { useRef, useState, type ChangeEvent } from "react";

import { useTranslation } from "../../i18n/useTranslation.js";
import type { PlainStringKey } from "../../i18n/strings.js";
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
function importErrorMessageKey(reason: ImportErrorReason): PlainStringKey {
  switch (reason) {
    case "unreadable":
      return "importChildButton.errorUnreadable";
    case "invalid-shape":
      return "importChildButton.errorInvalidShape";
    case "unsupported-newer-version":
      return "importChildButton.errorUnsupportedNewer";
    case "storage-failed":
      return "importChildButton.errorStorageFailed";
    case "unsupported-older-version":
      return "importChildButton.errorUnsupportedOlder";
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
  const { t } = useTranslation();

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
      setError(t(importErrorMessageKey(result.reason)));
    }
  }

  return (
    <div>
      <button type="button" className="btn btn-ghost" onClick={() => inputRef.current?.click()}>
        {t("importChildButton.label")}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="application/json"
        hidden
        aria-label={t("importChildButton.ariaLabel")}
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
          onFailed={() => {
            setConflict(null);
            setError(t("importChildButton.errorStorageFailed"));
          }}
          onCancel={() => setConflict(null)}
        />
      )}
    </div>
  );
}
