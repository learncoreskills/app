import { useMemo } from "react";

import { skillsFrameworkDomains } from "../../skillsFramework.js";
import {
  skillsFrameworkSkillsByDomain,
  skillsFrameworkTierLabels,
  type SkillsFrameworkTier,
} from "../../skillsFrameworkSkills.js";
import { CompetencySubjectSection } from "./CompetencySubjectSection.js";

const TIER_ORDER: SkillsFrameworkTier[] = ["P", "G1", "G2", "G3", "G4", "G5"];

interface SubjectViewModel {
  domainKey: string;
  label: string;
  isTracked: boolean;
  tiers: Array<{ tier: SkillsFrameworkTier; tierLabel: string; skills: string[] }>;
}

function buildSubjects(): SubjectViewModel[] {
  return skillsFrameworkDomains.map((domain) => {
    const tiersForDomain = skillsFrameworkSkillsByDomain[domain.domainKey] ?? {};
    return {
      domainKey: domain.domainKey,
      label: domain.label,
      isTracked: domain.domainKey === "mathematics",
      tiers: TIER_ORDER.filter((tier) => tiersForDomain[tier] !== undefined).map((tier) => ({
        tier,
        tierLabel: skillsFrameworkTierLabels[tier],
        skills: tiersForDomain[tier]!,
      })),
    };
  });
}

/**
 * Parent-facing "what your child will learn" reference (013-competency-reference): every subject
 * from `docs/product/PRIMARY-SKILLS-FRAMEWORK.md`, collapsed by default (User Story 1), each
 * expandable into its grade-by-grade skill breakdown (User Story 2). Static reference content —
 * per the constitution's v1.6.0 exception, only mathematics is marked as reflecting real tracked
 * progress (User Story 3); every other subject is explicit reference-only context, independent of
 * any specific child's actual mastery data.
 */
export function CompetencyReference() {
  const subjects = useMemo(buildSubjects, []);

  return (
    <section className="competency-reference" aria-label="What your child will learn">
      <h2>What your child will learn</h2>
      <p className="competency-reference-intro">
        A subject-by-subject, grade-by-grade reference of the skills a child is typically expected
        to master by the end of primary school. Expand a subject to see its grade breakdown.
        Mathematics is the only subject this app currently tracks real progress for — every other
        subject below is general reference material, not this child&rsquo;s measured progress.
      </p>
      <div className="competency-subject-list">
        {subjects.map((subject) => (
          <CompetencySubjectSection
            key={subject.domainKey}
            domainKey={subject.domainKey}
            label={subject.label}
            isTracked={subject.isTracked}
            tiers={subject.tiers}
          />
        ))}
      </div>
    </section>
  );
}
