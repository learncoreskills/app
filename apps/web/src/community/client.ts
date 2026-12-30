/**
 * Talks to the community service (099 US6, contracts/community-api.md). Every function either does nothing for a
 * child who has not joined, or is the adult's own action on the community page.
 */
import { siteConfig } from "../config/siteConfig.js";
import { getJoin, pendingDeletes, saveJoin, savePendingDeletes, type Join } from "./store.js";

const BASE = "/api/community";
const MAX_CARDS = 500;

export class CommunityError extends Error {
  constructor(readonly status: number) {
    super(`community request failed (${status})`);
  }
}

async function request(method: string, path: string, { body, playerId }: { body?: unknown; playerId?: string | undefined } = {}): Promise<Response> {
  const response = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      ...(body === undefined ? {} : { "content-type": "application/json" }),
      ...(playerId === undefined ? {} : { authorization: `Bearer ${playerId}` }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    credentials: "omit",
    referrerPolicy: "no-referrer",
  });
  if (!response.ok) throw new CommunityError(response.status);
  return response;
}

/** Creates the profile. Only for an adult who agreed; fails loudly so the page can say so. */
export async function join(childId: string, country: string | null): Promise<Join> {
  const response = await request("POST", "/players", { body: country === null ? {} : { country } });
  const { playerId, nickname } = (await response.json()) as { playerId: string; nickname: string };
  const joined: Join = { playerId, nickname, country, sent: [] };
  saveJoin(childId, joined);
  return joined;
}

export async function changeProfile(childId: string, change: { country?: string | null; newNickname?: true }): Promise<Join | null> {
  const joined = getJoin(childId);
  if (joined === null) return null;
  const response = await request("PATCH", "/players/me", { body: change, playerId: joined.playerId });
  const { nickname, country } = (await response.json()) as { nickname: string; country: string | null };
  const next = { ...joined, nickname, country };
  saveJoin(childId, next);
  return next;
}

let sending: Promise<void> = Promise.resolve();

async function send(childId: string, cards: readonly string[]): Promise<void> {
  const joined = getJoin(childId);
  if (joined === null) return;
  const fresh = cards.filter((card) => !joined.sent.includes(card));
  for (let at = 0; at < fresh.length; at += MAX_CARDS) {
    const some = fresh.slice(at, at + MAX_CARDS);
    try {
      await request("PUT", "/players/me/cards", { body: { cards: some }, playerId: joined.playerId });
    } catch (error) {
      // The server no longer knows this player: forget the join, so nothing more is sent.
      if (error instanceof CommunityError && error.status === 401) saveJoin(childId, null);
      return;
    }
    const now = getJoin(childId);
    if (now?.playerId !== joined.playerId) return;
    saveJoin(childId, { ...now, sent: [...now.sent, ...some] });
  }
}

/** Sends the cards the server does not have yet. Silent: a failure is retried with the next card or visit. */
export function sendCards(childId: string, cards: readonly string[], enabled: boolean = siteConfig.communityEnabled): Promise<void> {
  if (!enabled) return Promise.resolve();
  sending = sending.then(() => send(childId, cards)).catch(() => {});
  return sending;
}

/** Deletes on the server whatever is still waiting to be. Silent; what fails stays for next time. */
export async function flushPendingDeletes(): Promise<void> {
  for (const playerId of pendingDeletes()) {
    try {
      await request("DELETE", "/players/me", { playerId });
    } catch (error) {
      // 401: already gone.
      if (!(error instanceof CommunityError && error.status === 401)) continue;
    }
    savePendingDeletes(pendingDeletes().filter((id) => id !== playerId));
  }
}

/** Forgets the join at once and deletes the profile. Returns false when the server still has to be told. */
export async function leave(childId: string): Promise<boolean> {
  const joined = getJoin(childId);
  if (joined === null) return true;
  savePendingDeletes([...pendingDeletes(), joined.playerId]);
  saveJoin(childId, null);
  await flushPendingDeletes();
  return !pendingDeletes().includes(joined.playerId);
}

export interface Ranking {
  top: { nickname: string; country: string | null; totalCards: number }[];
  me?: { rank: number };
}

export interface CountryTotal {
  country: string;
  players: number;
  totalCards: number;
}

export const fetchPopularity = async (): Promise<Record<string, number>> => (await request("GET", "/cards")).json() as Promise<Record<string, number>>;

export const fetchRanking = async (playerId: string, country?: string): Promise<Ranking> =>
  (await request("GET", `/leaderboard${country === undefined ? "" : `?country=${country}`}`, { playerId })).json() as Promise<Ranking>;

export const fetchCountries = async (): Promise<CountryTotal[]> => (await request("GET", "/countries")).json() as Promise<CountryTotal[]>;
