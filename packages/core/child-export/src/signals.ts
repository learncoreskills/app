/**
 * Opt-in practice summary (spec 093 US9): what a parent may export so the site owner can see which
 * questions confuse or lose children. A separate file from the child backup (whose format is unchanged).
 * It carries no alias, birth year, avatar, profile id or exact times: only a random local pseudonym, a
 * day, per-skill counts and the ids of flagged questions. Pure: the caller supplies answers and marks.
 */
import type { AnsweredQuestionEntry } from "@learncoreskills/progress-store";

export const PRACTICE_SUMMARY_KIND = "lcs-practice-summary";
export const PRACTICE_SUMMARY_VERSION = 1;

/** One flagged question: enough to regenerate it (`itemId` ends with its seed). */
export interface SignalItem {
  itemId: string;
  seed: number | null;
  /** Grade the question was generated at, as text ("P", "1" ... "6"). */
  level: string;
  activityId: string;
  competencyId: string;
}

export interface PracticeSummarySkill {
  subjectId: string;
  competencyId: string;
  level: string;
  activityId: string;
  attempts: number;
  correct: number;
  accuracy: number | null;
  timedOut: number;
  /** Median answering time in milliseconds, timeouts excluded. */
  medianMs: number | null;
  abandoned: number;
}

export interface PracticeSummary {
  kind: typeof PRACTICE_SUMMARY_KIND;
  version: typeof PRACTICE_SUMMARY_VERSION;
  pseudonym: string;
  /** `YYYY-MM-DD`, device-local. */
  exportedOn: string;
  /** Day offsets only, so no calendar history leaves the device. */
  retention: { activeDays: number; daysSinceFirst: number | null; daysFirstToLast: number | null };
  skills: PracticeSummarySkill[];
  confusing: SignalItem[];
  abandoned: SignalItem[];
}

export interface PracticeSummaryInput {
  pseudonym: string;
  answers: AnsweredQuestionEntry[];
  confusing: readonly SignalItem[];
  abandoned: readonly SignalItem[];
  now: number;
  /** Maps a stored `activityKey` to its activity id; unknown keys are kept as they are. */
  activityIdFor?: (activityKey: string) => string | undefined;
}

function localDay(timestamp: number): string {
  const d = new Date(timestamp);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Whole calendar days between two `YYYY-MM-DD` days (UTC arithmetic, so DST cannot shift it). */
function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
}

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid]! : Math.round((sorted[mid - 1]! + sorted[mid]!) / 2);
}

/** Copies only the five shareable fields, dropping anything else kept locally (such as the time of a tap). */
function toItem({ itemId, seed, level, activityId, competencyId }: SignalItem): SignalItem {
  return { itemId, seed, level, activityId, competencyId };
}

export function buildPracticeSummary(input: PracticeSummaryInput): PracticeSummary {
  const today = localDay(input.now);
  const days = [...new Set(input.answers.map((a) => localDay(a.timestamp)))].sort();

  const rows = new Map<string, { row: PracticeSummarySkill; times: number[] }>();
  const rowFor = (subjectId: string, competencyId: string, level: string, activityId: string) => {
    const key = JSON.stringify([competencyId, level, activityId]);
    let entry = rows.get(key);
    if (entry === undefined) {
      entry = {
        row: { subjectId, competencyId, level, activityId, attempts: 0, correct: 0, accuracy: null, timedOut: 0, medianMs: null, abandoned: 0 },
        times: [],
      };
      rows.set(key, entry);
    }
    return entry;
  };

  for (const answer of input.answers) {
    const key = answer.activityKey ?? "default";
    const entry = rowFor(answer.subjectId, answer.competencyId, String(answer.grade), input.activityIdFor?.(key) ?? key);
    entry.row.attempts += 1;
    if (answer.correct) entry.row.correct += 1;
    // A timeout is stored as an empty submitted answer (no real answer is ever empty).
    if (answer.submittedAnswer === "") entry.row.timedOut += 1;
    else if (answer.timeTakenMs !== undefined) entry.times.push(answer.timeTakenMs);
  }
  for (const item of input.abandoned) {
    const subjectId = input.answers.find((a) => a.competencyId === item.competencyId)?.subjectId ?? "";
    rowFor(subjectId, item.competencyId, item.level, item.activityId).row.abandoned += 1;
  }

  const skills = [...rows.values()].map(({ row, times }) => ({
    ...row,
    accuracy: row.attempts === 0 ? null : Math.round((row.correct / row.attempts) * 100) / 100,
    medianMs: median(times),
  }));

  return {
    kind: PRACTICE_SUMMARY_KIND,
    version: PRACTICE_SUMMARY_VERSION,
    pseudonym: input.pseudonym,
    exportedOn: today,
    retention: {
      activeDays: days.length,
      daysSinceFirst: days.length === 0 ? null : daysBetween(days[0]!, today),
      daysFirstToLast: days.length === 0 ? null : daysBetween(days[0]!, days[days.length - 1]!),
    },
    skills,
    confusing: input.confusing.map(toItem),
    abandoned: input.abandoned.map(toItem),
  };
}
