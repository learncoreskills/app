/** Ordered catalogue of the mental-math techniques and the lesson slots (specs 089 + 091). */

export type SheetGrade = 0 | 1 | 2 | 3 | 4 | 5 | 6;
export type Stage = 1 | 2 | 3 | 4 | 5 | 6;

export interface Technique {
  /** Stable lesson id (also the progress key). */
  id: string;
  /** 1-based difficulty rank among all techniques. */
  order: number;
  /** Lesson slot (1-based position in the list) this technique occupies. */
  slot: number;
  stage: Stage;
  /** Grade (0 = K) of the mental-math sheet this technique speeds up. */
  sheetGrade: SheetGrade;
  /** Target average seconds per question in Speed (for the third star). */
  targetSeconds: number;
  nameKey: string;
  tipKey: string;
  exampleKey: string;
}

export interface LessonSlot {
  slot: number;
  /** Stable lesson id: the technique id, or `review-<n>` for reviews. */
  id: string;
  kind: "technique" | "review";
  /** Stage of the technique (reviews take the stage of the technique before them). */
  stage: Stage;
  /** Technique taught in this slot (technique lessons only). */
  techniqueId?: string;
  /** 1-based review number (reviews only): R1, R2, ... */
  reviewNumber?: number;
}

/** [id, stage, sheet grade, target seconds override]. Order = difficulty order, easiest first. */
const ENTRIES: ReadonlyArray<readonly [string, Stage, SheetGrade, number?]> = [
  // Stage 1 - within 20
  ["count-on", 1, 0], ["doubles", 1, 0], ["near-doubles", 1, 0], ["make-10", 1, 0], ["add-9", 1, 0],
  ["add-8", 1, 0], ["bridge-10", 1, 0], ["subtract-by-adding-up", 1, 0], ["subtract-9-8", 1, 0],
  ["subtract-through-10", 1, 0],
  // Stage 2 - within 100, then 1 000
  ["add-sub-10", 2, 1], ["whole-tens", 2, 1], ["tens-then-ones", 2, 1], ["make-next-ten", 2, 1],
  ["make-100", 2, 1], ["reorder-make-tens", 2, 1], ["add-9-11-19-21", 2, 1], ["round-adjust-add", 2, 1],
  ["round-adjust-subtract", 2, 1], ["count-up-subtract", 2, 1], ["equal-change", 2, 1],
  ["doubles-two-digit", 2, 1],
  ["add-99-101", 2, 2, 14], ["add-in-parts-3", 2, 2, 18], ["add-left-to-right", 2, 2, 18],
  ["compensate-add-3", 2, 2, 14], ["subtract-99-101", 2, 2, 14], ["subtract-in-parts-3", 2, 2, 18],
  ["compensate-subtract-3", 2, 2, 14], ["subtract-from-round", 2, 2, 14],
  ["check-subtraction-adding", 2, 2, 14],
  // Stage 3 - multiplication
  ["times-0-1", 3, 2], ["times-10-100", 3, 2], ["times-2-4", 3, 2], ["times-20", 3, 2], ["times-5", 3, 2],
  ["times-9", 3, 2], ["times-3-6", 3, 2], ["times-7-8", 3, 2], ["times-8-double", 3, 2],
  ["times-11", 3, 3], ["times-12-15", 3, 3], ["multiples-of-ten", 3, 3], ["break-apart", 3, 3],
  ["halve-double", 3, 3], ["times-25", 3, 3], ["times-50", 3, 3], ["times-75", 3, 4],
  // Stage 4 - division
  ["div-10-100", 4, 3], ["div-2-4", 4, 3], ["missing-factor", 4, 3], ["divisibility-rules", 4, 3],
  ["div-5", 4, 4], ["div-8", 4, 4], ["div-20", 4, 4], ["div-25", 4, 4], ["div-50", 4, 4],
  ["break-apart-division", 4, 4], ["cancel-common-factors", 4, 5], ["partial-quotients", 4, 5, 12],
  ["check-division", 4, 4],
  // Stage 5 - signed numbers, percent, fractions, decimals
  ["add-negative", 5, 5], ["subtract-negative", 5, 5], ["signs-mul-div", 5, 5], ["percent-10-50-1", 5, 5],
  ["percent-5-20", 5, 5], ["percent-25-75", 5, 5], ["decimal-percent", 5, 5], ["decimal-tenths", 5, 5],
  ["decimal-shift", 5, 6], ["fraction-add-same", 5, 6, 14], ["fraction-of-number", 5, 6, 14],
  ["square-ending-5", 5, 6], ["times-99-big", 5, 6], ["near-100-products", 5, 6],
  ["fraction-multiply", 5, 6, 16], ["fraction-divide", 5, 6, 16], ["divide-decimals", 5, 6, 16],
  // Stage 6 - estimate and check
  ["order-of-operations", 6, 4, 12], ["round-before-calculating", 6, 5, 10], ["check-last-digit", 6, 5, 10],
  ["size-check", 6, 6, 10],
];

