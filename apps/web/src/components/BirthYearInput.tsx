import { isValidBirthYear, type SchoolGrade } from "@learncoreskills/profiles";
import { useState } from "react";

import { useTranslation } from "../i18n/useTranslation.js";

export interface BirthYearInputProps {
  /** The child's school grade as currently resolved (derived from the birth year, or legacy), or null if not set. */
  currentGrade: SchoolGrade | null;
  birthYear: number | null;
  onSave: (birthYear: number) => void;
  /** Text shown above the input while no grade is known yet. Defaults to the Parent Area's progression-chart framing. */
  unsetPrompt?: string;
}

/**
 * Lets a parent set or change a child's year of birth (044-birth-year-grade), from which the
 * school grade is derived. Replaces the former grade picker: rendered by `AdvancementReport` in
 * the Parent Area, where saving also updates the progression radar via `useChildGrade`. An
 * invalid year shows an inline message and saves nothing.
 */
export function BirthYearInput({ currentGrade, birthYear, onSave, unsetPrompt }: BirthYearInputProps) {
  const { t } = useTranslation();
  const [value, setValue] = useState(birthYear === null ? "" : String(birthYear));
  const [invalid, setInvalid] = useState(false);
  const resolvedUnsetPrompt = unsetPrompt ?? t("birthYearInput.unsetPrompt");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const year = Number(value.trim());
    if (value.trim() === "" || !isValidBirthYear(year)) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    onSave(year);
  }

  return (
    <form
      className="card birth-year-input"
      aria-label={t("birthYearInput.ariaLabel")}
      onSubmit={handleSubmit}
    >
      <p>
        {currentGrade === null
          ? resolvedUnsetPrompt
          : `${t("birthYearInput.currentGradeLabel")} ${currentGrade === "P" ? "P" : `G${currentGrade}`}`}
      </p>
      <div className="form-row">
        <div className="field">
          <label htmlFor="birth-year-input" className="field-label">
            {t("birthYearInput.yearLabel")}
          </label>
          <input
            id="birth-year-input"
            type="text"
            inputMode="numeric"
            className="text-input"
            value={value}
            aria-invalid={invalid}
            onChange={(e) => setValue(e.target.value)}
          />
        </div>
        <button type="submit" className="btn">
          {t("birthYearInput.save")}
        </button>
      </div>
      {currentGrade !== null && birthYear === null && <p>{t("birthYearInput.legacyPrompt")}</p>}
      {invalid && <p role="alert">{t("birthYearInput.invalidYear")}</p>}
    </form>
  );
}
