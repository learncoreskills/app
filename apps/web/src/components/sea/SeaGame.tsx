import { useEffect, useState } from "react";

import type { SkillsFrameworkTier } from "../../domain/curriculum/skillsFrameworkSkills.js";
import { GRADE_FROM_TIER } from "../../domain/curriculum/subjectSyllabus.js";
import type { EndScreenAction } from "../../domain/curriculum/navContext.js";
import type { Captain } from "../../domain/sea/captain.js";
import type { CreatureId } from "../../domain/sea/creatures.js";
import { isNewShape } from "../../domain/sea/growth.js";
import { hornProgress, pieceProgress, starterDue, stepAfterRound } from "../../domain/sea/questLogic.js";
import { groupOfHelper, islanderOf, seaWorld } from "../../domain/sea/seaWorlds.js";
import { exercises } from "../../domain/session/exerciseRegistry.js";
import type { SessionSummary } from "../../hooks/usePracticeSession.js";
import { befriend, recordRound, type Quest } from "../../hooks/useQuest.js";
import { CREATURE_NAMES, ISLANDER_NAMES, tipKey } from "../../i18n/seaStrings.js";
import { useTranslation } from "../../i18n/useTranslation.js";
import type { Atlas, AtlasCountry } from "../../report/atlasModel.js";
import { GameSession } from "../GameSession.js";
import { PracticeSession } from "../PracticeSession.js";
import { SessionEndScreen, type RoundStars } from "../SessionEndScreen.js";
import { CaptainPicture, ISLANDER_LOOKS } from "./drawings/Captain.js";
import { Creature } from "./drawings/Creature.js";
import { Shell } from "./drawings/shapes.js";
import { Ground } from "./Ground.js";
import { useSail } from "./seaNav.js";

export interface SeaGameProps {
  atlas: Atlas;
  quest: Quest;
  captain: Captain;
  childId: string;
  change: (change: (quest: Quest) => Quest) => void;
  world: string;
  tier: SkillsFrameworkTier;
  questTier: SkillsFrameworkTier;
  stop: AtlasCountry;
}

const NEXT: Omit<EndScreenAction, "to"> = { kind: "nextActivity", icon: "⛵", labelKey: "sea.end.next" };
const AGAIN: Omit<EndScreenAction, "to"> = { kind: "playAgain", icon: "🔁", labelKey: "sea.end.again" };

/** A stop, played: the existing activity inside the island's ground, then how the round went and what is next. */
export function SeaGame({ atlas, quest, captain, childId, change, world, tier, questTier, stop }: SeaGameProps) {
  const { t } = useTranslation();
  const sail = useSail();
  const [run, setRun] = useState(0);
  const [end, setEnd] = useState<{ summary: SessionSummary; stars: RoundStars; hadPiece: boolean } | null>(null);
  const grade = GRADE_FROM_TIER[tier];
  const exercise = exercises.find((e) => e.key === stop.key);
  const piece = pieceProgress(atlas, world, questTier);

  // A finished grade brings another starter; the map only knows about it once the round is saved.
  const [joined, setJoined] = useState<CreatureId[]>([]);
  const due = end === null ? undefined : starterDue(atlas, quest.friends);
  useEffect(() => {
    if (due === undefined) return;
    change((q) => befriend(q, due));
    setJoined((all) => [...all, due]);
  }, [due]);

  // A finished grade also makes the whole crew grow (`useGrowth`, on the page around this one).
  const [lookBefore, setLookBefore] = useState(quest.look);
  const grown = end !== null && quest.look > lookBefore;

  function finish(summary: SessionSummary, helped = false): void {
    const earned = recordRound(childId, tier, stop.key, { ...summary, helped });
    setEnd({ summary, stars: { earned, gained: Math.max(0, earned - stop.stars), helped }, hadPiece: piece.won });
  }

  const pieceWon = end !== null && !end.hadPiece && piece.won && tier === questTier && groupOfHelper(world) !== undefined;
  const next = end === null ? null : stepAfterRound(atlas, quest, { world, tier, key: stop.key }, pieceWon);

  function onAction(action: EndScreenAction): void {
    if (action.kind === "playAgain" || next === null) {
      setEnd(null);
      setJoined([]);
      setLookBefore(quest.look);
      setRun((n) => n + 1);
      return;
    }
    sail.toStep(next, tier, "game");
  }

  const islander = islanderOf(world);
  const horn = groupOfHelper(world) === undefined ? undefined : hornProgress(atlas, groupOfHelper(world)!, questTier);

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
            look={quest.look}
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
            way={next === null ? undefined : { from: stop.icon, to: next.kind === "review" ? "🐚" : next.stop.icon, captain }}
          >
            {pieceWon && islander !== undefined && horn !== undefined && (
              <div className="sea-won">
                <CaptainPicture look={ISLANDER_LOOKS[islander]} />
                <Shell won={horn.ready ? 3 : horn.won} />
                <p>{t("sea.end.piece", { name: ISLANDER_NAMES[islander], won: horn.won, needed: horn.needed })}</p>
              </div>
            )}
            {grown && (
              <div className={`sea-grown${isNewShape(quest.look) ? " sea-grown--shape" : ""}`}>
                {quest.crew.map((id) => (
                  <Creature key={id} id={id} look={quest.look} />
                ))}
                <p>{t(isNewShape(quest.look) ? "sea.grow.newShape" : "sea.grow.more")}</p>
              </div>
            )}
            {joined.map((id) => (
              <div key={id} className="sea-won">
                <Creature id={id} look={quest.look} />
                <p>{t("sea.review.joined", { name: CREATURE_NAMES[id] })}</p>
              </div>
            ))}
          </SessionEndScreen>
        )}
      </div>
    </div>
  );
}
