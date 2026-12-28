import { useState } from "react";
import { Link } from "react-router-dom";

import type { Captain } from "../../domain/sea/captain.js";
import { subjectLabelFor } from "../../domain/curriculum/subjectSyllabus.js";
import { seasInTheMist } from "../../domain/sea/seas.js";
import type { OpenSea } from "../../domain/sea/seaWorlds.js";
import type { SeaProgress } from "../../hooks/useAtlas.js";
import type { Quest } from "../../hooks/useQuest.js";
import { useTranslation } from "../../i18n/useTranslation.js";
import { BoatShape, CaptainShape } from "./drawings/Captain.js";
import { CreatureShape } from "./drawings/Creature.js";
import { LandmarkShape } from "./drawings/Landmark.js";
import { Drawing, Oval, Star } from "./drawings/shapes.js";
import { OwlSays } from "./SeaFrame.js";
import { LAND, Waves } from "./SeaMap.js";
import { COLLECTION_PATH, useSail, worldVars } from "./seaNav.js";

/** Where four islands lie in the picture of a sea, and which ones, as a share of the suggested order. */
const SHOWN_ISLES = [
  { share: 0, at: [70, 74], size: 0.62 },
  { share: 5 / 16, at: [196, 142], size: 0.7 },
  { share: 11 / 16, at: [330, 66], size: 0.62 },
  { share: 9 / 16, at: [418, 146], size: 0.66 },
] as const;

function shownIsles({ worlds }: OpenSea) {
  const isles = SHOWN_ISLES.map((isle) => ({ ...isle, world: worlds[Math.floor(isle.share * worlds.length)]!.id }));
  return isles.filter((isle, i) => isles.findIndex((other) => other.world === isle.world) === i);
}

/** A sea from far away: a few of its islands, and the child's own boat on its way there. */
const SeaPicture = ({ sea, captain }: { sea: OpenSea; captain: Captain }) => (
  <svg viewBox="0 0 480 196" className="sea-door-picture" aria-hidden="true" focusable="false">
    <Waves width={480} height={190} />
    <path d="M70 74C110 150 150 150 196 142S290 60 330 66 400 90 418 146" fill="none" stroke="#fffaf0" strokeWidth={4} strokeDasharray="1 12" strokeLinecap="round" />
    {shownIsles(sea).map(({ world, at: [x, y], size }) => (
      <g key={world} className="sea-w" style={worldVars(world)} transform={`translate(${x} ${y}) scale(${size})`}>
        <path d={LAND} transform="translate(0 11)" fill="var(--deep)" />
        <path d={LAND} fill="var(--sand)" />
        <path d={LAND} transform="translate(0 -4) scale(.86 .8)" fill="var(--w-land)" />
        <g transform="translate(0 8)">
          <LandmarkShape world={world} />
        </g>
      </g>
    ))}
    <g transform="translate(262 112) scale(1.15)">
      <BoatShape look={captain} />
    </g>
  </svg>
);

/** An island nobody can see clearly yet. */
const MistPicture = ({ icon }: { icon: string }) => (
  <Drawing box="0 0 120 76" className="sea-mist-picture">
    <path d={LAND} transform="translate(60 46) scale(.62)" fill="#9fc3cb" />
    <text x={60} y={46} textAnchor="middle" fontSize={30} opacity={0.6}>
      {icon}
    </text>
    <g fill="#fff" opacity={0.86}>
      <Oval at={[34, 60]} r={[26, 9]} fill="#fff" />
      <Oval at={[82, 56]} r={[30, 9]} fill="#fff" />
      <Oval at={[60, 66]} r={[40, 8]} fill="#fff" />
      <Oval at={[24, 30]} r={[16, 6]} fill="#fff" />
      <Oval at={[98, 24]} r={[17, 6]} fill="#fff" />
    </g>
  </Drawing>
);

const FRIENDS_SHOWN = 3;

/**
 * The child's main page (spec 096): every subject is a sea. The open ones are doors, the others are in the mist and
 * only make the owl speak, and the collection is one tap away.
 */
export function SeasHome({ quest, captain, seas }: { quest: Quest; captain: Captain; seas: readonly SeaProgress[] }) {
  const { t, lang } = useTranslation();
  const sail = useSail();
  const [says, setSays] = useState<string | null>(null);
  const first = seas[0]!.sea;
  const friends = quest.friends.slice(0, FRIENDS_SHOWN);

  return (
    <div className="sea-home">
      <h1>{t("sea.home.title")}</h1>
      <div className="sea-doors">
        {seas.map(({ sea, atlas }) => (
          <Link key={sea.id} className="sea-door" to={sail.to(sea.path)} state={sail.from("home")} data-sea={sea.id}>
            <SeaPicture sea={sea} captain={captain} />
            <span className="sea-door-text">
              <strong>{sea.name[lang]}</strong>
              <span>{t("sea.home.islands", { count: sea.worlds.length })}</span>
            </span>
            <span className="sea-door-stars" role="img" aria-label={t("sea.stars.label", { count: atlas?.stars ?? 0 })}>
              <Star />
              <b>{atlas?.stars ?? 0}</b>
            </span>
          </Link>
        ))}
        <Link className="sea-door sea-door--collection" to={sail.to(COLLECTION_PATH)} state={sail.from("home")}>
          <svg viewBox="-60 -70 120 84" className="sea-door-picture" aria-hidden="true" focusable="false">
            <Oval at={[0, 6]} r={[58, 9]} fill="#ffefc9" />
            <g transform="translate(-26 4) scale(.78)">
              <CaptainShape look={captain} />
            </g>
            {friends.map((id, i) => (
              <g key={id} transform={`translate(${24 - (i % 2) * 14} ${i === 0 ? 6 : 6 - i * 18}) scale(${i === 0 ? 0.8 : 0.55})`}>
                <CreatureShape id={id} look={quest.look} />
              </g>
            ))}
          </svg>
          <span className="sea-door-text">
            <strong>{t("sea.collection.title")}</strong>
            <span>{t("sea.collection.friends", { count: quest.friends.length })}</span>
          </span>
        </Link>
      </div>
      <h2>{t("sea.home.mist")}</h2>
      <ul className="sea-mists">
        {seasInTheMist(seas.map((s) => s.sea)).map(({ id, icon }) => {
          const subject = subjectLabelFor(id, lang);
          return (
            <li key={id}>
              <button type="button" className="sea-mist" aria-label={t("sea.home.mistLabel", { subject })} onClick={() => setSays(t("sea.home.mistSays", { subject }))}>
                <MistPicture icon={icon} />
                <span>{subject}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="sea-links">
        <Link to={`/${lang}/#switch-kid`}>{t("sea.crew.changePlayer")}</Link>
        <Link to={`/${lang}/parent`}>{t("sea.grownUps")}</Link>
      </p>
      <OwlSays say={says ?? t("sea.home.say", { sea: first.name[lang] })} action={{ label: t("sea.map.go"), onClick: () => sail.deeper(first.path, "home") }} />
    </div>
  );
}
