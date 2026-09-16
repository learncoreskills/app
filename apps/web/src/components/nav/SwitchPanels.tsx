import type { ChildProfile } from "@learncoreskills/profiles";
import type { Language } from "@learncoreskills/preferences";
import { useState } from "react";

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

function formatGrade(grade: ChildProfile["currentGrade"]): string {
  if (grade === null || grade === undefined) return "No grade set";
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
          title="Switch child"
        >
          <span aria-hidden="true">{profiles.length === 0 ? "👋" : "🧒"}</span>
          <span className="sr-only">Switch child</span>
        </button>

        <button
          className={`switch-panel-trigger${activePanelId === "language" ? " is-active" : ""}`}
          onClick={() => togglePanel("language")}
          aria-expanded={activePanelId === "language"}
          title="Switch language"
        >
          <span aria-hidden="true">🌐</span>
          <span className="sr-only">Switch language</span>
        </button>
      </div>

      {activePanelId === "kid" && (
        <div className="switch-panel switch-panel--kid">
          <div className="switch-panel-header">
            <h2>{profiles.length === 0 ? "Add your first child" : "Switch kid"}</h2>
            <button
              className="switch-panel-close"
              onClick={() => setActivePanelId(null)}
              aria-label="Close panel"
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
                      <span className="profile-grade-badge">{formatGrade(child.currentGrade)}</span>
                      {isActive ? (
                        <span className="active-badge">
                          <span aria-hidden="true">⭐</span> (active)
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
                          Switch to {child.alias}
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
                  Child's name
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
                  Grade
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
                  <option value="">Select grade...</option>
                  <option value="P">P (Pre-K)</option>
                  <option value="1">Grade 1</option>
                  <option value="2">Grade 2</option>
                  <option value="3">Grade 3</option>
                  <option value="4">Grade 4</option>
                  <option value="5">Grade 5</option>
                </select>
              </div>
              <button type="submit" className="btn">
                <span aria-hidden="true">➕ </span>Add child
              </button>
            </form>
          </div>
        </div>
      )}

      {activePanelId === "language" && (
        <div className="switch-panel switch-panel--language">
          <div className="switch-panel-header">
            <h2>Switch language</h2>
            <button
              className="switch-panel-close"
              onClick={() => setActivePanelId(null)}
              aria-label="Close panel"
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
