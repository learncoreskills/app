import { useMemo, useState } from "react";
import {
  encodeIdSet,
  encodeNumberChartCell,
  encodeSlotOrder,
  type NumberChartScene as NumberChartData,
} from "@learncoreskills/plugin-engine";
import { useTranslation } from "../../i18n/useTranslation.js";
import { DoneButton, Slot, useAnnounce, useDragTap } from "../scene-kit/index.js";
import type { SceneRendererProps } from "../sceneTypes.js";
import { seededRandom, shuffled } from "../seededLayout.js";

const MINUS = "−";

interface TileProps {
  n: number;
  selected: boolean;
  disabled: boolean;
  reducedMotion: boolean;
  onActivate: () => void;
  onDrop: (dropId: string) => void;
}

function Tile({ n, selected, disabled, reducedMotion, onActivate, onDrop }: TileProps) {
  const { t } = useTranslation();
  const props = useDragTap({ onActivate, onDrop, disabled });
  return (
    <span
      {...props}
      className={`sk-target nc-tile${selected ? " nc-tile--selected" : ""}${reducedMotion ? "" : " nc-tile--pop"}`}
      data-tile={n}
      aria-label={t("scene.number-chart.tileAria", { n })}
      aria-pressed={selected}
    >
      {n}
    </span>
  );
}

/**
 * "Hundred chart" (072): a grid of numbers `from`..`to`. patch - drag or tap loose number tiles into the empty
 * squares; slide - move a token with the +/- buttons (or tap its target square); paint - tap squares to colour
 * them. One Done button submits: patch the placed numbers in `blanks` order (`_` = empty), slide the number the
 * token stands on, paint the painted numbers. Highlights are static outlines, never motion-only cues.
 */
