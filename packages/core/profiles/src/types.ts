export interface ChildProfile {
  id: string;
  alias: string;
  createdAt: number;
}

export interface ProfilesState {
  children: ChildProfile[];
  activeChildId: string | null;
}

/** The subset of the DOM Storage API this package needs. window.localStorage satisfies it as-is. */
export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}
