import type { SkillsFrameworkTier } from "../curriculum/skillsFrameworkSkills.js";
import type { Atlas, AtlasCountry } from "../../report/atlasModel.js";
import type { Quest } from "../../storage/quest.js";
import { STARTERS, type CreatureId } from "./creatures.js";
import { lookFor, type Look } from "./growth.js";
import { groupOfHelper, groupOfKey, type SeaGroup } from "./seaWorlds.js";

/** Pure quest rules (spec 095): what an island still needs, and what to offer next. */

/** Two stars on this many stops of an island win its piece of the horn. */
export const STOPS_FOR_PIECE = 3;
export const REVIEW_QUESTIONS_PER_ISLAND = 2;
/** 6 of 8. A group with an empty island at a grade asks fewer questions and keeps the same share. */
export const REVIEW_PASS_SHARE = 0.75;

export function stopsAt(atlas: Atlas, world: string, tier: SkillsFrameworkTier): AtlasCountry[] {
  return atlas.worlds.find((w) => w.id === world)?.continents.find((c) => c.tier === tier)?.countries ?? [];
}

export interface PieceProgress {
  /** Stops with two stars or more, up to `needed`. */
  done: number;
  /** 3, or every stop when the island has fewer; 0 when it has none at this grade. */
  needed: number;
  won: boolean;
}

export function pieceProgress(atlas: Atlas, world: string, tier: SkillsFrameworkTier): PieceProgress {
  const stops = stopsAt(atlas, world, tier);
  const needed = Math.min(STOPS_FOR_PIECE, stops.length);
  const done = Math.min(needed, stops.filter((s) => s.stars >= 2).length);
  return { done, needed, won: needed > 0 && done === needed };
}

/** A grade is finished when every island that has games at it gave its piece. */
export function gradeProgress(atlas: Atlas, tier: SkillsFrameworkTier): { done: number; needed: number } {
  const islands = atlas.worlds.map((w) => pieceProgress(atlas, w.id, tier)).filter((p) => p.needed > 0);
  return { done: islands.filter((p) => p.won).length, needed: islands.length };
}

function tiersOf(atlas: Atlas): SkillsFrameworkTier[] {
  return [...new Set(atlas.worlds.flatMap((w) => w.continents.map((c) => c.tier)))];
}

/** The unfinished grade the child is closest to finishing, in any sea. */
export function nearestGrade(atlases: readonly Atlas[]): { done: number; needed: number } | undefined {
  return atlases
    .flatMap((atlas) => tiersOf(atlas).map((tier) => gradeProgress(atlas, tier)))
    .filter((g) => g.done < g.needed)
    .sort((a, b) => b.done / b.needed - a.done / a.needed)[0];
}

function finishedGrades(atlas: Atlas): number {
  return tiersOf(atlas).filter((tier) => {
    const { done, needed } = gradeProgress(atlas, tier);
    return needed > 0 && done === needed;
  }).length;
}

/** The look every creature of the child has earned (095 QUEST-5). The quest keeps the best one: nobody ever shrinks. */
export const lookEarned = (atlas: Atlas): Look => lookFor(finishedGrades(atlas));

/** The starter that joins now, if any: one for the first finished grade, the last one for the second (096 D7). */
export function starterDue(atlas: Atlas, friends: readonly CreatureId[]): CreatureId | undefined {
  const finished = finishedGrades(atlas);
  const missing = STARTERS.filter((id) => !friends.includes(id));
  return STARTERS.length - missing.length < 1 + finished ? missing[0] : undefined;
}

export interface HornProgress {
  won: number;
  needed: number;
  ready: boolean;
  /** The first island that still has to give its piece. */
  missing: string | undefined;
}

export function hornProgress(atlas: Atlas, group: SeaGroup, tier: SkillsFrameworkTier): HornProgress {
  const islands = group.helpers.map((h) => ({ world: h.world, piece: pieceProgress(atlas, h.world, tier) })).filter((i) => i.piece.needed > 0);
  const won = islands.filter((i) => i.piece.won).length;
  return { won, needed: islands.length, ready: won === islands.length, missing: islands.find((i) => !i.piece.won)?.world };
}

/** Where the boat waits on a path: the first stop never played, else the first not mastered, else the first. */
export function recommendedStop(stops: readonly AtlasCountry[]): AtlasCountry | undefined {
  return stops.find((s) => s.stars === 0) ?? stops.find((s) => s.stars < 3) ?? stops[0];
}

export type NextStep = { kind: "stop"; world: string; stop: AtlasCountry } | { kind: "review"; group: SeaGroup };

/** The owl's suggestion from anywhere: the quest first, then every island in order. Null when all is mastered. */
export function nextStep(atlas: Atlas, quest: Pick<Quest, "friends">, tier: SkillsFrameworkTier): NextStep | null {
  const stopIn = (world: string): NextStep | null => {
    const stop = recommendedStop(stopsAt(atlas, world, tier));
    return stop === undefined ? null : { kind: "stop", world, stop };
  };
  for (const group of atlas.worlds.flatMap((w) => groupOfKey(w.id) ?? [])) {
    if (quest.friends.includes(group.creature)) continue;
    const horn = hornProgress(atlas, group, tier);
    if (horn.ready && horn.needed > 0) return { kind: "review", group };
    const step = horn.missing === undefined ? null : stopIn(horn.missing);
    if (step !== null) return step;
  }
  for (const wanted of [1, 3]) {
    for (const world of atlas.worlds) {
      const stop = stopsAt(atlas, world.id, tier).find((s) => s.stars < wanted);
      if (stop !== undefined) return { kind: "stop", world: world.id, stop };
    }
  }
  return null;
}

/**
 * After a round: stay on the island while it has a new stop, unless it just gave its piece or its friend is
 * waiting, then follow the quest. Never the stop just played when there is another one.
 */
export function stepAfterRound(
  atlas: Atlas,
  quest: Pick<Quest, "friends">,
  here: { world: string; tier: SkillsFrameworkTier; key: string },
  pieceJustWon: boolean,
): NextStep | null {
  const quests = nextStep(atlas, quest, here.tier);
  if (pieceJustWon && quests !== null) return quests;
  const stops = stopsAt(atlas, here.world, here.tier);
  const at = stops.findIndex((s) => s.key === here.key);
  const ahead = [...stops.slice(at + 1), ...stops.slice(0, Math.max(0, at))];
  const pieceMissing = groupOfHelper(here.world) !== undefined && !pieceProgress(atlas, here.world, here.tier).won;
  const stop = ahead.find((s) => s.stars === 0) ?? (pieceMissing ? ahead.find((s) => s.stars < 2) : undefined);
  if (stop !== undefined) return { kind: "stop", world: here.world, stop };
  if (quests !== null && !(quests.kind === "stop" && quests.stop.key === here.key && quests.world === here.world)) return quests;
  const other = ahead[0];
  return other === undefined ? null : { kind: "stop", world: here.world, stop: other };
}

export function reviewPassed(correct: number, total: number): boolean {
  return total > 0 && correct / total >= REVIEW_PASS_SHARE;
}

/** The island whose review questions went worst, i.e. the one to practise. */
export function weakestIsland(byWorld: Readonly<Record<string, { correct: number; total: number }>>): string | undefined {
  return Object.entries(byWorld).sort(([, a], [, b]) => a.correct / a.total - b.correct / b.total)[0]?.[0];
}
