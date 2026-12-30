/**
 * Optional community (099 US6, contracts/community-api.md): generated nickname, optional country and unlocked card
 * ids, nothing else. No cookie; no IP address is stored (it only keys the in-memory rate limiter). Without both
 * bindings below the service does not exist (404): that is the case until the owner switches it on (ADR-0010).
 */
import { COUNTRIES } from "./countries.js";
import { newNickname } from "./nickname.js";

export interface Statement {
  bind(...values: unknown[]): Statement;
  first<T>(): Promise<T | null>;
  all<T>(): Promise<{ results: T[] }>;
  run(): Promise<unknown>;
}

export interface Database {
  prepare(sql: string): Statement;
  batch(statements: Statement[]): Promise<unknown>;
}

export interface CommunityEnv {
  ASSETS: { fetch(request: Request): Promise<Response> };
  DB?: Database;
  /** Workers Rate Limiting. */
  LIMITER?: { limit(options: { key: string }): Promise<{ success: boolean }> };
}

export const BASE = "/api/community";
/** The published card list, written by scripts/assembleSite.mjs. */
export const CARDS_FILE = "/subjects/cards.json";
export const MAX_CARDS = 500;
const MAX_BODY = 48 * 1024;
const TOP = 100;

const status = (code: number): Response => new Response(null, { status: code });
const json = (body: unknown, code = 200, cache = "no-store"): Response =>
  new Response(JSON.stringify(body), { status: code, headers: { "content-type": "application/json", "cache-control": cache } });

class Refused {
  constructor(readonly code: number) {}
}

const isCountry = (value: unknown): value is string => typeof value === "string" && COUNTRIES.includes(value);

/** The JSON object sent, with none but the allowed fields. */
async function readBody(request: Request, allowed: readonly string[]): Promise<Record<string, unknown>> {
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY) throw new Refused(413);
  const text = await request.text();
  if (text.length > MAX_BODY) throw new Refused(413);
  let body: unknown;
  try {
    body = JSON.parse(text === "" ? "{}" : text);
  } catch {
    throw new Refused(400);
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) throw new Refused(400);
  if (Object.keys(body).some((key) => !allowed.includes(key))) throw new Refused(400);
  return body as Record<string, unknown>;
}

interface Player {
  id: string;
  nickname: string;
  country: string | null;
}

const bearer = (request: Request): string | null =>
  /^Bearer ([0-9a-f-]{36})$/.exec(request.headers.get("authorization") ?? "")?.[1] ?? null;

async function findPlayer(request: Request, db: Database): Promise<Player | null> {
  const id = bearer(request);
  return id === null ? null : db.prepare("SELECT id, nickname, country FROM player WHERE id = ?1").bind(id).first<Player>();
}

async function requirePlayer(request: Request, db: Database): Promise<Player> {
  const player = await findPlayer(request, db);
  if (player === null) throw new Refused(401);
  return player;
}

async function knownCards(request: Request, env: CommunityEnv): Promise<ReadonlySet<string>> {
  const response = await env.ASSETS.fetch(new Request(new URL(CARDS_FILE, request.url)));
  if (!response.ok) throw new Refused(503);
  return new Set((await response.json()) as string[]);
}

async function createPlayer(request: Request, db: Database): Promise<Response> {
  const { country = null } = await readBody(request, ["country"]);
  if (country !== null && !isCountry(country)) return status(400);
  const playerId = crypto.randomUUID();
  const nickname = newNickname();
  await db
    .prepare("INSERT INTO player (id, nickname, country, created_day) VALUES (?1, ?2, ?3, ?4)")
    .bind(playerId, nickname, country, new Date().toISOString().slice(0, 10))
    .run();
  return json({ playerId, nickname }, 201);
}

async function changePlayer(request: Request, db: Database): Promise<Response> {
  const player = await requirePlayer(request, db);
  const body = await readBody(request, ["country", "newNickname"]);
  if ("country" in body && body.country !== null && !isCountry(body.country)) return status(400);
  if ("newNickname" in body && body.newNickname !== true) return status(400);
  const country = "country" in body ? (body.country as string | null) : player.country;
  const nickname = body.newNickname === true ? newNickname() : player.nickname;
  await db.prepare("UPDATE player SET nickname = ?2, country = ?3 WHERE id = ?1").bind(player.id, nickname, country).run();
  return json({ nickname, country });
}

