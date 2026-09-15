import { useState } from "react";
import { BrowserRouter, Link, Route, Routes } from "react-router-dom";

import "./App.css";
import { BuildInfo } from "./components/BuildInfo.js";
import { BlogIndex } from "./components/docs/BlogIndex.js";
import { BlogPostPage } from "./components/docs/BlogPostPage.js";
import { DocPage } from "./components/docs/DocPage.js";
import { DocsIndex } from "./components/docs/DocsIndex.js";
import { DocsLayout } from "./components/docs/DocsLayout.js";
import { MasteryDisplay } from "./components/MasteryDisplay.js";
import { ParentArea } from "./components/parent/ParentArea.js";
import { PracticeSession } from "./components/PracticeSession.js";
import { ProfileManager } from "./components/ProfileManager.js";
import { TierPicker } from "./components/TierPicker.js";
import { getExerciseByKey, type Tier } from "./exercises.js";
import { useMastery } from "./hooks/useMastery.js";
import { useProfiles } from "./hooks/useProfiles.js";

type Screen = { name: "home" } | { name: "session"; exerciseKey: string; tier: Tier };

function PracticeApp() {
  const { children, activeChildId, createProfile, switchProfile } = useProfiles();
  const [screen, setScreen] = useState<Screen>({ name: "home" });
  const [selectedExerciseKey, setSelectedExerciseKey] = useState("addition");
  const [masteryRefreshToken, setMasteryRefreshToken] = useState(0);
  const allMastery = useMastery(activeChildId, masteryRefreshToken);
  const selectedExercise = getExerciseByKey(selectedExerciseKey);
  const mastery = allMastery?.find((m) => m.competencyId === selectedExercise.competency.id) ?? null;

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
        <nav className="app-header-links" aria-label="Parent and teacher links">
          <Link to="/docs" className="app-docs-link">
            Documentation
          </Link>
          <Link to="/parent" className="app-docs-link">
            Parent Area
          </Link>
        </nav>
      </header>

      <ProfileManager
        profiles={children}
        activeChildId={activeChildId}
        onCreate={createProfile}
        onSwitch={handleSwitchProfile}
      />

      {activeChildId !== null && (
        <section>
          <MasteryDisplay mastery={mastery} label={selectedExercise.label} />

          {screen.name === "home" && (
            <TierPicker
              selectedExerciseKey={selectedExerciseKey}
              onSelectExercise={setSelectedExerciseKey}
              onStart={(exerciseKey, tier) => setScreen({ name: "session", exerciseKey, tier })}
            />
          )}

          {screen.name === "session" && (
            <PracticeSession
              key={`${activeChildId}-${screen.exerciseKey}-${screen.tier}`}
              childId={activeChildId}
              exerciseKey={screen.exerciseKey}
              tier={screen.tier}
              onComplete={() => {
                setMasteryRefreshToken((t) => t + 1);
                setScreen({ name: "home" });
              }}
            />
          )}
        </section>
      )}

      <BuildInfo />
    </main>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<PracticeApp />} />
        <Route
          path="/docs"
          element={
            <DocsLayout>
              <DocsIndex />
            </DocsLayout>
          }
        />
        <Route
          path="/docs/:id"
          element={
            <DocsLayout>
              <DocPage />
            </DocsLayout>
          }
        />
        <Route
          path="/blog"
          element={
            <DocsLayout>
              <BlogIndex />
            </DocsLayout>
          }
        />
        <Route
          path="/blog/:id"
          element={
            <DocsLayout>
              <BlogPostPage />
            </DocsLayout>
          }
        />
        <Route path="/parent" element={<ParentArea />} />
      </Routes>
    </BrowserRouter>
  );
}
