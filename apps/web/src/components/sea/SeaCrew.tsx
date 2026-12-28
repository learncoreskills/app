import { useState } from "react";
import { Link } from "react-router-dom";

import { atlasWorld } from "../../domain/atlas/atlasContent.js";
import type { Captain } from "../../domain/sea/captain.js";
import { CREATURES, MAX_CREW, creature, type CreatureId } from "../../domain/sea/seaWorlds.js";
import { useQuest } from "../../hooks/useQuest.js";
import { CREATURE_NAMES } from "../../i18n/seaStrings.js";
import { useTranslation } from "../../i18n/useTranslation.js";
import { CaptainPicture, CaptainShape } from "./drawings/Captain.js";
import { Creature, CreatureShape } from "./drawings/Creature.js";
import { PAPER, Shape } from "./drawings/shapes.js";
import { OwlSays } from "./SeaFrame.js";
import { CAPTAIN_PATH, MAP_PATH, useSail } from "./seaNav.js";

const SEATS = [-112, -68, 48, 86, 120];

/** Who sails today: five friends at most, the others rest, and the ones still to meet are shadows. */
export function SeaCrew({ childId, captain }: { childId: string; captain: Captain }) {
  const { t, lang } = useTranslation();
  const sail = useSail();
  const { quest, change } = useQuest(childId);
  const [says, setSays] = useState(() => t("sea.crew.hello"));
  const { friends, crew } = quest;

  function tap(id: CreatureId): void {
    const { power, home } = creature(id);
    if (!friends.includes(id)) {
      setSays(home === null ? t("sea.crew.later") : t("sea.crew.lives", { island: atlasWorld(home)!.name[lang] }));
      return;
    }
    const aboard = crew.includes(id);
    if (aboard && crew.length === 1) {
      setSays(t("sea.crew.lastOne"));
      return;
    }
    if (!aboard && crew.length >= MAX_CREW) {
      setSays(t("sea.crew.full"));
      return;
    }
    change((q) => ({ ...q, crew: aboard ? q.crew.filter((c) => c !== id) : [...q.crew, id] }));
    setSays(t("sea.crew.says", { name: CREATURE_NAMES[id], what: t(`sea.power.${power}`) }));
  }

  return (
    <div className="sea-sheet">
      <svg viewBox="-150 -80 300 124" className="sea-crew-boat" aria-hidden="true">
        <Shape d="M-140 0H140L112 40H-112Z" fill={PAPER} />
        <Shape d="M20 0H140L112 40H20Z" fill="#e3d3ae" />
        {SEATS.map((x, i) => {
          const id = crew[i];
          return id === undefined ? (
            <circle key={x} cx={x} cy={-14} r={13} fill="none" stroke="#9fd6e0" strokeWidth={3} strokeDasharray="5 5" />
          ) : (
            <g key={x} transform={`translate(${x} 4) scale(.8)`}>
              <CreatureShape id={id} />
            </g>
          );
        })}
        <g transform="translate(-10 -4) scale(1.1)">
          <CaptainShape look={captain} />
        </g>
        <path d="M-140 2H140L136 10H-136Z" fill="#e0503f" />
      </svg>
      <h1>{t("sea.crew.count", { count: crew.length })}</h1>
      <div className="sea-cards">
        {CREATURES.map(({ id, home }) => {
          const known = friends.includes(id);
          return (
            <button key={id} type="button" className="sea-pick" aria-pressed={crew.includes(id)} onClick={() => tap(id)}>
              <Creature id={id} shadow={!known} />
              <strong>{known ? CREATURE_NAMES[id] : "?"}</strong>
              <small>
                {known
                  ? `${t(`sea.element.${id}`)} · ${t(crew.includes(id) ? "sea.crew.onBoard" : "sea.crew.resting")}`
                  : home === null
                    ? t("sea.crew.otherStarter")
                    : atlasWorld(home)!.name[lang]}
              </small>
            </button>
          );
        })}
        <button type="button" className="sea-pick" onClick={() => sail.deeper(CAPTAIN_PATH, "crew")}>
          <CaptainPicture look={captain} />
          <strong>{t("sea.crew.captain")}</strong>
          <small>{t("sea.crew.changeLook")}</small>
        </button>
      </div>
      <p className="sea-links">
        <Link to={`/${lang}/#switch-kid`}>{t("sea.crew.changePlayer")}</Link>
        <Link to={`/${lang}/parent`}>{t("sea.grownUps")}</Link>
      </p>
      <OwlSays say={says} action={{ label: t("sea.map.short"), onClick: () => sail.up("map", MAP_PATH) }} />
    </div>
  );
}
