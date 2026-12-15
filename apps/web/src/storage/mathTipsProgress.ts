/** Per-child progress of the mental-math technique trainer (spec 089), kept in localStorage. */

export const MATH_TIPS_KEY_PREFIX = "lcs.mathTips.";
export const MATH_TIPS_VERSION = 1;
/** Speed accuracy (0-1) needed to pass a lesson and unlock the next one. */
export const UNLOCK_ACCURACY = 0.8;
export const TWO_STAR_ACCURACY = 0.9;

export type Stars = 0 | 1 | 2 | 3;

export interface LessonRecord {
  /** Best Speed accuracy, 0-1. */
  bestAccuracy: number;
  /** Best (lowest) average seconds per question, or null when never completed. */
  bestAvgSeconds: number | null;
  stars: Stars;
}

export interface MathTipsProgress {
  version: typeof MATH_TIPS_VERSION;
  /** Lesson records keyed by slot number (as a string). */
  lessons: Record<string, LessonRecord>;
}

type StorageLike = Pick<Storage, "getItem" | "setItem">;

export function mathTipsKey(childId: string): string {
  return `${MATH_TIPS_KEY_PREFIX}${childId}`;
}

export function emptyProgress(): MathTipsProgress {
  return { version: MATH_TIPS_VERSION, lessons: {} };
}

function defaultStorage(): StorageLike | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function isStars(n: unknown): n is Stars {
  return n === 0 || n === 1 || n === 2 || n === 3;
}

function sanitize(raw: unknown): MathTipsProgress {
  if (typeof raw !== "object" || raw === null) return emptyProgress();
  const parsed = raw as { version?: unknown; lessons?: unknown };
  if (parsed.version !== MATH_TIPS_VERSION || typeof parsed.lessons !== "object" || parsed.lessons === null) {
    return emptyProgress();
  }
  const lessons: Record<string, LessonRecord> = {};
  for (const [slot, value] of Object.entries(parsed.lessons as Record<string, unknown>)) {
    if (typeof value !== "object" || value === null) continue;
    const v = value as Partial<LessonRecord>;
    if (typeof v.bestAccuracy !== "number" || !Number.isFinite(v.bestAccuracy) || !isStars(v.stars)) continue;
    const avg = typeof v.bestAvgSeconds === "number" && Number.isFinite(v.bestAvgSeconds) ? v.bestAvgSeconds : null;
    lessons[slot] = { bestAccuracy: v.bestAccuracy, bestAvgSeconds: avg, stars: v.stars };
  }
  return { version: MATH_TIPS_VERSION, lessons };
}

/** Loads the child's progress. Any read/parse failure yields empty progress (only lesson 1 open). */
export function loadMathTipsProgress(childId: string, storage: StorageLike | null = defaultStorage()): MathTipsProgress {
  if (!storage) return emptyProgress();
  try {
    const text = storage.getItem(mathTipsKey(childId));
    return text ? sanitize(JSON.parse(text)) : emptyProgress();
  } catch {
    return emptyProgress();
  }
}

/** Saves the child's progress; returns false (never throws) when storage is unavailable or full. */
export function saveMathTipsProgress(
  childId: string,
  progress: MathTipsProgress,
  storage: StorageLike | null = defaultStorage(),
): boolean {
  if (!storage) return false;
  try {
    storage.setItem(mathTipsKey(childId), JSON.stringify(progress));
    return true;
  } catch {
    return false;
  }
}

/** Stars rule: 1 = >= 80 %, 2 = >= 90 %, 3 = >= 90 % and average time under the target. */
export function computeStars(accuracy: number, avgSeconds: number, targetSeconds: number): Stars {
  if (accuracy >= TWO_STAR_ACCURACY) return avgSeconds < targetSeconds ? 3 : 2;
  if (accuracy >= UNLOCK_ACCURACY) return 1;
  return 0;
}

/** Lesson 1 is always open; a lesson opens once the previous one reached >= 80 % in Speed. */
export function isLessonUnlocked(progress: MathTipsProgress, slot: number): boolean {
  if (slot <= 1) return true;
  const previous = progress.lessons[String(slot - 1)];
  return previous !== undefined && previous.bestAccuracy >= UNLOCK_ACCURACY;
}

export function isLessonDone(progress: MathTipsProgress, slot: number): boolean {
  const record = progress.lessons[String(slot)];
  return record !== undefined && record.bestAccuracy >= UNLOCK_ACCURACY;
}

/** Returns new progress with the result merged in (keeps the best accuracy, time and stars). */
export function recordLessonResult(
  progress: MathTipsProgress,
  slot: number,
  accuracy: number,
  avgSeconds: number,
  targetSeconds: number,
): MathTipsProgress {
  const key = String(slot);
  const previous = progress.lessons[key];
  const stars = computeStars(accuracy, avgSeconds, targetSeconds);
  // Only a passing run (>= 80 %) counts for the best time, so a fast sloppy run cannot set it.
  const passed = accuracy >= UNLOCK_ACCURACY;
  const prevAvg = previous?.bestAvgSeconds ?? null;
  const bestAvgSeconds = passed ? (prevAvg === null ? avgSeconds : Math.min(prevAvg, avgSeconds)) : prevAvg;
  const record: LessonRecord = {
    bestAccuracy: Math.max(previous?.bestAccuracy ?? 0, accuracy),
    bestAvgSeconds,
    stars: Math.max(previous?.stars ?? 0, stars) as Stars,
  };
  return { version: MATH_TIPS_VERSION, lessons: { ...progress.lessons, [key]: record } };
}

/** Stars per technique id, for weighting review lessons. `slotToTechnique` maps slot -> technique id. */
export function starsByTechnique(
  progress: MathTipsProgress,
  slotToTechnique: (slot: number) => string | undefined,
): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [slot, record] of Object.entries(progress.lessons)) {
    const id = slotToTechnique(Number(slot));
    if (id !== undefined) out[id] = record.stars;
  }
  return out;
}
