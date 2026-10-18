import { useMemo, useState, type KeyboardEvent } from "react";
import {
  encodeShapeSort,
  encodeShapeTap,
  encodeShapeTrace,
  type ShapeBoardScene as ShapeBoardSceneData,
} from "@learncoreskills/plugin-engine";
import type { PlainStringKey } from "../../i18n/strings.js";
import { useTranslation } from "../../i18n/useTranslation.js";
import { Art, shapeOutline } from "../art/index.js";
import { artLabelKey, parseArtKey } from "../art/keys.js";
import { DoneButton, Slot, useAnnounce, useDragTap } from "../scene-kit/index.js";
import type { SceneRendererProps } from "../sceneTypes.js";
import { seededRandom, shuffled } from "../seededLayout.js";

type Piece = ShapeBoardSceneData["pieces"][number];
type Bin = NonNullable<ShapeBoardSceneData["bins"]>[number];

/** Colours a piece can take (`tone` 0-4), so a shape's colour never says which shape it is. */
export const TONES = ["#fca5a5", "#93c5fd", "#fde68a", "#86efac", "#c4b5fd"] as const;
const toneOf = (tone: number | undefined): string | undefined => (tone === undefined ? undefined : TONES[((tone % 5) + 5) % 5]);

/** A piece's kind: its id without trailing digits (`sq1` and `sq2` are both `sq`), so identical pieces are interchangeable. */
export const kindOf = (id: string): string => id.replace(/\d+$/, "");

/** The i18n key of the hint a wrong answer earns: an exact `misses` entry, else the scene's catch-all. */
export function shapeBoardFlaw(scene: ShapeBoardSceneData, answer: string): string {
  return scene.misses?.[answer] ?? scene.hints?.wrong ?? "scene.shape-board.wrong";
}

const isPlacing = (scene: ShapeBoardSceneData): boolean => !scene.parts && scene.mode !== "tap" && scene.mode !== "hunt" && scene.mode !== "trace";

function usePieceName(): (piece: Piece) => string {
  const { t } = useTranslation();
  return (piece) => {
    if (piece.label !== undefined) return t(piece.label as PlainStringKey);
    const key = artLabelKey(piece.art);
    return key !== null ? t(key as PlainStringKey) : piece.art;
  };
}

function Face({ piece, size }: { piece: Piece; size?: number }) {
  const color = toneOf(piece.tone);
  return (
    <span className="sb-face" style={piece.rotation ? { transform: `rotate(${piece.rotation.toString()}deg)` } : undefined}>
      <Art art={piece.art} size={size ?? piece.size ?? 72} decorative {...(color !== undefined && { color })} />
    </span>
  );
}

/** Tap (or, with `single`, pick) whole pieces: find the circle, tap the rectangles, spot shapes in a room. */
function PickBoard({ scene, outcome, onAnswer, locked, finish }: BoardProps) {
  const { t } = useTranslation();
  const { announce, region } = useAnnounce();
  const nameOf = usePieceName();
  const [picked, setPicked] = useState<string[]>([]);
  const hunt = scene.mode === "hunt";
  const order = useMemo(
    () => (hunt ? scene.pieces : shuffled(scene.pieces, seededRandom(scene.layoutSeed))),
    [hunt, scene.pieces, scene.layoutSeed],
  );

  function tap(piece: Piece) {
    if (locked) return;
    if (scene.single === true) {
      finish(encodeShapeTap([piece.id]), onAnswer);
      return;
    }
    const next = picked.includes(piece.id) ? picked.filter((id) => id !== piece.id) : [...picked, piece.id];
    setPicked(next);
    announce(t("scene.shape-board.picked", { n: next.length }));
  }

  return (
    <>
      <div className={`sb-field${hunt ? " sb-field--hunt" : ""}`}>
        {order.map((piece) => {
          const on = picked.includes(piece.id);
          const style =
            hunt && piece.x !== undefined && piece.y !== undefined ? { left: `${piece.x.toString()}%`, top: `${piece.y.toString()}%` } : undefined;
          return (
            <button
              key={piece.id}
              type="button"
              className={`sk-target sb-piece${on ? " sb-piece--on" : ""}${outcome === "correct" && on ? " sb-piece--right" : ""}`}
              style={style}
              aria-label={nameOf(piece)}
              aria-pressed={on}
              disabled={locked}
              data-piece-id={piece.id}
              onClick={() => tap(piece)}
            >
              <Face piece={piece} />
              {on && (
                <span className="sb-tick" aria-hidden="true">
                  ✓
                </span>
              )}
              {hunt && piece.label !== undefined && (
                <span className="sb-caption" aria-hidden="true">
                  {t(piece.label as PlainStringKey)}
                </span>
              )}
            </button>
          );
        })}
      </div>
      {scene.single !== true && (
        <div className="sb-actions">
          <DoneButton onClick={() => finish(encodeShapeTap(picked), onAnswer)} disabled={locked || picked.length === 0}>
            {t("scene.button.done")}
          </DoneButton>
          {scene.allowNone === true && (
            <button type="button" className="sk-done sb-none" disabled={locked} onClick={() => finish(encodeShapeTap([]), onAnswer)}>
              {t("scene.shape-board.none")}
            </button>
          )}
        </div>
      )}
      {region}
    </>
  );
}