async function addCards(request: Request, env: CommunityEnv, db: Database): Promise<Response> {
  const player = await requirePlayer(request, db);
  const { cards } = await readBody(request, ["cards"]);
  if (!Array.isArray(cards)) return status(400);
  if (cards.length > MAX_CARDS) return status(413);
  const known = await knownCards(request, env);
  if (!cards.every((card) => typeof card === "string" && known.has(card))) return status(400);
  // The primary key makes a card count once, however often it is sent.
  await db
    .prepare("INSERT OR IGNORE INTO player_card (player_id, card_id) SELECT ?1, value FROM json_each(?2)")
    .bind(player.id, JSON.stringify(cards))
    .run();
  const row = await db.prepare("SELECT COUNT(*) AS total FROM player_card WHERE player_id = ?1").bind(player.id).first<{ total: number }>();
  return json({ totalCards: row?.total ?? 0 });
}

async function removePlayer(request: Request, db: Database): Promise<Response> {
  const player = await requirePlayer(request, db);
  await db.batch([
    db.prepare("DELETE FROM player_card WHERE player_id = ?1").bind(player.id),
    db.prepare("DELETE FROM player WHERE id = ?1").bind(player.id),
  ]);
  return status(204);
}

async function popularity(db: Database): Promise<Response> {
  const { results } = await db.prepare("SELECT card_id, COUNT(*) AS players FROM player_card GROUP BY card_id").all<{ card_id: string; players: number }>();
  return json(Object.fromEntries(results.map((r) => [r.card_id, r.players])), 200, "public, max-age=3600");
}

const TOTALS = "SELECT p.id, p.nickname, p.country, p.created_day, COUNT(*) AS total FROM player p JOIN player_card c ON c.player_id = p.id GROUP BY p.id";

async function leaderboard(request: Request, db: Database): Promise<Response> {
  const country = new URL(request.url).searchParams.get("country");
  if (country !== null && !isCountry(country)) return status(400);
  const { results } = await db
    .prepare(`SELECT nickname, country, total AS totalCards FROM (${TOTALS}) WHERE ?1 IS NULL OR country = ?1 ORDER BY total DESC, created_day, id LIMIT ${TOP}`)
    .bind(country)
    .all<{ nickname: string; country: string | null; totalCards: number }>();
  const me = await findPlayer(request, db);
  if (me === null || (country !== null && me.country !== country)) return json({ top: results });
  const row = await db
    .prepare(`SELECT 1 + COUNT(*) AS rank FROM (${TOTALS}) WHERE (?1 IS NULL OR country = ?1) AND total > (SELECT COUNT(*) FROM player_card WHERE player_id = ?2)`)
    .bind(country, me.id)
    .first<{ rank: number }>();
  return json({ top: results, me: { rank: row?.rank ?? 1 } });
}

async function countries(db: Database): Promise<Response> {
  const { results } = await db
    .prepare(`SELECT country, COUNT(*) AS players, SUM(total) AS totalCards FROM (${TOTALS}) WHERE country IS NOT NULL GROUP BY country ORDER BY totalCards DESC, country`)
    .all<{ country: string; players: number; totalCards: number }>();
  return json(results);
}

export async function handleCommunity(request: Request, env: CommunityEnv): Promise<Response> {
  const db = env.DB;
  const limiter = env.LIMITER;
  if (db === undefined || limiter === undefined) return status(404);
  if (!(await limiter.limit({ key: request.headers.get("cf-connecting-ip") ?? "unknown" })).success) return status(429);
  const route = `${request.method} ${new URL(request.url).pathname.slice(BASE.length)}`;
  try {
    switch (route) {
      case "POST /players":
        return await createPlayer(request, db);
      case "PATCH /players/me":
        return await changePlayer(request, db);
      case "PUT /players/me/cards":
        return await addCards(request, env, db);
      case "DELETE /players/me":
        return await removePlayer(request, db);
      case "GET /cards":
        return await popularity(db);
      case "GET /leaderboard":
        return await leaderboard(request, db);
      case "GET /countries":
        return await countries(db);
      default:
        return status(404);
    }
  } catch (error) {
    if (error instanceof Refused) return status(error.code);
    throw error;
  }
}
