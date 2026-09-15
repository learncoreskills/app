import type { Competency, Subject } from "@learncoreskills/competency-model";

export const mathematicsSubject: Subject = {
  id: "mathematics",
  nameKey: "subject.mathematics.name",
};

export const mentalAdditionCompetency: Competency = {
  id: "math.addition.mental",
  nameKey: "competency.math.addition.mental.name",
  descriptionKey: "competency.math.addition.mental.description",
  subjectId: "mathematics",
  targetGrade: 1,
  gradeCount: 5,
  prerequisiteIds: [],
};

/** 014-mental-subtraction-multiplication-division-exercise FR-012: soft prerequisite on addition. */
export const mentalSubtractionCompetency: Competency = {
  id: "math.subtraction.mental",
  nameKey: "competency.math.subtraction.mental.name",
  descriptionKey: "competency.math.subtraction.mental.description",
  subjectId: "mathematics",
  targetGrade: 1,
  gradeCount: 5,
  prerequisiteIds: ["math.addition.mental"],
};

export const mentalMultiplicationCompetency: Competency = {
  id: "math.multiplication.mental",
  nameKey: "competency.math.multiplication.mental.name",
  descriptionKey: "competency.math.multiplication.mental.description",
  subjectId: "mathematics",
  targetGrade: 1,
  gradeCount: 5,
  prerequisiteIds: [],
};

/** 014-mental-subtraction-multiplication-division-exercise FR-012: soft prerequisite on multiplication. */
export const mentalDivisionCompetency: Competency = {
  id: "math.division.mental",
  nameKey: "competency.math.division.mental.name",
  descriptionKey: "competency.math.division.mental.description",
  subjectId: "mathematics",
  targetGrade: 1,
  gradeCount: 5,
  prerequisiteIds: ["math.multiplication.mental"],
};

/**
 * Every competency the app currently knows about, across every subject — this list is the single
 * place `useMastery` (012-progression-radar-chart) and the radar charts read from, so a new
 * competency only needs to be added here, never in multiple places.
 */
export const allCompetencies: Competency[] = [
  mentalAdditionCompetency,
  mentalSubtractionCompetency,
  mentalMultiplicationCompetency,
  mentalDivisionCompetency,
];

export interface MathematicsArea {
  /** Stable key, also the second segment of a `math.<areaKey>.*` competency id (see below). */
  areaKey: string;
  /** Translation key (Constitution Principle VII) — not yet resolved by an i18n layer (none
   *  exists in apps/web today); `label` below is what components actually render meanwhile. */
  nameKey: string;
  /** Hardcoded English display text, same convention as the rest of the app pre-i18n. */
  label: string;
}

/**
 * The top-level mathematics areas from `docs/product/CURRICULUM.md`, in that document's order
 * (012-progression-radar-chart, one radar axis per area). `docs/product/CURRICULUM.md` is
 * explicitly a placeholder ("the exact competency tree still needs to be defined in detail") — as
 * more of it is broken into real competencies, `allCompetencies` grows without this list needing
 * to change.
 */
export const mathematicsAreas: MathematicsArea[] = [
  { areaKey: "number-sense", nameKey: "curriculum.area.number-sense", label: "Number sense" },
  { areaKey: "place-value", nameKey: "curriculum.area.place-value", label: "Place value" },
  {
    areaKey: "comparing-ordering",
    nameKey: "curriculum.area.comparing-ordering",
    label: "Comparing & ordering",
  },
  { areaKey: "addition", nameKey: "curriculum.area.addition", label: "Addition" },
  { areaKey: "subtraction", nameKey: "curriculum.area.subtraction", label: "Subtraction" },
  { areaKey: "multiplication", nameKey: "curriculum.area.multiplication", label: "Multiplication" },
  { areaKey: "division", nameKey: "curriculum.area.division", label: "Division" },
  {
    areaKey: "mental-mathematics",
    nameKey: "curriculum.area.mental-mathematics",
    label: "Mental mathematics",
  },
  { areaKey: "fractions", nameKey: "curriculum.area.fractions", label: "Fractions" },
  { areaKey: "decimals", nameKey: "curriculum.area.decimals", label: "Decimals" },
  { areaKey: "percentages", nameKey: "curriculum.area.percentages", label: "Percentages" },
  { areaKey: "measurement", nameKey: "curriculum.area.measurement", label: "Measurement" },
  { areaKey: "money", nameKey: "curriculum.area.money", label: "Money" },
  { areaKey: "time", nameKey: "curriculum.area.time", label: "Time" },
  { areaKey: "geometry", nameKey: "curriculum.area.geometry", label: "Geometry" },
  { areaKey: "data-graphs", nameKey: "curriculum.area.data-graphs", label: "Data and graphs" },
  {
    areaKey: "mathematical-reasoning",
    nameKey: "curriculum.area.mathematical-reasoning",
    label: "Mathematical reasoning",
  },
  { areaKey: "problem-solving", nameKey: "curriculum.area.problem-solving", label: "Problem solving" },
];

/**
 * Maps a competency to one of `mathematicsAreas`'s keys, derived from the second segment of its
 * namespaced id (e.g. `math.addition.mental` -> `"addition"`) — content-authoring convention, not
 * a schema field (research.md: keeps `@learncoreskills/competency-model` untouched). Returns
 * `undefined` for a competency whose id doesn't follow this convention or names an unknown area.
 */
export function getMathematicsAreaForCompetency(competency: Competency): string | undefined {
  const [subject, areaKey] = competency.id.split(".");
  if (subject !== "math") return undefined;
  return mathematicsAreas.some((area) => area.areaKey === areaKey) ? areaKey : undefined;
}
