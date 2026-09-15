import { listChildProfiles, setChildGrade } from "@learncoreskills/profiles";
import { useEffect, useState } from "react";

export interface UseChildGradeResult {
  /** null when no profile matches childId, or when the matching profile has no grade set yet. */
  currentGrade: "P" | 1 | 2 | 3 | 4 | 5 | null;
  setGrade: (grade: "P" | 1 | 2 | 3 | 4 | 5) => void;
}

function readGrade(childId: string | null): "P" | 1 | 2 | 3 | 4 | 5 | null {
  if (childId === null) return null;
  const profile = listChildProfiles(window.localStorage).find((c) => c.id === childId);
  return profile?.currentGrade ?? null;
}

/**
 * Reads and writes the given child's current grade (012-progression-radar-chart FR-001/FR-002;
 * "P" added by 017-baseline-mastery-tracking for the pre-school baseline tier). Mirrors
 * `useProfiles`'s local-state-plus-storage-write shape.
 */
export function useChildGrade(childId: string | null): UseChildGradeResult {
  const [currentGrade, setCurrentGrade] = useState<"P" | 1 | 2 | 3 | 4 | 5 | null>(() =>
    readGrade(childId),
  );

  // Re-reads whenever the active child changes (e.g. a parent switches profiles) — the initial
  // useState above only covers first mount.
  useEffect(() => {
    setCurrentGrade(readGrade(childId));
  }, [childId]);

  function setGrade(grade: "P" | 1 | 2 | 3 | 4 | 5): void {
    if (childId === null) return;
    setChildGrade(window.localStorage, childId, grade);
    setCurrentGrade(grade);
  }

  return { currentGrade, setGrade };
}
