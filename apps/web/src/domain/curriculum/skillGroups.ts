import type { Language } from "@learncoreskills/preferences";

import type { SkillsFrameworkTier } from "./skillsFrameworkSkills.js";
import { mathReferenceIds } from "./topics.js";
import type { SyllabusRow } from "./subjectSyllabus.js";

/**
 * Merged Mathematics skills: several reference rows that are really one skill at different ranges
 * are shown (syllabus, skill pages, activity URLs) as ONE skill. The reference rows, their ids and
 * every competency/activity stay as they are — a group only changes presentation, so stored
 * progress is untouched and each activity keeps its own score. Members are reference-row ids
 * (`MATH-COMPETENCY-REFERENCE.md`), which are stable even if the bullet order changes.
 */
export interface MathSkillGroup {
  /** Row id and URL slug of the merged skill. */
  slug: string;
  tier: SkillsFrameworkTier;
  title: Record<Language, string>;
  description: Record<Language, string>;
  referenceIds: string[];
}

export const MATH_SKILL_GROUPS: MathSkillGroup[] = [
  {
    slug: "count-in-order",
    tier: "K",
    title: { en: "Count in order", fr: "Compter dans l'ordre" },
    description: {
      en: "Says the number words in order, from 1 to 10 and then up to 30 and by tens, without skipping or repeating.",
      fr: "Dit les nombres dans l'ordre, de 1 à 10 puis jusqu'à 30 et de dix en dix, sans en sauter ni en répéter.",
    },
    referenceIds: ["PK.NUM.1", "K.NUM.1"],
  },
  {
    slug: "count-a-set",
    tier: "K",
    title: { en: "Count a set", fr: "Compter une collection" },
    description: {
      en: "Counts a set of up to 20 objects, one number word per object, knows the last number tells how many, and knows the total stays the same when the objects are moved.",
      fr: "Compte une collection jusqu'à 20 objets, un mot-nombre par objet, sait que le dernier nombre dit combien il y en a, et que le total ne change pas quand on déplace les objets.",
    },
    referenceIds: ["PK.NUM.2", "PK.NUM.3", "K.NUM.4"],
  },
  {
    slug: "count-from-any-number",
    tier: "K",
    title: { en: "Count from any number", fr: "Compter à partir d'un nombre" },
    description: {
      en: "Counts forward from a given number (not always from 1) and counts backward from 10, then from 20.",
      fr: "Compte en avant à partir d'un nombre donné (pas toujours depuis 1) et à rebours depuis 10, puis depuis 20.",
    },
    referenceIds: ["K.NUM.2", "K.NUM.3"],
  },
  {
    slug: "next-and-before",
    tier: "K",
    title: { en: "Next, before, one more, one less", fr: "Après, avant, un de plus, un de moins" },
    description: {
      en: "Says which number comes next, and the number one more or one less than any number to 20, without counting from 1.",
      fr: "Dit quel nombre vient après, et le nombre qui est un de plus ou un de moins que n'importe quel nombre jusqu'à 20, sans recompter depuis 1.",
    },
    referenceIds: ["PK.NUM.8", "K.NUM.9"],
  },
  {
    slug: "give-and-take",
    tier: "K",
    title: { en: "Give and take a number", fr: "Donner et prendre un nombre" },
    description: {
      en: "Gives or takes exactly the number of objects asked for from a larger pile (up to 5, then up to 20).",
      fr: "Donne ou prend exactement le nombre d'objets demandé dans un tas plus grand (jusqu'à 5, puis jusqu'à 20).",
    },
    referenceIds: ["PK.NUM.4", "K.NUM.5"],
  },
  {
    slug: "see-at-a-glance",
    tier: "K",
    title: { en: "See it at a glance", fr: "Voir d'un coup d'œil" },
    description: {
      en: "Says how many in a small group at a glance, without counting: 1 to 3 objects, then dice, finger and ten-frame patterns to 5.",
      fr: "Dit combien il y en a dans un petit groupe d'un coup d'œil, sans compter : 1 à 3 objets, puis les configurations de dés, de doigts et de cases jusqu'à 5.",
    },
    referenceIds: ["PK.NUM.5", "K.NUM.6"],
  },
  {
    slug: "read-numerals",
    tier: "K",
    title: { en: "Read numerals", fr: "Lire les chiffres et nombres" },
    description: {
      en: "Names the written numerals, 1 to 5 and then 0 to 20, and matches each to a set of that size.",
      fr: "Nomme les nombres écrits, de 1 à 5 puis de 0 à 20, et associe chacun à une collection de cette taille.",
    },
    referenceIds: ["PK.NUM.6", "K.NUM.7"],
  },
  {
    slug: "compare-groups",
    tier: "K",
    title: { en: "Compare groups", fr: "Comparer des collections" },
    description: {
      en: "Compares two groups (by looking, pairing up or counting, up to 10 objects) and says which has more, fewer or the same.",
      fr: "Compare deux collections (à vue, en les appariant ou en comptant, jusqu'à 10 objets) et dit laquelle en a plus, moins ou autant.",
    },
    referenceIds: ["PK.NUM.7", "K.NUM.10"],
  },
  {
    slug: "compare-and-order-numerals",
    tier: "K",
    title: { en: "Compare and order numerals", fr: "Comparer et ranger les nombres écrits" },
    description: {
      en: "Says which of two written numerals (1 to 10) is greater, and puts numeral cards 0 to 10 in order, finding a missing one.",
      fr: "Dit lequel de deux nombres écrits (1 à 10) est le plus grand, et range les cartes de 0 à 10 dans l'ordre en retrouvant celle qui manque.",
    },
    referenceIds: ["K.NUM.11", "K.NUM.12"],
  },
];

