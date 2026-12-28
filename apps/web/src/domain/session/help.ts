import type { QuestionPresentation } from "./exerciseRegistry.js";

/** Games where the child types the number, so any number can be named although it is not on the screen. */
const TYPED_GAMES = new Set(["keypad", "numbertag"]);

/** Whether a scene shows (or lets the child type) this text as an answer; positions and codes are not shown. */
function isOnScreen(scene: { type: string; game?: unknown }, label: string): boolean {
  if (scene.type !== "world-game" || TYPED_GAMES.has(String(scene.game))) return true;
  return JSON.stringify(scene).includes(`"label":${JSON.stringify(label)}`);
}

/**
 * What an answer can be called out loud. Scenes give some options internal names (`"eq"`, `"f41,f42"`,
 * `"_,_,lander"`): those are never shown to a child, so this returns undefined for them.
 */
export function sayableAnswer(presentation: QuestionPresentation, optionId: string | number): string | undefined {
  if (presentation.kind === "equation") return String(optionId);
  const option = presentation.options.find((o) => o.id === optionId);
  if (option === undefined) return undefined;
  const label = option.label.trim();
  // Several values at once, or a name glued together: a list of positions or an internal code, not an answer.
  if (label === "" || label.length > 40 || /[_|{}[\]]/.test(label) || /,(?!\d{3}(\D|$))/.test(label)) return undefined;
  const number = /^[+\-−]?\d[\d\s.,/:%°€$¢£]*$/.test(label);
  // Words count only when the bank wrote a label of its own instead of repeating the id.
  const words = label !== option.id && /\p{L}{2,}|\d/u.test(label);
  if (!number && !words) return undefined;
  const scene = presentation.scene as { type?: unknown; game?: unknown } | undefined;
  return typeof scene?.type !== "string" || isOnScreen({ type: scene.type, game: scene.game, ...scene } as { type: string }, label) ? label : undefined;
}

/** A tip written for this very question, when its scene has one. */
export function questionTip(presentation: QuestionPresentation): string | undefined {
  const ui = (presentation.scene as { ui?: Record<string, unknown> } | undefined)?.ui;
  const hint = ui?.["hint.1"];
  return typeof hint === "string" && hint.trim() !== "" ? hint : undefined;
}
