import type { Activity } from "./defineActivity.js";
import { validateManifest } from "./manifest.js";

export interface ConformanceOptions {
  /** Seeds checked per tier (default 20). */
  seeds?: number;
  /** The activity's folder name; when given, `manifest.id` must equal it. */
  folderName?: string;
}

export interface ConformanceResult {
  passed: boolean;
  /** One message per failed rule, each naming the tier and seed where relevant. */
  failures: string[];
}

const LANGS = ["en", "fr"] as const;

function missingFrom(a: Record<string, string>, b: Record<string, string>): string[] {
  return Object.keys(a).filter((key) => !(key in b));
}

/** First option id other than the correct answer, or a number off by one; undefined when none is known. */
function knownWrongAnswer(options: { id: string }[] | undefined, correct: number | string): number | string | undefined {
  const other = options?.find((o) => o.id !== correct);
  if (other) return other.id;
  return typeof correct === "number" ? correct + 1 : undefined;
}

/**
 * Checks an activity against the contract (contracts/activity-contract.md, Conformance):
 * manifest validity, id = folder, supported interface version, en/fr key parity and `label`, then per
 * tier x seed: deterministic generation, the correct answer accepted, a known wrong answer rejected
 * (choice and numeric formats), and presentation resolving every key in en and fr.
 */
export function runConformance(activity: Activity, options: ConformanceOptions = {}): ConformanceResult {
  const seeds = options.seeds ?? 20;
  const failures: string[] = [];
  const { manifest, strings } = activity;

  for (const problem of validateManifest(manifest)) failures.push(`manifest: ${problem}`);
  if (options.folderName !== undefined && manifest.id !== options.folderName) {
    failures.push(`manifest.id "${manifest.id}" does not equal folder "${options.folderName}"`);
  }
  for (const key of missingFrom(strings.en, strings.fr)) failures.push(`strings.fr is missing key "${key}"`);
  for (const key of missingFrom(strings.fr, strings.en)) failures.push(`strings.en is missing key "${key}"`);
  for (const lang of LANGS) {
    if (!("label" in strings[lang])) failures.push(`strings.${lang} has no "label" key`);
  }

  for (const tier of manifest.tiers) {
    for (let seed = 1; seed <= seeds; seed++) {
      const where = `tier ${tier} seed ${seed}`;
      try {
        const q = activity.generateQuestion(tier as number, seed);
        if (JSON.stringify(q) !== JSON.stringify(activity.generateQuestion(tier as number, seed))) {
          failures.push(`${where}: generation is not deterministic`);
        }
        const en = activity.toPresentation!(q, "en");
        activity.toPresentation!(q, "fr");
        if (!activity.validateAnswer(q, en.correctAnswer).correct) {
          failures.push(`${where}: the correct answer is not accepted`);
        }
        if (manifest.format !== "scene") {
          const shown = en.presentation.kind === "choice" ? en.presentation.options : undefined;
          const wrong = knownWrongAnswer(shown, en.correctAnswer);
          if (wrong !== undefined && activity.validateAnswer(q, wrong).correct) {
            failures.push(`${where}: a wrong answer is accepted`);
          }
        }
      } catch (error) {
        failures.push(`${where}: ${(error as Error).message}`);
      }
    }
  }

  return { passed: failures.length === 0, failures };
}

