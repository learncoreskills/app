import type { Language } from "@learncoreskills/preferences";

import { activityDescriptions } from "./activityDescriptions.js";
import { preschoolLabelsFr } from "./preschoolLabels.fr.js";

/**
 * someimprovements.md #13: curriculum *content* translations (competency/area/domain/exercise
 * display names, and the 20-domain skills-framework reference bullets) — separate from
 * `strings.ts`'s chrome-only translation table (that file's own top comment scopes it to
 * "nav labels, headings, generic microcopy", explicitly excluding subject/content text).
 *
 * Unlike `strings.ts`, this table is *not* `tsc`-enforced to have every key in both languages:
 * content grows independently of a release (a new competency, a new reference bullet) and a
 * translator catching up a day later shouldn't be a type error blocking every other change.
 * `resolveContent()` below falls back to the English value (or the key's own English source
 * text, for the framework-bullet table) when no French entry exists yet — same graceful-fallback
 * contract `useTranslation()` already uses for `strings.ts` (never `undefined`, never throws).
 *
 * Keyed by the *existing* stable identifier each piece of content already carries (competency id,
 * area/domain key, exercise key) rather than inventing a parallel id space — `resolveContent()`'s
 * callers build the lookup key from that identifier the same way every time.
 */
export type ContentTable = Record<string, string>;

