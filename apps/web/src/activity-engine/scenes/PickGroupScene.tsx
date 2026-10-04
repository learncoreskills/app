import { useMemo, useState, type CSSProperties } from "react";

import type { PickGroupScene as PickGroupSceneData } from "@learncoreskills/plugin-engine";

import { useTranslation } from "../../i18n/useTranslation.js";
import { Art } from "../art/index.js";
import { DoneButton } from "../scene-kit/index.js";
import type { SceneRendererProps } from "../sceneTypes.js";
import {
  linedPoint,
  scatterPoints,
  seededRandom,
  shuffled,
  type FieldPoint,
} from "../seededLayout.js";

const POP_STAGGER_MS = 45;
const LINE_UP_STAGGER_MS = 35;
const LINED_FULL_SIZE_FIT = 6;

interface FieldItem {
  key: string;
  optionId: string;
  emoji: string;
  glyph?: string;
  scattered: FieldPoint;
  lined: FieldPoint;
  /** Has no partner in the other row once lined up — the visible "why" of more/fewer. */
  extra: boolean;
  lineIndex: number;
  /** A group of zero: one dashed placeholder (the empty container), tappable like any object. */
  empty?: boolean;
}

function layout(scene: PickGroupSceneData): FieldItem[] {
  const random = seededRandom(scene.layoutSeed);
  const maxCount = Math.max(0, ...scene.groups.map((g) => g.count));
  const minCount = Math.min(...scene.groups.map((g) => g.count));
  const items: Omit<FieldItem, "scattered">[] = scene.groups.flatMap((group, row) =>
    Array.from({ length: Math.max(1, group.count) }, (_, i) => ({
      key: `${group.optionId}-${i.toString()}`,
      optionId: group.optionId,
      emoji: group.emoji,
      ...(group.glyph !== undefined && { glyph: group.glyph }),
      lined: linedPoint(row, scene.groups.length, i, maxCount),
      extra: group.count > 0 && i >= minCount,
      lineIndex: i,
      ...(group.count === 0 && { empty: true }),
    })),
  );
  // Shuffle which object lands in which spot so the groups are properly mixed together.
  const points = scatterPoints(items.length, random);
  return shuffled(items, random).map((item, i) => ({ ...item, scattered: points[i]! }));
}

/**
 * Every group's objects mixed together in one play field (049-activity-engine). The child answers
 * by tapping any object — or the big group buttons underneath, which are also the keyboard/screen
 * reader path. After answering, the objects glide into one row per group, paired up one-to-one, so
 * the extra ones (no partner) show which group has more.
 */
export function PickGroupScene({
  scene,
  outcome,
  reducedMotion,
  onAnswer,
}: SceneRendererProps<PickGroupSceneData>) {
  const { t } = useTranslation();
  const [picked, setPicked] = useState<string | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const multi = scene.multi === true;
  const reveal = scene.reveal ?? "pairing";
  const items = useMemo(() => layout(scene), [scene]);
  // Lined up, a long row must shrink to fit: about six full-size objects fit across a phone-width field.
  const longestRow = Math.max(1, ...scene.groups.map((g) => g.count));
  const linedScale = Math.min(1, LINED_FULL_SIZE_FIT / longestRow);
  const lined = outcome !== "pending" && reveal !== "none";
  const locked = outcome !== "pending" || picked !== null || onAnswer === undefined;

  function pick(optionId: string) {
    if (locked || onAnswer === undefined) return;
    if (multi) {
      setSelected((cur) => (cur.includes(optionId) ? cur.filter((x) => x !== optionId) : [...cur, optionId]));
      return;
    }
    setPicked(optionId);
    onAnswer(optionId);
  }

  function submitSame() {
    if (locked || onAnswer === undefined) return;
    setPicked("same");
    onAnswer("same");
  }

  function submitMulti() {
    if (locked || onAnswer === undefined || selected.length === 0) return;
    setPicked(selected.join(","));
    onAnswer([...selected].sort().join(","));
  }

  const isOn = (id: string) => (multi ? selected.includes(id) : picked === id);
  const glyphOf = (g: { emoji: string; glyph?: string }, size: number) =>
    g.glyph !== undefined ? <Art art={g.glyph} size={size} decorative /> : g.emoji;

  return (
    <div className="scene-pick">
      {scene.prompts !== undefined && scene.prompts.length > 0 && (
        <div className="pick-prompts" aria-hidden="true">
          {scene.prompts.map((p, i) => (
            <span key={i} className="pick-prompt">
              {glyphOf({ emoji: p.emoji ?? "", ...(p.glyph !== undefined && { glyph: p.glyph }) }, 56)}
            </span>
          ))}
        </div>
      )}
      <div
        className={`pick-field${lined ? " pick-field--lined" : ""}`}
        style={{ "--lined-scale": linedScale.toFixed(3) } as CSSProperties}
      >
        {items.map((item, i) => {
          const at = lined ? item.lined : item.scattered;
          const delay = lined ? item.lineIndex * LINE_UP_STAGGER_MS : i * POP_STAGGER_MS;
          const className = [
            "pick-item",
            isOn(item.optionId) ? "pick-item--picked" : "",
            lined && reveal === "pairing" && item.extra ? "pick-item--extra" : "",
            item.empty ? "pick-item--empty" : "",
          ]
            .filter(Boolean)
            .join(" ");
          return (
            <span
              key={item.key}
              className={className}
              data-option-id={item.optionId}
              aria-hidden="true"
              onClick={() => pick(item.optionId)}
              style={{
                left: `${at.x.toFixed(2)}%`,
                top: `${at.y.toFixed(2)}%`,
                ...(reducedMotion
                  ? {}
                  : {
                      animationDelay: `${delay.toString()}ms`,
                      transitionDelay: `${delay.toString()}ms`,
                    }),
              }}
            >
              {glyphOf(item, 40)}
            </span>
          );
        })}
      </div>
      <div className="pick-choices">
        {scene.groups.map((group) => (
          <button
            key={group.optionId}
            type="button"
            className={`pick-choice${isOn(group.optionId) ? " pick-choice--picked" : ""}`}
            aria-label={t("scene.pick.groupAria", { n: group.count })}
            {...(multi && { "aria-pressed": isOn(group.optionId) })}
            disabled={locked}
            onClick={() => pick(group.optionId)}
          >
            {glyphOf(group, 44)}
          </button>
        ))}
        {scene.allowSame === true && (
          <button
            type="button"
            className={`pick-choice pick-choice--same${picked === "same" ? " pick-choice--picked" : ""}`}
            disabled={locked}
            onClick={submitSame}
          >
            {t("scene.button.same")}
          </button>
        )}
        {multi && (
          <DoneButton onClick={submitMulti} disabled={locked || selected.length === 0}>
            {t("scene.button.done")}
          </DoneButton>
        )}
      </div>
    </div>
  );
}
