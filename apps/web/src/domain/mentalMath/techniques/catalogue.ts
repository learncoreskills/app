/** Ordered catalogue of the 48 mental-math techniques and the 60 lesson slots (spec 089). */

export type SheetGrade = 0 | 1 | 2 | 3 | 4 | 5 | 6;
export type Stage = 1 | 2 | 3 | 4 | 5;

export interface Technique {
  id: string;
  /** 1-based difficulty rank among the 48 techniques. */
  order: number;
  /** Lesson slot (1-60) this technique occupies. */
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
  kind: "technique" | "review";
  stage: Stage;
  /** Technique taught in this slot (technique lessons only). */
  techniqueId?: string;
  /** 1-based review number (reviews only): R1..R12. */
  reviewNumber?: number;
}

export const TECHNIQUE_IDS = [
  // Stage 1 - within 20
  "count-on", "doubles", "near-doubles", "make-10", "add-9", "add-8", "bridge-10",
  "subtract-by-adding-up", "subtract-9-8", "subtract-through-10",
  // Stage 2 - within 100
  "add-sub-10", "whole-tens", "tens-then-ones", "make-next-ten", "add-9-11-19-21",
  "round-adjust-add", "round-adjust-subtract", "count-up-subtract", "equal-change", "doubles-two-digit",
  // Stage 3 - multiplication
  "times-10-100", "times-2-4", "times-5", "times-9", "times-3-6", "times-7-8", "times-11",
  "times-12-15", "multiples-of-ten", "break-apart", "halve-double", "times-25",
  // Stage 4 - division
  "div-10-100", "div-2-4", "missing-factor", "divisibility-rules", "div-5", "break-apart-division",
  // Stage 5 - signed numbers, percent, decimals
  "add-negative", "subtract-negative", "signs-mul-div", "percent-10-50-1", "percent-25-75",
  "decimal-tenths", "decimal-shift", "square-ending-5", "times-99-big", "near-100-products",
] as const;

export const SLOT_COUNT = 60;
export const REVIEW_EVERY = 5;

export function stageOfSlot(slot: number): Stage {
  if (slot <= 12) return 1;
  if (slot <= 25) return 2;
  if (slot <= 40) return 3;
  if (slot <= 47) return 4;
  return 5;
}

function sheetGradeOfSlot(slot: number): SheetGrade {
  const stage = stageOfSlot(slot);
  if (stage === 1) return 0;
  if (stage === 2) return 1;
  if (stage === 3) return slot <= 35 ? 2 : 3;
  if (stage === 4) return slot <= 44 ? 3 : 4;
  return slot <= 54 ? 5 : 6;
}

const TARGET_SECONDS: Record<Stage, number> = { 1: 6, 2: 10, 3: 8, 4: 9, 5: 12 };

export function isReviewSlot(slot: number): boolean {
  return slot % REVIEW_EVERY === 0;
}

function buildCatalogue(): { techniques: Technique[]; slots: LessonSlot[] } {
  const techniques: Technique[] = [];
  const slots: LessonSlot[] = [];
  let next = 0;
  for (let slot = 1; slot <= SLOT_COUNT; slot++) {
    const stage = stageOfSlot(slot);
    if (isReviewSlot(slot)) {
      slots.push({ slot, kind: "review", stage, reviewNumber: slot / REVIEW_EVERY });
      continue;
    }
    const id = TECHNIQUE_IDS[next]!;
    next += 1;
    techniques.push({
      id,
      order: next,
      slot,
      stage,
      sheetGrade: sheetGradeOfSlot(slot),
      targetSeconds: TARGET_SECONDS[stage],
      nameKey: `mathTips.technique.${id}.name`,
      tipKey: `mathTips.technique.${id}.tip`,
      exampleKey: `mathTips.technique.${id}.example`,
    });
    slots.push({ slot, kind: "technique", stage, techniqueId: id });
  }
  return { techniques, slots };
}

const built = buildCatalogue();

/** The 48 techniques in lesson order. */
export const TECHNIQUES: readonly Technique[] = built.techniques;
/** The 60 lesson slots in order (reviews at every 5th). */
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
