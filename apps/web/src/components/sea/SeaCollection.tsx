import { useState } from "react";
import { Link } from "react-router-dom";

import { cardId } from "../../community/cards.js";
import { usePopularity } from "../../community/useCommunity.js";
import { GRADE_NAME } from "../../domain/atlas/atlasContinents.js";
import type { SkillsFrameworkTier } from "../../domain/curriculum/skillsFrameworkSkills.js";
import type { Captain } from "../../domain/sea/captain.js";
import { MAX_CREW, creature, creatureName, friendsFoundPercent, homeOf, lookOf, shelves, type CreatureId, type SeaCreature } from "../../domain/sea/creatures.js";
import { friendCard, stepsOf, type CardState } from "../../domain/sea/friendQuest.js";
import type { Look } from "../../domain/sea/growth.js";
import { firstSea } from "../../domain/sea/seaWorlds.js";
import { useProfiles } from "../../hooks/useProfiles.js";
import type { Quest } from "../../hooks/useQuest.js";
import { useTranslation } from "../../i18n/useTranslation.js";
import type { Atlas } from "../../report/atlasModel.js";
import { CaptainShape } from "./drawings/Captain.js";
import { Creature, CreatureShape } from "./drawings/Creature.js";
import { ShipHull, ShipRig } from "./drawings/Ship.js";
import { CardBack } from "./CardBack.js";
import { FriendCard, MiniFriendCard } from "./FriendCard.js";
import { OwlSays } from "./SeaFrame.js";
import { CAPTAIN_PATH, creaturePath, useSail } from "./seaNav.js";

const SEATS = [-112, -68, 48, 86, 120];

/** Who sails today: the sailing boat, the captain and up to five friends. */
const CrewBoat = ({ quest, captain }: { quest: Quest; captain: Captain }) => (
  <svg viewBox="-170 -168 340 232" className="sea-crew-boat" aria-hidden="true">
    <ShipRig />
    {SEATS.map((x, i) => {
      const id = quest.crew[i];
      return id === undefined ? (
        <circle key={x} cx={x} cy={-18} r={14} fill="#fff" fillOpacity={0.25} stroke="#fff" strokeWidth={2.5} strokeDasharray="4 5" />
      ) : (
        <g key={x} transform={`translate(${x} 2) scale(.82)`}>
          <CreatureShape id={id} look={lookOf(quest, id)} />
        </g>
      );
    })}
    <g transform="translate(-10 -4) scale(1.1)">
      <CaptainShape look={captain} />
    </g>
    <ShipHull />
    {([[40, "#1596c9", 0.95], [52, "#59c3f2", 0.9]] as const).map(([y, colour, opacity]) => (
      <path key={y} d={`M-170 ${y}q17-12 34 0t34 0 34 0 34 0 34 0 34 0 34 0 34 0 34 0 34 0V${y + 8}q-17 8-34 0t-34 0-34 0-34 0-34 0-34 0-34 0-34 0-34 0-34 0Z`} fill={colour} opacity={opacity} />
    ))}
  </svg>
);

export interface SeaCollectionProps {
  quest: Quest;
  captain: Captain;
  atlases: readonly Atlas[];
  /** The child's own grade. */
  tier: SkillsFrameworkTier;
}

const atlasWith = (atlases: readonly Atlas[], world: string): Atlas | undefined => atlases.find((a) => a.worlds.some((w) => w.id === world));

/** One place for every island's friend (097 COL): empty, grey, pale, then in full colour. Only a friend opens. */
export function SeaCollection({ quest, captain, atlases, tier }: SeaCollectionProps) {
  const { t, lang } = useTranslation();
  const sail = useSail();
  // 099 US6: how many players found each friend, for a joined child only.
  const popularity = usePopularity(useProfiles().activeChildId);
  const foundBy = (seaId: string, id: CreatureId) => {
    const count = popularity?.[cardId(seaId, id)];
    return count === undefined ? null : <small>{t("sea.collection.foundBy", { count })}</small>;
  };
  const card = (one: SeaCreature, seaId: string) => {
    const { id, home } = one;
    const atlas = atlasWith(atlases, home);
    const island = homeOf(one)?.name[lang] ?? "";
    if (quest.friends.includes(id)) {
      const look = lookOf(quest, id);
      const step = atlas === undefined ? undefined : stepsOf(atlas, home).filter((s) => s.look <= look).at(-1);
      return (
        <Link key={id} className="sea-pick sea-pick--won" to={sail.to(creaturePath(id))} state={sail.from("collection")} data-creature={id} data-state="full" data-step={look}>
          <MiniFriendCard id={id} look={look}>
            <small>{step === undefined ? island : GRADE_NAME[step.tier][lang]}</small>
            <small>{t(quest.crew.includes(id) ? "sea.crew.onBoard" : "sea.crew.resting")}</small>
            {foundBy(seaId, id)}
          </MiniFriendCard>
        </Link>
      );
    }
    const found = atlas === undefined ? { state: "empty" as CardState, left: 0 } : friendCard(atlas, home, tier);
    // Full colour waits until the friend has joined.
    const state = found.state === "full" ? "close" : found.state;
    return (
      <div key={id} className="sea-pick sea-pick--waiting" data-creature={id} data-state={state}>
        <CardBack />
        <strong>{island}</strong>
        {state !== "empty" && <small>{t("sea.collection.left", { count: found.left })}</small>}
        {foundBy(seaId, id)}
      </div>
    );
  };
  return (
    <div className="sea-sheet">
      <h1>{t("sea.collection.title")}</h1>
      <CrewBoat quest={quest} captain={captain} />
      <p>{t("sea.crew.count", { count: quest.crew.length })}</p>
      <p className="sea-links">
        <Link to={sail.to(CAPTAIN_PATH)} state={sail.from("collection")}>
          {`${t("sea.crew.captain")} · ${t("sea.crew.changeLook")}`}
        </Link>
      </p>
      {shelves().map(({ sea, creatures }) => (
        <section key={sea.id} className="sea-shelf">
          <h2>{sea.name[lang]}</h2>
          <p>{t("sea.collection.percentFound", { percent: friendsFoundPercent(quest.friends, creatures) })}</p>
          <div className="sea-cards">{creatures.map((one) => card(one, sea.id))}</div>
        </section>
      ))}
      <p className="sea-links">
        <Link to={`/${lang}/#switch-kid`}>{t("sea.crew.changePlayer")}</Link>
        <Link to={`/${lang}/parent`}>{t("sea.grownUps")}</Link>
      </p>
      <OwlSays say={t("sea.collection.hello")} />
    </div>
  );
}

