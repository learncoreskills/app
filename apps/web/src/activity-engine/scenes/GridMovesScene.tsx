import { useMemo, useState } from "react";
import {
  encodeIdSet,
  encodeShapeSort,
  gridCellId,
  gridMovesMatches,
  parseGridCell,
  simulateGridMoves,
  type GridMovesScene as GridMovesData,
} from "@learncoreskills/plugin-engine";
import type { PlainStringKey } from "../../i18n/strings.js";
import { useTranslation } from "../../i18n/useTranslation.js";
import { Art } from "../art/index.js";
import { artLabelKey } from "../art/keys.js";
import { DoneButton, useAnnounce } from "../scene-kit/index.js";
import type { SceneRendererProps } from "../sceneTypes.js";

type Dir = "U" | "D" | "L" | "R";

const ARROW: Record<Dir, string> = { U: "↑", D: "↓", L: "←", R: "→" };
const ALL_DIRS: Dir[] = ["U", "D", "L", "R"];
const WALKER_DEFAULT = "char:robot";
const GOAL_ART = "shape:star";

/** i18n key naming a pad button (`fwd` wording calls right "Forward" and left "Back"). */
function dirKey(scene: GridMovesData, dir: Dir): PlainStringKey {
  if (scene.words === "fwd" && (dir === "L" || dir === "R")) return `scene.grid-moves.fwd.${dir}` as PlainStringKey;
  return `scene.grid-moves.dir.${dir}` as PlainStringKey;
}

const goalsOf = (scene: GridMovesData): string[] =>
  scene.goal === undefined ? [] : typeof scene.goal === "string" ? [scene.goal] : scene.goal;

/**
 * Why a wrong answer was wrong, as the i18n key of its hint: an exact `misses` entry first, then what the
 * walk did (hit the edge, bumped into something, went past the goal, walked away from it, stopped short),
 * then the scene's catch-all.
 */
export function gridMovesFlaw(scene: GridMovesData, answer: string): string {
  const miss = scene.misses?.[answer];
  if (miss !== undefined) return miss;
  const fallback = scene.hints?.wrong ?? "scene.grid-moves.wrong";
  if (scene.mode !== "move" && scene.mode !== "route") return fallback;
  const walk = simulateGridMoves(scene, answer);
  if (walk.stopped === "wall") return "scene.grid-moves.bumpWall";
  if (walk.stopped === "obstacle") return "scene.grid-moves.bumpBlock";
  const goals = goalsOf(scene);
  if (goals.length !== 1) return fallback;
  const goal = parseGridCell(goals[0]!);
  const start = parseGridCell(walk.path[0]!);
  const end = parseGridCell(walk.end);
  if (goal === null || start === null || end === null) return fallback;
  if (walk.path.includes(goals[0]!)) return "scene.grid-moves.passed";
  const toward = (a: number, b: number, c: number) => Math.sign(b - a) !== 0 && Math.sign(c - a) === -Math.sign(b - a);
  if (toward(start.row, goal.row, end.row) || toward(start.col, goal.col, end.col)) return "scene.grid-moves.mirror";
  const near = Math.abs(end.row - goal.row) + Math.abs(end.col - goal.col);
  const far = Math.abs(start.row - goal.row) + Math.abs(start.col - goal.col);
  return near < far ? "scene.grid-moves.short" : fallback;
}

interface TokenDef {
  id: string;
  glyph: string;
}

/**
 * "Move on the grid" (051 F4). `move`: arrow buttons hop the robot one cell at a time. `route`: line up
 * arrow cards, then Go plays the route and the robot stops where it ends. `paint`: tap cells to colour the
 * ones in the model. `place`: put a toy on a cell (where is it?) or copy a model tile by tile. One button
 * submits the move list (`URR`), the painted cell ids, or the `cell:token` pairs. A wrong answer says why.
 */
