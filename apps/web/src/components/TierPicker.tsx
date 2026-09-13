import type { Tier } from "@learncoreskills/mental-addition";
import { useState } from "react";

import { mentalAdditionCompetency } from "../curriculum.js";

export interface TierPickerProps {
  onStart: (tier: Tier) => void;
}

export function TierPicker({ onStart }: TierPickerProps) {
  const [tier, setTier] = useState<Tier>(1);
  const tiers = Array.from(
    { length: mentalAdditionCompetency.tierCount },
    (_, i) => (i + 1) as Tier,
  );

  return (
    <div className="card">
      <h2 className="card-title">
        <span aria-hidden="true">➕</span>Mental addition
      </h2>
      <div className="field">
        <label htmlFor="tier-select" className="field-label">
          Tier
        </label>
        <select
          id="tier-select"
          className="select-input"
          value={tier}
          onChange={(e) => setTier(Number(e.target.value) as Tier)}
        >
          {tiers.map((t) => (
            <option key={t} value={t}>
              Tier {t}
            </option>
          ))}
        </select>
      </div>
      <button type="button" className="btn btn-teal btn-lg" onClick={() => onStart(tier)}>
        <span aria-hidden="true">🚀 </span>Start session
      </button>
    </div>
  );
}
