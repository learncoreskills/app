import type { ParsedChildExport } from "@learncoreskills/child-export";

import { importAsNewProfile, importReplacingExisting } from "../../io/importChild.js";

export interface ImportConflictDialogProps {
  parsed: ParsedChildExport;
  onResolved: (childId: string) => void;
  onCancel: () => void;
}

/**
 * Shown only when an import's profile id matches an existing local profile (research.md
 * Decision 5). Requires the parent to explicitly choose how to proceed — never silently merges
 * or overwrites (FR-008).
 */
export function ImportConflictDialog({ parsed, onResolved, onCancel }: ImportConflictDialogProps) {
  return (
    <div role="dialog" aria-label="Resolve import conflict">
      <p>
        A profile matching "{parsed.profile.alias}" already exists on this device. How should this
        import be applied?
      </p>
      <button type="button" onClick={() => onResolved(importAsNewProfile(parsed))}>
        Import as a new profile
      </button>
      <button type="button" onClick={() => onResolved(importReplacingExisting(parsed))}>
        Replace this profile's data
      </button>
      <button type="button" onClick={onCancel}>
        Cancel
      </button>
    </div>
  );
}