/** Tap the sides or corners (or the curve) of one big drawn shape; each tap counts aloud, a repeat says "already". */
function PartsBoard({ scene, onAnswer, locked, finish }: BoardProps) {
  const { t } = useTranslation();
  const { announce, region } = useAnnounce();
  const [tapped, setTapped] = useState<string[]>([]);
  const [flash, setFlash] = useState<string | null>(null);
  const shape = scene.pieces[0]!;
  const outline = shapeOutline(shape.art);
  const parsed = parseArtKey(shape.art);
  const parts = scene.parts ?? [];
  const total = parts.length;
  const kindName = (kind: "side" | "corner" | "curve") => t(`scene.shape-board.kind.${kind}` as PlainStringKey);
  const trace = scene.mode === "trace";

  function tap(id: string) {
    if (locked) return;
    if (tapped.includes(id)) {
      setFlash(id);
      announce(t("scene.shape-board.already"));
      return;
    }
    setFlash(null);
    const next = [...tapped, id];
    setTapped(next);
    announce(t("scene.shape-board.count", { n: next.length }));
  }

  const vertices = outline?.vertices ?? [];
  const sides = parts.filter((p) => p.kind === "side");
  const corners = parts.filter((p) => p.kind === "corner");
  const partProps = (id: string, kind: "side" | "corner" | "curve", n: number) => {
    const on = tapped.includes(id);
    return {
      role: "button" as const,
      tabIndex: locked ? -1 : 0,
      "aria-disabled": locked,
      "aria-pressed": on,
      "aria-label": on
        ? t("scene.shape-board.partOn", { kind: kindName(kind), n, total })
        : t("scene.shape-board.partOff", { kind: kindName(kind), n, total }),
      "data-part-id": id,
      className: `sb-part sb-part--${kind}${on ? " sb-part--on" : ""}${flash === id ? " sb-part--flash" : ""}`,
      onClick: () => tap(id),
      onKeyDown: (e: KeyboardEvent) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          tap(id);
        }
      },
    };
  };
  const badge = (id: string, x: number, y: number) => {
    const at = tapped.indexOf(id);
    if (at < 0) return null;
    return (
      <g className="sb-badge" aria-hidden="true">
        <circle cx={x} cy={y} r="7" />
        <text x={x} y={y + 3.2} textAnchor="middle">
          {at + 1}
        </text>
      </g>
    );
  };
  const mid = (i: number): [number, number] => {
    const a = vertices[i]!;
    const b = vertices[(i + 1) % vertices.length]!;
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  };

  return (
    <>
      <div className="sb-parts">
        <Face piece={shape} size={280} />
        <svg className="sb-overlay" viewBox="0 0 100 100" focusable="false">
          {sides.map((p, i) => {
            const a = vertices[i];
            const b = vertices[(i + 1) % vertices.length];
            if (!a || !b) return null;
            const [mx, my] = mid(i);
            return (
              <g key={p.id} {...partProps(p.id, "side", i + 1)}>
                <line className="sb-hit" x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />
                <line className="sb-mark" x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />
                {badge(p.id, mx, my)}
              </g>
            );
          })}
          {corners.map((p, i) => {
            const v = vertices[i];
            if (!v) return null;
            return (
              <g key={p.id} {...partProps(p.id, "corner", i + 1)}>
                <circle className="sb-hit" cx={v[0]} cy={v[1]} r="9" />
                <circle className="sb-mark sb-mark--dot" cx={v[0]} cy={v[1]} r="5" />
                {badge(p.id, v[0], v[1])}
              </g>
            );
          })}
          {parts
            .filter((p) => p.kind === "curve")
            .map((p) => {
              const rx = parsed?.family === "shape" && parsed.name === "oval" ? 44 : 40;
              const ry = parsed?.family === "shape" && parsed.name === "oval" ? 28 : parsed?.family === "shape" && parsed.near ? 32 : 40;
              return (
                <g key={p.id} {...partProps(p.id, "curve", 1)}>
                  <ellipse className="sb-hit" cx="50" cy="50" rx={rx} ry={ry} />
                  <ellipse className="sb-mark" cx="50" cy="50" rx={rx} ry={ry} />
                </g>
              );
            })}
        </svg>
      </div>
      {total > 0 && (
        <p className="sb-tally" aria-hidden="true">
          {tapped.length}
        </p>
      )}
      <div className="sb-actions">
        <DoneButton
          onClick={() => finish(trace ? encodeShapeTrace(tapped) : encodeShapeTap(tapped), onAnswer)}
          disabled={locked || tapped.length === 0}
        >
          {t("scene.button.done")}
        </DoneButton>
        {scene.allowNone === true && (
          <button type="button" className="sk-done sb-none" disabled={locked} onClick={() => finish(encodeShapeTap([]), onAnswer)}>
            {t("scene.shape-board.none")}
          </button>
        )}
      </div>
      {region}
    </>
  );
}

