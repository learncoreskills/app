import {
  listChildProfiles,
  resolveSchoolGrade,
  setChildBirthYear,
  type SchoolGrade,
} from "@learncoreskills/profiles";
import { useEffect, useState } from "react";

export interface UseChildGradeResult {
  /** null when no profile matches childId, or when the matching profile has neither a birth year nor a legacy grade. */
  currentGrade: SchoolGrade | null;
  birthYear: number | null;
  setBirthYear: (birthYear: number) => void;
}

interface GradeState {
  currentGrade: SchoolGrade | null;
  birthYear: number | null;
}

function readState(childId: string | null): GradeState {
  if (childId === null) return { currentGrade: null, birthYear: null };
  const profile = listChildProfiles(window.localStorage).find((c) => c.id === childId);
  if (!profile) return { currentGrade: null, birthYear: null };
  return { currentGrade: resolveSchoolGrade(profile), birthYear: profile.birthYear ?? null };
}

/**
 * Reads the given child's school grade — derived from their birth year, falling back to a legacy
 * stored grade (044-birth-year-grade) — and writes their birth year. Mirrors `useProfiles`'s
 * local-state-plus-storage-write shape.
 */
export function useChildGrade(childId: string | null): UseChildGradeResult {
  const [state, setState] = useState<GradeState>(() => readState(childId));

  // Re-reads whenever the active child changes (e.g. a parent switches profiles) — the initial
  // useState above only covers first mount.
  useEffect(() => {
    setState(readState(childId));
  }, [childId]);

  function setBirthYear(birthYear: number): void {
    if (childId === null) return;
    setChildBirthYear(window.localStorage, childId, birthYear);
    setState(readState(childId));
  }

  return { ...state, setBirthYear };
}
