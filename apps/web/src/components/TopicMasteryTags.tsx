import { computeGradeMastery, deriveTopicGrade } from "@learncoreskills/mastery-engine";

import { isAliasedLegacyCompetency } from "../domain/curriculum/aliasMap.js";
import { allCompetencies } from "../domain/curriculum/curriculum.js";
import { useChildGrade } from "../hooks/useChildGrade.js";
import { useMasterySignals } from "../hooks/useMasterySignals.js";
import { useTranslation } from "../i18n/useTranslation.js";
import { skillLabelFor } from "../report/skillTable.js";

export interface TopicMasteryTagsProps {
  childId: string;
}

/**
 * One tag per topic the child has attempted at least once — name, current (derived) grade, and
 * mastery score together (019-per-topic-grade-progression FR-010/FR-011). Replaces the prior
 * single hardcoded "Addition mastery 0%" display: a lone percentage for one fixed topic stopped
 * being useful once grade is no longer a single, manually-chosen value. Renders nothing (not an
 * empty-state message) when the child hasn't attempted any topic yet.
 */
export function TopicMasteryTags({ childId }: TopicMasteryTagsProps) {
  const readMasterySignals = useMasterySignals();
  const signals = readMasterySignals(childId);
  const { currentGrade: schoolGrade } = useChildGrade(childId);
  const schoolGradeFloor = schoolGrade === "P" || schoolGrade === null ? 1 : schoolGrade;
  const { t, lang } = useTranslation();

  const attemptedCompetencies = allCompetencies.filter(
    (competency) => !isAliasedLegacyCompetency(competency.id) && signals.some((s) => s.competencyId === competency.id),
  );

  if (attemptedCompetencies.length === 0) return null;

  return (
    <div className="card topic-mastery-tags">
      {attemptedCompetencies.map((competency) => {
        const grade = deriveTopicGrade(signals, competency, schoolGradeFloor);
        const gradeMastery = computeGradeMastery(signals, competency.id, grade);
        const gradeLabel = competency.gradeCount <= 1 ? "P" : `G${grade}`;

        return (
          <div className="topic-mastery-tag" key={competency.id}>
            <span className="topic-mastery-tag-label">{skillLabelFor(competency.id, lang)}</span>
            <span className="topic-mastery-tag-grade">{gradeLabel}</span>
            <span className="topic-mastery-tag-score">
              {gradeMastery.percentage === "not-started"
                ? t("topicMasteryTags.notEnoughAttempts")
                : `${Math.round(gradeMastery.percentage)}%`}
            </span>
          </div>
        );
      })}
    </div>
  );
}
