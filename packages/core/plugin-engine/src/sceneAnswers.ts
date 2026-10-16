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
  return answer === (Array.isArray(solution) ? encodeShapeTap(solution) : encodeShapeSort(solution as Record<string, string>));
}

/** `shape-board` answer for "nothing is right" (no corners on a circle): the None button. */
export const SHAPE_NONE = "none";

/** `shape-board` tap / hunt: the tapped ids sorted, or `none` when there are none. */
export function encodeShapeTap(ids: readonly string[]): string {
  return ids.length === 0 ? SHAPE_NONE : encodeIdSet(ids);
}

/** `shape-board` trace: the ids in the order they were tapped (the stroke order). */
export function encodeShapeTrace(ids: readonly string[]): string {
  return ids.join(",");
}

/** True when a trace answer follows `solution` stroke by stroke, in order. */
export function shapeTraceMatches(answer: string, solution: readonly string[]): boolean {
  return answer === encodeShapeTrace(solution);
}

export type GridMove = "U" | "D" | "L" | "R" | "F" | "T";

/** `grid-moves` move variants: the letters concatenated in order (`URRD`); `F`/`T` = forward/turn. */
export function encodeGridMoves(moves: readonly GridMove[]): string {
  return moves.join("");
}

export function decodeGridMoves(answer: string): GridMove[] {
  return [...answer].filter((c): c is GridMove => "UDLRFT".includes(c));
}

/** Cell id of a grid position: the row is a letter (`a` = top), the column a number (`1` = left). */
export function gridCellId(row: number, col: number): string {
  return `${String.fromCharCode(97 + row)}${(col + 1).toString()}`;
}

export function parseGridCell(id: string): { row: number; col: number } | null {
  const m = /^([a-z])(\d+)$/.exec(id);
  return m === null ? null : { row: m[1]!.charCodeAt(0) - 97, col: Number(m[2]) - 1 };
}

const STEP: Record<string, readonly [number, number]> = { U: [-1, 0], D: [1, 0], L: [0, -1], R: [0, 1] };

export interface GridWalk {
  /** Cells visited, start first (one per move that was made). */
  path: string[];
  /** The cell the token stands on at the end. */
  end: string;
  /** Why the walk stopped early: off the grid, onto an obstacle, or a letter that is not a move. */
  stopped: "wall" | "obstacle" | "invalid" | null;
}

type GridGeometry = {
  size: { cols: number; rows: number };
  start?: { cell: string } | undefined;
  obstacles?: readonly string[] | undefined;
};

/** Walks a move list (`URRD`) from the scene's start; a blocked move ends the walk where it stood. */
export function simulateGridMoves(scene: GridGeometry, answer: string): GridWalk {
  const startId = scene.start?.cell ?? gridCellId(0, 0);
  let at = parseGridCell(startId) ?? { row: 0, col: 0 };
  const path = [startId];
  for (const letter of answer) {
    const step = STEP[letter];
    if (step === undefined) return { path, end: path[path.length - 1]!, stopped: "invalid" };
    const next = { row: at.row + step[0], col: at.col + step[1] };
    if (next.row < 0 || next.col < 0 || next.row >= scene.size.rows || next.col >= scene.size.cols) {
      return { path, end: path[path.length - 1]!, stopped: "wall" };
    }
    const id = gridCellId(next.row, next.col);
    if (scene.obstacles?.includes(id)) return { path, end: path[path.length - 1]!, stopped: "obstacle" };
    at = next;
    path.push(id);
  }
  return { path, end: path[path.length - 1]!, stopped: null };
}

/**
 * True when a `grid-moves` answer is right. move / route: ANY unblocked move list that ends on the goal
 * (found by simulation, so every valid route counts). paint: exactly the goal cells. place: with a `model`
 * every tile matches it; otherwise one `cell:token` whose cell is among the goal cells.
 */
export function gridMovesMatches(
  answer: string,
  scene: GridGeometry & {
    mode: "move" | "route" | "paint" | "place";
    goal?: string | readonly string[] | undefined;
    model?: Readonly<Record<string, string>> | undefined;
  },
): boolean {
  const goals = scene.goal === undefined ? [] : typeof scene.goal === "string" ? [scene.goal] : scene.goal;
  if (scene.mode === "paint") return answer === encodeIdSet(goals);
  if (scene.mode === "place") {
    if (scene.model !== undefined) return answer === encodeShapeSort(scene.model);
    const [cell] = answer.split(":");
    return !answer.includes(",") && cell !== undefined && goals.includes(cell);
  }
  if (answer === "") return false;
  const walk = simulateGridMoves(scene, answer);
  return walk.stopped === null && goals.includes(walk.end);
}

/** `measure-compare` / MC: the option id (`a`, `b`, `same`) is the answer as is. */
export function encodeMeasureCompare(optionId: string): string {
  return optionId;
}

/** `counters` / `ten-frame` tap mode: the tapped / filled count as a number string. */
export function encodeTapCount(count: number): string {
  return String(count);
}

/** `clock-face` set: the time as `H:MM` (`3:30`, `12:05`). */
export function encodeClockTime(hour: number, minute: number): string {
  return `${hour.toString()}:${minute.toString().padStart(2, "0")}`;
}

/** True when a `clock-face` answer is exactly the time `hour`:`minute`. */
export function clockTimeMatches(answer: string, hour: number, minute: number): boolean {
  return answer === encodeClockTime(hour, minute);
}

/** `number-chart` slide: the number of the cell the token ends on. */
export function encodeNumberChartCell(n: number): string {
  return String(n);
}

/** `number-chart` patch: the placed numbers in `blanks` order equal the blanks themselves (`_` = a blank left empty). */
export function numberChartPatchMatches(answer: string, blanks: readonly number[]): boolean {
  return answer === encodeSlotOrder(blanks.map(String));
}

/** `number-chart` paint: the painted numbers (an id set) equal `solution`. */
export function numberChartPaintMatches(answer: string, solution: readonly number[]): boolean {
  return answer === encodeIdSet(solution.map(String));
}