const en: ContentTable = {
  // --- Subjects (subjects/mathematics/src/curriculum.ts mathematicsSubject) ---
  "subject.mathematics.name": "Mathematics",

  // --- Mathematics competencies (subjects/mathematics/src/curriculum.ts) ---
  "competency.math.addition.mental.name": "Mental Addition",
  "competency.math.subtraction.mental.name": "Mental Subtraction",
  "competency.math.multiplication.mental.name": "Mental Multiplication",
  "competency.math.division.mental.name": "Mental Division",
  "competency.math.number-sense.baseline-counting.name": "Counting to 20",
  "competency.math.number-sense.baseline-subitizing.name": "Subitizing to 5",
  "competency.math.number-sense.baseline-digits.name": "Recognising Digits",
  "competency.math.comparing-ordering.baseline-groups.name": "Comparing Groups",
  "competency.math.addition.baseline-concrete.name": "Concrete Addition & Subtraction",
  "competency.math.measurement.baseline-comparison.name": "Direct Comparison",
  "competency.math.time.baseline-day-order.name": "Order of the Day",
  "competency.math.time.baseline-days-of-week.name": "Days of the Week",
  "competency.math.geometry.baseline-shapes.name": "Shape Recognition",
  "competency.math.geometry.baseline-position.name": "Positional Language",
  "competency.math.number-sense.counting-range.name": "Counting & Number Range",
  "competency.math.number-sense.skip-counting.name": "Skip Counting",
  "competency.math.number-sense.odd-even.name": "Odd & Even",
  "competency.math.number-sense.ordinals.name": "Ordinal Numbers",
  "competency.math.number-sense.negative-numbers.name": "Negative Numbers",
  "competency.math.number-sense.primes-factors.name": "Primes & Factors",
  "competency.math.number-sense.squares.name": "Square Numbers",
  "competency.math.number-sense.roman-numerals.name": "Roman Numerals",
  "competency.math.place-value.understanding.name": "Place Value Understanding",
  "competency.math.place-value.powers-of-ten.name": "Add/Subtract Powers of Ten",
  "competency.math.place-value.rounding.name": "Rounding",
  "competency.math.place-value.multiply-divide-ten.name": "Multiply/Divide by Powers of Ten",

  // --- Mathematics areas (subjects/mathematics/src/curriculum.ts mathematicsAreas) ---
  "curriculum.area.number-sense": "Number sense",
  "curriculum.area.place-value": "Place value",
  "curriculum.area.comparing-ordering": "Comparing & ordering",
  "curriculum.area.addition": "Addition",
  "curriculum.area.subtraction": "Subtraction",
  "curriculum.area.multiplication": "Multiplication",
  "curriculum.area.division": "Division",
  "curriculum.area.mental-mathematics": "Mental mathematics",
  "curriculum.area.fractions": "Fractions",
  "curriculum.area.decimals": "Decimals",
  "curriculum.area.percentages": "Percentages",
  "curriculum.area.measurement": "Measurement",
  "curriculum.area.money": "Money",
  "curriculum.area.time": "Time",
  "curriculum.area.geometry": "Geometry",
  "curriculum.area.data-graphs": "Data and graphs",
  "curriculum.area.mathematical-reasoning": "Mathematical reasoning",
  "curriculum.area.problem-solving": "Problem solving",

  // --- Skills-framework domains (apps/web/src/domain/curriculum/skillsFramework.ts) ---
  "skillsFramework.domain.language-literacy": "Language",
  "skillsFramework.domain.mathematics": "Mathematics",
  "skillsFramework.domain.science": "Science",
  "skillsFramework.domain.geography": "Geography",
  "skillsFramework.domain.history": "History",
  "skillsFramework.domain.civics-ethics": "Civics & Ethics",
  "skillsFramework.domain.money-financial-literacy": "Money",
  "skillsFramework.domain.digital-literacy": "Digital Literacy",
  "skillsFramework.domain.physical-skills-sport": "Physical Skills",
  "skillsFramework.domain.health-safety-first-aid": "Health & Safety",
  "skillsFramework.domain.music": "Music",
  "skillsFramework.domain.visual-arts": "Visual Arts",
  "skillsFramework.domain.dance-drama-performance": "Dance & Drama",
  "skillsFramework.domain.practical-life": "Practical Life",
  "skillsFramework.domain.outdoors-nature": "Outdoors & Nature",
  "skillsFramework.domain.social-emotional": "Social & Emotional",
  "skillsFramework.domain.learning-how-to-learn": "Learning Skills",
  "skillsFramework.domain.second-language": "2nd Language",
  "skillsFramework.domain.games-logic-strategy": "Games & Logic",
  "skillsFramework.domain.general-knowledge": "General Knowledge",

  // --- Exercise labels (subjects/mathematics/src/exerciseDefinitions.ts) ---
  "exercise.addition.label": "Addition",
  "exercise.subtraction.label": "Subtraction",
  "exercise.multiplication.label": "Multiplication",
  "exercise.division.label": "Division",
  "exercise.baseline-counting-quantities.label": "Counting & Quantities",
  "exercise.baseline-concrete-addition-subtraction.label": "Concrete Addition & Subtraction",
  "exercise.baseline-direct-comparison.label": "Direct Comparison",
  "exercise.baseline-calendar-time-basics.label": "Calendar & Time Basics",
  "exercise.baseline-shape-recognition.label": "Shape Recognition",
  "exercise.baseline-positional-language.label": "Positional Language",
  "exercise.number-sense-counting-range.label": "Counting & Number Range",
  "exercise.number-sense-skip-counting.label": "Skip Counting",
  "exercise.number-sense-odd-even.label": "Odd & Even",
  "exercise.number-sense-ordinals.label": "Ordinal Numbers",
  "exercise.number-sense-negative-numbers.label": "Negative Numbers",
  "exercise.number-sense-primes-factors.label": "Primes & Factors",
  "exercise.number-sense-squares.label": "Square Numbers",
  "exercise.number-sense-roman-numerals.label": "Roman Numerals",
  "exercise.place-value-understanding.label": "Place Value Understanding",
  "exercise.place-value-powers-of-ten.label": "Add/Subtract Powers of Ten",
  "exercise.place-value-rounding.label": "Rounding",
  "exercise.place-value-multiply-divide-ten.label": "Multiply/Divide by Powers of Ten",
  // competencyLabels sub-entries (multi-competency exercises; keyed by competency id, same as above)
  "exercise.baseline-counting-quantities.competency.math.number-sense.baseline-counting": "Counting to 20",
  "exercise.baseline-counting-quantities.competency.math.number-sense.baseline-subitizing": "Subitizing to 5",
  "exercise.baseline-counting-quantities.competency.math.number-sense.baseline-digits": "Recognising digits",
  "exercise.baseline-counting-quantities.competency.math.comparing-ordering.baseline-groups": "Comparing groups",
  "exercise.baseline-calendar-time-basics.competency.math.time.baseline-day-order": "Order of the day",
  "exercise.baseline-calendar-time-basics.competency.math.time.baseline-days-of-week": "Days of the week",

  // --- Syllabus row status labels (SyllabusView.tsx) ---
  "syllabusView.status.passed": "Passed",
  "syllabusView.status.notYet": "Not yet",
  "syllabusView.status.reference": "Reference",

  // --- Skills-framework tier labels (skillsFrameworkSkills.ts skillsFrameworkTierLabels) ---
  "skillsFramework.tier.K": "Kindergarten",
  "skillsFramework.tier.G1": "Grade 1",
  "skillsFramework.tier.G2": "Grade 2",
  "skillsFramework.tier.G3": "Grade 3",
  "skillsFramework.tier.G4": "Grade 4",
  "skillsFramework.tier.G5": "Grade 5",
  "skillsFramework.tier.G6": "Grade 6",

  // --- Detailed syllabus (057): non-gating skill labels and level chrome ---
  "syllabus.skillLabel.introduce-only": "Just a first look",
  "syllabus.skillLabel.bridge": "Bridge",
  "syllabus.skillLabel.explore": "Explore",
  "syllabus.decision.TWEAK": "Being redesigned",
  "syllabus.planned": "Coming soon",
  "syllabus.decision.REDESIGN": "Being redesigned",
  "syllabus.alsoIn": "Also in",
};

