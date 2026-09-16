import type { ChildProfile } from "@learncoreskills/profiles";
import type { Language } from "@learncoreskills/preferences";
import { useState } from "react";

import { useTranslation } from "../../i18n/useTranslation.js";
import { LanguageFlagControl } from "./LanguageFlagControl.js";

export interface SwitchPanelsProps {
  profiles: ChildProfile[];
  activeChildId: string | null;
  onSwitchKid: (childId: string) => void;
  onCreateKid: (alias: string, grade?: "P" | 1 | 2 | 3 | 4 | 5) => void;
  language: Language;
  setLanguage: (language: Language) => void;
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

export function SwitchPanels({
  profiles,
  activeChildId,
  onSwitchKid,
  onCreateKid,
  language,
  setLanguage,
}: SwitchPanelsProps) {
  const [activePanelId, setActivePanelId] = useState<"kid" | "language" | null>(null);
  const [alias, setAlias] = useState("");
  const [newChildGrade, setNewChildGrade] = useState<"P" | 1 | 2 | 3 | 4 | 5 | null>(null);
  const { t } = useTranslation();

  function togglePanel(panelId: "kid" | "language") {
    setActivePanelId(activePanelId === panelId ? null : panelId);
  }

  function handleCreateKid(e: React.FormEvent) {
    e.preventDefault();
    if (alias.trim().length === 0) return;
    if (newChildGrade === null) {
      onCreateKid(alias);
    } else {
      onCreateKid(alias, newChildGrade);
    }
    setAlias("");
    setNewChildGrade(null);
    // Close the panel after creating a child
    setActivePanelId(null);
  }

  return (
    <>
      {activePanelId && (
        <div className="switch-panel-overlay" onClick={() => setActivePanelId(null)} />
      )}

      <div className="switch-panels-triggers">
        <button
          className={`switch-panel-trigger${activePanelId === "kid" ? " is-active" : ""}`}
          onClick={() => togglePanel("kid")}
          aria-expanded={activePanelId === "kid"}
          title={t("switchPanels.switchChildTitle")}
        >
          <span aria-hidden="true">{profiles.length === 0 ? "👋" : "🧒"}</span>
          <span className="sr-only">{t("switchPanels.switchChildTitle")}</span>
        </button>

        <button
          className={`switch-panel-trigger${activePanelId === "language" ? " is-active" : ""}`}
          onClick={() => togglePanel("language")}
          aria-expanded={activePanelId === "language"}
          title={t("switchPanels.switchLanguageTitle")}
        >
          <span aria-hidden="true">🌐</span>
          <span className="sr-only">{t("switchPanels.switchLanguageTitle")}</span>
        </button>
      </div>

      {activePanelId === "kid" && (
        <div className="switch-panel switch-panel--kid">
          <div className="switch-panel-header">
            <h2>
              {profiles.length === 0
                ? t("switchKidCard.addFirstChildHeading")
                : t("switchKidCard.switchKidHeading")}
            </h2>
            <button
              className="switch-panel-close"
              onClick={() => setActivePanelId(null)}
              aria-label={t("switchPanels.closePanel")}
            >
              ✕
            </button>
          </div>

          <div className="switch-panel-body">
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
                        <button
                          type="button"
                          className="btn btn-ghost"
                          onClick={() => {
                            onSwitchKid(child.id);
                            setActivePanelId(null);
                          }}
                        >
                          {t("switchKidCard.switchTo", { alias: child.alias })}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}

            <form onSubmit={handleCreateKid} className="form-row">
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
                      setNewChildGrade(
                        (value === "P" ? "P" : parseInt(value)) as "P" | 1 | 2 | 3 | 4 | 5
                      );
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
        </div>
      )}

      {activePanelId === "language" && (
        <div className="switch-panel switch-panel--language">
          <div className="switch-panel-header">
            <h2>{t("switchLanguageCard.heading")}</h2>
            <button
              className="switch-panel-close"
              onClick={() => setActivePanelId(null)}
              aria-label={t("switchPanels.closePanel")}
            >
              ✕
            </button>
          </div>

          <div className="switch-panel-body">
            <LanguageFlagControl language={language} setLanguage={setLanguage} />
          </div>
        </div>
      )}
    </>
  );
}
