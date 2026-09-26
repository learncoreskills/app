import type { ChildProfile, KeyValueStore, ProfilesState, SchoolGrade } from "./types.js";

const STORAGE_KEY = "learncoreskills.profiles";

function readState(store: KeyValueStore): ProfilesState {
  const raw = store.getItem(STORAGE_KEY);
  if (!raw) return { children: [], activeChildId: null };
  return JSON.parse(raw) as ProfilesState;
}

function writeState(store: KeyValueStore, state: ProfilesState): void {
  store.setItem(STORAGE_KEY, JSON.stringify(state));
}

const MAX_BIRTH_YEAR_AGE = 20;

/**
 * Derives the school grade from a birth year (044-birth-year-grade). The school year starts on
 * 1 September; grade = school-year start − birth year − 5, so Grade 1 is the year a child turns 6.
 * 0 or less is the pre-school "P" tier; above 5 is capped at Grade 5.
 */
export function deriveSchoolGrade(birthYear: number, today: Date = new Date()): SchoolGrade {
  const schoolYearStart = today.getMonth() >= 8 ? today.getFullYear() : today.getFullYear() - 1;
  const grade = schoolYearStart - birthYear - 5;
  if (grade <= 0) return "P";
  if (grade > 5) return 5;
  return grade as SchoolGrade;
}

/** True for a whole year that is not in the future and not more than 20 years back. */
export function isValidBirthYear(year: number, today: Date = new Date()): boolean {
  const current = today.getFullYear();
  return Number.isInteger(year) && year <= current && year >= current - MAX_BIRTH_YEAR_AGE;
}

/**
 * The child's school grade: derived from `birthYear` when set, else the legacy stored
 * `currentGrade`, else null (not set).
 */
export function resolveSchoolGrade(
  profile: Pick<ChildProfile, "birthYear" | "currentGrade">,
  today: Date = new Date(),
): SchoolGrade | null {
  if (profile.birthYear != null) return deriveSchoolGrade(profile.birthYear, today);
  return profile.currentGrade ?? null;
}

/**
 * Creates a new child profile with the given alias (required, non-empty) and persists it. The
 * first child ever created automatically becomes the active profile. Throws if alias is
 * empty/whitespace-only. No payment/upgrade check of any kind.
 *
 * `birthYear`, when given, is stored on the profile (044-birth-year-grade) and must be valid
 * (`isValidBirthYear`); the school grade is derived from it. Throws if it is invalid.
 */
export function createChildProfile(
  store: KeyValueStore,
  alias: string,
  birthYear?: number,
): ChildProfile {
  if (alias.trim().length === 0) {
    throw new Error("alias is required");
  }
  if (birthYear !== undefined && !isValidBirthYear(birthYear)) {
    throw new Error(`invalid birth year: ${birthYear}`);
  }

  const state = readState(store);
  const child: ChildProfile = {
    id: crypto.randomUUID(),
    alias,
    createdAt: Date.now(),
    birthYear: birthYear ?? null,
  };

  writeState(store, {
    children: [...state.children, child],
    activeChildId: state.activeChildId ?? child.id,
  });

  return child;
}

/**
 * Writes `profile` into the profile list, replacing the existing entry with the same `id` if one
 * exists, otherwise appending it. Used by child import (011-parent-area-export-import) to
 * recreate/restore a profile with a specific, already-known id — unlike `createChildProfile`,
 * which always mints a fresh one. If this is the first profile ever on this device, it becomes
 * the active profile (same rule `createChildProfile` applies); an existing active profile is
 * never changed by an upsert.
 */
export function upsertChildProfile(store: KeyValueStore, profile: ChildProfile): void {
  const state = readState(store);
  const index = state.children.findIndex((c) => c.id === profile.id);
  const children =
    index === -1
      ? [...state.children, profile]
      : state.children.map((c, i) => (i === index ? profile : c));

  writeState(store, {
    children,
    activeChildId: state.activeChildId ?? profile.id,
  });
}

/** Returns every child profile on this device, in creation order. */
export function listChildProfiles(store: KeyValueStore): ChildProfile[] {
  return readState(store).children;
}

/** Returns the currently-active child's id, or null if no profile exists yet. */
export function getActiveChildId(store: KeyValueStore): string | null {
  return readState(store).activeChildId;
}

/** Switches the active profile. Throws if childId does not match an existing profile. */
export function switchActiveChild(store: KeyValueStore, childId: string): void {
  const state = readState(store);
  if (!state.children.some((c) => c.id === childId)) {
    throw new Error(`no such child profile: ${childId}`);
  }
  writeState(store, { ...state, activeChildId: childId });
}

/**
 * Sets (or changes) the given child's current grade (012-progression-radar-chart FR-001). Throws
 * if childId does not match an existing profile, same convention as switchActiveChild.
 */
export function setChildGrade(
  store: KeyValueStore,
  childId: string,
  grade: "P" | 1 | 2 | 3 | 4 | 5,
): void {
  const state = readState(store);
  const index = state.children.findIndex((c) => c.id === childId);
  if (index === -1) {
    throw new Error(`no such child profile: ${childId}`);
  }
  const children = state.children.map((c, i) => (i === index ? { ...c, currentGrade: grade } : c));
  writeState(store, { ...state, children });
}

/**
 * Sets (or changes) the given child's year of birth (044-birth-year-grade). Throws if childId
 * does not match an existing profile or the year is invalid.
 */
export function setChildBirthYear(store: KeyValueStore, childId: string, birthYear: number): void {
  if (!isValidBirthYear(birthYear)) {
    throw new Error(`invalid birth year: ${birthYear}`);
  }
  const state = readState(store);
  const index = state.children.findIndex((c) => c.id === childId);
  if (index === -1) {
    throw new Error(`no such child profile: ${childId}`);
  }
  const children = state.children.map((c, i) => (i === index ? { ...c, birthYear } : c));
  writeState(store, { ...state, children });
}

/** Sets the picture (emoji) the given child chose for their profile. Throws if childId is unknown. */
export function setChildAvatar(store: KeyValueStore, childId: string, avatar: string): void {
  const state = readState(store);
  const index = state.children.findIndex((c) => c.id === childId);
  if (index === -1) {
    throw new Error(`no such child profile: ${childId}`);
  }
  const children = state.children.map((c, i) => (i === index ? { ...c, avatar } : c));
  writeState(store, { ...state, children });
}

/**
 * Removes the given child's profile (043-delete-child-profile). If it was the active profile, the
 * first remaining child becomes active, or none if it was the last. Throws if childId does not
 * match an existing profile. Deleting the child's stored progress is the caller's job — this only
 * owns the profile list.
 */
export function deleteChildProfile(store: KeyValueStore, childId: string): void {
  const state = readState(store);
  if (!state.children.some((c) => c.id === childId)) {
    throw new Error(`no such child profile: ${childId}`);
  }
  const children = state.children.filter((c) => c.id !== childId);
  const activeChildId =
    state.activeChildId === childId ? (children[0]?.id ?? null) : state.activeChildId;
  writeState(store, { children, activeChildId });
}
