import {
  createChildProfile,
  getActiveChildId,
  listChildProfiles,
  switchActiveChild,
  type ChildProfile,
} from "@learncoreskills/profiles";
import { createContext, useContext, useState, type ReactNode } from "react";

export interface UseProfilesResult {
  children: ChildProfile[];
  activeChildId: string | null;
  createProfile: (alias: string, grade?: "P" | 1 | 2 | 3 | 4 | 5) => void;
  switchProfile: (childId: string) => void;
  refresh: () => void;
}

/** Backing implementation for the provider below — do not call this directly from a component;
 *  every consumer must share the single instance ProfilesProvider creates, or a write made
 *  through one component's copy (e.g. adding a child in SwitchPanels) silently fails to reach
 *  another's (e.g. AppNav's child-name display, or HomePage's subjects list) since each `useState`
 *  call would otherwise own an independent copy of the same localStorage-backed state. */
function useProfilesState(): UseProfilesResult {
  const [profileChildren, setChildren] = useState<ChildProfile[]>(() =>
    listChildProfiles(window.localStorage),
  );
  const [activeChildId, setActiveChildId] = useState<string | null>(() =>
    getActiveChildId(window.localStorage),
  );

  /** Re-reads both pieces of state from storage — used after a write made outside this hook (e.g. a child import). */
  function refresh(): void {
    setChildren(listChildProfiles(window.localStorage));
    setActiveChildId(getActiveChildId(window.localStorage));
  }

  function createProfile(alias: string, grade?: "P" | 1 | 2 | 3 | 4 | 5): void {
    createChildProfile(window.localStorage, alias, grade);
    refresh();
  }

  function switchProfile(childId: string): void {
    switchActiveChild(window.localStorage, childId);
    setActiveChildId(getActiveChildId(window.localStorage));
  }

  return { children: profileChildren, activeChildId, createProfile, switchProfile, refresh };
}

const ProfilesContext = createContext<UseProfilesResult | null>(null);

/** Mounted once, above AppNav/SwitchPanels/the Routes, so every consumer of `useProfiles()`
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
