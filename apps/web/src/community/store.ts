/**
 * What this device knows about community (099 US6). No entry means the child has not joined, and nothing is ever
 * sent. Kept apart from progress, and left out of exports and backups.
 */
export interface Join {
  /** Secret of this device: whoever has it can change or delete the profile. */
  playerId: string;
  nickname: string;
  country: string | null;
  /** Card ids the server already has. */
  sent: string[];
}

export const communityKey = (childId: string): string => `lcs.community.${childId}`;
/** Players to delete on the server, kept until it answers. */
export const PENDING_DELETE_KEY = "lcs.community.pendingDelete";

function read(key: string): unknown {
  try {
    return JSON.parse(window.localStorage.getItem(key) ?? "null");
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): void {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or blocked: community simply does not persist.
  }
}

const strings = (value: unknown): string[] => (Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : []);

export function getJoin(childId: string): Join | null {
  const raw = read(communityKey(childId)) as Partial<Join> | null;
  if (typeof raw?.playerId !== "string" || typeof raw.nickname !== "string") return null;
  return { playerId: raw.playerId, nickname: raw.nickname, country: typeof raw.country === "string" ? raw.country : null, sent: strings(raw.sent) };
}

export const saveJoin = (childId: string, join: Join | null): void => write(communityKey(childId), join);

export const pendingDeletes = (): string[] => strings(read(PENDING_DELETE_KEY));

export const savePendingDeletes = (ids: readonly string[]): void => write(PENDING_DELETE_KEY, ids.length === 0 ? null : ids);
