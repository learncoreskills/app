import { useMemo, useState, type CSSProperties } from "react";

import type { PickGroupScene as PickGroupSceneData } from "@learncoreskills/plugin-engine";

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
  scattered: FieldPoint;
  lined: FieldPoint;
  /** Has no partner in the other row once lined up — the visible "why" of more/fewer. */
  extra: boolean;
  lineIndex: number;
}

function layout(scene: PickGroupSceneData): FieldItem[] {
  const random = seededRandom(scene.layoutSeed);
  const maxCount = Math.max(0, ...scene.groups.map((g) => g.count));
  const minCount = Math.min(...scene.groups.map((g) => g.count));
  const items = scene.groups.flatMap((group, row) =>
    Array.from({ length: group.count }, (_, i) => ({
      key: `${group.optionId}-${i.toString()}`,
      optionId: group.optionId,
      emoji: group.emoji,
      lined: linedPoint(row, scene.groups.length, i, maxCount),
      extra: i >= minCount,
      lineIndex: i,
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
  const [picked, setPicked] = useState<string | null>(null);
  const items = useMemo(() => layout(scene), [scene]);
  // Lined up, a long row must shrink to fit: about six full-size objects fit across a phone-width field.
  const longestRow = Math.max(1, ...scene.groups.map((g) => g.count));
  const linedScale = Math.min(1, LINED_FULL_SIZE_FIT / longestRow);
  const lined = outcome !== "pending";
  const locked = lined || picked !== null || onAnswer === undefined;

  function pick(optionId: string) {
    if (locked || onAnswer === undefined) return;
    setPicked(optionId);
    onAnswer(optionId);
  }

  return (
    <div className="scene-pick">
      <div
        className={`pick-field${lined ? " pick-field--lined" : ""}`}
        style={{ "--lined-scale": linedScale.toFixed(3) } as CSSProperties}
      >
        {items.map((item, i) => {
          const at = lined ? item.lined : item.scattered;
          const delay = lined ? item.lineIndex * LINE_UP_STAGGER_MS : i * POP_STAGGER_MS;
          const className = [
            "pick-item",
            picked === item.optionId ? "pick-item--picked" : "",
            lined && item.extra ? "pick-item--extra" : "",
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
              {item.emoji}
            </span>
          );
        })}
      </div>
      <div className="pick-choices">
        {scene.groups.map((group) => (
          <button
            key={group.optionId}
            type="button"
            className={`pick-choice${picked === group.optionId ? " pick-choice--picked" : ""}`}
            disabled={locked}
            onClick={() => pick(group.optionId)}
          >
            {group.emoji}
          </button>
        ))}
      </div>
    </div>
  );
}
