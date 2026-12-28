import { useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { Link } from "react-router-dom";

import { atlasWorld } from "../../domain/atlas/atlasContent.js";
import type { SkillsFrameworkTier } from "../../domain/curriculum/skillsFrameworkSkills.js";
import type { Captain } from "../../domain/sea/captain.js";
import { hornProgress, nextStep, pieceProgress } from "../../domain/sea/questLogic.js";
import { SEA_WORLDS, groupOfHelper, groupOfKey, islanderOf } from "../../domain/sea/seaWorlds.js";
import type { Quest } from "../../hooks/useQuest.js";
import { ISLANDER_NAMES } from "../../i18n/seaStrings.js";
import { useTranslation } from "../../i18n/useTranslation.js";
import type { Atlas } from "../../report/atlasModel.js";
import { BoatShape } from "./drawings/Captain.js";
import { CreatureShape } from "./drawings/Creature.js";
import { LandmarkShape } from "./drawings/Landmark.js";
import { INK, PAPER, STAR_PATH, ShellPieces } from "./drawings/shapes.js";
import { OwlSays } from "./SeaFrame.js";
import { islandPath, useSail, worldVars } from "./seaNav.js";

/** Every island has this one shape and size. */
export const LAND = "M-78 4C-84-26-40-40-6-34 34-48 84-26 78 6 72 34 28 36-4 34-44 40-74 30-78 4Z";
const PER_ROW = 4;

const wideQuery = "(min-width: 900px)";
const watchWide = (listener: () => void) => {
  if (typeof window.matchMedia !== "function") return () => {};
  const media = window.matchMedia(wideQuery);
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
};
const isWide = () => typeof window.matchMedia === "function" && window.matchMedia(wideQuery).matches;

interface Chart {
  width: number;
  height: number;
  at: (i: number) => readonly [number, number];
}

/** Narrow: a zigzag of two columns. Wide: one group of four per row, sailing back and forth. */
function chart(wide: boolean): Chart {
  const n = SEA_WORLDS.length;
  if (!wide) return { width: 400, height: 170 + (n - 1) * 98 + 110, at: (i) => [i % 2 === 1 ? 288 : 112, 170 + i * 98] };
  const rows = Math.ceil(n / PER_ROW);
  return {
    width: 1000,
    height: 170 + (rows - 1) * 190 + 120,
    at: (i) => {
      const row = Math.floor(i / PER_ROW);
      const col = row % 2 === 0 ? i % PER_ROW : PER_ROW - 1 - (i % PER_ROW);
      return [140 + col * 240, 170 + row * 190 + (col % 2 === 1 ? 26 : 0)];
    },
  };
}

function route({ at }: Chart): string {
  let d = "";
  SEA_WORLDS.forEach((_, i) => {
    const [x, y] = at(i);
    if (i === 0) {
      d = `M${x} ${y}`;
      return;
    }
    const [a, b] = at(i - 1);
    d += Math.abs(x - a) > 1 && Math.abs(y - b) < 60 ? `C${(a + x) / 2} ${b + 40} ${(a + x) / 2} ${y - 40} ${x} ${y}` : `C${a} ${b + 60} ${x} ${y - 60} ${x} ${y}`;
  });
  return d;
}

export const Waves = ({ width, height }: { width: number; height: number }) => (
  <g fill="none" stroke="#5cb9cc" strokeWidth={4} strokeLinecap="round">
    {Array.from({ length: Math.floor((height / 54) * (width / 400)) }, (_, i) => (
      <path key={i} d={`M${(i * 137) % (width - 40)} ${30 + ((i * 54) % height)}q8-8 16 0t16 0`} />
    ))}
  </g>
);

export interface SeaMapProps {
  atlas: Atlas;
  quest: Quest;
  captain: Captain;
  tier: SkillsFrameworkTier;
}

/** The Math Sea: every island in one scrolling picture, opened where the boat is, with the next game one tap away. */
export function SeaMap({ atlas, quest, captain, tier }: SeaMapProps) {
  const { t, lang } = useTranslation();
  const sail = useSail();
  const scroller = useRef<HTMLDivElement>(null);
  const wide = useSyncExternalStore(watchWide, isWide);
  const map = chart(wide);
  const next = nextStep(atlas, quest, tier);
  const boat = quest.boat !== null && SEA_WORLDS.some((w) => w.id === quest.boat) ? quest.boat : SEA_WORLDS[0]!.id;
  const boatIndex = SEA_WORLDS.findIndex((w) => w.id === boat);
  const [boatX, boatY] = map.at(boatIndex);
  const boatSide = !wide && boatIndex % 2 === 1 ? -104 : 104;

  useLayoutEffect(() => {
    const el = scroller.current;
    if (el === null || el.clientWidth === 0) return;
    const drawn = el.querySelector("svg")?.getBoundingClientRect().width ?? el.clientWidth;
    el.scrollTop = (boatY * drawn) / map.width - el.clientHeight / 2;
  }, [boatY, map.width]);

  const name = (world: string) => atlasWorld(world)!.name[lang];
  const note = (world: string): string => {
    const key = groupOfKey(world);
    if (key !== undefined) return t(quest.friends.includes(key.creature) ? "sea.map.creatureFriend" : "sea.map.creatureHides");
    return groupOfHelper(world) !== undefined && pieceProgress(atlas, world, tier).won ? t("sea.map.pieceGiven") : "";
  };

  let say = t("sea.map.allDone");
  if (next?.kind === "review") say = t("sea.map.horn", { island: name(next.group.keyWorld) });
  else if (next !== null) {
    const islander = islanderOf(next.world);
    say =
      islander !== undefined && !pieceProgress(atlas, next.world, tier).won
        ? t("sea.map.quest", { name: ISLANDER_NAMES[islander], island: name(next.world) })
        : t("sea.map.next", { game: next.stop.activityLabel, island: name(next.world) });
  }

  return (
    <div ref={scroller} className={`sea-map${wide ? " sea-map--wide" : ""}`}>
      <h1 className="sea-hidden">{t("sea.map.title")}</h1>
      <svg viewBox={`0 0 ${map.width} ${map.height}`} role="group" aria-label={t("sea.map.title")}>
        <Waves width={map.width} height={map.height} />
        <text x={map.width / 2} y={56} textAnchor="middle" fontSize={34} fill={PAPER} aria-hidden="true">
          {t("sea.map.title")}
        </text>
        <text x={map.width / 2} y={84} textAnchor="middle" fontSize={wide ? 24 : 21} fill={PAPER}>
          {t("sea.map.hint")}
        </text>
        <path d={route(map)} fill="none" stroke={PAPER} strokeWidth={5} strokeDasharray="1 14" strokeLinecap="round" />
        {SEA_WORLDS.map((w, i) => {
          const [x, y] = map.at(i);
          const progress = atlas.worlds.find((p) => p.id === w.id);
          const stars = progress?.stars ?? 0;
          const key = groupOfKey(w.id);
          const horn = key === undefined ? undefined : hornProgress(atlas, key, tier);
          return (
            <Link
              key={w.id}
              to={sail.to(islandPath(w.id))}
              state={sail.from("map")}
              className={`sea-isle sea-w${horn?.ready === true && !quest.friends.includes(key!.creature) ? " sea-isle--calling" : ""}`}
              style={worldVars(w.id)}
              data-isle={w.id}
              aria-label={t("sea.map.isleLabel", { island: name(w.id), topic: progress?.topicLabel ?? "", stars, note: note(w.id) })}
            >
              <g transform={`translate(${x} ${y})`}>
                <path d={LAND} transform="translate(0 11)" fill="var(--deep)" />
                <path className="sea-isle-rim" d={LAND} fill="var(--sand)" />
                <path className="sea-isle-land" d={LAND} transform="translate(0 -4) scale(.86 .8)" fill="var(--w-land)" />
                <g transform="translate(0 2)">
                  <LandmarkShape world={w.id} />
                </g>
                <text y={27} textAnchor="middle" fontSize={18} fill={INK} stroke="#fff6da" strokeWidth={5} paintOrder="stroke">
                  {name(w.id)}
                </text>
                <g transform="translate(0 48)">
                  <rect x={-30} y={-12} width={60} height={24} rx={12} fill={PAPER} />
                  <path d={STAR_PATH} transform="translate(-14 0) scale(.55)" fill="#ffc83a" stroke="#d99a0b" strokeWidth={3} />
                  <text x={10} y={6} textAnchor="middle" fontSize={18} fill={INK}>
                    {stars}
                  </text>
                </g>
                {key !== undefined && (
                  <g transform="translate(46 -4)">
                    <CreatureShape id={key.creature} shadow={!quest.friends.includes(key.creature)} />
                  </g>
                )}
                {groupOfHelper(w.id) !== undefined && pieceProgress(atlas, w.id, tier).won && (
                  <g transform="translate(56 -32)">
                    <circle r={19} fill={PAPER} />
                    <g transform="scale(.7) translate(0 2)">
                      <ShellPieces won={3} />
                    </g>
                  </g>
                )}
              </g>
            </Link>
          );
        })}
        <g transform={`translate(${boatX + boatSide} ${boatY + 4})`} pointerEvents="none">
          <BoatShape look={captain} />
        </g>
      </svg>
      <p className="sea-grown-ups">
        <Link to={`/${lang}/parent`}>{t("sea.grownUps")}</Link>
      </p>
      <OwlSays say={say} action={next === null ? undefined : { label: t("sea.map.go"), onClick: () => sail.toStep(next, tier, "map") }} />
    </div>
  );
}
