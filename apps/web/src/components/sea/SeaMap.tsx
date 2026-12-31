import { useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { Link } from "react-router-dom";

import type { SkillsFrameworkTier } from "../../domain/curriculum/skillsFrameworkSkills.js";
import type { Captain } from "../../domain/sea/captain.js";
import { friendOfWorld, lookOf } from "../../domain/sea/creatures.js";
import { nextStep, stopsAt } from "../../domain/sea/questLogic.js";
import { seaWorld } from "../../domain/sea/seaWorlds.js";
import type { Quest } from "../../hooks/useQuest.js";
import { useTranslation } from "../../i18n/useTranslation.js";
import { progressPercent, type Atlas } from "../../report/atlasModel.js";
import { BoatShape } from "./drawings/Captain.js";
import { CreatureShape } from "./drawings/Creature.js";
import { LandmarkShape } from "./drawings/Landmark.js";
import { IsleShape } from "./drawings/Isle.js";
import { INK, PAPER } from "./drawings/shapes.js";
import { OwlSays } from "./SeaFrame.js";
import { islandPath, mapPlace, useSail, worldVars } from "./seaNav.js";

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
function chart(n: number, wide: boolean): Chart {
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

function route({ at }: Chart, n: number): string {
  let d = "";
  for (let i = 0; i < n; i += 1) {
    const [x, y] = at(i);
    if (i === 0) {
      d = `M${x} ${y}`;
      continue;
    }
    const [a, b] = at(i - 1);
    d += Math.abs(x - a) > 1 && Math.abs(y - b) < 60 ? `C${(a + x) / 2} ${b + 40} ${(a + x) / 2} ${y - 40} ${x} ${y}` : `C${a} ${b + 60} ${x} ${y - 60} ${x} ${y}`;
  }
  return d;
}

export const Waves = ({ width, height }: { width: number; height: number }) => (
  <g fill="none" stroke="#fff" strokeOpacity={0.3} strokeWidth={4} strokeLinecap="round">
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

/** A sea: every island in one scrolling picture, opened where the boat is, with the next game one tap away. */
export function SeaMap({ atlas, quest, captain, tier }: SeaMapProps) {
  const { t, lang } = useTranslation();
  const sail = useSail();
  const scroller = useRef<HTMLDivElement>(null);
  const wide = useSyncExternalStore(watchWide, isWide);
  const { worlds } = atlas.sea;
  const map = chart(worlds.length, wide);
  const here = mapPlace(atlas.sea);
  const title = atlas.sea.name[lang];
  const next = nextStep(atlas, quest, tier);
  const boatIndex = Math.max(0, worlds.findIndex((w) => w.id === quest.boat));
  const [boatX, boatY] = map.at(boatIndex);
  const boatSide = !wide && boatIndex % 2 === 1 ? -104 : 104;

  useLayoutEffect(() => {
    const el = scroller.current;
    if (el === null || el.clientWidth === 0) return;
    const drawn = el.querySelector("svg")?.getBoundingClientRect().width ?? el.clientWidth;
    el.scrollTop = (boatY * drawn) / map.width - el.clientHeight / 2;
  }, [boatY, map.width]);

  const name = (world: string) => seaWorld(world)!.name[lang];
  const note = (world: string): string => {
    const friend = friendOfWorld(world);
    if (friend === undefined) return "";
    return t(quest.friends.includes(friend.id) ? "sea.map.creatureFriend" : "sea.map.creatureHides");
  };

  let say = t("sea.map.allDone");
  if (next !== null) {
    const hunting = stopsAt(atlas, next.world, tier).every((s) => s.stars > 0);
    say = hunting ? t("sea.map.hunt", { island: name(next.world) }) : t("sea.map.next", { game: next.stop.activityLabel, island: name(next.world) });
  }

  return (
    <div ref={scroller} className={`sea-map${wide ? " sea-map--wide" : ""}`}>
      <h1 className="sea-hidden">{title}</h1>
      {atlas.sea.preview && (
        <p className="sea-preview sea-preview--map">
          <b>{t("sea.preview.badge")}</b> {t("sea.preview.note")}
        </p>
      )}
      <svg viewBox={`0 0 ${map.width} ${map.height}`} role="group" aria-label={title}>
        <Waves width={map.width} height={map.height} />
        <text x={map.width / 2} y={56} textAnchor="middle" fontSize={34} fill={PAPER} aria-hidden="true">
          {title}
        </text>
        <text x={map.width / 2} y={84} textAnchor="middle" fontSize={wide ? 24 : 21} fill={PAPER}>
          {t("sea.map.hint")}
        </text>
        <path d={route(map, worlds.length)} fill="none" stroke={PAPER} strokeWidth={5} strokeDasharray="1 14" strokeLinecap="round" />
        {worlds.map((w, i) => {
          const [x, y] = map.at(i);
          const progress = atlas.worlds.find((p) => p.id === w.id);
          const stars = progress?.stars ?? 0;
          const percent = progress === undefined ? 0 : progressPercent([progress], progress, tier);
          const friend = friendOfWorld(w.id);
          return (
            <Link
              key={w.id}
              to={sail.to(islandPath(w.id))}
              state={sail.from(here)}
              className="sea-isle sea-w"
              style={worldVars(w.id)}
              data-isle={w.id}
              aria-label={`${t("sea.map.isleLabel", { island: name(w.id), topic: progress?.topicLabel ?? "", stars, note: note(w.id) })} ${t("sea.home.progress", { percent })}`}
            >
              <g transform={`translate(${x} ${y})`}>
                <IsleShape />
                <g className="sea-3d" transform="translate(0 2)">
                  <LandmarkShape world={w.id} />
                </g>
                <text y={27} textAnchor="middle" fontSize={18} fill={INK} stroke="#fff6da" strokeWidth={5} paintOrder="stroke">
                  {name(w.id)}
                </text>
                <g transform="translate(0 48)">
                  <rect x={-52} y={-12} width={104} height={24} rx={12} fill={PAPER} />
                  <rect x={-43} y={-5} width={48} height={10} rx={5} fill="#d5dde0" />
                  {percent > 0 && <rect x={-43} y={-5} width={Math.max(10, (48 * percent) / 100)} height={10} rx={5} fill="#ffc83a" />}
                  <text x={29} y={6} textAnchor="middle" fontSize={16} fill={INK}>
                    {percent} %
                  </text>
                </g>
                {friend !== undefined && (
                  <g transform="translate(46 -4)">
                    <CreatureShape id={friend.id} look={lookOf(quest, friend.id)} shadow={!quest.friends.includes(friend.id)} />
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
      <OwlSays say={say} action={next === null ? undefined : { label: t("sea.map.go"), onClick: () => sail.toStep(next, tier, here) }} />
    </div>
  );
}
