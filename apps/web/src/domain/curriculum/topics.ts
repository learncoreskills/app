import type { Language } from "@learncoreskills/preferences";

import { getLoadedSubjectModule } from "../session/subjectLoader.js";
import type { SkillsFrameworkTier } from "./skillsFrameworkSkills.js";

/**
 * Mathematics topics: one short, grade-independent grouping for syllabus rows and activities, used
 * in the URL (`/:lang/mathematics/:grade/:topic[/activity]`) and as the Syllabus/Activity tab
 * filter. The topic id is the URL slug (English, same in every language). Each topic owns one or
 * more of the competency reference's strand codes (MATH-COMPETENCY-REFERENCE.md "Topic" column);
 * every reference row id is `<grade>.<CODE>.<n>`, so a row's topic follows from its code.
 */
export interface MathTopic {
  id: string;
  label: Record<Language, string>;
  /** One kid-friendly sentence shown on the topic card and the topic page. */
  description: Record<Language, string>;
  codes: string[];
}

export const MATH_TOPICS: MathTopic[] = [
  { id: "numbers", label: { en: "Numbers", fr: "Nombres" }, description: { en: "Counting, reading, writing and comparing numbers.", fr: "Compter, lire, écrire et comparer des nombres." }, codes: ["NUM"] },
  { id: "place-value", label: { en: "Place value", fr: "Position" }, description: { en: "Ones, tens, hundreds: what each digit is worth.", fr: "Unités, dizaines, centaines : la valeur de chaque chiffre." }, codes: ["PV"] },
  { id: "add-subtract", label: { en: "Add & subtract", fr: "Plus et moins" }, description: { en: "Putting numbers together and taking them away.", fr: "Réunir des nombres et en retirer." }, codes: ["AS"] },
  { id: "multiply-divide", label: { en: "Multiply & divide", fr: "Fois et partage" }, description: { en: "Equal groups, times tables and fair sharing.", fr: "Groupes égaux, tables de multiplication et partages équitables." }, codes: ["MD"] },
  { id: "mental-math", label: { en: "Mental math", fr: "Calcul mental" }, description: { en: "Quick tricks to work things out in your head.", fr: "Des astuces pour calculer vite dans sa tête." }, codes: ["MM"] },
  { id: "fractions", label: { en: "Fractions", fr: "Fractions" }, description: { en: "Halves, quarters and other equal parts of a whole.", fr: "Moitiés, quarts et autres parts égales d'un tout." }, codes: ["FR"] },
  { id: "decimals", label: { en: "Decimals", fr: "Décimaux" }, description: { en: "Numbers with a point: tenths, hundredths and more.", fr: "Les nombres à virgule : dixièmes, centièmes et plus." }, codes: ["DEC"] },
  { id: "patterns", label: { en: "Patterns & algebra", fr: "Régularités" }, description: { en: "Spotting what comes next and the rules behind it.", fr: "Trouver la suite et la règle qui se cache derrière." }, codes: ["ALG"] },
  { id: "measurement", label: { en: "Measures", fr: "Mesures" }, description: { en: "Length, weight and capacity, with the right units.", fr: "Longueur, masse et contenance, avec les bonnes unités." }, codes: ["MEA"] },
  { id: "time", label: { en: "Time", fr: "Temps" }, description: { en: "Reading clocks and calendars, and working with time.", fr: "Lire l'heure et le calendrier, et calculer avec le temps." }, codes: ["TIM"] },
  { id: "money", label: { en: "Money", fr: "Argent" }, description: { en: "Coins, notes, prices and change.", fr: "Pièces, billets, prix et monnaie rendue." }, codes: ["MON"] },
  { id: "geometry", label: { en: "Geometry", fr: "Géométrie" }, description: { en: "Shapes, solids, angles and where things are.", fr: "Formes, solides, angles et position des objets." }, codes: ["GEO", "POS"] },
  { id: "data", label: { en: "Data & chance", fr: "Données" }, description: { en: "Collecting, showing and reading data, and chance.", fr: "Recueillir, représenter et lire des données, et le hasard." }, codes: ["DAT", "PRB"] },
  { id: "problem-solving", label: { en: "Problem solving", fr: "Problèmes" }, description: { en: "Using maths to solve real problems step by step.", fr: "Utiliser les maths pour résoudre de vrais problèmes, pas à pas." }, codes: ["PSR"] },
];

const TOPIC_BY_CODE = new Map(MATH_TOPICS.flatMap((topic) => topic.codes.map((code) => [code, topic.id] as const)));

export function isMathTopicId(id: string | undefined): id is string {
  return id !== undefined && MATH_TOPICS.some((topic) => topic.id === id);
}

export function mathTopicLabel(id: string, lang: Language): string {
  return MATH_TOPICS.find((topic) => topic.id === id)?.label[lang] ?? id;
}

export function mathTopicDescription(id: string, lang: Language): string {
  return MATH_TOPICS.find((topic) => topic.id === id)?.description[lang] ?? "";
}

/** `"G3.FR.4"` -> `"fractions"`; undefined for an id whose strand code no topic owns. */
export function topicIdForReferenceId(referenceId: string): string | undefined {
  return TOPIC_BY_CODE.get(referenceId.split(".")[1] ?? "");
}

type ReferenceIdsByTier = Partial<Record<SkillsFrameworkTier, string[]>>;

/** Build-time override: the prerender script has no browser subject loader, so it hands over the
 *  deployed module's ids here (content/prerenderMathExercises.ts). Unused at runtime. */
let prerenderReferenceIds: ReferenceIdsByTier = {};

export function setPrerenderSkillReferenceIds(ids: ReferenceIdsByTier): void {
  prerenderReferenceIds = ids;
}

/** The reference-row id of each Mathematics syllabus bullet at `tier`, index-aligned with
 *  `skillsFrameworkSkillsByDomain.mathematics[tier]`. Empty until the mathematics module has
 *  loaded (or when the loaded module predates `skillReferenceIds`). */
export function mathReferenceIds(tier: SkillsFrameworkTier): string[] {
  const loaded = getLoadedSubjectModule("math") as { skillReferenceIds?: ReferenceIdsByTier } | undefined;
  return prerenderReferenceIds[tier] ?? loaded?.skillReferenceIds?.[tier] ?? [];
}

/** The topic of the bullet at `index` in `tier`'s Mathematics list. */
export function mathTopicIdForBullet(tier: SkillsFrameworkTier, index: number): string | undefined {
  const referenceId = mathReferenceIds(tier)[index];
  return referenceId === undefined ? undefined : topicIdForReferenceId(referenceId);
}

/** Topics that have at least one Mathematics bullet at `tier`, in `MATH_TOPICS` order. */
export function mathTopicIdsForTier(tier: SkillsFrameworkTier): string[] {
  const present = new Set(mathReferenceIds(tier).map((id) => topicIdForReferenceId(id)));
  return MATH_TOPICS.filter((topic) => present.has(topic.id)).map((topic) => topic.id);
}
