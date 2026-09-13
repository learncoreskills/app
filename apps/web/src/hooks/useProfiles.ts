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
}

export function useProfiles(): UseProfilesResult {
  const [children, setChildren] = useState<ChildProfile[]>(() =>
    listChildProfiles(window.localStorage),
  );
  const [activeChildId, setActiveChildId] = useState<string | null>(() =>
    getActiveChildId(window.localStorage),
  );

  function createProfile(alias: string): void {
    createChildProfile(window.localStorage, alias);
    setChildren(listChildProfiles(window.localStorage));
    setActiveChildId(getActiveChildId(window.localStorage));
  }

  function switchProfile(childId: string): void {
    switchActiveChild(window.localStorage, childId);
    setActiveChildId(getActiveChildId(window.localStorage));
  }

  return { children, activeChildId, createProfile, switchProfile };
}
