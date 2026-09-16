import type { ChildProfile } from "@learncoreskills/profiles";
import { useState } from "react";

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

function formatGrade(grade: ChildProfile["currentGrade"]): string {
  if (grade === null || grade === undefined) return "No grade set";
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
        {profiles.length === 0 ? "Add your first child" : "Switch kid"}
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
                <span className="profile-grade-badge">{formatGrade(child.currentGrade)}</span>
                {isActive ? (
                  <span className="active-badge">
                    <span aria-hidden="true">⭐</span> (active)
                  </span>
                ) : (
                  <button type="button" className="btn btn-ghost" onClick={() => onSwitch(child.id)}>
                    Switch to {child.alias}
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
                setNewChildGrade((value === "P" ? "P" : parseInt(value)) as "P" | 1 | 2 | 3 | 4 | 5);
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
  );
}
