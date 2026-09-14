import {
  createChildProfile,
  getActiveChildId,
  listChildProfiles,
  switchActiveChild,
  type ChildProfile,
} from "@learncoreskills/profiles";
import { useState } from "react";

export interface UseProfilesResult {
  children: ChildProfile[];
  activeChildId: string | null;
  createProfile: (alias: string) => void;
  switchProfile: (childId: string) => void;
  refresh: () => void;
}

export function useProfiles(): UseProfilesResult {
  const [children, setChildren] = useState<ChildProfile[]>(() =>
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

  function createProfile(alias: string): void {
    createChildProfile(window.localStorage, alias);
    refresh();
  }

  function switchProfile(childId: string): void {
    switchActiveChild(window.localStorage, childId);
    setActiveChildId(getActiveChildId(window.localStorage));
  }

  return { children, activeChildId, createProfile, switchProfile, refresh };
}
