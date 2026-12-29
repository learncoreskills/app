import type { MasterySignal } from "@learncoreskills/plugin-engine";

import { loadedSubjects } from "../session/subjectLoader.js";

/**
 * 057 progress alias map (contracts/progress-alias-map.md): old competency id -> skill competency ids.
 * Generated and published by the mathematics subject; the app only reads it. Old ids stay in storage
 * and in exports untouched; they are resolved to skills at read time, here.
 */
export type AliasMap = Readonly<Record<string, readonly string[]>>;

const EMPTY_MAP: AliasMap = {};

/** The loaded subjects' alias maps as one: competency ids start with their subject, so they never meet. */
export function loadedAliasMap(): AliasMap {
  const maps = loadedSubjects().flatMap((mod) => (mod.aliasMap === undefined ? [] : [mod.aliasMap]));
  return maps.length > 1 ? (Object.assign({}, ...maps) as AliasMap) : (maps[0] ?? EMPTY_MAP);
}

/** True when an old competency id is credited through the alias map: its practice is shown under the
 *  skill competencies it maps to, so the legacy row is hidden to avoid counting the same answers twice. */
export function isAliasedLegacyCompetency(competencyId: string): boolean {
  return Object.prototype.hasOwnProperty.call(loadedAliasMap(), competencyId);
}

/** The skill competencies an old id credits, in map order; [] for a new (skill) id or an unknown id. */
export function resolveCompetencyIds(map: AliasMap, competencyId: string): readonly string[] {
  return Object.prototype.hasOwnProperty.call(map, competencyId) ? (map[competencyId] ?? []) : [];
}

function answerKey(signal: MasterySignal): string {
  return [signal.competencyId, signal.grade, signal.questionId, signal.timestamp, signal.activityKey ?? ""].join("|");
}

/**
 * Multi-credit (T033): returns `signals` unchanged (same order, same objects) followed by one derived
 * copy per (old-id signal, mapped skill). Pure and deterministic: an ordered list in, an ordered list out,
 * no clock or randomness. A derived copy is skipped when the same answer (competency, grade, question,
 * timestamp, activity) is already present, so an answer stored under both an old and a new id, or reached
 * through two old ids, is counted once per skill. Never mutates its input; nothing is written anywhere.
 */
export function creditSignalsThroughAliasMap(signals: readonly MasterySignal[], map: AliasMap): MasterySignal[] {
  const seen = new Set(signals.map(answerKey));
  const derived: MasterySignal[] = [];
  for (const signal of signals) {
    for (const skillId of resolveCompetencyIds(map, signal.competencyId)) {
      const copy: MasterySignal = { ...signal, competencyId: skillId };
      const key = answerKey(copy);
      if (seen.has(key)) continue;
      seen.add(key);
      derived.push(copy);
    }
  }
  return derived.length === 0 ? [...signals] : [...signals, ...derived];
}
