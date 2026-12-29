import { buildPracticeSummary } from "@learncoreskills/child-export";
import { getChildAnswers } from "@learncoreskills/progress-store";

import { exercises } from "../domain/session/exerciseRegistry.js";
import { loadSignals } from "../storage/practiceSignals.js";

/**
 * Downloads the opt-in practice summary (spec 093 US9), built on the device from the child's retained
 * answers and notes. The file name holds no alias. Throws when the parent has not turned the notes on.
 */
export async function exportPracticeSummary(childId: string): Promise<void> {
  const signals = loadSignals(childId);
  if (signals === null) throw new Error("practice signals are off for this child");

  const summary = buildPracticeSummary({
    pseudonym: signals.pseudonym,
    answers: await getChildAnswers(childId),
    confusing: signals.confusing,
    abandoned: signals.abandoned,
    now: Date.now(),
    activityIdFor: (key) => exercises.find((e) => e.key === key)?.pluginId,
  });
  const url = URL.createObjectURL(new Blob([JSON.stringify(summary, null, 2)], { type: "application/json" }));

  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `practice-summary-${summary.exportedOn}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
