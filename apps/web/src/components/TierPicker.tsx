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
    <div>
      <h2>Mental addition</h2>
      <label htmlFor="tier-select">Tier</label>
      <select
        id="tier-select"
        value={tier}
        onChange={(e) => setTier(Number(e.target.value) as Tier)}
      >
        {tiers.map((t) => (
          <option key={t} value={t}>
            Tier {t}
          </option>
        ))}
      </select>
      <button type="button" onClick={() => onStart(tier)}>
        Start session
      </button>
    </div>
  );
}