const fr: ContentTable = {
  // --- Subjects ---
  "subject.mathematics.name": "Mathématiques",

  // --- Mathematics competencies ---
  "competency.math.addition.mental.name": "Addition mentale",
  "competency.math.subtraction.mental.name": "Soustraction mentale",
  "competency.math.multiplication.mental.name": "Multiplication mentale",
  "competency.math.division.mental.name": "Division mentale",
  "competency.math.number-sense.baseline-counting.name": "Compter jusqu'à 20",
  "competency.math.number-sense.baseline-subitizing.name": "Reconnaître jusqu'à 5 d'un coup d'œil",
  "competency.math.number-sense.baseline-digits.name": "Reconnaître les chiffres",
  "competency.math.comparing-ordering.baseline-groups.name": "Comparer des groupes",
  "competency.math.addition.baseline-concrete.name": "Addition et soustraction concrètes",
  "competency.math.measurement.baseline-comparison.name": "Comparaison directe",
  "competency.math.time.baseline-day-order.name": "L'ordre de la journée",
  "competency.math.time.baseline-days-of-week.name": "Les jours de la semaine",
  "competency.math.geometry.baseline-shapes.name": "Reconnaissance des formes",
  "competency.math.geometry.baseline-position.name": "Vocabulaire de position",
  "competency.math.number-sense.counting-range.name": "Compter et étendue numérique",
  "competency.math.number-sense.skip-counting.name": "Compter de N en N",
  "competency.math.number-sense.odd-even.name": "Pair et impair",
  "competency.math.number-sense.ordinals.name": "Nombres ordinaux",
  "competency.math.number-sense.negative-numbers.name": "Nombres négatifs",
  "competency.math.number-sense.primes-factors.name": "Nombres premiers et facteurs",
  "competency.math.number-sense.squares.name": "Carrés parfaits",
  "competency.math.number-sense.roman-numerals.name": "Chiffres romains",
  "competency.math.place-value.understanding.name": "Comprendre la valeur de position",
  "competency.math.place-value.powers-of-ten.name": "Additionner/soustraire des puissances de dix",
  "competency.math.place-value.rounding.name": "Arrondir",
  "competency.math.place-value.multiply-divide-ten.name": "Multiplier/diviser par des puissances de dix",

  // --- Mathematics areas ---
  "curriculum.area.number-sense": "Sens du nombre",
  "curriculum.area.place-value": "Valeur de position",
  "curriculum.area.comparing-ordering": "Comparer et ordonner",
  "curriculum.area.addition": "Addition",
  "curriculum.area.subtraction": "Soustraction",
  "curriculum.area.multiplication": "Multiplication",
  "curriculum.area.division": "Division",
  "curriculum.area.mental-mathematics": "Calcul mental",
  "curriculum.area.fractions": "Fractions",
  "curriculum.area.decimals": "Nombres décimaux",
  "curriculum.area.percentages": "Pourcentages",
  "curriculum.area.measurement": "Mesures",
  "curriculum.area.money": "Argent",
  "curriculum.area.time": "Temps",
  "curriculum.area.geometry": "Géométrie",
  "curriculum.area.data-graphs": "Données et graphiques",
  "curriculum.area.mathematical-reasoning": "Raisonnement mathématique",
  "curriculum.area.problem-solving": "Résolution de problèmes",

  // --- Skills-framework domains ---
  "skillsFramework.domain.language-literacy": "Langue",
  "skillsFramework.domain.mathematics": "Mathématiques",
  "skillsFramework.domain.science": "Sciences",
  "skillsFramework.domain.geography": "Géographie",
  "skillsFramework.domain.history": "Histoire",
  "skillsFramework.domain.civics-ethics": "Éducation civique",
  "skillsFramework.domain.money-financial-literacy": "Argent",
  "skillsFramework.domain.digital-literacy": "Littératie numérique",
  "skillsFramework.domain.physical-skills-sport": "Habiletés physiques",
  "skillsFramework.domain.health-safety-first-aid": "Santé et sécurité",
  "skillsFramework.domain.music": "Musique",
  "skillsFramework.domain.visual-arts": "Arts visuels",
  "skillsFramework.domain.dance-drama-performance": "Danse et théâtre",
  "skillsFramework.domain.practical-life": "Vie pratique",
  "skillsFramework.domain.outdoors-nature": "Plein air et nature",
  "skillsFramework.domain.social-emotional": "Social et émotionnel",
  "skillsFramework.domain.learning-how-to-learn": "Apprendre à apprendre",
  "skillsFramework.domain.second-language": "Langue seconde",
  "skillsFramework.domain.games-logic-strategy": "Jeux et logique",
  "skillsFramework.domain.general-knowledge": "Culture générale",

  // --- Exercise labels ---
  "exercise.addition.label": "Addition",
  "exercise.subtraction.label": "Soustraction",
  "exercise.multiplication.label": "Multiplication",
  "exercise.division.label": "Division",
  "exercise.baseline-counting-quantities.label": "Dénombrement et quantités",
  "exercise.baseline-concrete-addition-subtraction.label": "Addition et soustraction concrètes",
  "exercise.baseline-direct-comparison.label": "Comparaison directe",
  "exercise.baseline-calendar-time-basics.label": "Calendrier et notions de temps",
  "exercise.baseline-shape-recognition.label": "Reconnaissance des formes",
  "exercise.baseline-positional-language.label": "Vocabulaire de position",
  "exercise.number-sense-counting-range.label": "Compter et étendue numérique",
  "exercise.number-sense-skip-counting.label": "Compter de N en N",
  "exercise.number-sense-odd-even.label": "Pair et impair",
  "exercise.number-sense-ordinals.label": "Nombres ordinaux",
  "exercise.number-sense-negative-numbers.label": "Nombres négatifs",
  "exercise.number-sense-primes-factors.label": "Nombres premiers et facteurs",
  "exercise.number-sense-squares.label": "Carrés parfaits",
  "exercise.number-sense-roman-numerals.label": "Chiffres romains",
  "exercise.place-value-understanding.label": "Comprendre la valeur de position",
  "exercise.place-value-powers-of-ten.label": "Additionner/soustraire des puissances de dix",
  "exercise.place-value-rounding.label": "Arrondir",
  "exercise.place-value-multiply-divide-ten.label": "Multiplier/diviser par des puissances de dix",
  "exercise.baseline-counting-quantities.competency.math.number-sense.baseline-counting": "Compter jusqu'à 20",
  "exercise.baseline-counting-quantities.competency.math.number-sense.baseline-subitizing":
    "Reconnaître jusqu'à 5",
  "exercise.baseline-counting-quantities.competency.math.number-sense.baseline-digits":
    "Reconnaître les chiffres",
  "exercise.baseline-counting-quantities.competency.math.comparing-ordering.baseline-groups":
    "Comparer des groupes",
  "exercise.baseline-calendar-time-basics.competency.math.time.baseline-day-order": "L'ordre de la journée",
  "exercise.baseline-calendar-time-basics.competency.math.time.baseline-days-of-week":
    "Les jours de la semaine",

  // --- Syllabus row status labels ---
  "syllabusView.status.passed": "Réussi",
  "syllabusView.status.notYet": "Pas encore",
  "syllabusView.status.reference": "Référence",

  // --- Skills-framework tier labels ---
  "skillsFramework.tier.K": "Maternelle",
  "skillsFramework.tier.G1": "Niveau 1",
  "skillsFramework.tier.G2": "Niveau 2",
  "skillsFramework.tier.G3": "Niveau 3",
  "skillsFramework.tier.G4": "Niveau 4",
  "skillsFramework.tier.G5": "Niveau 5",
  "skillsFramework.tier.G6": "Niveau 6",

  // --- Programme détaillé (057) : étiquettes de compétence sans verrou et chrome de niveau ---
  "syllabus.skillLabel.introduce-only": "Premier regard",
  "syllabus.skillLabel.bridge": "Passerelle",
  "syllabus.skillLabel.explore": "Explorer",
  "syllabus.decision.TWEAK": "En cours de refonte",
  "syllabus.planned": "Bientôt disponible",
  "syllabus.decision.REDESIGN": "En cours de refonte",
  "syllabus.alsoIn": "Aussi dans",

  // --- Pre-school activity names ---
  ...preschoolLabelsFr,
};

const tables: Record<Language, ContentTable> = { en, fr };

/** The activity's one-sentence description for `lang`, or undefined when none is written yet. */
export function activityDescription(exerciseKey: string, lang: Language): string | undefined {
  return activityDescriptions[exerciseKey]?.[lang];
}

/** Resolves one content key for `lang`, falling back to the English entry — and, failing that, to
 *  `fallback` (typically the English display text already carried on the data itself, e.g.
 *  `competency.label`) — rather than ever returning `undefined` or an empty string. Mirrors
 *  `useTranslation()`'s own English-fallback contract (see that file's comment) so a content key
 *  not yet translated degrades to English instead of breaking the page. */
export function resolveContent(key: string, lang: Language, fallback: string): string {
  return tables[lang][key] ?? tables.en[key] ?? fallback;
}
