import { useMemo, useState } from "react";

import {
  decodeBuildSet,
  encodeBuildSet,
  type BuildSetScene as BuildSetSceneData,
} from "@learncoreskills/plugin-engine";

import type { PlainStringKey } from "../translation.js";
import { useTranslation } from "../translation.js";
import { Art } from "../art/index.js";
import { parseArtKey } from "../art/keys.js";
import { DoneButton, useAnnounce, useDragTap } from "../scene-kit/index.js";
import type { SceneRendererProps } from "../sceneTypes.js";
import { seededRandom, shuffled } from "../seededLayout.js";

type Zone = BuildSetSceneData["zones"][number];

interface Piece {
  id: string;
  glyph: string;
  home: string;
}

const KIND_ICON: Record<Zone["kind"], string> = {
  pile: "",
  plate: "🍽️",
  tray: "",
  bin: "🪣",
  basket: "🧺",
  hand: "✋",
  person: "🧒",
};

/** The zone a tap moves a piece to (051 contract): back home if it is away; otherwise onward. */
export function nextZoneId(
  scene: BuildSetSceneData,
  piece: Piece,
  placement: Readonly<Record<string, string>>,
): string {
  const ids = scene.zones.map((z) => z.id);
  const current = placement[piece.id]!;
  const countIn = (zoneId: string) => Object.values(placement).filter((z) => z === zoneId).length;
  const hasRoom = (zone: Zone) => zone.capacity === undefined || countIn(zone.id) < zone.capacity;

  if (scene.variant === "combine") {
    const last = scene.zones[scene.zones.length - 1]!;
    return current === piece.home && hasRoom(last) ? last.id : piece.home;
  }
  if (scene.variant === "deal") {
    if (current !== piece.home) return piece.home;
    const people = scene.zones.filter((z) => z.id !== piece.home && hasRoom(z));
    if (people.length === 0) return piece.home;
    const fewest = Math.min(...people.map((z) => countIn(z.id)));
    return people.find((z) => countIn(z.id) === fewest)!.id;
  }
  const start = ids.indexOf(current);
  for (let step = 1; step <= ids.length; step++) {
    const zone = scene.zones[(start + step) % ids.length]!;
    if (zone.id === piece.home || zone.id === current || hasRoom(zone)) return zone.id;
  }
  return piece.home;
}

/** Per-zone counts in declared zone order. */
export function zoneCounts(scene: BuildSetSceneData, placement: Readonly<Record<string, string>>): number[] {
  return scene.zones.map((z) => Object.values(placement).filter((p) => p === z.id).length);
}

/** Which kind of mistake a wrong answer is (an i18n key suffix of `scene.build-set.*`), or null. */
export function buildSetFlaw(
  scene: BuildSetSceneData,
  answer: string,
  homeCounts: readonly number[],
): "tooFew" | "tooMany" | "offByOne" | "onlyOne" | "mirror" | null {
  const target = scene.target;
  if (target === undefined) return null;
  const counts = decodeBuildSet(answer);
  let diff: number;
  if (typeof target === "string") {
    // A string target may list alternatives ("1|4/4|1"); the first is the canonical one.
    const want = decodeBuildSet(target.split("/")[0]!);
    // The last zone that differs is the one the child was building (the plate, the merged tray).
    let at = -1;
    want.forEach((n, i) => {
      if (n !== counts[i]) at = i;
    });
    if (at < 0) return null;
    diff = counts[at]! - want[at]!;
  } else if (target.op === "sum") {
    diff = counts.reduce((a, b) => a + b, 0) - target.value;
  } else {
    diff = counts[0]! - target.value;
  }
  if (diff === 0) return null;
  // Two groups swapped ("3 and 2" vs "2 and 3") is the same pair, not a new way.
  if (scene.variant === "split" && homeCounts.length === 2 && homeCounts[0] !== homeCounts[1] && counts[0] === homeCounts[1] && counts[1] === homeCounts[0]) {
    return "mirror";
  }
  if (scene.variant === "combine") {
    const merged = counts[counts.length - 1]!;
    if (merged > 0 && homeCounts.slice(0, -1).includes(merged)) return "onlyOne";
  }
  if (Math.abs(diff) === 1) return "offByOne";
  return diff < 0 ? "tooFew" : "tooMany";
}

/** Items split into rows of five (079 F1: 6+ are countable at a glance), or one flowing row. */
export function rowsOf<T>(items: readonly T[], rowsOfFive: boolean): T[][] {
  if (!rowsOfFive) return [[...items]];
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += 5) rows.push(items.slice(i, i + 5));
  return rows;
}

function Glyph({ glyph }: { glyph: string }) {
  return parseArtKey(glyph) !== null ? <Art art={glyph} size={36} decorative /> : <span aria-hidden="true">{glyph}</span>;
}

interface PieceButtonProps {
  piece: Piece;
  zoneName: string;
  disabled: boolean;
  reducedMotion: boolean;
  onActivate: () => void;
  onDrop: (zoneId: string) => void;
}

function PieceButton({ piece, zoneName, disabled, reducedMotion, onActivate, onDrop }: PieceButtonProps) {
  const { t } = useTranslation();
  const props = useDragTap({ onActivate, onDrop, disabled });
  return (
    <span
      {...props}
      className={`sk-target bs-item${reducedMotion ? "" : " bs-item--hop"}`}
      data-piece-id={piece.id}
      aria-label={t("scene.build-set.itemAria", { zone: zoneName })}
    >
      <Glyph glyph={piece.glyph} />
    </span>
  );
}

