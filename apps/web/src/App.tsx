import type { Tier } from "@learncoreskills/mental-addition";
import { useState } from "react";

import "./App.css";
import { MasteryDisplay } from "./components/MasteryDisplay.js";
import { PracticeSession } from "./components/PracticeSession.js";
import { ProfileManager } from "./components/ProfileManager.js";
import { TierPicker } from "./components/TierPicker.js";
import { useMastery } from "./hooks/useMastery.js";
import { useProfiles } from "./hooks/useProfiles.js";

type Screen = { name: "home" } | { name: "session"; tier: Tier };

export function App() {
  const { children, activeChildId, createProfile, switchProfile } = useProfiles();
  const [screen, setScreen] = useState<Screen>({ name: "home" });
  const [masteryRefreshToken, setMasteryRefreshToken] = useState(0);
  const mastery = useMastery(activeChildId, masteryRefreshToken);

  function handleSwitchProfile(childId: string): void {
    switchProfile(childId);
    setScreen({ name: "home" });
  }

  return (
    <main className="app-shell">
      <header className="app-header">
        <span className="app-mascot" aria-hidden="true">
          🦉
        </span>
        <h1 className="app-title">Learn Core Skills</h1>
      </header>

      <ProfileManager
        profiles={children}
        activeChildId={activeChildId}
        onCreate={createProfile}
        onSwitch={handleSwitchProfile}
      />

      {activeChildId !== null && (
        <section>
          <MasteryDisplay mastery={mastery} />

          {screen.name === "home" && (
            <TierPicker onStart={(tier) => setScreen({ name: "session", tier })} />
          )}

          {screen.name === "session" && (
            <PracticeSession
              key={`${activeChildId}-${screen.tier}`}
              childId={activeChildId}
              tier={screen.tier}
              onComplete={() => {
                setMasteryRefreshToken((t) => t + 1);
                setScreen({ name: "home" });
              }}
            />
          )}
        </section>
      )}
    </main>
  );
}
