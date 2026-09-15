import type { SkillsFrameworkTier } from "../../skillsFrameworkSkills.js";

export interface CompetencySubjectSectionProps {
  domainKey: string;
  label: string;
  isTracked: boolean;
  tiers: Array<{
    tier: SkillsFrameworkTier;
    tierLabel: string;
    skills: string[];
  }>;
}

/**
 * One subject's expand/collapse body (013-competency-reference User Story 2): a `<details>` per
 * subject, its grade tiers rendered in the order `CompetencyReference` already sorted them in —
 * `tiers` never includes an empty grade (data-model.md), so there is nothing to filter here.
 */
export function CompetencySubjectSection({
  domainKey,
  label,
  isTracked,
  tiers,
}: CompetencySubjectSectionProps) {
  return (
    <details className="competency-subject" data-domain={domainKey}>
      <summary className="competency-subject-summary">
        <span className="competency-subject-label">{label}</span>
        <span
          className={
            isTracked ? "competency-badge competency-badge-tracked" : "competency-badge competency-badge-reference"
          }
        >
          {isTracked ? "Tracked in this app" : "Reference only — not tracked"}
        </span>
      </summary>
      <div className="competency-subject-body">
        {tiers.map(({ tier, tierLabel, skills }) => (
          <div className="competency-tier" key={tier}>
            <h4 className="competency-tier-label">{tierLabel}</h4>
            <ul className="competency-skill-list">
              {skills.map((skill) => (
                <li key={skill}>{skill}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </details>
  );
}
