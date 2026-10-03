/**
 * Canonical answer encodings for the 051 answering scenes (data-model.md). Every scene submits ONE
 * string; these pure helpers are shared by the scenes (to produce it) and the plugins (to validate
 * it), so both sides always agree. Ids must not contain `,` `|` or `:`.
 */

/** Placeholder for an empty slot in a `slot-order` answer. */
export const EMPTY_SLOT = "_";

/** `pick-group` multi-select / `shape-board` tap / paint: ids sorted, `,`-joined. */
export function encodeIdSet(ids: readonly string[]): string {
  return [...new Set(ids)].sort().join(",");
}

export function decodeIdSet(answer: string): string[] {
  return answer === "" ? [] : answer.split(",");
}

/** `build-set`: per-zone counts in declared zone order, `|`-joined (e.g. `3|2`). Also used for
 *  `pair` (`pairs|left`), `sort` (bin counts) and `pay` (a single total, `7`). */
export function encodeBuildSet(counts: readonly number[]): string {
  return counts.join("|");
}

export function decodeBuildSet(answer: string): number[] {
  return answer.split("|").map(Number);
}

/** True when a decoded `build-set` answer satisfies `target` (exact string or a sum/eq predicate). */
export function buildSetMatches(
  answer: string,
  target: string | { op: "sum" | "eq"; value: number },
): boolean {
  if (typeof target === "string") return answer === target;
  const counts = decodeBuildSet(answer);
  if (counts.some((n) => !Number.isFinite(n))) return false;
  if (target.op === "sum") return counts.reduce((a, b) => a + b, 0) === target.value;
  return counts.length === 1 && counts[0] === target.value;
}

/** `slot-order`: card ids in slot order, `,`-joined; an empty slot is `_`. */
export function encodeSlotOrder(slots: readonly (string | null | undefined)[]): string {
  return slots.map((id) => id ?? EMPTY_SLOT).join(",");
}

export function decodeSlotOrder(answer: string): (string | null)[] {
  return answer.split(",").map((id) => (id === EMPTY_SLOT ? null : id));
}

/** True when the answer equals `solution` or, for ties, any one of its alternatives. */
export function slotOrderMatches(answer: string, solution: readonly string[] | readonly (readonly string[])[]): boolean {
  const alternatives = (typeof solution[0] === "string" ? [solution] : solution) as readonly (readonly string[])[];
  return alternatives.some((alt) => encodeSlotOrder(alt) === answer);
}

/** `shape-board` sort: `id:bin` pairs, sorted, `,`-joined. */
export function encodeShapeSort(placement: Readonly<Record<string, string>>): string {
  return Object.entries(placement)
    .map(([id, bin]) => `${id}:${bin}`)
    .sort()
    .join(",");
}

/** True when a `shape-board` answer equals `solution` (an id set, or an id -> bin map). */
export function shapeBoardMatches(answer: string, solution: readonly string[] | Readonly<Record<string, string>>): boolean {
  return answer === (Array.isArray(solution) ? encodeIdSet(solution) : encodeShapeSort(solution as Record<string, string>));
}

export type GridMove = "U" | "D" | "L" | "R" | "F" | "T";

/** `grid-moves` move variants: the letters concatenated in order (`URRD`); `F`/`T` = forward/turn. */
export function encodeGridMoves(moves: readonly GridMove[]): string {
  return moves.join("");
}

export function decodeGridMoves(answer: string): GridMove[] {
  return [...answer].filter((c): c is GridMove => "UDLRFT".includes(c));
}

/** `measure-compare` / MC: the option id (`a`, `b`, `same`) is the answer as is. */
export function encodeMeasureCompare(optionId: string): string {
  return optionId;
}

/** `counters` / `ten-frame` tap mode: the tapped / filled count as a number string. */
export function encodeTapCount(count: number): string {
  return String(count);
}
