import { useMemo, useState } from "react";
import {
  encodeSlotOrder,
  slotOrderMatches,
  type SlotOrderScene as SlotOrderSceneData,
} from "@learncoreskills/plugin-engine";
import type { PlainStringKey } from "../translation.js";
import { useTranslation } from "../translation.js";
import { Art } from "../art/index.js";
import { artLabelKey, parseArtKey } from "../art/keys.js";
import { DoneButton, Slot, useAnnounce, useDragTap } from "../scene-kit/index.js";
import type { SceneRendererProps } from "../sceneTypes.js";
import { seededRandom, shuffled } from "../seededLayout.js";

type Card = SlotOrderSceneData["cards"][number];

const alternatives = (solution: SlotOrderSceneData["solution"]): string[][] =>
  (typeof solution[0] === "string" ? [solution] : solution) as string[][];

/**
 * Which kind of mistake a wrong answer is, as the i18n key of its hint: an exact `misses` entry first,
 * then reversed (the whole row back to front), then two places swapped, then the variant's catch-all.
 */
export function slotOrderFlaw(scene: SlotOrderSceneData, answer: string): string {
  const miss = scene.misses?.[answer];
  if (miss !== undefined) return miss;
  const given = answer.split(",");
  const alts = alternatives(scene.solution);
  if (alts.some((alt) => alt.length === given.length && [...alt].reverse().every((id, i) => id === given[i]))) {
    return scene.hints?.reversed ?? "scene.slot-order.reversed";
  }
  const swapped = alts.some((alt) => {
    const differ = alt.flatMap((id, i) => (id === given[i] ? [] : [i]));
    return differ.length === 2 && alt[differ[0]!] === given[differ[1]!] && alt[differ[1]!] === given[differ[0]!];
  });
  if (swapped) return scene.hints?.swapped ?? "scene.slot-order.swapped";
  return scene.hints?.wrong ?? "scene.slot-order.wrong";
}

function Glyph({ glyph, scale }: { glyph: string; scale?: number }) {
  if (parseArtKey(glyph) !== null) return <Art art={glyph} size={scale === undefined ? 44 : 24 + 14 * scale} decorative />;
  return (
    <span aria-hidden="true" style={scale === undefined ? undefined : { fontSize: `${(1.2 + 0.5 * scale).toFixed(2)}rem` }}>
      {glyph}
    </span>
  );
}

interface CardViewProps {
  card: Card;
  name: string;
  selected: boolean;
}

function CardFace({ card, selected }: Pick<CardViewProps, "card" | "selected">) {
  const { t } = useTranslation();
  return (
    <span className={`so-card-face${selected ? " so-card-face--selected" : ""}`}>
      <Glyph glyph={card.glyph} {...(card.size !== undefined && { scale: card.size })} />
      {card.label !== undefined && <span className="so-card-label">{t(card.label as PlainStringKey)}</span>}
    </span>
  );
}

interface TrayCardProps extends CardViewProps {
  disabled: boolean;
  /** 079 F5: this card was just refused by an instant check and bounces back. */
  bouncing?: boolean;
  reducedMotion: boolean;
  onActivate: () => void;
  onDrop: (slotId: string) => void;
}

function TrayCard({ card, name, selected, disabled, bouncing = false, reducedMotion, onActivate, onDrop }: TrayCardProps) {
  const { t } = useTranslation();
  const props = useDragTap({ onActivate, onDrop, disabled });
  return (
    <span
      {...props}
      className={`sk-target so-card${selected ? " so-card--selected" : ""}${reducedMotion ? "" : " so-card--pop"}${bouncing ? " so-card--bounce" : ""}`}
      data-card-id={card.id}
      aria-label={t("scene.slot-order.cardAria", { name })}
      aria-pressed={selected}
    >
      <CardFace card={card} selected={selected} />
    </span>
  );
}

/**
 * "Put them in order" (051 F2): cards go into ordered slots - days of the week, routine steps,
 * numbers on a track, a repeating pattern, parts of the sky, things by size. Tap a card then a slot
 * (or drag it); tap a filled slot to take the card back; one Done button submits the card ids in slot
 * order (`mon,tue,_`). A wrong answer names the mistake (reversed, two swapped, or a specific one).
 */
