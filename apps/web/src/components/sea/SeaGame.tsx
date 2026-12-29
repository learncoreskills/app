import { useState } from "react";

import type { SkillsFrameworkTier } from "../../domain/curriculum/skillsFrameworkSkills.js";
import { GRADE_FROM_TIER } from "../../domain/curriculum/subjectSyllabus.js";
import type { EndScreenAction } from "../../domain/curriculum/navContext.js";
import type { Captain } from "../../domain/sea/captain.js";
import { friendOfWorld, lookOf, looksOf } from "../../domain/sea/creatures.js";
import { friendCard, keepsakes, type CardState } from "../../domain/sea/friendQuest.js";
import { stepAfterRound, stopsAt } from "../../domain/sea/questLogic.js";
import { seaWorld } from "../../domain/sea/seaWorlds.js";
import { exercises } from "../../domain/session/exerciseRegistry.js";
import type { SessionSummary } from "../../hooks/usePracticeSession.js";
import { recordRound, type Quest } from "../../hooks/useQuest.js";
import { CREATURE_NAMES, tipKey } from "../../i18n/seaStrings.js";
import { useTranslation } from "../../i18n/useTranslation.js";
import type { Atlas, AtlasCountry } from "../../report/atlasModel.js";
import { GameSession } from "../GameSession.js";
import { PracticeSession } from "../PracticeSession.js";
import { SessionEndScreen, type RoundStars } from "../SessionEndScreen.js";
import { Creature } from "./drawings/Creature.js";
import { Ground } from "./Ground.js";
import { useSail } from "./seaNav.js";

export interface SeaGameProps {
  atlas: Atlas;
  quest: Quest;
  captain: Captain;
  childId: string;
  world: string;
  tier: SkillsFrameworkTier;
  questTier: SkillsFrameworkTier;
  stop: AtlasCountry;
}

const CARD_ORDER: readonly CardState[] = ["empty", "seen", "close", "full"];

const NEXT: Omit<EndScreenAction, "to"> = { kind: "nextActivity", icon: "⛵", labelKey: "sea.end.next" };
const AGAIN: Omit<EndScreenAction, "to"> = { kind: "playAgain", icon: "🔁", labelKey: "sea.end.again" };

/** A stop, played: the existing activity inside the island's ground, then how the round went and what is next. */
export function SeaGame({ atlas, quest, captain, childId, world, tier, questTier, stop }: SeaGameProps) {
  const { t } = useTranslation();
  const sail = useSail();
  const [run, setRun] = useState(0);
  const [end, setEnd] = useState<{ summary: SessionSummary; stars: RoundStars; before: ReturnType<typeof standing> } | null>(null);
  const grade = GRADE_FROM_TIER[tier];
  const exercise = exercises.find((e) => e.key === stop.key);
  const friend = friendOfWorld(world);

  /** Where the island's friend stands now; compared before and after a round. */
  function standing() {
    return {
      look: friend !== undefined && quest.friends.includes(friend.id) ? lookOf(quest, friend.id) : 0,
      keepsakes: keepsakes(stopsAt(atlas, world, tier)).filter((k) => k.won).length,
      card: CARD_ORDER.indexOf(friendCard(atlas, world, questTier).state),
    };
  }

  function finish(summary: SessionSummary, helped = false): void {
    const before = standing();
    const earned = recordRound(childId, tier, stop.key, { ...summary, helped });
    setEnd({ summary, stars: { earned, gained: Math.max(0, earned - stop.stars), helped }, before });
  }

  const now = standing();
  const grown = end !== null && now.look > end.before.look;
  const newKeepsake = end !== null && now.keepsakes > end.before.keepsakes;
  // Grey or pale in the collection for the first time (097 COL-5).
  const appearing = end !== null && now.look === 0 && now.card > end.before.card && now.card < CARD_ORDER.indexOf("full");
  const next = end === null ? null : stepAfterRound(atlas, quest, { world, tier, key: stop.key });

  function onAction(action: EndScreenAction): void {
    if (action.kind === "playAgain" || next === null) {
      setEnd(null);
      setRun((n) => n + 1);
      return;
    }
    sail.toStep(next, tier, "game");
  }

  return (
    <div className="sea-game">
      <Ground world={world} />
      <div className="sea-game-body">
        <h1 className="sea-hidden">{stop.activityLabel}</h1>
        {end === null && exercise?.game !== undefined && (
          <GameSession key={run} childId={childId} exercise={exercise} grade={grade} onComplete={({ helped, ...summary }) => finish(summary, helped)} />
        )}
        {end === null && exercise !== undefined && exercise.game === undefined && (
          <PracticeSession
            key={run}
            childId={childId}
            selections={[{ exerciseKey: stop.key, grade }]}
            timed={seaWorld(world)?.speed === true || quest.timer}
            crew={quest.crew}
            looks={looksOf(quest)}
            tip={t(tipKey(world))}
            captain={captain}
            onComplete={(summary, { helped }) => finish(summary, helped)}
          />
        )}
        {end !== null && (
          <SessionEndScreen
            key={run}
            summary={end.summary}
            stars={end.stars}
            actions={[...(next === null ? [] : [{ ...NEXT, to: "" }]), { ...AGAIN, to: stop.path }]}
            onAction={onAction}
            way={next === null ? undefined : { from: stop.icon, to: next.stop.icon, captain }}
          >
            {newKeepsake && !grown && (
              <div className="sea-won">
                <span className="sea-keepsake sea-keepsake--won" aria-hidden="true">
                  <span>{stop.icon}</span>
                </span>
                <p>{t("sea.end.keepsake")}</p>
              </div>
            )}
            {grown && friend !== undefined && (
              <div className="sea-grown">
                <Creature id={friend.id} look={lookOf(quest, friend.id)} />
                <p>{t(end.before.look === 0 ? "sea.end.found" : "sea.end.grew", { name: CREATURE_NAMES[friend.id] })}</p>
              </div>
            )}
            {appearing && friend !== undefined && (
              <div className="sea-won sea-won--appearing" data-state={now.card === 1 ? "seen" : "close"}>
                <Creature id={friend.id} look={1} />
                <p>{t("sea.end.appearing")}</p>
              </div>
            )}
          </SessionEndScreen>
        )}
      </div>
    </div>
  );
}
