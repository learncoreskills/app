import type { LessonSlot } from "../domain/mentalMath/techniques/index.js";
import type { PlainStringKey } from "../i18n/strings.js";

type Translate = (key: PlainStringKey) => string;

/** Display name of a lesson: the technique name, or "Review n". */
export function lessonName(t: Translate, def: LessonSlot): string {
  return def.kind === "review"
    ? `${t("mathTips.review" as PlainStringKey)} ${def.reviewNumber}`
    : t(`mathTips.technique.${def.techniqueId}.name` as PlainStringKey);
}

/** Name of a technique by id. */
export function techniqueName(t: Translate, id: string): string {
  return t(`mathTips.technique.${id}.name` as PlainStringKey);
}
