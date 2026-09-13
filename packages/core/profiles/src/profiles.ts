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
 */
export function createChildProfile(store: KeyValueStore, alias: string): ChildProfile {
  if (alias.trim().length === 0) {
    throw new Error("alias is required");
  }

  const state = readState(store);
  const child: ChildProfile = {
    id: crypto.randomUUID(),
    alias,
    createdAt: Date.now(),
  };

  writeState(store, {
    children: [...state.children, child],
    activeChildId: state.activeChildId ?? child.id,
  });

  return child;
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
