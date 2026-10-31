import type { Language } from "@learncoreskills/preferences";
import type { Competency } from "@learncoreskills/competency-model";
import type { MasterySignal } from "@learncoreskills/plugin-engine";

import { ATLAS_RANKS, ATLAS_TWISTS, ATLAS_WORLDS } from "../domain/atlas/atlasContent.js";
import { countryName } from "../domain/atlas/atlasCountryNames.js";
import { ATLAS_TIERS, continentOf } from "../domain/atlas/atlasContinents.js";
import { activityUrlSlug, type SyllabusRow } from "../domain/curriculum/subjectSyllabus.js";
import { buildMathematicsSyllabusGrade } from "../domain/curriculum/syllabus.js";
import { mathTopicLabel, mathTopics } from "../domain/curriculum/topics.js";
import type { SkillsFrameworkTier } from "../domain/curriculum/skillsFrameworkSkills.js";

/**
 * 0 = no star yet, 1 = half right, 2 = three quarters right, 3 = all right. A star needs at least
 * MIN_ATTEMPTS answered questions behind it, so a lucky first few answers never earn one. The one place
 * the thresholds live.
 */
export type Stars = 0 | 1 | 2 | 3;
export const STAR_THRESHOLDS = { one: 50, two: 75, three: 100 } as const;
export const MIN_ATTEMPTS = 20;
/** A continent gets its flag when at least this share of its countries has two or more stars. */
export const FLAG_SHARE = 0.8;

export function starsForPercentage(percentage: number | null, attempts: number = MIN_ATTEMPTS): Stars {
  if (percentage === null || attempts < MIN_ATTEMPTS) return 0;
  if (percentage >= STAR_THRESHOLDS.three) return 3;
  if (percentage >= STAR_THRESHOLDS.two) return 2;
  if (percentage >= STAR_THRESHOLDS.one) return 1;
  return 0;
}

export interface AtlasCountry {
  /** Activity key (exercise key). */
  key: string;
  /** The fictive country's name: a world stem and a land ending, unique in the whole atlas. */
  name: string;
  /** The real activity name, shown to parents and as a small caption. */
  activityLabel: string;
  skillTitle: string;
  twist: string;
  percentage: number | null;
  stars: Stars;
  /** Path under `/:lang` that opens the activity. */
  path: string;
}

export interface AtlasContinent {
  tier: SkillsFrameworkTier;
  name: Record<Language, string>;
  emblem: string;
  /** What this grade really covers in the world's topic: its first skill titles, in the current language. */
  subjects: string[];
  countries: AtlasCountry[];
  stars: number;
  maxStars: number;
  explored: number;
  mastered: number;
  /** Average percentage over the countries already played, or null when none was. */
  averagePercentage: number | null;
  flag: boolean;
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
  flags: number;
}

export interface AtlasRank {
  index: number;
  emblem: string;
  name: Record<Language, string>;
  /** Stars still needed for the next rank, or null at the top rank. */
  starsToNext: number | null;
  /** 0–1 progress inside the current rank. */
  share: number;
}

export interface Atlas {
  worlds: AtlasWorldProgress[];
  stars: number;
  maxStars: number;
  explored: number;
  countries: number;
  mastered: number;
  rank: AtlasRank;
}

const average = (values: number[]): number | null =>
  values.length === 0 ? null : values.reduce((a, b) => a + b, 0) / values.length;

function activityPercentage(score: { correct: number; total: number; percentage?: number } | undefined): number | null {
  if (score === undefined) return null;
  if (score.percentage !== undefined) return score.percentage;
  return score.total === 0 ? null : (score.correct / score.total) * 100;
}

/** The fictive country name, made unique in the whole atlas with a number in the rare case it repeats. */
function uniqueCountryName(name: string, used: Set<string>): string {
  let unique = name;
  for (let n = 2; used.has(unique); n++) unique = `${name} ${n}`;
  used.add(unique);
  return unique;
}

export function rankForStars(stars: number): AtlasRank {
  let index = 0;
  ATLAS_RANKS.forEach((r, i) => {
    if (stars >= r.from) index = i;
  });
  const current = ATLAS_RANKS[index]!;
  const next = ATLAS_RANKS[index + 1];
  return {
    index,
    emblem: current.emblem,
    name: current.name,
    starsToNext: next === undefined ? null : next.from - stars,
    share: next === undefined ? 1 : (stars - current.from) / (next.from - current.from),
  };
}

/**
 * Worlds (topics) → continents (grades) → countries (activities) for the child's progress, built
 * from the very syllabus rows the progress report uses so both views always agree. An activity that
 * serves several skills of one grade is one country there, keeping its best percentage. Pure.
 */