export interface SeaCreaturePageProps {
  id: CreatureId;
  quest: Quest;
  atlases: readonly Atlas[];
  tier: SkillsFrameworkTier;
  change: (change: (quest: Quest) => Quest) => void;
}

/** One friend: its steps by grade, what it does and whether it sails today; or where to find it. */
export function SeaCreaturePage({ id, quest, atlases, tier, change }: SeaCreaturePageProps) {
  const { t, lang } = useTranslation();
  const sail = useSail();
  const one = creature(id);
  const home = homeOf(one);
  const atlas = atlasWith(atlases, one.home);
  const { friends, crew } = quest;
  const known = friends.includes(id);
  const aboard = crew.includes(id);
  const name = creatureName(id);
  const island = home?.name[lang] ?? "";
  const now = lookOf(quest, id);
  const [refused, setRefused] = useState<"lastOne" | "full" | null>(null);
  const [picked, setPicked] = useState<Look | null>(null);
  const shown = picked ?? now;

  if (!known) {
    const card = atlas === undefined ? undefined : friendCard(atlas, one.home, tier);
    return (
      <div className="sea-sheet">
        <h1>{t("sea.collection.unknown")}</h1>
        <div className="friend-back">
          <CardBack />
        </div>
        {card !== undefined && <p>{t("sea.collection.left", { count: card.left })}</p>}
        <OwlSays
          say={t("sea.collection.howTo", { island })}
          action={{ label: t("sea.collection.sail"), onClick: () => sail.deeper(home?.path ?? firstSea().path, "collection") }}
        />
      </div>
    );
  }

  function toggle(): void {
    if (aboard ? crew.length === 1 : crew.length >= MAX_CREW) {
      setRefused(aboard ? "lastOne" : "full");
      return;
    }
    setRefused(null);
    setPicked(null);
    change((q) => ({ ...q, crew: aboard ? q.crew.filter((c) => c !== id) : [...q.crew, id] }));
  }

  const steps = atlas === undefined ? [] : stepsOf(atlas, one.home);
  const say =
    refused !== null
      ? t(`sea.crew.${refused}`)
      : shown === now
        ? t("sea.crew.says", { name, what: t(`sea.power.${one.power}`) })
        : t("sea.grow.before", { name });
  return (
    <div className="sea-sheet">
      <FriendCard id={id} look={shown} />
      <section className="sea-growing">
        <h2>{t("sea.grow.title", { name })}</h2>
        <ol>
          {steps.map(({ tier: grade, look }) => {
            const label = t("sea.grow.look", { grade: GRADE_NAME[grade][lang], state: look === now ? "now" : look < now ? "before" : "later" });
            return (
              <li key={grade}>
                {look > now ? (
                  // Still to win: a grey card, which does not give away what the friend will look like.
                  <div className="sea-look sea-look--later" role="img" aria-label={label}>
                    <CardBack />
                    <span>{GRADE_NAME[grade][lang]}</span>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="sea-look"
                    aria-pressed={look === shown}
                    aria-current={look === now ? "step" : undefined}
                    aria-label={label}
                    onClick={() => {
                      setRefused(null);
                      setPicked(look);
                    }}
                  >
                    <Creature id={id} look={look} />
                    <span>{GRADE_NAME[grade][lang]}</span>
                  </button>
                )}
              </li>
            );
          })}
        </ol>
      </section>
      <dl className="sea-facts">
        <div>
          <dt>{t("sea.collection.now")}</dt>
          <dd>{t(aboard ? "sea.crew.onBoard" : "sea.crew.resting")}</dd>
        </div>
      </dl>
      <OwlSays say={say} action={{ label: t(aboard ? "sea.collection.rest" : "sea.collection.bring"), onClick: toggle }} />
    </div>
  );
}
