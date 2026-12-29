import { isValidBirthYear, resolveSchoolGrade, type ChildProfile } from "@learncoreskills/profiles";
import { useState } from "react";

import { useTranslation } from "../i18n/useTranslation.js";
import { Owl } from "./sea/drawings/shapes.js";
import { AVATARS, AVATAR_COLORS, avatarFor, pickFor } from "./avatar.js";

export interface SwitchKidCardProps {
  profiles: ChildProfile[];
  activeChildId: string | null;
  onCreate: (alias: string, birthYear?: number) => void;
  onSwitch: (childId: string) => void;
  onSetAvatar?: (childId: string, avatar: string) => void;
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
export function SwitchKidCard({
  profiles,
  activeChildId,
  onCreate,
  onSwitch,
  onSetAvatar,
}: SwitchKidCardProps) {
  const [pickerChildId, setPickerChildId] = useState<string | null>(null);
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
        <Owl className="card-title-owl" />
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
                <button
                  type="button"
                  className="avatar-circle avatar-button"
                  style={{ background: pickFor(child.id, AVATAR_COLORS) }}
                  aria-label={t("switchKidCard.pickPicture", { alias: child.alias })}
                  aria-expanded={pickerChildId === child.id}
                  disabled={onSetAvatar === undefined}
                  onClick={() => setPickerChildId(pickerChildId === child.id ? null : child.id)}
                >
                  <span aria-hidden="true">{avatarFor(child)}</span>
                </button>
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
      {pickerChildId !== null && onSetAvatar !== undefined && (
        <div className="avatar-picker" role="group" aria-label={t("switchKidCard.choosePicture")}>
          {AVATARS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              className="avatar-option"
              aria-label={emoji}
              onClick={() => {
                onSetAvatar(pickerChildId, emoji);
                setPickerChildId(null);
              }}
            >
              {emoji}
            </button>
          ))}
        </div>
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
