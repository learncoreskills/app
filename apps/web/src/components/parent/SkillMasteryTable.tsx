import { useTranslation } from "../../i18n/useTranslation.js";
import type { SkillTableRow } from "../../report/skillTable.js";

export interface SkillMasteryTableProps {
  rows: SkillTableRow[];
}

/**
 * Per-skill mastery table (016-advancement-report-table): one row per attempted competency, one
 * column per grade tier present across `rows` — a tier the child hasn't reached the "not-started"
 * threshold at yet renders blank, never "0%" (FR-006). Purely presentational; row/column data is
 * already shaped by `deriveSkillTableRows`.
 */
export function SkillMasteryTable({ rows }: SkillMasteryTableProps) {
  const { t } = useTranslation();
  const gradeCount = rows.reduce((max, row) => Math.max(max, row.grades.length), 0);
  const gradeNumbers = Array.from({ length: gradeCount }, (_, i) => i + 1);

  return (
    <table className="skill-mastery-table" aria-label={t("skillMasteryTable.ariaLabel")}>
      <thead>
        <tr>
          <th scope="col">{t("skillMasteryTable.subjectHeader")}</th>
          <th scope="col">{t("skillMasteryTable.skillHeader")}</th>
          {gradeNumbers.map((grade) => (
            <th scope="col" key={grade}>
              G{grade}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.competencyId}>
            <td>{row.subjectLabel}</td>
            <td>{row.skillLabel}</td>
            {gradeNumbers.map((grade) => {
              const entry = row.grades.find((g) => g.grade === grade);
              const percentage = entry?.percentage ?? null;
              return (
                <td key={grade}>{percentage === null ? "—" : `${Math.round(percentage)}%`}</td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
