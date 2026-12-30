/**
 * Two-device sync merge (099 US7). Pure: no storage, no network. Rules:
 * - stars: best per stop; friends, reviews, remembered friends: union; highest look wins
 * - captain, crew, boat, timer: the newer copy's choice (by `savedAt`)
 * - answers: union by id, then the 50 most recent per subject (progress-store's rule); monthly scores: the fuller row
 * - math-tips lessons: best stars and accuracy, shortest time
 * The result does not depend on which side is passed first.
 */
import type { AnsweredQuestionEntry, MonthlyScore } from "@learncoreskills/progress-store";

import { QUEST_VERSION, emptyQuest, mergeStars, sanitizeQuest, type Quest } from "../storage/quest.js";
import type { RestoredChild } from "./payload.js";

/** Same retention as progress-store: the most recent answers kept per subject. */
const MAX_RECENT_PER_SUBJECT = 50;
const MAX_REVIEWS = 20;

export interface SyncSide {
  savedAt: number;
  children: RestoredChild[];
}

export interface MergeResult {
  /** Every child of either side, merged, sorted by id. */
  children: RestoredChild[];
  /** Ids held by the remote copy only: restored here only after the parent confirms. */
  remoteOnly: string[];
}

const cmp = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
const json = (v: unknown): string => JSON.stringify(v);

/** Keeps one row per id; when two copies differ, the one `better` prefers (then the lower JSON text) stays. */
function keepBest<T extends { id: string }>(rows: readonly T[], better: (x: T, y: T) => boolean): T[] {
  const map = new Map<string, T>();
  for (const row of rows) {
    const prev = map.get(row.id);
    if (prev === undefined || better(row, prev) || (!better(prev, row) && json(row) < json(prev))) map.set(row.id, row);
  }
  return [...map.values()].sort((x, y) => cmp(x.id, y.id));
}

function mergeAnswers(a: AnsweredQuestionEntry[], b: AnsweredQuestionEntry[]): AnsweredQuestionEntry[] {
  // Same id means the same answer; keep either copy (equal content), chosen deterministically.
  const unique = keepBest([...a, ...b], () => false);
  const bySubject = new Map<string, AnsweredQuestionEntry[]>();
  for (const entry of unique) {
    const list = bySubject.get(entry.subjectId) ?? [];
    list.push(entry);
    bySubject.set(entry.subjectId, list);
  }
  const kept: AnsweredQuestionEntry[] = [];
  for (const list of bySubject.values()) {
    list.sort((x, y) => y.timestamp - x.timestamp || cmp(x.id, y.id));
    kept.push(...list.slice(0, MAX_RECENT_PER_SUBJECT));
  }
  return kept.sort((x, y) => cmp(x.id, y.id));
}

function mergeMonthly(a: MonthlyScore[], b: MonthlyScore[]): MonthlyScore[] {
  return keepBest([...a, ...b], (x, y) =>
    x.attemptsCount !== y.attemptsCount
      ? x.attemptsCount > y.attemptsCount
      : x.lastUpdatedAt !== y.lastUpdatedAt
        ? x.lastUpdatedAt > y.lastUpdatedAt
        : x.isFrozen && !y.isFrozen,
  );
}

/** `newer` and `older` are already in a fixed order; settings come from `newer`. */
function mergeQuests(newer: Quest, older: Quest): Quest {
  const maxOf = (x: Record<string, number>, y: Record<string, number>) => {
    const out: Record<string, number> = { ...x };
    for (const [k, v] of Object.entries(y)) out[k] = Math.max(out[k] ?? 0, v);
    return out;
  };
  const reviews = [...newer.reviews, ...older.reviews];
  const uniqueReviews = [...new Map(reviews.map((r) => [json(r), r])).values()].sort(
    (x, y) => y.at - x.at || cmp(json(x), json(y)),
  );
  return sanitizeQuest({
    version: QUEST_VERSION,
    captain: newer.captain ?? older.captain,
    stars: mergeStars(newer.stars, older.stars),
    backfilled: newer.backfilled || older.backfilled,
    friends: [...new Set([...newer.friends, ...older.friends])].sort(),
    crew: newer.crew,
    away: [...new Set([...newer.away, ...older.away])].sort(),
    look: Math.max(newer.look, older.look),
    friendLooks: maxOf(newer.friendLooks as Record<string, number>, older.friendLooks as Record<string, number>),
    tries: maxOf(newer.tries, older.tries),
    reviews: uniqueReviews.slice(0, MAX_REVIEWS),
    boat: newer.boat ?? older.boat,
    timer: newer.timer,
  });
}

