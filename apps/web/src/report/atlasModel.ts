import type { Language } from "@learncoreskills/preferences";
import type { Competency } from "@learncoreskills/competency-model";
import type { MasterySignal } from "@learncoreskills/plugin-engine";

import { ATLAS_TIERS } from "../domain/atlas/atlasContinents.js";
import { historyByStop, starsForHistory, starsForRound, stopKey, ROUND_LENGTH, type Stars } from "../domain/sea/stars.js";
import { activityUrlSlug, type SyllabusRow } from "../domain/curriculum/subjectSyllabus.js";
import { buildSyllabusGrade } from "../domain/curriculum/syllabus.js";
import { mathTopicLabel, mathTopics } from "../domain/curriculum/topics.js";
import type { SkillsFrameworkTier } from "../domain/curriculum/skillsFrameworkSkills.js";
import { firstSea, type OpenSea } from "../domain/sea/seaWorlds.js";

export type { Stars } from "../domain/sea/stars.js";

/** One activity at one grade: a stop on an island's path. */
export interface AtlasCountry {
  /** Activity key (exercise key). */
  key: string;
  /** The game's real name: the title everywhere. */
  activityLabel: string;
  /** The game's small picture (an emoji). */
  icon: string;
  skillTitle: string;
  /** Share of recent answers that were right, or null when nothing was answered yet. */
  percentage: number | null;
  stars: Stars;
  /** Path under `/:lang` that opens the activity. */
  path: string;
}

/** One island at one grade. */
export interface AtlasContinent {
  tier: SkillsFrameworkTier;
  countries: AtlasCountry[];
  stars: number;
  maxStars: number;
  explored: number;
  mastered: number;
  /** Average percentage over the activities already played, or null when none was. */
  averagePercentage: number | null;
}

export interface AtlasWorldProgress {
  id: string;
  topicLabel: string;
  continents: AtlasContinent[];
  stars: number;
  maxStars: number;
  countries: number;
  explored: number;
  mastered: number;
  averagePercentage: number | null;
}

export interface Atlas {
  sea: OpenSea;
  worlds: AtlasWorldProgress[];
  stars: number;
  maxStars: number;
  explored: number;
  countries: number;
  mastered: number;
}

/** The saved star record (`storage/quest.ts`). Until `backfilled`, history from before it counts too. */
export interface StarRecord {
  stars: Readonly<Record<string, Stars>>;
  backfilled: boolean;
}

const average = (values: number[]): number | null =>
  values.length === 0 ? null : values.reduce((a, b) => a + b, 0) / values.length;

function activityPercentage(score: { correct: number; total: number; percentage?: number } | undefined): number | null {
  if (score === undefined) return null;
  if (score.percentage !== undefined) return score.percentage;
  return score.total === 0 ? null : (score.correct / score.total) * 100;
}

/** Stars an activity's own score was worth before rounds were recorded (scores exist from 20 answers on). */
function starsForScore(score: { correct: number; total: number } | undefined): Stars {
  return score === undefined || score.total < ROUND_LENGTH ? 0 : starsForRound(score.correct, score.total);
}

/**
 * Islands (topics) → grades → stops (activities) for the child's progress, built from the very syllabus rows the
 * progress report uses. Stars come from the saved record of finished rounds, so the map, the island, the end of a
 * round and the parent area always agree; percentages come from the recent answers. An activity that serves several
 * skills of one grade is one stop there, keeping its best percentage. Pure.
 */