export function deriveAtlas(signals: MasterySignal[], competencies: Competency[], lang: Language): Atlas {
  // Explicit order: object keys "1".."6" would otherwise enumerate before "P" and push K to the end.
  const tiers: SkillsFrameworkTier[] = [...ATLAS_TIERS];
  const rowsByTier = new Map<SkillsFrameworkTier, SyllabusRow[]>();
  for (const tier of tiers) {
    rowsByTier.set(tier, buildMathematicsSyllabusGrade(signals, competencies, tier, () => {}, lang).rows);
  }

  const topicIds = new Set(mathTopics().map((t) => t.id));
  const worlds: AtlasWorldProgress[] = [];

  for (const world of ATLAS_WORLDS) {
    if (!topicIds.has(world.id)) continue;
    const continents: AtlasContinent[] = [];
    const usedNames = new Set<string>();
    for (const tier of tiers) {
      const rows = (rowsByTier.get(tier) ?? []).filter((r) => r.topic === world.id && r.statusLabel !== "Reference");
      const byKey = new Map<string, Omit<AtlasCountry, "name" | "twist">>();
      const subjects: string[] = [];
      for (const row of rows) {
        const title = row.title ?? row.label;
        if (row.activities.length > 0 && !subjects.includes(title) && subjects.length < 3) subjects.push(title);
        for (const a of row.activities) {
          const percentage = activityPercentage(a.score);
          const seen = byKey.get(a.key);
          if (seen !== undefined && (seen.percentage ?? -1) >= (percentage ?? -1)) continue;
          byKey.set(a.key, {
            key: a.key,
            activityLabel: a.label,
            skillTitle: row.title ?? row.label,
            percentage,
            stars: starsForPercentage(percentage, a.score?.total ?? 0),
            path: `/mathematics/${world.slug}/${tier.toLowerCase()}/${activityUrlSlug(a.key)}`,
          });
        }
      }
      if (byKey.size === 0) continue;
      // Skill order (the syllabus order of the rows) is kept so the page can group countries by skill.
      const countries = [...byKey.values()].map((c, i): AtlasCountry => ({
        ...c,
        name: uniqueCountryName(countryName(world.id, tier, i, lang), usedNames),
        twist: ATLAS_TWISTS[(i * 3 + tiers.indexOf(tier)) % ATLAS_TWISTS.length]!,
      }));
      const cont = continentOf(world.id, tier);
      const played = countries.flatMap((c) => (c.percentage === null ? [] : [c.percentage]));
      continents.push({
        tier,
        name: cont.name,
        emblem: cont.emblem,
        subjects,
        countries,
        stars: countries.reduce((n, c) => n + c.stars, 0),
        maxStars: countries.length * 3,
        explored: countries.filter((c) => c.stars > 0).length,
        mastered: countries.filter((c) => c.stars === 3).length,
        averagePercentage: average(played),
        flag: countries.filter((c) => c.stars >= 2).length / countries.length >= FLAG_SHARE,
      });
    }
    if (continents.length === 0) continue;
    const all = continents.flatMap((c) => c.countries);
    const played = all.flatMap((c) => (c.percentage === null ? [] : [c.percentage]));
    worlds.push({
      id: world.id,
      topicLabel: mathTopicLabel(world.id, lang),
      continents,
      stars: continents.reduce((n, c) => n + c.stars, 0),
      maxStars: continents.reduce((n, c) => n + c.maxStars, 0),
      countries: all.length,
      explored: all.filter((c) => c.stars > 0).length,
      mastered: all.filter((c) => c.stars === 3).length,
      averagePercentage: average(played),
      flags: continents.filter((c) => c.flag).length,
    });
  }

  const stars = worlds.reduce((n, w) => n + w.stars, 0);
  return {
    worlds,
    stars,
    maxStars: worlds.reduce((n, w) => n + w.maxStars, 0),
    explored: worlds.reduce((n, w) => n + w.explored, 0),
    countries: worlds.reduce((n, w) => n + w.countries, 0),
    mastered: worlds.reduce((n, w) => n + w.mastered, 0),
    rank: rankForStars(stars),
  };
}

/**
 * The "next adventure": inside the child's own grade continent, the first country they have not
 * played, otherwise the weakest one; falls back to the first unplayed country anywhere.
 */
export function nextAdventure(atlas: Atlas, tier: SkillsFrameworkTier | null): { world: string; country: AtlasCountry } | null {
  const pool = (filterTier: SkillsFrameworkTier | null) =>
    atlas.worlds.flatMap((w) =>
      w.continents.filter((c) => filterTier === null || c.tier === filterTier).flatMap((c) => c.countries.map((country) => ({ world: w.id, country }))),
    );
  for (const candidates of [tier === null ? [] : pool(tier), pool(null)]) {
    if (candidates.length === 0) continue;
    const unplayed = candidates.find((c) => c.country.stars === 0);
    if (unplayed !== undefined) return unplayed;
    const weakest = [...candidates].sort((a, b) => (a.country.percentage ?? 0) - (b.country.percentage ?? 0))[0]!;
    if (weakest.country.stars < 3) return weakest;
  }
  return null;
}