/** The group whose members include the Mathematics bullet at `index` in `tier`'s list, if any. */
export function mathSkillGroupForBullet(tier: SkillsFrameworkTier, index: number): MathSkillGroup | undefined {
  const referenceId = mathReferenceIds(tier)[index];
  if (referenceId === undefined) return undefined;
  return MATH_SKILL_GROUPS.find((g) => g.tier === tier && g.referenceIds.includes(referenceId));
}

/**
 * Collapses each group's member rows (index-aligned with `tier`'s bullets) into one row placed at
 * its first member's position: passed only once every member passed, score summed, activities
 * concatenated (each keeps its own status and score).
 */
export function mergeSkillGroupRows(rows: SyllabusRow[], tier: SkillsFrameworkTier, lang: Language): SyllabusRow[] {
  const emitted = new Set<string>();
  const merged: SyllabusRow[] = [];
  rows.forEach((row, index) => {
    const group = mathSkillGroupForBullet(tier, index);
    if (group === undefined) {
      merged.push(row);
      return;
    }
    if (emitted.has(group.slug)) return;
    emitted.add(group.slug);
    const members = rows.filter((_, i) => mathSkillGroupForBullet(tier, i) === group);
    merged.push(mergeMembers(group, members, lang));
  });
  return merged;
}

function mergeMembers(group: MathSkillGroup, members: SyllabusRow[], lang: Language): SyllabusRow {
  const seen = new Set<string>();
  const activities = members
    .flatMap((m) => m.activities)
    .filter((a) => !seen.has(a.key) && seen.add(a.key));
  const tracked = members.filter((m) => m.statusLabel !== "Reference");
  const passed = tracked.length === members.length && tracked.every((m) => m.statusLabel === "Passed");
  const statusLabel: SyllabusRow["statusLabel"] =
    tracked.length === 0 ? "Reference" : passed ? "Passed" : "Not yet";
  const scored = tracked.flatMap((m) => (m.score !== undefined ? [m.score] : []));
  const percentages = scored.flatMap((s) => (s.percentage !== undefined ? [s.percentage] : []));
  const score =
    scored.length > 0
      ? {
          correct: scored.reduce((n, s) => n + s.correct, 0),
          total: scored.reduce((n, s) => n + s.total, 0),
          ...(percentages.length > 0
            ? { percentage: percentages.reduce((n, p) => n + p, 0) / percentages.length }
            : {}),
        }
      : undefined;
  return {
    id: group.slug,
    ...(members[0]?.topic !== undefined ? { topic: members[0].topic } : {}),
    title: group.title[lang],
    label: group.description[lang],
    statusLabel,
    statusIcon: statusLabel === "Passed" ? "✓" : statusLabel === "Not yet" ? "○" : null,
    ...(score !== undefined ? { score } : {}),
    activities,
    allowRandom: activities.length > 1,
  };
}