export const TECHNIQUE_IDS: readonly string[] = ENTRIES.map((e) => e[0]);
/** A review follows every this-many techniques (every 5th slot), plus a final review at the end. */
export const REVIEW_EVERY = 5;

const TARGET_SECONDS: Record<Stage, number> = { 1: 6, 2: 10, 3: 8, 4: 9, 5: 12, 6: 12 };

function buildCatalogue(): { techniques: Technique[]; slots: LessonSlot[] } {
  const techniques: Technique[] = [];
  const slots: LessonSlot[] = [];
  let reviews = 0;
  const addReview = (stage: Stage) => {
    reviews += 1;
    slots.push({ slot: slots.length + 1, id: `review-${reviews}`, kind: "review", stage, reviewNumber: reviews });
  };
  ENTRIES.forEach(([id, stage, sheetGrade, target], index) => {
    const slot = slots.length + 1;
    techniques.push({
      id,
      order: index + 1,
      slot,
      stage,
      sheetGrade,
      targetSeconds: target ?? TARGET_SECONDS[stage],
      nameKey: `mathTips.technique.${id}.name`,
      tipKey: `mathTips.technique.${id}.tip`,
      exampleKey: `mathTips.technique.${id}.example`,
    });
    slots.push({ slot, id, kind: "technique", stage, techniqueId: id });
    if (slots.length % REVIEW_EVERY === REVIEW_EVERY - 1 || index === ENTRIES.length - 1) addReview(stage);
  });
  return { techniques, slots };
}

const built = buildCatalogue();

/** All techniques in lesson order. */
export const TECHNIQUES: readonly Technique[] = built.techniques;
/** All lesson slots in order (a review at every 5th slot and a final one). */
export const LESSON_SLOTS: readonly LessonSlot[] = built.slots;

export function getTechnique(id: string): Technique | undefined {
  return TECHNIQUES.find((t) => t.id === id);
}

export function getSlot(slot: number): LessonSlot | undefined {
  return LESSON_SLOTS[slot - 1];
}

/** Techniques taught before a slot (what a review at that slot draws from). */
export function techniquesBefore(slot: number): Technique[] {
  return TECHNIQUES.filter((t) => t.slot < slot);
}

/** Number of lesson slots (techniques + reviews). */
export const SLOT_COUNT = LESSON_SLOTS.length;
/** Number of techniques. */
export const TECHNIQUE_COUNT = TECHNIQUES.length;
/** Stages in order (for the list page). */
export const STAGE_LIST: readonly Stage[] = [1, 2, 3, 4, 5, 6];

export function isReviewSlot(slot: number): boolean {
  return getSlot(slot)?.kind === "review";
}

export function stageOfSlot(slot: number): Stage {
  return getSlot(slot)?.stage ?? 1;
}

/** Slot definition for a stable lesson id (technique id or `review-<n>`). */
export function getSlotById(id: string): LessonSlot | undefined {
  return LESSON_SLOTS.find((s) => s.id === id);
}

/** Stable lesson id of a slot (1-based). */
export function lessonIdOfSlot(slot: number): string | undefined {
  return getSlot(slot)?.id;
}