/**
 * "Move the things" (051 F1): a child moves objects between zones — a pile and a plate (give / take),
 * two trays and a merged one (combine), hands or friends (split / deal), bins (sort). Tap an object to
 * send it to the next valid zone, tap a placed one to bring it back (drag works too); one Done button
 * submits the per-zone counts (`3|2`). A wrong answer names what went wrong instead of just "no".
 */
export function BuildSetScene({
  scene,
  outcome,
  reducedMotion,
  onAnswer,
}: SceneRendererProps<BuildSetSceneData>) {
  const { t } = useTranslation();
  const { announce, region } = useAnnounce();
  const pieces = useMemo<Piece[]>(() => {
    const items = (scene.items ?? []).map((it) => ({ id: it.id, glyph: it.glyph || scene.emoji, home: it.zone }));
    return shuffled(items, seededRandom(scene.layoutSeed));
  }, [scene]);
  const initial = useMemo(() => Object.fromEntries(pieces.map((p) => [p.id, p.home])), [pieces]);
  const [placement, setPlacement] = useState<Record<string, string>>(initial);
  const [submitted, setSubmitted] = useState<string | null>(null);
  // 079 F1: every earlier placement, so Undo can take the last move back.
  const [history, setHistory] = useState<Record<string, string>[]>([]);
  const locked = submitted !== null || outcome !== "pending" || onAnswer === undefined;
  const moved = pieces.some((p) => placement[p.id] !== p.home);
  const homeCounts = useMemo(() => zoneCounts(scene, initial), [scene, initial]);

  const zoneName = (zone: Zone) => t((zone.label ?? `scene.build-set.zone.${zone.kind}`) as PlainStringKey);

  function moveTo(piece: Piece, zoneId: string) {
    if (locked || placement[piece.id] === zoneId) return;
    const next = { ...placement, [piece.id]: zoneId };
    setHistory([...history, placement]);
    setPlacement(next);
    const zone = scene.zones.find((z) => z.id === zoneId);
    if (zone === undefined) return;
    announce(t("scene.build-set.zoneAria", { name: zoneName(zone), count: zoneCounts(scene, next)[scene.zones.indexOf(zone)]! }));
  }

  function undo() {
    const previous = history[history.length - 1];
    if (locked || previous === undefined) return;
    setHistory(history.slice(0, -1));
    setPlacement(previous);
    announce(t("scene.build-set.undone"));
  }

  function submit() {
    if (locked || !moved || onAnswer === undefined) return;
    const answer = encodeBuildSet(zoneCounts(scene, placement));
    setSubmitted(answer);
    onAnswer(answer);
  }

  const flaw = outcome === "wrong" && submitted !== null ? buildSetFlaw(scene, submitted, homeCounts) : null;
  const counts = zoneCounts(scene, placement);

  return (
    <div className="scene-build-set" data-variant={scene.variant}>
      <div className="bs-zones">
        {scene.zones.map((zone, zi) => (
          <div
            key={zone.id}
            className={`sk-tray bs-zone bs-zone--${zone.kind}`}
            role="group"
            aria-label={t("scene.build-set.zoneAria", { name: zoneName(zone), count: counts[zi]! })}
            data-drop-id={zone.id}
          >
            <div className="bs-zone-head" aria-hidden="true">
              {KIND_ICON[zone.kind] && <span className="bs-zone-icon">{KIND_ICON[zone.kind]}</span>}
              {scene.showCount === true && zi > 0 && (
                <span className="bs-zone-count">{t("scene.build-set.count", { n: counts[zi]! })}</span>
              )}
            </div>
            {scene.cover === zone.id && outcome === "pending" ? (
              <span className="tap-cloth bs-cloth" role="img" aria-label={t("scene.tap.cloth", { n: counts[zi]! })}>
                <span className="tap-cloth-badge">{counts[zi]!}</span>
              </span>
            ) : (
              <div className="bs-zone-items">
                {rowsOf(pieces.filter((p) => placement[p.id] === zone.id), scene.rowsOfFive === true).map((row, r) => (
                  <div key={r} className={scene.rowsOfFive === true ? "bs-row" : "bs-row bs-row--flow"} data-row={r}>
                    {row.map((p) => (
                      <PieceButton
                        key={p.id}
                        piece={p}
                        zoneName={zoneName(zone)}
                        disabled={locked}
                        reducedMotion={reducedMotion}
                        onActivate={() => moveTo(p, nextZoneId(scene, p, placement))}
                        onDrop={(zoneId) => moveTo(p, zoneId)}
                      />
                    ))}
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="bs-actions">
        {scene.undo === true && (
          <button type="button" className="sk-target bs-undo" disabled={locked || history.length === 0} onClick={undo}>
            {t("scene.build-set.undo")}
          </button>
        )}
        <DoneButton onClick={submit} disabled={locked || !moved}>
          {t("scene.button.done")}
        </DoneButton>
      </div>
      {flaw !== null && (
        <p className="bs-flaw" role="status">
          {t((flaw === "mirror" ? "scene.flaw.mirror" : `scene.build-set.${flaw}`) as PlainStringKey)}
        </p>
      )}
      {region}
    </div>
  );
}
