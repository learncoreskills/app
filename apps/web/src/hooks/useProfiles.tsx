import {
  createChildProfile,
  deleteChildProfile,
  getActiveChildId,
  listChildProfiles,
  setChildAvatar,
  switchActiveChild,
  type ChildProfile,
} from "@learncoreskills/profiles";
import { deleteChildProgress } from "@learncoreskills/progress-store";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import { leave } from "../community/client.js";
import { GUEST_ID, adoptGuestProgress } from "../storage/guest.js";
import { disableSignals } from "../storage/practiceSignals.js";
import { clear, hydrateProgress } from "../storage/progressCache.js";
import { deleteQuest } from "../storage/quest.js";

export interface UseProfilesResult {
  children: ChildProfile[];
  activeChildId: string | null;
  createProfile: (alias: string, birthYear?: number) => void;
  switchProfile: (childId: string) => void;
  setAvatar: (childId: string, avatar: string) => void;
  deleteProfile: (childId: string) => Promise<void>;
  refresh: () => void;
}

/** Backing implementation for the provider below — do not call this directly from a component;
 *  every consumer must share the single instance ProfilesProvider creates, or a write made
 *  through one component's copy (e.g. adding a child in SwitchKidCard) silently fails to reach
 *  another's (e.g. AppNav's child-name display, or HomePage's subjects list) since each `useState`
 *  call would otherwise own an independent copy of the same localStorage-backed state. */
function useProfilesState(): UseProfilesResult {
  const [profileChildren, setChildren] = useState<ChildProfile[]>(() =>
    listChildProfiles(window.localStorage),
  );
  const [activeChildId, setActiveChildId] = useState<string | null>(() =>
    getActiveChildId(window.localStorage),
  );

  // Load the active child's history from IndexedDB at start and whenever the child changes.
  useEffect(() => {
    void hydrateProgress(activeChildId ?? GUEST_ID);
  }, [activeChildId]);

  /** Re-reads both pieces of state from storage — used after a write made outside this hook (e.g. a child import). */
  function refresh(): void {
    setChildren(listChildProfiles(window.localStorage));
    setActiveChildId(getActiveChildId(window.localStorage));
  }

  function createProfile(alias: string, birthYear?: number): void {
    const first = listChildProfiles(window.localStorage).length === 0;
    createChildProfile(window.localStorage, alias, birthYear);
    const created = getActiveChildId(window.localStorage);
    if (first && created !== null) void adoptGuestProgress(created);
    refresh();
  }

  function switchProfile(childId: string): void {
    switchActiveChild(window.localStorage, childId);
    setActiveChildId(getActiveChildId(window.localStorage));
  }

  function setAvatar(childId: string, avatar: string): void {
    setChildAvatar(window.localStorage, childId, avatar);
    refresh();
  }

  /** Deletes the profile, its IndexedDB progress, its cached snapshot, its practice signals and its quest (043, 093, 095),
   *  and its community profile if it joined (099; the server is told later when it cannot be now). */
  async function deleteProfile(childId: string): Promise<void> {
    await deleteChildProgress(childId);
    clear(childId);
    disableSignals(childId);
    deleteQuest(childId);
    void leave(childId).catch(() => {});
    deleteChildProfile(window.localStorage, childId);
    refresh();
  }

  return {
    children: profileChildren,
    activeChildId,
    createProfile,
    switchProfile,
    setAvatar,
    deleteProfile,
    refresh,
  };
}

const ProfilesContext = createContext<UseProfilesResult | null>(null);

/** Mounted once, above AppNav/the Routes, so every consumer of `useProfiles()`
 *  reads and writes the same child-profile state instead of each holding its own out-of-sync copy. */
export function ProfilesProvider({ children }: { children: ReactNode }) {
  const value = useProfilesState();
  return <ProfilesContext.Provider value={value}>{children}</ProfilesContext.Provider>;
}

export function useProfiles(): UseProfilesResult {
  const ctx = useContext(ProfilesContext);
  if (ctx === null) {
    throw new Error("useProfiles must be used within a ProfilesProvider");
  }
  return ctx;
}
