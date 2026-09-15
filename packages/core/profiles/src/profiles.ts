import type { ChildProfile, KeyValueStore, ProfilesState } from "./types.js";

const STORAGE_KEY = "learncoreskills.profiles";

function readState(store: KeyValueStore): ProfilesState {
  const raw = store.getItem(STORAGE_KEY);
  if (!raw) return { children: [], activeChildId: null };
  return JSON.parse(raw) as ProfilesState;
}

function writeState(store: KeyValueStore, state: ProfilesState): void {
  store.setItem(STORAGE_KEY, JSON.stringify(state));
}

/**
 * Creates a new child profile with the given alias (required, non-empty) and persists it. The
 * first child ever created automatically becomes the active profile. Throws if alias is
 * empty/whitespace-only. No payment/upgrade check of any kind.
 *
 * `grade`, when given, sets the child's school grade at creation time (same value `setChildGrade`
 * writes) — a parent can set it here instead of only afterwards.
 */
export function createChildProfile(
  store: KeyValueStore,
  alias: string,
  grade?: "P" | 1 | 2 | 3 | 4 | 5,
): ChildProfile {
  if (alias.trim().length === 0) {
    throw new Error("alias is required");
  }

  const state = readState(store);
  const child: ChildProfile = {
    id: crypto.randomUUID(),
    alias,
    createdAt: Date.now(),
    currentGrade: grade ?? null,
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
