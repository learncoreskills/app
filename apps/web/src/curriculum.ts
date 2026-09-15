import type { Competency, Subject } from "@learncoreskills/competency-model";

export const mathematicsSubject: Subject = {
  id: "mathematics",
  nameKey: "subject.mathematics.name",
};

/** 017-baseline-mastery-tracking: soft prerequisite on the baseline concrete-arithmetic skill. */
export const mentalAdditionCompetency: Competency = {
  id: "math.addition.mental",
  nameKey: "competency.math.addition.mental.name",
  descriptionKey: "competency.math.addition.mental.description",
  subjectId: "mathematics",
  targetGrade: 1,
  gradeCount: 5,
  prerequisiteIds: ["math.addition.baseline-concrete"],
};

/**
 * 014-mental-subtraction-multiplication-division-exercise FR-012: soft prerequisite on addition.
 * 017-baseline-mastery-tracking: also a soft prerequisite on the baseline concrete-arithmetic skill.
 */
export const mentalSubtractionCompetency: Competency = {
  id: "math.subtraction.mental",
  nameKey: "competency.math.subtraction.mental.name",
  descriptionKey: "competency.math.subtraction.mental.description",
  subjectId: "mathematics",
  targetGrade: 1,
  gradeCount: 5,
  prerequisiteIds: ["math.addition.mental", "math.addition.baseline-concrete"],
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
 * The ten pre-school baseline ("P" tier) mathematics competencies (017-baseline-mastery-tracking).
 * Each has a single difficulty level (gradeCount: 1, per the feature's Clarifications and the
 * v1.7.0 constitution amendment) and no prerequisites of its own — baseline is the earliest tier.
 */
export const baselineCountingCompetency: Competency = {
  id: "math.number-sense.baseline-counting",
  nameKey: "competency.math.number-sense.baseline-counting.name",
  descriptionKey: "competency.math.number-sense.baseline-counting.description",
  subjectId: "mathematics",
  targetGrade: "P",
  gradeCount: 1,
  prerequisiteIds: [],
};

export const baselineSubitizingCompetency: Competency = {
  id: "math.number-sense.baseline-subitizing",
  nameKey: "competency.math.number-sense.baseline-subitizing.name",
  descriptionKey: "competency.math.number-sense.baseline-subitizing.description",
  subjectId: "mathematics",
  targetGrade: "P",
  gradeCount: 1,
  prerequisiteIds: [],
};

export const baselineDigitsCompetency: Competency = {
  id: "math.number-sense.baseline-digits",
  nameKey: "competency.math.number-sense.baseline-digits.name",
  descriptionKey: "competency.math.number-sense.baseline-digits.description",
  subjectId: "mathematics",
  targetGrade: "P",
  gradeCount: 1,
  prerequisiteIds: [],
};

export const baselineCompareGroupsCompetency: Competency = {
  id: "math.comparing-ordering.baseline-groups",
  nameKey: "competency.math.comparing-ordering.baseline-groups.name",
  descriptionKey: "competency.math.comparing-ordering.baseline-groups.description",
  subjectId: "mathematics",
  targetGrade: "P",
  gradeCount: 1,
  prerequisiteIds: [],
};

export const baselineConcreteArithmeticCompetency: Competency = {
  id: "math.addition.baseline-concrete",
  nameKey: "competency.math.addition.baseline-concrete.name",
  descriptionKey: "competency.math.addition.baseline-concrete.description",
  subjectId: "mathematics",
  targetGrade: "P",
  gradeCount: 1,
  prerequisiteIds: [],
};

export const baselineDirectComparisonCompetency: Competency = {
  id: "math.measurement.baseline-comparison",
  nameKey: "competency.math.measurement.baseline-comparison.name",
  descriptionKey: "competency.math.measurement.baseline-comparison.description",
  subjectId: "mathematics",
  targetGrade: "P",
  gradeCount: 1,
  prerequisiteIds: [],
};

export const baselineDayOrderCompetency: Competency = {
  id: "math.time.baseline-day-order",
  nameKey: "competency.math.time.baseline-day-order.name",
  descriptionKey: "competency.math.time.baseline-day-order.description",
  subjectId: "mathematics",
  targetGrade: "P",
  gradeCount: 1,
  prerequisiteIds: [],
};

export const baselineDaysOfWeekCompetency: Competency = {
  id: "math.time.baseline-days-of-week",
  nameKey: "competency.math.time.baseline-days-of-week.name",
  descriptionKey: "competency.math.time.baseline-days-of-week.description",
  subjectId: "mathematics",
  targetGrade: "P",
  gradeCount: 1,
  prerequisiteIds: [],
};

export const baselineShapesCompetency: Competency = {
  id: "math.geometry.baseline-shapes",
  nameKey: "competency.math.geometry.baseline-shapes.name",
  descriptionKey: "competency.math.geometry.baseline-shapes.description",
  subjectId: "mathematics",
  targetGrade: "P",
  gradeCount: 1,
  prerequisiteIds: [],
};

export const baselinePositionCompetency: Competency = {
  id: "math.geometry.baseline-position",
  nameKey: "competency.math.geometry.baseline-position.name",
  descriptionKey: "competency.math.geometry.baseline-position.description",
  subjectId: "mathematics",
  targetGrade: "P",
  gradeCount: 1,
  prerequisiteIds: [],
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
  baselineCountingCompetency,
  baselineSubitizingCompetency,
  baselineDigitsCompetency,
  baselineCompareGroupsCompetency,
  baselineConcreteArithmeticCompetency,
  baselineDirectComparisonCompetency,
  baselineDayOrderCompetency,
  baselineDaysOfWeekCompetency,
  baselineShapesCompetency,
  baselinePositionCompetency,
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
