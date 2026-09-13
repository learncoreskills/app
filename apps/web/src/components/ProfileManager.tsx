import type { ChildProfile } from "@learncoreskills/profiles";
import { useState } from "react";

export interface ProfileManagerProps {
  profiles: ChildProfile[];
  activeChildId: string | null;
  onCreate: (alias: string) => void;
  onSwitch: (childId: string) => void;
}

export function ProfileManager({ profiles, activeChildId, onCreate, onSwitch }: ProfileManagerProps) {
  const [alias, setAlias] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (alias.trim().length === 0) return;
    onCreate(alias);
    setAlias("");
  }

  return (
    <div>
      <h2>{profiles.length === 0 ? "Add your first child" : "Children"}</h2>
      <form onSubmit={handleSubmit}>
        <label htmlFor="alias-input">Child's name</label>
        <input
          id="alias-input"
          type="text"
          value={alias}
          onChange={(e) => setAlias(e.target.value)}
        />
        <button type="submit">Add child</button>
      </form>
      {profiles.length > 0 && (
        <ul>
          {profiles.map((child) => (
            <li key={child.id}>
              {child.alias}
              {child.id === activeChildId ? (
                " (active)"
              ) : (
                <button type="button" onClick={() => onSwitch(child.id)}>
                  Switch to {child.alias}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
