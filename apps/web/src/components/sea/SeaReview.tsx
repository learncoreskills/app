import { useState } from "react";

import type { SkillsFrameworkTier } from "../../domain/curriculum/skillsFrameworkSkills.js";
import type { Captain } from "../../domain/sea/captain.js";
import { REVIEW_QUESTIONS_PER_ISLAND, hornProgress, reviewPassed, stopsAt, weakestIsland } from "../../domain/sea/questLogic.js";
import { seaWorld, type SeaGroup } from "../../domain/sea/seaWorlds.js";
import { composeReview } from "../../domain/session/reviewSession.js";
import { recordReview, type Quest, type ReviewRecord } from "../../hooks/useQuest.js";
import { CREATURE_NAMES } from "../../i18n/seaStrings.js";
import { useTranslation } from "../../i18n/useTranslation.js";
import type { Atlas } from "../../report/atlasModel.js";
import { PracticeSession, type SessionDetails } from "../PracticeSession.js";
import { Creature } from "./drawings/Creature.js";
import { Shell } from "./drawings/shapes.js";
import { Ground } from "./Ground.js";
import { Prepared } from "./Prepared.js";
import { OwlSays } from "./SeaFrame.js";
import { COLLECTION_PATH, islandPath, useSail } from "./seaNav.js";

export interface SeaReviewProps {
  atlas: Atlas;
  quest: Quest;
  captain: Captain;
  childId: string;
  group: SeaGroup;
  tier: SkillsFrameworkTier;
}

/** The challenge of a key island: two questions from each island of the group, no powers, and a creature to meet. */
export function SeaReview(props: SeaReviewProps) {
  const { atlas, quest, group, tier } = props;
  const [open] = useState(() => hornProgress(atlas, group, tier).ready || quest.friends.includes(group.creature));
  const keys = open ? islandsOf(group).flatMap((world) => stopsAt(atlas, world, tier).map((s) => s.key)) : [];
  return <Prepared keys={keys}>{() => <Review {...props} open={open} />}</Prepared>;
}

const islandsOf = (group: SeaGroup): string[] => [...group.helpers.map((h) => h.world), group.keyWorld];

function Review({ atlas, quest, captain, childId, group, tier, open }: SeaReviewProps & { open: boolean }) {
  const { t, lang } = useTranslation();
  const sail = useSail();
  const [run] = useState(() =>
    !open ? null : composeReview(
      islandsOf(group).map((world) => {
        const stops = stopsAt(atlas, world, tier);
        const known = stops.filter((s) => s.stars >= 2);
        // What the child practised, when there is enough of it; otherwise anything of the grade.
        return { world, activities: (known.length >= REVIEW_QUESTIONS_PER_ISLAND ? known : stops).map((s) => s.key) };
      }),
      tier,
      Date.now() % 2147483647,
      REVIEW_QUESTIONS_PER_ISLAND,
    ),
  );
  const [end, setEnd] = useState<{ record: ReviewRecord; correct: number; total: number; isNew: boolean } | null>(null);
  const horn = hornProgress(atlas, group, tier);
  const name = CREATURE_NAMES[group.creature];
  const friend = quest.friends.includes(group.creature);

  if (end === null && ((!horn.ready && !friend) || run === null)) {
    return (
      <div className="sea-game">
        <Ground world={group.keyWorld} />
        <div className="sea-game-body">
          <div className="sea-card">
            <Creature id={group.creature} look={quest.look} shadow className="sea-big-creature" />
            <Shell won={horn.won} className="sea-big-shell" />
            <p>{t("sea.island.pieces", { won: horn.won, needed: horn.needed })}</p>
          </div>
          <OwlSays
            say={t("sea.island.hornNotReady")}
            action={{ label: t("sea.island.search"), onClick: () => sail.swap(horn.missing === undefined ? atlas.sea.path : islandPath(horn.missing)) }}
          />
        </div>
      </div>
    );
  }

  function finish(correct: number, total: number, { results }: SessionDetails): void {
    const byWorld: ReviewRecord["byWorld"] = {};
    results.forEach((result, i) => {
      const world = run!.worlds[i]!;
      const score = (byWorld[world] ??= { correct: 0, total: 0 });
      score.total += 1;
      if (result.correct) score.correct += 1;
    });
    const record: ReviewRecord = { group: group.id, tier, at: Date.now(), passed: reviewPassed(correct, total), byWorld };
    setEnd({ record, correct, total, isNew: record.passed && !friend });
    recordReview(childId, record, group.creature);
  }

  if (end === null) {
    return (
      <div className="sea-game">
        <Ground world={group.keyWorld} />
        <div className="sea-game-body">
          <h1 className="sea-hidden">{t("sea.review.title")}</h1>
          <PracticeSession
            childId={childId}
            selections={run!.selections}
            session={run!.session}
            review
            crew={quest.crew}
            look={quest.look}
            captain={captain}
            onComplete={(summary, details) => finish(summary.correct, summary.total, details)}
          />
        </div>
      </div>
    );
  }

  const practise = weakestIsland(end.record.byWorld) ?? group.keyWorld;
  const { passed } = end.record;
  return (
    <div className="sea-game">
      <Ground world={group.keyWorld} />
      <div className="sea-game-body">
        <div className="sea-card">
          <Creature id={group.creature} look={quest.look} shadow={!passed && !friend} className={`sea-big-creature${passed ? " sea-big-creature--here" : ""}`} />
          <h1>{end.isNew ? t("sea.review.joined", { name }) : t("sea.end.score", { correct: end.correct, total: end.total })}</h1>
          {end.isNew && <p>{t("sea.end.score", { correct: end.correct, total: end.total })}</p>}
          {!passed && <p>{t("sea.review.keepHorn")}</p>}
        </div>
        {passed ? (
          <OwlSays
            say={end.isNew ? t("sea.crew.says", { name, what: t("sea.power.boost") }) : t("sea.review.won")}
            action={{ label: t("sea.review.seeCrew"), onClick: () => sail.deeper(COLLECTION_PATH, `island:${group.keyWorld}`) }}
          />
        ) : (
          <OwlSays
            say={t("sea.review.lost", { island: seaWorld(practise)!.name[lang] })}
            action={{ label: t("sea.review.practise"), onClick: () => sail.swap(islandPath(practise, tier)) }}
          />
        )}
      </div>
    </div>
  );
}