interface TrayPieceProps {
  piece: Piece;
  name: string;
  selected: boolean;
  disabled: boolean;
  onActivate: () => void;
  onDrop: (binId: string) => void;
}

function TrayPiece({ piece, name, selected, disabled, onActivate, onDrop }: TrayPieceProps) {
  const { t } = useTranslation();
  const props = useDragTap({ onActivate, onDrop, disabled });
  return (
    <span
      {...props}
      className={`sk-target sb-piece sb-tray-piece${selected ? " sb-piece--on" : ""}`}
      data-piece-id={piece.id}
      aria-label={t("scene.shape-board.pieceAria", { name })}
      aria-pressed={selected}
    >
      <Face piece={piece} size={piece.size ?? 64} />
    </span>
  );
}

/**
 * Put pieces where they belong: sort into bins (flat or solid), try a solid then sort it, match a twin on a
 * shelf, fit pieces into holes, or fill the cells of a bigger shape. Tap a piece then a bin (or drag); tap
 * a placed piece to take it back; one Done button submits the `piece:bin` pairs.
 */
function PlaceBoard({ scene, outcome, reducedMotion, onAnswer, locked, finish }: BoardProps) {
  const { t } = useTranslation();
  const { announce, region } = useAnnounce();
  const nameOf = usePieceName();
  const bins = scene.bins ?? [];
  const compose = scene.mode === "compose";
  const single = scene.mode === "match" || scene.mode === "inset" || compose;
  const [placement, setPlacement] = useState<Record<string, string>>({});
  const [selected, setSelected] = useState<string | null>(null);
  const [tried, setTried] = useState<string | null>(null);
  const pieceById = useMemo(() => new Map(scene.pieces.map((p) => [p.id, p])), [scene.pieces]);
  const order = useMemo(() => shuffled(scene.pieces, seededRandom(scene.layoutSeed)), [scene.pieces, scene.layoutSeed]);
  const tray = order.filter((p) => placement[p.id] === undefined);
  const occupant = (binId: string): string | undefined => Object.keys(placement).find((id) => placement[id] === binId);
  const binName = (bin: Bin, i: number): string => (bin.label !== undefined ? t(bin.label as PlainStringKey) : t("scene.shape-board.spot", { n: i + 1 }));
  const filled = bins.filter((b) => occupant(b.id) !== undefined).length;
  const ready = single ? filled === bins.length : tray.length === 0 && scene.pieces.length > 0;

  function put(pieceId: string, binId: string) {
    if (locked) return;
    const next = { ...placement };
    if (single) {
      const there = occupant(binId);
      if (there !== undefined) delete next[there];
    }
    next[pieceId] = binId;
    setPlacement(next);
    setSelected(null);
    const bin = bins.find((b) => b.id === binId)!;
    announce(t("scene.shape-board.placed", { piece: nameOf(pieceById.get(pieceId)!), bin: binName(bin, bins.indexOf(bin)) }));
  }

  function takeBack(pieceId: string) {
    if (locked) return;
    const next = { ...placement };
    delete next[pieceId];
    setPlacement(next);
    announce(t("scene.shape-board.removed", { piece: nameOf(pieceById.get(pieceId)!) }));
  }

  function activatePiece(piece: Piece) {
    if (locked) return;
    if (scene.mode === "try") setTried(piece.id);
    // Only one place left: the piece can only mean that one.
    const open = bins.filter((b) => !single || occupant(b.id) === undefined);
    if (single && open.length === 1 && scene.mode !== "match") {
      put(piece.id, open[0]!.id);
      return;
    }
    setSelected(selected === piece.id ? null : piece.id);
  }

  function activateBin(binId: string) {
    if (locked) return;
    if (selected !== null) {
      put(selected, binId);
      return;
    }
    const there = occupant(binId);
    if (single && there !== undefined) takeBack(there);
  }

  function submit() {
    if (locked || !ready) return;
    const pairs = compose
      ? Object.fromEntries(bins.map((b) => [b.id, kindOf(occupant(b.id) ?? "")]))
      : placement;
    finish(encodeShapeSort(pairs), onAnswer);
  }

  const triedPiece = tried !== null ? pieceById.get(tried) : undefined;
  const result = triedPiece && !Array.isArray(scene.solution) ? (scene.solution as Record<string, string>)[triedPiece.id] : undefined;
  const resultBin = bins.find((b) => b.id === result);
  const rolls = result === "rolls" || result === "both";
  const stacks = result === "stacks" || result === "both";

  return (
    <div className={`sb-place sb-place--${scene.mode}`}>
      {scene.mode === "try" && (
        <div className="sb-ramp" aria-live="polite">
          {triedPiece === undefined || resultBin === undefined ? (
            <p className="sb-ramp-hint">{t("scene.shape-board.tryIt")}</p>
          ) : (
            <>
              <div className="sb-ramp-track">
                <span className={`sb-ramp-solid${rolls && !reducedMotion ? " sb-ramp-solid--roll" : ""}`}>
                  <Face piece={triedPiece} size={56} />
                </span>
                {stacks && (
                  <span className="sb-ramp-stack" aria-hidden="true">
                    <Face piece={triedPiece} size={40} />
                    <Face piece={triedPiece} size={40} />
                  </span>
                )}
              </div>
              <p className="sb-ramp-result">
                {t("scene.shape-board.demo", { piece: nameOf(triedPiece), result: binName(resultBin, bins.indexOf(resultBin)) })}
              </p>
            </>
          )}
        </div>
      )}
      <div className={`sb-bins${compose ? " sb-bins--grid" : ""}`}>
        {bins.map((bin, i) => {
          const name = binName(bin, i);
          const here = single ? occupant(bin.id) : undefined;
          const hereWithin = !single ? Object.keys(placement).filter((id) => placement[id] === bin.id) : [];
          const placed = here !== undefined ? pieceById.get(here) : undefined;
          const style = compose ? { gridColumn: (bin.x ?? i) + 1, gridRow: (bin.y ?? 0) + 1 } : undefined;
          return (
            <div key={bin.id} className="sb-bin-wrap" style={style}>
              <Slot
                id={bin.id}
                label={
                  placed
                    ? t("scene.shape-board.binHolds", { name, piece: nameOf(placed) })
                    : t("scene.shape-board.binEmpty", { name })
                }
                onActivate={() => activateBin(bin.id)}
                disabled={locked}
              >
                {placed ? (
                  <Face piece={{ ...placed, rotation: 0 }} size={compose ? 56 : 64} />
                ) : bin.art !== undefined ? (
                  <span className="sb-hole">
                    <Art art={bin.art} size={compose ? 56 : 64} decorative {...(toneOf(bin.tone) !== undefined && { color: toneOf(bin.tone)! })} />
                  </span>
                ) : (
                  <span className="sb-bin-count" aria-hidden="true">
                    {hereWithin.length > 0 ? hereWithin.length : ""}
                  </span>
                )}
              </Slot>
              {bin.label !== undefined && (
                <span className="sb-bin-label" aria-hidden="true">
                  {name}
                </span>
              )}
              {hereWithin.length > 0 && (
                <div className="sb-chips">
                  {hereWithin.map((id) => {
                    const piece = pieceById.get(id)!;
                    return (
                      <button
                        key={id}
                        type="button"
                        className="sk-target sb-chip"
                        disabled={locked}
                        aria-label={t("scene.shape-board.chipAria", { piece: nameOf(piece), bin: name })}
                        onClick={() => takeBack(id)}
                      >
                        <Face piece={{ ...piece, rotation: 0 }} size={36} />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className="sk-tray sb-tray" role="group" aria-label={t("scene.aria.tray")} data-drop-id="tray">
        {tray.map((piece) => (
          <TrayPiece
            key={piece.id}
            piece={piece}
            name={nameOf(piece)}
            selected={selected === piece.id}
            disabled={locked}
            onActivate={() => activatePiece(piece)}
            onDrop={(binId) => put(piece.id, binId)}
          />
        ))}
      </div>
      <div className="sb-actions">
        <DoneButton onClick={submit} disabled={locked || !ready}>
          {t("scene.button.done")}
        </DoneButton>
      </div>
      {outcome === "correct" && <span className="sk-live">{t("scene.announce.correct")}</span>}
      {region}
    </div>
  );
}

interface BoardProps {
  scene: ShapeBoardSceneData;
  outcome: SceneRendererProps<ShapeBoardSceneData>["outcome"];
  reducedMotion: boolean;
  onAnswer: SceneRendererProps<ShapeBoardSceneData>["onAnswer"];
  locked: boolean;
  finish: (answer: string, onAnswer: SceneRendererProps<ShapeBoardSceneData>["onAnswer"]) => void;
}

/**
 * Shapes you touch (051 F3): tap or find shapes, count the sides and corners of a drawn shape, sort
 * shapes and solids, try a solid on a ramp, match twins and holes, build a bigger shape. Every
 * mode submits ONE string (see the `shape-board` encodings in plugin-engine); a wrong answer names
 * the mistake. Pictures come from the art module, never from emoji.
 */
export function ShapeBoardScene({ scene, outcome, reducedMotion, onAnswer }: SceneRendererProps<ShapeBoardSceneData>) {
  const { t } = useTranslation();
  const [submitted, setSubmitted] = useState<string | null>(null);
  const locked = submitted !== null || outcome !== "pending" || onAnswer === undefined;

  function finish(answer: string, send: BoardProps["onAnswer"]) {
    if (locked || send === undefined) return;
    setSubmitted(answer);
    send(answer);
  }

  const props: BoardProps = { scene, outcome, reducedMotion, onAnswer, locked, finish };
  const hint = outcome === "wrong" && submitted !== null ? shapeBoardFlaw(scene, submitted) : null;

  return (
    <div
      className={`scene-shape-board sb-${scene.mode}${scene.background ? ` sb-bg-${scene.background}` : ""}${outcome === "correct" ? " sb-correct" : ""}${reducedMotion ? " sb-still" : ""}`}
      data-mode={scene.mode}
    >
      {isPlacing(scene) ? <PlaceBoard {...props} /> : scene.parts !== undefined ? <PartsBoard {...props} /> : <PickBoard {...props} />}
      {hint !== null && (
        <p className="sb-flaw" role="status">
          {t(hint as PlainStringKey)}
        </p>
      )}
    </div>
  );
}