export function SlotOrderScene({ scene, outcome, reducedMotion, onAnswer }: SceneRendererProps<SlotOrderSceneData>) {
  const { t } = useTranslation();
  const { announce, region } = useAnnounce();
  const cardById = useMemo(() => new Map(scene.cards.map((c) => [c.id, c])), [scene.cards]);
  const initial = useMemo<Record<string, string | null>>(
    () => Object.fromEntries(scene.slots.map((s) => [s.id, s.fixed ?? null])),
    [scene.slots],
  );
  const [placed, setPlaced] = useState<Record<string, string | null>>(initial);
  const [selected, setSelected] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<string | null>(null);
  /** 079 F5 instant check: the card that just bounced back, and the hint it earned. */
  const [bounce, setBounce] = useState<{ cardId: string; hint: string } | null>(null);
  const instant = scene.check === "instant";
  const locked = submitted !== null || outcome !== "pending" || onAnswer === undefined;

  const order = useMemo(() => shuffled(scene.cards, seededRandom(scene.layoutSeed)), [scene.cards, scene.layoutSeed]);
  const used = new Map<string, number>();
  for (const id of Object.values(placed)) if (id !== null) used.set(id, (used.get(id) ?? 0) + 1);
  // One tray entry per copy still on offer (a card with `copies` can be placed that many times).
  const tray = order.flatMap((card) =>
    Array.from({ length: Math.max(0, (card.copies ?? 1) - (used.get(card.id) ?? 0)) }, (_, k) => ({ card, k })),
  );
  const freeSlots = scene.slots.filter((s) => s.fixed === undefined);
  const filledFree = freeSlots.filter((s) => placed[s.id] !== null).length;
  // Ready when every free slot is full, or every card is placed (fewer cards than slots, e.g. one card, two skies).
  const ready = filledFree > 0 && (filledFree === freeSlots.length || tray.length === 0);

  const nameOf = (card: Card): string =>
    card.label !== undefined
      ? t(card.label as PlainStringKey)
      : (() => {
          const key = artLabelKey(card.glyph);
          return key !== null ? t(key as PlainStringKey) : card.glyph;
        })();
  const slotName = (index: number): string => {
    const label = scene.slots[index]!.label;
    return label === undefined ? "" : t(label as PlainStringKey);
  };

  function put(cardId: string, slotId: string) {
    if (locked) return;
    const slot = scene.slots.find((s) => s.id === slotId);
    if (slot === undefined || slot.fixed !== undefined) return;
    const index = scene.slots.indexOf(slot);
    if (instant && !alternatives(scene.solution).some((alt) => alt[index] === cardId)) {
      setSelected(null);
      setBounce({ cardId, hint: scene.hints?.wrong ?? "scene.slot-order.bounce" });
      announce(t((scene.hints?.wrong ?? "scene.slot-order.bounce") as PlainStringKey));
      return;
    }
    setBounce(null);
    const nextPlaced = { ...placed, [slotId]: cardId };
    setPlaced(nextPlaced);
    setSelected(null);
    // Instant check: every card placed so far is right, so the last one finishes the track by itself.
    if (instant && onAnswer !== undefined && freeSlots.every((s) => nextPlaced[s.id] !== null)) {
      const answer = encodeSlotOrder(scene.slots.map((s) => nextPlaced[s.id]));
      setSubmitted(answer);
      onAnswer(answer);
    }
    announce(
      t("scene.slot-order.placed", {
        card: nameOf(cardById.get(cardId)!),
        n: scene.slots.indexOf(slot) + 1,
      }),
    );
  }

  function activateCard(card: Card) {
    if (locked) return;
    const empty = freeSlots.filter((s) => placed[s.id] === null);
    // Only one place left: the card can only mean that one.
    if (empty.length === 1) {
      put(card.id, empty[0]!.id);
      return;
    }
    setSelected(selected === card.id ? null : card.id);
  }

  function activateSlot(slotId: string) {
    if (locked) return;
    const there = placed[slotId];
    if (there !== null && there !== undefined) {
      setPlaced({ ...placed, [slotId]: null });
      announce(t("scene.slot-order.cleared", { n: scene.slots.findIndex((s) => s.id === slotId) + 1 }));
    } else if (selected !== null) {
      put(selected, slotId);
    }
  }

  function submit() {
    if (locked || !ready || onAnswer === undefined) return;
    const answer = encodeSlotOrder(scene.slots.map((s) => placed[s.id]));
    setSubmitted(answer);
    onAnswer(answer);
  }

  const hint =
    outcome === "wrong" && submitted !== null && !slotOrderMatches(submitted, scene.solution)
      ? slotOrderFlaw(scene, submitted)
      : null;

  return (
    <div
      className={`scene-slot-order so-${scene.variant}${scene.skin === "house" ? " so-skin-house" : ""}${scene.background ? ` so-bg-${scene.background}` : ""}${outcome === "correct" ? " so-correct" : ""}`}
      data-variant={scene.variant}
    >
      <div
        className="so-slots"
        {...(scene.columns !== undefined && {
          style: { gridTemplateColumns: `repeat(${scene.columns.toString()}, minmax(2.75rem, 1fr))` },
        })}
      >
        {scene.slots.map((slot, i) => {
          const cardId = placed[slot.id];
          const card = cardId ? cardById.get(cardId) : undefined;
          const label = slotName(i);
          return (
            <div key={slot.id} className="so-slot-wrap">
              {slot.glyph !== undefined && (
                <span className="so-slot-glyph" aria-hidden="true">
                  <Glyph glyph={slot.glyph} />
                </span>
              )}
              {label !== "" && (
                <span className="so-slot-label" aria-hidden="true">
                  {label}
                </span>
              )}
              <Slot
                id={slot.id}
                label={
                  card
                    ? t("scene.slot-order.slotFilled", { n: i + 1, name: label, card: nameOf(card) })
                    : t("scene.slot-order.slotEmpty", { n: i + 1, name: label })
                }
                onActivate={() => activateSlot(slot.id)}
                disabled={locked}
                fixed={slot.fixed !== undefined}
              >
                {card && <CardFace card={card} selected={false} />}
              </Slot>
            </div>
          );
        })}
      </div>
      <div className="sk-tray so-tray" role="group" aria-label={t("scene.aria.tray")} data-drop-id="tray">
        {tray.map(({ card, k }) => (
          <TrayCard
            key={`${card.id}#${k.toString()}`}
            card={card}
            name={nameOf(card)}
            selected={selected === card.id && k === 0}
            bouncing={bounce?.cardId === card.id && k === 0}
            disabled={locked}
            reducedMotion={reducedMotion}
            onActivate={() => activateCard(card)}
            onDrop={(slotId) => put(card.id, slotId)}
          />
        ))}
      </div>
      {!instant && (
        <div className="so-actions">
          <DoneButton onClick={submit} disabled={locked || !ready}>
            {t("scene.button.done")}
          </DoneButton>
        </div>
      )}
      {bounce !== null && (
        <p className="so-flaw" role="status">
          {t(bounce.hint as PlainStringKey)}
        </p>
      )}
      {hint !== null && (
        <p className="so-flaw" role="status">
          {t(hint as PlainStringKey)}
        </p>
      )}
      {region}
    </div>
  );
}