type Lesson = { bestAccuracy: number; bestAvgSeconds: number | null; stars: number };

function parseTips(text: string | null): Record<string, Lesson> | null {
  if (text === null) return null;
  try {
    const raw = JSON.parse(text) as { lessons?: unknown };
    return typeof raw.lessons === "object" && raw.lessons !== null ? (raw.lessons as Record<string, Lesson>) : null;
  } catch {
    return null;
  }
}

function mergeMathTips(a: string | null, b: string | null): string | null {
  const x = parseTips(a);
  const y = parseTips(b);
  if (x === null && y === null) return null;
  const out: Record<string, Lesson> = {};
  for (const lessons of [x ?? {}, y ?? {}]) {
    for (const [id, record] of Object.entries(lessons)) {
      const prev = out[id];
      if (prev === undefined) {
        out[id] = { ...record };
        continue;
      }
      const times = [prev.bestAvgSeconds, record.bestAvgSeconds].filter((t): t is number => typeof t === "number");
      out[id] = {
        bestAccuracy: Math.max(prev.bestAccuracy, record.bestAccuracy),
        bestAvgSeconds: times.length === 0 ? null : Math.min(...times),
        stars: Math.max(prev.stars, record.stars),
      };
    }
  }
  const sorted = Object.fromEntries(Object.keys(out).sort(cmp).map((id) => [id, out[id]]));
  return json({ version: 1, lessons: sorted });
}

function mergeChild(newer: RestoredChild, older: RestoredChild): RestoredChild {
  const a = newer.parsed;
  const b = older.parsed;
  const quest =
    a.quest === undefined && b.quest === undefined
      ? undefined
      : mergeQuests(sanitizeQuest(a.quest ?? emptyQuest()), sanitizeQuest(b.quest ?? emptyQuest()));
  return {
    parsed: {
      profile: a.profile,
      recentAnswers: mergeAnswers(a.recentAnswers, b.recentAnswers),
      monthlyScores: mergeMonthly(a.monthlyScores, b.monthlyScores),
      ...(quest !== undefined && { quest }),
    },
    mathTips: mergeMathTips(newer.mathTips, older.mathTips),
  };
}

/** A fixed order for the two copies, whichever is passed first: the newer `savedAt` first, then the larger text. */
function orderSides(a: SyncSide, b: SyncSide): [SyncSide, SyncSide] {
  if (a.savedAt !== b.savedAt) return a.savedAt > b.savedAt ? [a, b] : [b, a];
  return json(a.children) >= json(b.children) ? [a, b] : [b, a];
}

/** Merges this device's copy (`local`) with the saved copy (`remote`). Pure. */
export function mergeSides(local: SyncSide, remote: SyncSide): MergeResult {
  const localIds = new Set(local.children.map((c) => c.parsed.profile.id));
  const remoteOnly = remote.children
    .map((c) => c.parsed.profile.id)
    .filter((id) => !localIds.has(id))
    .sort(cmp);

  const [newer, older] = orderSides(local, remote);
  const olderById = new Map(older.children.map((c) => [c.parsed.profile.id, c]));
  const newerById = new Map(newer.children.map((c) => [c.parsed.profile.id, c]));
  const ids = [...new Set([...newerById.keys(), ...olderById.keys()])].sort(cmp);

  const children = ids.map((id) => {
    const n = newerById.get(id);
    const o = olderById.get(id);
    if (n !== undefined && o !== undefined) return mergeChild(n, o);
    return (n ?? o)!;
  });
  return { children, remoteOnly };
}