export function GridMovesScene({ scene, outcome, reducedMotion, onAnswer }: SceneRendererProps<GridMovesData>) {
  const { t } = useTranslation();
  const { announce, region } = useAnnounce();
  const [moves, setMoves] = useState<Dir[]>([]);
  const [painted, setPainted] = useState<string[]>([]);
  const [placed, setPlaced] = useState<Record<string, string>>({});
  const [selected, setSelected] = useState<string | null>(scene.tokens?.[0]?.id ?? null);
  const [submitted, setSubmitted] = useState<string | null>(null);
  const locked = submitted !== null || outcome !== "pending" || onAnswer === undefined;

  const { cols, rows } = scene.size;
  const walking = scene.mode === "move" || scene.mode === "route";
  const tokens: TokenDef[] = scene.tokens ?? (walking ? [{ id: "bot", glyph: WALKER_DEFAULT }] : []);
  const walker = tokens[0]?.glyph ?? WALKER_DEFAULT;
  const startCell = scene.start?.cell ?? gridCellId(0, 0);
  const goals = goalsOf(scene);
  const obstacles = scene.obstacles ?? [];
  const pad = (scene.pad ?? ALL_DIRS) as Dir[];
  const maxMoves = scene.maxMoves ?? 8;
  const modelCells = useMemo(() => Object.keys(scene.model ?? {}), [scene.model]);
  const single = scene.mode === "place" && scene.model === undefined;

  // The walk the child has made so far (move mode) or shown after Go (route mode).
  const answer = moves.join("");
  const walk = simulateGridMoves(scene, answer);
  const tokenCell = scene.mode === "route" && submitted === null ? startCell : walk.end;

  const nameOf = (glyph: string): string => {
    const key = artLabelKey(glyph);
    return key !== null ? t(key as PlainStringKey) : glyph;
  };
  const walkerName = nameOf(walker);
  const cells = useMemo(
    () => Array.from({ length: rows * cols }, (_, i) => gridCellId(Math.floor(i / cols), i % cols)),
    [rows, cols],
  );

  function describe(cell: string): string {
    const pos = parseGridCell(cell)!;
    const parts: string[] = [];
    if (scene.mode === "paint") parts.push(t(painted.includes(cell) ? "scene.grid-moves.painted" : "scene.grid-moves.empty"));
    if (scene.mode === "place") {
      const tile = placed[cell];
      const def = tokens.find((tk) => tk.id === tile);
      parts.push(def !== undefined ? nameOf(def.glyph) : t("scene.grid-moves.empty"));
    }
    if (walking && cell === tokenCell) parts.push(walkerName);
    if (walking && scene.hideGoal !== true && goals.includes(cell)) parts.push(t("scene.grid-moves.goal"));
    if (obstacles.includes(cell)) parts.push(t("scene.grid-moves.blocked"));
    const mark = scene.marks?.[cell];
    if (mark !== undefined) parts.push(nameOf(mark));
    return t("scene.grid-moves.cellAria", { row: pos.row + 1, col: pos.col + 1, what: parts.join(", ") });
  }

  function addMove(dir: Dir) {
    if (locked || moves.length >= maxMoves) return;
    if (scene.mode === "move") {
      const next = simulateGridMoves(scene, answer + dir);
      if (next.stopped !== null) {
        announce(t(next.stopped === "wall" ? "scene.grid-moves.bumpWall" : "scene.grid-moves.bumpBlock"));
        return;
      }
      const pos = parseGridCell(next.end)!;
      announce(t("scene.grid-moves.walkerAt", { who: walkerName, row: pos.row + 1, col: pos.col + 1 }));
    } else {
      announce(t("scene.grid-moves.queue", { n: moves.length + 1 }));
    }
    setMoves([...moves, dir]);
  }

  function takeBack() {
    if (locked || moves.length === 0) return;
    setMoves(moves.slice(0, -1));
    announce(t("scene.announce.removed"));
  }

  function tapCell(cell: string) {
    if (locked) return;
    if (scene.mode === "paint") {
      setPainted(painted.includes(cell) ? painted.filter((c) => c !== cell) : [...painted, cell]);
      announce(t(painted.includes(cell) ? "scene.announce.removed" : "scene.announce.placed"));
    } else if (scene.mode === "place") {
      if (selected === null) return;
      if (single) {
        setPlaced({ [cell]: selected });
      } else if (placed[cell] === selected) {
        const rest = { ...placed };
        delete rest[cell];
        setPlaced(rest);
        announce(t("scene.announce.removed"));
        return;
      } else {
        setPlaced({ ...placed, [cell]: selected });
      }
      announce(t("scene.announce.placed"));
    }
  }

  function encoded(): string {
    if (scene.mode === "paint") return encodeIdSet(painted);
    if (scene.mode === "place") return encodeShapeSort(placed);
    return answer;
  }

  const ready =
    scene.mode === "paint"
      ? painted.length > 0
      : scene.mode === "place"
        ? single
          ? Object.keys(placed).length === 1
          : modelCells.every((c) => placed[c] !== undefined)
        : moves.length > 0;

  function submit() {
    if (locked || !ready || onAnswer === undefined) return;
    const value = encoded();
    setSubmitted(value);
    onAnswer(value);
  }

  const wrong = outcome === "wrong" && submitted !== null && !gridMovesMatches(submitted, scene);
  const hint = wrong ? gridMovesFlaw(scene, submitted) : null;
  // After a wrong paint / copy, the cells that differ from the model wobble (a static outline under reduced motion).
  const off = new Set<string>();
  if (wrong && scene.mode === "paint") for (const c of cells) if (painted.includes(c) !== goals.includes(c)) off.add(c);
  if (wrong && scene.mode === "place" && scene.model !== undefined) {
    for (const c of cells) if (placed[c] !== scene.model[c]) off.add(c);
  }
  const trail = scene.mode === "route" && submitted !== null ? walk.path : [];
  const walkerPos = parseGridCell(tokenCell) ?? { row: 0, col: 0 };

  const renderGrid = (opts: { mini?: boolean; paintCells?: readonly string[]; tiles?: Readonly<Record<string, string>>; interactive: boolean; label: string }) => (
    <div
      className={`gm-grid${opts.mini ? " gm-grid--mini" : ""}`}
      style={{ gridTemplateColumns: `repeat(${cols.toString()}, 1fr)` }}
      role="group"
      aria-label={opts.label}
      data-mode={scene.mode}
    >
      {cells.map((cell) => {
        const isGoal = walking && scene.hideGoal !== true && goals.includes(cell) && !opts.mini;
        const isBlock = obstacles.includes(cell);
        const mark = scene.marks?.[cell];
        const tile = opts.tiles?.[cell];
        const tileGlyph = tokens.find((tk) => tk.id === tile)?.glyph;
        const on = opts.paintCells?.includes(cell) ?? false;
        const cls = `gm-cell${isBlock ? " gm-cell--block" : ""}${on ? " gm-cell--on" : ""}${trail.includes(cell) ? " gm-cell--trail" : ""}${!opts.mini && off.has(cell) ? " gm-cell--off" : ""}${tile !== undefined ? " gm-cell--tile" : ""}`;
        const body = (
          <>
            {isGoal && <Art art={GOAL_ART} size={36} decorative />}
            {isBlock && <Art art={mark ?? "solid:cube"} size={40} decorative />}
            {!isBlock && mark !== undefined && <Art art={mark} size={40} decorative />}
            {tileGlyph !== undefined && <Art art={tileGlyph} size={opts.mini ? 28 : 40} decorative />}
          </>
        );
        if (opts.interactive && !isBlock) {
          return (
            <button key={cell} type="button" className={`sk-target ${cls}`} data-cell={cell} aria-label={describe(cell)} aria-pressed={scene.mode === "paint" ? on : undefined} disabled={locked} onClick={() => tapCell(cell)}>
              {body}
            </button>
          );
        }
        return (
          <div key={cell} className={cls} data-cell={cell} role="img" aria-label={describe(cell)}>
            {body}
          </div>
        );
      })}
    </div>
  );

  const modelTiles = scene.model;
  const modelPaint = scene.mode === "paint" ? goals : undefined;
  const showModel = (scene.mode === "paint" && goals.length > 0) || (scene.mode === "place" && modelTiles !== undefined);

  return (
    <div
      className={`scene-grid-moves gm-${scene.mode}${outcome === "correct" ? " gm-correct" : ""}${reducedMotion ? " gm-still" : ""}`}
      data-mode={scene.mode}
    >
      {showModel && (
        <div className="gm-model">
          <span className="gm-caption">{t("scene.grid-moves.model")}</span>
          {renderGrid({ mini: true, interactive: false, label: t("scene.grid-moves.model"), ...(modelPaint !== undefined && { paintCells: modelPaint }), ...(modelTiles !== undefined && { tiles: modelTiles }) })}
        </div>
      )}
      <div className="gm-board">
        {renderGrid({ interactive: scene.mode === "paint" || scene.mode === "place", label: t("scene.grid-moves.yours"), paintCells: painted, tiles: placed })}
        {walking && (
          <span
            className={`gm-walker${scene.start?.facing === "L" ? " gm-walker--flip" : ""}`}
            style={{ left: `${((walkerPos.col + 0.5) / cols) * 100}%`, top: `${((walkerPos.row + 0.5) / rows) * 100}%` }}
            data-at={tokenCell}
            data-facing={scene.start?.facing ?? "R"}
            role="img"
            aria-label={t("scene.grid-moves.walkerAt", { who: walkerName, row: walkerPos.row + 1, col: walkerPos.col + 1 })}
          >
            <Art art={walker} size={44} decorative />
          </span>
        )}
      </div>

      {scene.mode === "place" && tokens.length > 1 && (
        <div className="gm-palette" role="group" aria-label={t("scene.grid-moves.palette")}>
          {tokens.map((tk) => (
            <button
              key={tk.id}
              type="button"
              className={`sk-target gm-token${selected === tk.id ? " gm-token--selected" : ""}`}
              aria-label={nameOf(tk.glyph)}
              aria-pressed={selected === tk.id}
              disabled={locked}
              onClick={() => setSelected(tk.id)}
            >
              <Art art={tk.glyph} size={40} decorative />
            </button>
          ))}
        </div>
      )}

      {walking && (
        <div className="gm-pad" role="group" aria-label={t("scene.grid-moves.pad")}>
          {pad.map((dir) => (
            <button key={dir} type="button" className="sk-target gm-arrow" data-dir={dir} disabled={locked} onClick={() => addMove(dir)}>
              <span aria-hidden="true" className="gm-arrow-glyph">{ARROW[dir]}</span>
              <span className="gm-arrow-word">{t(dirKey(scene, dir))}</span>
            </button>
          ))}
        </div>
      )}

      {walking && moves.length > 0 && (
        <ol className="gm-queue" aria-label={t("scene.grid-moves.queueLabel")}>
          {moves.map((dir, i) => (
            <li key={`${dir}${i.toString()}`} className="gm-chip" data-dir={dir}>
              <span aria-hidden="true">{ARROW[dir]}</span>
              <span className="gm-sr">{t(dirKey(scene, dir))}</span>
            </li>
          ))}
        </ol>
      )}

      <div className="gm-actions">
        {walking && (
          <button type="button" className="sk-target gm-undo" disabled={locked || moves.length === 0} onClick={takeBack}>
            {t("scene.button.undo")}
          </button>
        )}
        <DoneButton onClick={submit} disabled={locked || !ready}>
          {t(scene.mode === "route" ? "scene.grid-moves.go" : "scene.button.done")}
        </DoneButton>
      </div>
      {hint !== null && (
        <p className="gm-flaw" role="status">
          {t(hint as PlainStringKey)}
        </p>
      )}
      {region}
    </div>
  );
}
