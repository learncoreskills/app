import { useState } from "react";
import { Link } from "react-router-dom";

import { LOOKS, isNewShape, type Look } from "../../domain/sea/growth.js";
import { nearestGrade } from "../../domain/sea/questLogic.js";
import type { Captain } from "../../domain/sea/captain.js";
import { MAX_CREW, shelves, creature, homeOf, type CreatureId, type SeaCreature } from "../../domain/sea/creatures.js";
import { firstSea } from "../../domain/sea/seaWorlds.js";
import type { Quest } from "../../hooks/useQuest.js";
import type { Atlas } from "../../report/atlasModel.js";
import { CREATURE_NAMES } from "../../i18n/seaStrings.js";
import { useTranslation } from "../../i18n/useTranslation.js";
import { CaptainShape } from "./drawings/Captain.js";
import { Creature, CreatureShape } from "./drawings/Creature.js";
import { PAPER, Shape } from "./drawings/shapes.js";
import { OwlSays } from "./SeaFrame.js";
import { CAPTAIN_PATH, creaturePath, useSail } from "./seaNav.js";

const SEATS = [-112, -68, 48, 86, 120];

/** Who sails today: the boat, the captain and up to five friends. */
const CrewBoat = ({ crew, look, captain }: { crew: readonly CreatureId[]; look: Look; captain: Captain }) => (
  <svg viewBox="-150 -80 300 124" className="sea-crew-boat" aria-hidden="true">
    <Shape d="M-140 0H140L112 40H-112Z" fill={PAPER} />
    <Shape d="M20 0H140L112 40H20Z" fill="#e3d3ae" />
    {SEATS.map((x, i) => {
      const id = crew[i];
      return id === undefined ? (
        <circle key={x} cx={x} cy={-14} r={13} fill="none" stroke="#9fd6e0" strokeWidth={3} strokeDasharray="5 5" />
      ) : (
        <g key={x} transform={`translate(${x} 4) scale(.8)`}>
          <CreatureShape id={id} look={look} />
        </g>
      );
    })}
    <g transform="translate(-10 -4) scale(1.1)">
      <CaptainShape look={captain} />
    </g>
    <path d="M-140 2H140L136 10H-136Z" fill="#e0503f" />
  </svg>
);

