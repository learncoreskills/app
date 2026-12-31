/** Finding an island's friend (spec 097): everything follows from the stars of the island's games. Pure. */
import type { Atlas, AtlasCountry } from "../../report/atlasModel.js";
import { ATLAS_TIERS } from "../atlas/atlasContinents.js";
import type { SkillsFrameworkTier } from "../curriculum/skillsFrameworkSkills.js";
import { lookAt, type Look } from "./growth.js";
import { topicsOf } from "./topicPath.js";

/** Rounds without a new star after which another game is offered first (PROG-8). */
export const TRIES_BEFORE_MOVING_ON = 3;

export function stopsAt(atlas: Atlas, world: string, tier: SkillsFrameworkTier): AtlasCountry[] {
  return atlas.worlds.find((w) => w.id === world)?.continents.find((c) => c.tier === tier)?.countries ?? [];
}

/** The grades an island has games at, from maternelle up. */
export function gradesOf(atlas: Atlas, world: string): SkillsFrameworkTier[] {
  return ATLAS_TIERS.filter((tier) => stopsAt(atlas, world, tier).length > 0);
}

export function starCount(stops: readonly AtlasCountry[]): { won: number; needed: number } {
  return { won: stops.reduce((n, s) => n + s.stars, 0), needed: stops.length * 3 };
}

const lowest = (stops: readonly AtlasCountry[]): number => (stops.length === 0 ? 0 : Math.min(...stops.map((s) => s.stars)));

export interface Keepsake {
  title: string;
  icon: string;
  /** Every game of the topic has three stars. */
  won: boolean;
  /** Stars still to win. */
  missing: number;
}

export function keepsakes(stops: readonly AtlasCountry[]): Keepsake[] {
  return topicsOf(stops).map(({ title, stops: games }) => {
    const { won, needed } = starCount(games);
    return { title, icon: games[0]!.icon, won: won === needed, missing: needed - won };
  });
}

/**
 * The step the island's friend is at: the highest grade with three stars everywhere; 0 before that. An island with
 * no maternelle games has nothing a young child can finish, so trying it (one star) already gives the friend of
 * its first grade.
 */
export function friendLook(atlas: Atlas, world: string): Look | 0 {
  const grades = gradesOf(atlas, world);
  const done = [...grades].reverse().find((tier) => lowest(stopsAt(atlas, world, tier)) === 3);
  const tried = grades.some((tier) => stopsAt(atlas, world, tier).some((s) => s.stars > 0));
  if (done !== undefined) return lookAt(ATLAS_TIERS.indexOf(done), done === grades.at(-1));
  if (grades.includes("K")) return 0;
  // The gift is never the grown friend, even on an island with a single grade.
  return tried ? lookAt(ATLAS_TIERS.indexOf(grades[0]!), false) : 0;
}

/** The grade whose stars make a friend of this step: what each step of a friend's page is labelled with. */
export function stepsOf(atlas: Atlas, world: string): { tier: SkillsFrameworkTier; look: Look }[] {
  const grades = gradesOf(atlas, world);
  return grades.map((tier) => ({ tier, look: lookAt(ATLAS_TIERS.indexOf(tier), tier === grades.at(-1)) }));
}

/** COL-1: nothing yet, grey (1 star everywhere), pale (2 stars everywhere) or in full colour (3). */
export type CardState = "empty" | "seen" | "close" | "full";
const STATES: readonly CardState[] = ["empty", "seen", "close", "full"];

export function friendCard(atlas: Atlas, world: string, childTier: SkillsFrameworkTier): { state: CardState; left: number } {
  const grades = gradesOf(atlas, world);
  if (grades.length === 0) return { state: "empty", left: 0 };
  const own = grades.includes(childTier) ? childTier : grades[0]!;
  // The best grade counts; between equals, the child's own.
  const best = [own, ...grades].reduce((a, b) => (lowest(stopsAt(atlas, world, b)) > lowest(stopsAt(atlas, world, a)) ? b : a));
  const stops = stopsAt(atlas, world, best);
  const { won, needed } = starCount(stops);
  return { state: STATES[lowest(stops)]!, left: needed - won };
}

/**
 * The best game to replay for a star (PROG-5, PROG-6): in the topic closest to complete, a two-star game before a
 * one-star game. A game tried three times in vain waits until the others are done.
 */
export function huntStop(stops: readonly AtlasCountry[], stuck: ReadonlySet<string> = new Set(), except?: string): AtlasCountry | undefined {
  const candidates = topicsOf(stops).flatMap((topic) => {
    const { won, needed } = starCount(topic.stops);
    return topic.stops.filter((s) => s.stars < 3 && s.key !== except).map((stop) => ({ stop, missing: needed - won }));
  });
  candidates.sort((a, b) => Number(stuck.has(a.stop.key)) - Number(stuck.has(b.stop.key)) || a.missing - b.missing || b.stop.stars - a.stop.stars);
  return candidates[0]?.stop;
}
