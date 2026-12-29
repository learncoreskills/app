import type { CSSProperties } from "react";
import { Link } from "react-router-dom";

import type { SkillsFrameworkTier } from "../../domain/curriculum/skillsFrameworkSkills.js";
import { friendOfWorld, lookOf } from "../../domain/sea/creatures.js";
import { keepsakes, starCount, stopsAt } from "../../domain/sea/friendQuest.js";
import type { Quest } from "../../hooks/useQuest.js";
import { CREATURE_NAMES } from "../../i18n/seaStrings.js";
import { useTranslation } from "../../i18n/useTranslation.js";
import type { Atlas } from "../../report/atlasModel.js";
import { Creature } from "./drawings/Creature.js";
import { Star } from "./drawings/shapes.js";
import { creaturePath, useSail, type Place } from "./seaNav.js";

/**
 * The island's friend (097 PROG, KEEP): a shadow that fills with colour with every star of the grade, and the
 * keepsakes of its topics.
 */
export function FriendPanel({ atlas, quest, world, tier, here }: { atlas: Atlas; quest: Quest; world: string; tier: SkillsFrameworkTier; here: Place }) {
  const { t } = useTranslation();
  const sail = useSail();
  const friend = friendOfWorld(world);
  const stops = stopsAt(atlas, world, tier);
  if (friend === undefined || stops.length === 0) return null;
  const found = quest.friends.includes(friend.id);
  const { won, needed } = starCount(stops);
  const ratio = found ? 1 : won / needed;
  // The drawing has a little room under the feet, so the first star already shows.
  const clip = ratio === 0 ? 100 : ratio === 1 ? 0 : Math.round(92 - ratio * 82);
  const look = found ? lookOf(quest, friend.id) : 1;
  const name = CREATURE_NAMES[friend.id];
  const picture = (
    <span className="sea-fill" data-level={found ? 4 : Math.floor(ratio * 4)} style={{ "--clip": `${clip}%` } as CSSProperties}>
      <Creature id={friend.id} look={look} shadow />
      <Creature id={friend.id} look={look} className="sea-fill-colour" />
    </span>
  );
  return (
    <section className="sea-friend" aria-label={found ? name : t("sea.friend.hidden")}>
      {found ? (
        <Link to={sail.to(creaturePath(friend.id))} state={sail.from(here)} aria-label={name}>
          {picture}
        </Link>
      ) : (
        picture
      )}
      <div className="sea-friend-text">
        <p>
          <strong>{found ? name : t("sea.friend.hidden")}</strong>
        </p>
        <p className="sea-friend-count">
          <Star />
          {t("sea.friend.stars", { won, needed })}
        </p>
        <span className="sea-meter" aria-hidden="true">
          <span style={{ width: `${(won / needed) * 100}%` }} />
        </span>
        <ul className="sea-keepsakes" aria-label={t("sea.friend.keepsakes")}>
          {keepsakes(stops).map((keepsake) => (
            <li
              key={keepsake.title}
              className={keepsake.won ? "sea-keepsake sea-keepsake--won" : "sea-keepsake"}
              aria-label={t("sea.friend.keepsake", { title: keepsake.won ? keepsake.title : "?", won: keepsake.won })}
            >
              <span aria-hidden="true">{keepsake.won ? keepsake.icon : ""}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