/** Every creature of every sea (spec 096): friends in colour, the ones still to meet as shadows. A tap opens its page. */
export function SeaCollection({ quest, captain }: { quest: Quest; captain: Captain }) {
  const { t, lang } = useTranslation();
  const sail = useSail();
  const { friends, crew } = quest;
  const card = (one: SeaCreature) => {
    const { id } = one;
    const known = friends.includes(id);
    return (
      <Link key={id} className="sea-pick" to={sail.to(creaturePath(id))} state={sail.from("collection")} data-creature={id}>
        <Creature id={id} look={quest.look} shadow={!known} />
        <strong>{known ? CREATURE_NAMES[id] : "?"}</strong>
        <small>{known ? t(crew.includes(id) ? "sea.crew.onBoard" : "sea.crew.resting") : (homeOf(one)?.name[lang] ?? t("sea.collection.gift"))}</small>
      </Link>
    );
  };
  return (
    <div className="sea-sheet">
      <h1>{t("sea.collection.title")}</h1>
      <CrewBoat crew={crew} look={quest.look} captain={captain} />
      <p>{t("sea.crew.count", { count: crew.length })}</p>
      <p className="sea-links">
        <Link to={sail.to(CAPTAIN_PATH)} state={sail.from("collection")}>
          {`${t("sea.crew.captain")} · ${t("sea.crew.changeLook")}`}
        </Link>
      </p>
      {shelves().map(({ sea, creatures }) => (
        <section key={sea?.id ?? "first"} className="sea-shelf">
          <h2>{sea === null ? t("sea.collection.first") : sea.name[lang]}</h2>
          <div className="sea-cards">{creatures.map(card)}</div>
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

/** The six looks of a creature in order, with the one it has now. A tap shows a look in the big picture. */
function Growing({ id, name, now, shown, onShow }: { id: CreatureId; name: string; now: Look; shown: Look; onShow: (look: Look) => void }) {
  const { t } = useTranslation();
  return (
    <section className="sea-growing">
      <h2>{t("sea.grow.title", { name })}</h2>
      <ol>
        {LOOKS.map((look) => (
          <li key={look} className={isNewShape(look) ? "sea-look--shape" : undefined}>
            <button
              type="button"
              className={`sea-look${look > now ? " sea-look--later" : ""}`}
              aria-pressed={look === shown}
              aria-current={look === now ? "step" : undefined}
              aria-label={t("sea.grow.look", { look, state: look === now ? "now" : look < now ? "before" : "later" })}
              onClick={() => onShow(look)}
            >
              <Creature id={id} look={look} />
              <span>{look === now ? t("sea.grow.now") : look}</span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** One creature: what it does and whether it sails today, or how to meet it. */
export function SeaCreaturePage({ id, quest, atlases, change }: { id: CreatureId; quest: Quest; atlases: readonly Atlas[]; change: (change: (quest: Quest) => Quest) => void }) {
  const { t, lang } = useTranslation();
  const sail = useSail();
  const { power } = creature(id);
  const home = homeOf(creature(id));
  const { friends, crew } = quest;
  const known = friends.includes(id);
  const aboard = crew.includes(id);
  const name = CREATURE_NAMES[id];
  const island = home?.name[lang] ?? null;
  const [refused, setRefused] = useState<"lastOne" | "full" | null>(null);
  const [picked, setPicked] = useState<Look | null>(null);
  const shown = picked ?? quest.look;
  const grade = nearestGrade(atlases);

  function toggle(): void {
    if (aboard ? crew.length === 1 : crew.length >= MAX_CREW) {
      setRefused(aboard ? "lastOne" : "full");
      return;
    }
    setRefused(null);
    setPicked(null);
    change((q) => ({ ...q, crew: aboard ? q.crew.filter((c) => c !== id) : [...q.crew, id] }));
  }

  if (!known) {
    return (
      <div className="sea-sheet">
        <h1>{t("sea.collection.unknown")}</h1>
        <div className="sea-portrait">
          <Creature id={id} look={quest.look} shadow />
        </div>
        {home === null && grade !== undefined && <p>{t("sea.collection.islands", grade)}</p>}
        <OwlSays
          say={island === null ? t("sea.collection.giftHow") : t("sea.collection.howTo", { island })}
          action={{ label: t("sea.collection.sail"), onClick: () => sail.deeper(home?.path ?? firstSea().path, "collection") }}
        />
      </div>
    );
  }
  const say =
    refused !== null
      ? t(`sea.crew.${refused}`)
      : shown === quest.look
        ? t("sea.crew.says", { name, what: t(`sea.power.${power}`) })
        : shown < quest.look
          ? t("sea.grow.before", { name })
          : t("sea.grow.later", { name, grades: shown - 1 });
  return (
    <div className="sea-sheet">
      <h1>{name}</h1>
      <div className="sea-portrait">
        <Creature id={id} look={shown} />
      </div>
      <Growing
        id={id}
        name={name}
        now={quest.look}
        shown={shown}
        onShow={(look) => {
          setRefused(null);
          setPicked(look);
        }}
      />
      {quest.look < 6 && grade !== undefined && <p>{t("sea.grow.next", grade)}</p>}
      <dl className="sea-facts">
        <div>
          <dt>{t("sea.collection.element")}</dt>
          <dd>{t(`sea.element.${id}`)}</dd>
        </div>
        <div>
          <dt>{t("sea.collection.met")}</dt>
          <dd>{island ?? t("sea.collection.fromStart")}</dd>
        </div>
        <div>
          <dt>{t("sea.collection.now")}</dt>
          <dd>{t(aboard ? "sea.crew.onBoard" : "sea.crew.resting")}</dd>
        </div>
      </dl>
      <OwlSays
        say={say}
        action={{ label: t(aboard ? "sea.collection.rest" : "sea.collection.bring"), onClick: toggle }}
      />
    </div>
  );
}
