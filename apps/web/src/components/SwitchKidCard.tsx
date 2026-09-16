import type { ChildProfile } from "@learncoreskills/profiles";
import { useState } from "react";

import { useTranslation } from "../i18n/useTranslation.js";

export interface SwitchKidCardProps {
  profiles: ChildProfile[];
  activeChildId: string | null;
  onCreate: (alias: string, grade?: "P" | 1 | 2 | 3 | 4 | 5) => void;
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

function formatGrade(grade: ChildProfile["currentGrade"], noGradeSetLabel: string): string {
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
  const [newChildGrade, setNewChildGrade] = useState<"P" | 1 | 2 | 3 | 4 | 5 | null>(null);
  const { t } = useTranslation();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (alias.trim().length === 0) return;
    if (newChildGrade === null) {
      onCreate(alias);
    } else {
      onCreate(alias, newChildGrade);
    }
    setAlias("");
    setNewChildGrade(null);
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
                  {formatGrade(child.currentGrade, t("switchKidCard.noGradeSet"))}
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
          <label htmlFor="switch-kid-grade-select" className="field-label">
            {t("switchKidCard.gradeLabel")}
          </label>
          <select
            id="switch-kid-grade-select"
            className="text-input"
            value={newChildGrade ?? ""}
            onChange={(e) => {
              const value = e.target.value;
              if (value === "") {
                setNewChildGrade(null);
              } else {
                setNewChildGrade((value === "P" ? "P" : parseInt(value)) as "P" | 1 | 2 | 3 | 4 | 5);
              }
            }}
          >
            <option value="">{t("switchKidCard.selectGradePlaceholder")}</option>
            <option value="P">{t("switchKidCard.gradePreK")}</option>
            <option value="1">{t("switchKidCard.grade1")}</option>
            <option value="2">{t("switchKidCard.grade2")}</option>
            <option value="3">{t("switchKidCard.grade3")}</option>
            <option value="4">{t("switchKidCard.grade4")}</option>
            <option value="5">{t("switchKidCard.grade5")}</option>
          </select>
        </div>
        <button type="submit" className="btn">
          <span aria-hidden="true">➕ </span>
          {t("switchKidCard.addChild")}
        </button>
      </form>
    </div>
  );
}