export function deriveAtlas(signals: MasterySignal[], competencies: Competency[], lang: Language, record?: StarRecord, sea: OpenSea = firstSea()): Atlas {
  // Explicit order: object keys "1".."6" would otherwise enumerate before "P" and push K to the end.
  const tiers: SkillsFrameworkTier[] = [...ATLAS_TIERS];
  const rowsByTier = new Map<SkillsFrameworkTier, SyllabusRow[]>();
  for (const tier of tiers) {
    rowsByTier.set(tier, buildSyllabusGrade(signals, competencies, tier, () => {}, lang, sea.subjectId).rows);
  }
  const history = historyByStop(signals);

  const topicIds = new Set(mathTopics(sea.subjectId).map((t) => t.id));
  const worlds: AtlasWorldProgress[] = [];

  for (const world of sea.worlds) {
    if (!topicIds.has(world.topic)) continue;
    const continents: AtlasContinent[] = [];
    for (const tier of tiers) {
      const rows = (rowsByTier.get(tier) ?? []).filter((r) => r.topic === world.topic && r.statusLabel !== "Reference");
      const byKey = new Map<string, AtlasCountry>();
      for (const row of rows) {
        for (const a of row.activities) {
          const id = stopKey(tier, a.key);
          const past = history.get(id);
          const percentage = activityPercentage(a.score) ?? (past === undefined ? null : (past.correct / past.total) * 100);
          const seen = byKey.get(a.key);
          if (seen !== undefined && (seen.percentage ?? -1) >= (percentage ?? -1)) continue;
          const saved = record?.stars[id] ?? 0;
          const earlier = record?.backfilled === true ? 0 : Math.max(starsForHistory(past), starsForScore(a.score));
          byKey.set(a.key, {
            key: a.key,
            activityLabel: a.label,
            icon: a.icon,
            skillTitle: row.title ?? row.label,
            percentage,
            stars: Math.max(saved, earlier) as Stars,
            path: `${sea.path}/${world.slug}/${tier.toLowerCase()}/${activityUrlSlug(a.key)}`,
          });
        }
      }
      if (byKey.size === 0) continue;
      // Skill order (the syllabus order of the rows) is kept so the path can group its stops by skill.
      const countries = [...byKey.values()];
      const played = countries.flatMap((c) => (c.percentage === null ? [] : [c.percentage]));
      continents.push({
        tier,
        countries,
        stars: countries.reduce((n, c) => n + c.stars, 0),
        maxStars: countries.length * 3,
        explored: countries.filter((c) => c.stars > 0).length,
        mastered: countries.filter((c) => c.stars === 3).length,
        averagePercentage: average(played),
      });
    }
    if (continents.length === 0) continue;
    const all = continents.flatMap((c) => c.countries);
    const played = all.flatMap((c) => (c.percentage === null ? [] : [c.percentage]));
    worlds.push({
      id: world.id,
      topicLabel: mathTopicLabel(world.topic, lang, sea.subjectId),
      continents,
      stars: continents.reduce((n, c) => n + c.stars, 0),
      maxStars: continents.reduce((n, c) => n + c.maxStars, 0),
      countries: all.length,
      explored: all.filter((c) => c.stars > 0).length,
      mastered: all.filter((c) => c.stars === 3).length,
      averagePercentage: average(played),
    });
  }

  // A game can be a stop on two islands. Its stars show on both, but were won once: the total counts them once.
  const once = new Map<string, Stars>();
  for (const w of worlds) for (const c of w.continents) for (const s of c.countries) once.set(stopKey(c.tier, s.key), s.stars);
  const all = [...once.values()];
  return {
    sea,
    worlds,
    stars: all.reduce<number>((n, stars) => n + stars, 0),
    maxStars: all.length * 3,
    explored: all.filter((stars) => stars > 0).length,
    countries: all.length,
    mastered: all.filter((stars) => stars === 3).length,
  };
}

/** Share of the stars of one grade already won on these islands, or of `total` when they have nothing at that grade. */
export function progressPercent(worlds: readonly AtlasWorldProgress[], total: { stars: number; maxStars: number }, tier: SkillsFrameworkTier): number {
  // A game on two islands is one stop.
  const stops = new Map<string, number>();
  for (const world of worlds) for (const c of world.continents) if (c.tier === tier) for (const s of c.countries) stops.set(s.key, s.stars);
  const won = stops.size === 0 ? total.stars : [...stops.values()].reduce((n, stars) => n + stars, 0);
  const max = stops.size === 0 ? total.maxStars : stops.size * 3;
  // Rounded down, so 100 means all done; the first star already shows.
  return won === 0 ? 0 : Math.max(1, Math.floor((won / max) * 100));
}

/** Every stop with a star, keyed as in the saved record: what a first visit after 095 writes down. */
export function starsInAtlas(atlas: Atlas): Record<string, Stars> {
  const out: Record<string, Stars> = {};
  for (const w of atlas.worlds) for (const c of w.continents) for (const s of c.countries) if (s.stars > 0) out[stopKey(c.tier, s.key)] = s.stars;
  return out;
}
