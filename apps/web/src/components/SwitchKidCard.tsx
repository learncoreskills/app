import { isValidBirthYear, resolveSchoolGrade, type ChildProfile } from "@learncoreskills/profiles";
import { useState } from "react";

import { useTranslation } from "../i18n/useTranslation.js";

export interface SwitchKidCardProps {
  profiles: ChildProfile[];
  activeChildId: string | null;
  onCreate: (alias: string, birthYear?: number) => void;
  onSwitch: (childId: string) => void;
}

const AVATARS = ["🐵", "🐸", "🦊", "🐼", "🐯", "🐨", "🐰", "🦁", "🐷", "🐙"];
const AVATAR_COLORS = [
  "#ff8a3d",
  "#3fa9f5",
  "#3ecf6e",
  "#ff6f9c",
  "#7c4dff",
  "#00c2a8",
  "#ffc93c",
];

function pickFor(id: string, palette: string[]): string {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) % 997;
  return palette[hash % palette.length]!;
}

function formatGrade(child: ChildProfile, noGradeSetLabel: string): string {
  if (child.birthYear != null) return String(child.birthYear);
  const grade = resolveSchoolGrade(child);
  if (grade === null || grade === undefined) return noGradeSetLabel;
  return grade === "P" ? "P" : `G${grade}`;
}

/** 023-persistent-nav-menu (menu-restructure amendment, FR-006/FR-007/FR-016): the home-page card
 *  reached from AppNav's "Switch kid" link, replacing the former SwitchKidPanel in-menu popover.
 *  Same child list/switch/create fields and validation as before (FR-007's "without duplicating
 *  that logic"), styled like the existing Subjects card (`.card`/`.card-title`) instead of a
 *  `role="dialog"` popover, and always rendered inline on the home page rather than conditionally
 *  opened. */
export function SwitchKidCard({ profiles, activeChildId, onCreate, onSwitch }: SwitchKidCardProps) {
  const [alias, setAlias] = useState("");
  const [birthYear, setBirthYear] = useState("");
  const [birthYearInvalid, setBirthYearInvalid] = useState(false);
  const { t } = useTranslation();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (alias.trim().length === 0) return;
    const trimmedYear = birthYear.trim();
    if (trimmedYear === "") {
      onCreate(alias);
    } else {
      const year = Number(trimmedYear);
      if (!isValidBirthYear(year)) {
        setBirthYearInvalid(true);
        return;
      }
      onCreate(alias, year);
    }
    setAlias("");
    setBirthYear("");
    setBirthYearInvalid(false);
  }

  return (
    <div id="switch-kid" className="card">
      <h2 className="card-title">
        <span aria-hidden="true">{profiles.length === 0 ? "👋" : "🧒"}</span>
        {profiles.length === 0
          ? t("switchKidCard.addFirstChildHeading")
          : t("switchKidCard.switchKidHeading")}
      </h2>

      {profiles.length > 0 && (
        <ul className="profile-list">
          {profiles.map((child) => {
            const isActive = child.id === activeChildId;
            return (
              <li key={child.id} className={`profile-chip${isActive ? " is-active" : ""}`}>
                <span
                  className="avatar-circle"
                  style={{ background: pickFor(child.id, AVATAR_COLORS) }}
                  aria-hidden="true"
                >
                  {pickFor(child.id, AVATARS)}
                </span>
                <span className="profile-name">{child.alias}</span>
                <span className="profile-grade-badge">
                  {formatGrade(child,t("switchKidCard.noGradeSet"))}
                </span>
                {isActive ? (
                  <span className="active-badge">
                    <span aria-hidden="true">⭐</span> {t("switchKidCard.activeLabel")}
                  </span>
                ) : (
                  <button type="button" className="btn btn-ghost" onClick={() => onSwitch(child.id)}>
                    {t("switchKidCard.switchTo", { alias: child.alias })}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <form onSubmit={handleSubmit} className="form-row">
        <div className="field">
          <label htmlFor="switch-kid-alias-input" className="field-label">
            {t("switchKidCard.childNameLabel")}
          </label>
          <input
            id="switch-kid-alias-input"
            type="text"
            className="text-input"
            value={alias}
            onChange={(e) => setAlias(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="switch-kid-birth-year-input" className="field-label">
            {t("switchKidCard.birthYearLabel")}
          </label>
          <input
            id="switch-kid-birth-year-input"
            type="text"
            inputMode="numeric"
            className="text-input"
            placeholder={t("switchKidCard.birthYearHint")}
            value={birthYear}
            aria-invalid={birthYearInvalid}
            onChange={(e) => setBirthYear(e.target.value)}
          />
          {birthYearInvalid && <p role="alert">{t("birthYearInput.invalidYear")}</p>}
        </div>
        <button type="submit" className="btn">
          <span aria-hidden="true">➕ </span>
          {t("switchKidCard.addChild")}
        </button>
      </form>
    </div>
  );
}