export function NumberChartScene({ scene, outcome, reducedMotion, onAnswer }: SceneRendererProps<NumberChartData>) {
  const { t } = useTranslation();
  const { announce, region } = useAnnounce();
  const columns = scene.columns ?? 10;
  const blanks = useMemo(() => scene.blanks ?? [], [scene.blanks]);
  const steps = scene.steps ?? [10];
  const numbers = useMemo(() => Array.from({ length: Math.max(0, scene.to - scene.from + 1) }, (_, i) => scene.from + i), [scene.from, scene.to]);

  const [placed, setPlaced] = useState<Record<number, number | null>>(() => Object.fromEntries(blanks.map((b) => [b, null])));
  const [selected, setSelected] = useState<number | null>(null);
  const [painted, setPainted] = useState<number[]>([]);
  const [token, setToken] = useState(scene.start ?? scene.from);
  const [touched, setTouched] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const locked = submitted || outcome !== "pending" || onAnswer === undefined;

  const order = useMemo(() => shuffled(scene.tiles ?? [], seededRandom(scene.layoutSeed)), [scene.tiles, scene.layoutSeed]);
  const used = new Set(Object.values(placed).filter((v): v is number => v !== null));
  const tray = order.filter((n) => !used.has(n));
  const emptyBlanks = blanks.filter((b) => placed[b] === null);
  const rowCol = (n: number) => ({ row: Math.floor((n - scene.from) / columns) + 1, col: ((n - scene.from) % columns) + 1 });

  function put(tile: number, blank: number) {
    if (locked || !blanks.includes(blank)) return;
    setPlaced({ ...placed, [blank]: tile });
    setSelected(null);
    announce(t("scene.number-chart.placed", { n: tile }));
  }

  function activateTile(n: number) {
    if (locked) return;
    if (emptyBlanks.length === 1) {
      put(n, emptyBlanks[0]!);
      return;
    }
    setSelected(selected === n ? null : n);
  }

  function activateBlank(blank: number) {
    if (locked) return;
    if (placed[blank] !== null && placed[blank] !== undefined) {
      setPlaced({ ...placed, [blank]: null });
    } else if (selected !== null) {
      put(selected, blank);
    }
  }

  function moveTo(n: number) {
    if (locked || n < scene.from || n > scene.to) return;
    setToken(n);
    setTouched(true);
    announce(t("scene.number-chart.moved", { n }));
  }

  function togglePaint(n: number) {
    if (locked) return;
    setPainted(painted.includes(n) ? painted.filter((p) => p !== n) : [...painted, n]);
    setTouched(true);
  }

  const ready =
    scene.mode === "patch" ? blanks.length > 0 && emptyBlanks.length === 0 : scene.mode === "slide" ? touched : painted.length > 0;

  function submit() {
    if (locked || !ready || onAnswer === undefined) return;
    const answer =
      scene.mode === "patch"
        ? encodeSlotOrder(blanks.map((b) => (placed[b] ?? null) === null ? null : String(placed[b])))
        : scene.mode === "slide"
          ? encodeNumberChartCell(token)
          : encodeIdSet(painted.map(String));
    setSubmitted(true);
    onAnswer(answer);
  }

  const reach = new Set(
    scene.mode === "slide" ? steps.flatMap((s) => [token - s, token + s]).filter((n) => n >= scene.from && n <= scene.to) : [],
  );

  return (
    <div
      className={`scene-number-chart nc-${scene.mode}${reducedMotion ? " nc-still" : ""}${outcome === "correct" ? " nc-correct" : ""}`}
      data-mode={scene.mode}
    >
      <div className="nc-grid" style={{ gridTemplateColumns: `repeat(${columns.toString()}, minmax(2.75rem, 1fr))` }}>
        {numbers.map((n) => {
          if (scene.mode === "patch") {
            if (!blanks.includes(n)) {
              return (
                <span key={n} className="nc-cell nc-cell--plain" data-n={n}>
                  {n}
                </span>
              );
            }
            const there = placed[n] ?? null;
            const { row, col } = rowCol(n);
            return (
              <Slot
                key={n}
                id={String(n)}
                label={there === null ? t("scene.number-chart.blankEmpty", { row, col }) : t("scene.number-chart.blankFilled", { row, col, n: there })}
                onActivate={() => activateBlank(n)}
                disabled={locked}
              >
                {there !== null && <span className="nc-placed">{there}</span>}
              </Slot>
            );
          }
          const isToken = scene.mode === "slide" && token === n;
          const isPainted = scene.mode === "paint" && painted.includes(n);
          return (
            <button
              key={n}
              type="button"
              className={`sk-target nc-cell${isToken ? " nc-cell--token" : ""}${reach.has(n) ? " nc-cell--reach" : ""}${isPainted ? " nc-cell--painted" : ""}`}
              data-n={n}
              disabled={locked}
              {...(scene.mode === "paint" && { "aria-pressed": isPainted })}
              {...(isToken && { "aria-label": t("scene.number-chart.tokenAria", { n }) })}
              onClick={() => (scene.mode === "slide" ? moveTo(n) : togglePaint(n))}
            >
              {n}
            </button>
          );
        })}
      </div>

      {scene.mode === "slide" && (
        <div className="nc-jumps">
          {[...steps].sort((a, b) => b - a).flatMap((s) => [
            <button
              key={`-${s.toString()}`}
              type="button"
              className="sk-target nc-jump"
              data-jump={-s}
              aria-label={t("scene.number-chart.subtract", { n: s })}
              disabled={locked || token - s < scene.from}
              onClick={() => moveTo(token - s)}
            >
              {MINUS}
              {s}
            </button>,
            <button
              key={`+${s.toString()}`}
              type="button"
              className="sk-target nc-jump"
              data-jump={s}
              aria-label={t("scene.number-chart.add", { n: s })}
              disabled={locked || token + s > scene.to}
              onClick={() => moveTo(token + s)}
            >
              +{s}
            </button>,
          ])}
        </div>
      )}

      {scene.mode === "patch" && (
        <div className="sk-tray nc-tray" role="group" aria-label={t("scene.aria.tray")} data-drop-id="tray">
          {tray.map((n) => (
            <Tile
              key={n}
              n={n}
              selected={selected === n}
              disabled={locked}
              reducedMotion={reducedMotion}
              onActivate={() => activateTile(n)}
              onDrop={(dropId) => put(n, Number(dropId))}
            />
          ))}
        </div>
      )}

      <div className="nc-actions">
        <DoneButton onClick={submit} disabled={locked || !ready}>
          {t("scene.button.done")}
        </DoneButton>
      </div>
      {outcome === "wrong" && submitted && (
        <p className="nc-flaw" role="status">
          {t("scene.number-chart.wrong")}
        </p>
      )}
      {region}
    </div>
  );
}
