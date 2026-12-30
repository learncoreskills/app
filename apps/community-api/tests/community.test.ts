// @ts-expect-error -- node types are not installed here; vitest runs on Node, which has SQLite built in
import { readFileSync } from "node:fs";
// @ts-expect-error -- as above
import { DatabaseSync } from "node:sqlite";
import { beforeEach, describe, expect, it } from "vitest";

import { cardList } from "../../../scripts/cardList.mjs";
import type { Database, Statement } from "../src/community.js";
import { COUNTRIES } from "../src/countries.js";
import worker, { type Env } from "../src/index.js";
import { FIRST_WORDS, newNickname, SECOND_WORDS } from "../src/nickname.js";

const CARDS = ["french/rimo", "mathematics/tizon", "mathematics/zwip"];
const schema = readFileSync(new URL("../migrations/0001_community.sql", import.meta.url), "utf8");

/** D1 over an in-memory SQLite, with the real migration. */
function database(): Database {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec(schema);
  const statement = (sql: string, values: Record<string, unknown> = {}): Statement => {
    // Node binds `?1` by name; D1 binds by position.
    const run = <T>(method: "get" | "all" | "run"): T => {
      const query = sqlite.prepare(sql);
      return Object.keys(values).length === 0 ? query[method]() : query[method](values);
    };
    return {
      bind: (...list) => statement(sql, Object.fromEntries(list.map((v, i) => [`?${i + 1}`, v]))),
      first: async <T>() => (run<T | undefined>("get") ?? null) as T | null,
      all: async <T>() => ({ results: run<T[]>("all") }),
      run: async () => run("run"),
    };
  };
  return { prepare: (sql) => statement(sql), batch: async (list) => Promise.all(list.map((s) => s.run())) };
}

let env: Env;
let allowed = true;
let keys: string[] = [];

beforeEach(() => {
  allowed = true;
  keys = [];
  env = {
    ASSETS: { fetch: async () => new Response(JSON.stringify(CARDS)) },
    DB: database(),
    LIMITER: {
      limit: async ({ key }) => {
        keys.push(key);
        return { success: allowed };
      },
    },
  };
});

function call(method: string, path: string, body?: unknown, playerId?: string): Promise<Response> {
  const headers: Record<string, string> = playerId === undefined ? {} : { authorization: `Bearer ${playerId}` };
  return worker.fetch(
    new Request(`https://x.test/api/community${path}`, {
      method,
      headers,
      ...(body === undefined ? {} : { body: typeof body === "string" ? body : JSON.stringify(body) }),
    }),
    env,
  );
}

async function join(country?: string): Promise<string> {
  const response = await call("POST", "/players", country === undefined ? {} : { country });
  expect(response.status).toBe(201);
  return ((await response.json()) as { playerId: string }).playerId;
}

const read = async (path: string, playerId?: string): Promise<unknown> => (await call("GET", path, undefined, playerId)).json();

describe("community service", () => {
  it("does not exist until both bindings are set up", async () => {
    delete env.DB;
    expect((await call("POST", "/players", {})).status).toBe(404);
  });

  it("counts a card once per player, however often it is sent", async () => {
    const id = await join("FR");
    await call("PUT", "/players/me/cards", { cards: ["mathematics/tizon", "mathematics/tizon"] }, id);
    const again = await call("PUT", "/players/me/cards", { cards: ["mathematics/tizon", "french/rimo"] }, id);
    expect(await again.json()).toEqual({ totalCards: 2 });
    expect(await read("/cards")).toEqual({ "french/rimo": 1, "mathematics/tizon": 1 });
  });

  it("ranks players in the world and in a country", async () => {
    const low = await join("FR");
    const high = await join("BE");
    await call("PUT", "/players/me/cards", { cards: ["french/rimo"] }, low);
    await call("PUT", "/players/me/cards", { cards: CARDS }, high);
    const world = (await read("/leaderboard", low)) as { top: { totalCards: number; country: string }[]; me: { rank: number } };
    expect(world.top.map((r) => r.totalCards)).toEqual([3, 1]);
    expect(world.me).toEqual({ rank: 2 });
    const france = (await read("/leaderboard?country=FR", low)) as typeof world;
    expect(france.top).toHaveLength(1);
    expect(france.me).toEqual({ rank: 1 });
    expect((await read("/leaderboard?country=FR", high)) as object).not.toHaveProperty("me");
    expect(await read("/countries")).toEqual([
      { country: "BE", players: 1, totalCards: 3 },
      { country: "FR", players: 1, totalCards: 1 },
    ]);
  });

  it("changes the country and draws a new nickname", async () => {
    const id = await join();
    const response = await call("PATCH", "/players/me", { country: "CH", newNickname: true }, id);
    expect(await response.json()).toMatchObject({ country: "CH" });
    expect((await call("PATCH", "/players/me", { country: null }, id)).status).toBe(200);
  });

  it("deletes the profile and its cards", async () => {
    const id = await join("FR");
    await call("PUT", "/players/me/cards", { cards: CARDS }, id);
    expect((await call("DELETE", "/players/me", undefined, id)).status).toBe(204);
    expect(await read("/cards")).toEqual({});
    expect(await read("/leaderboard")).toEqual({ top: [] });
    expect((await call("DELETE", "/players/me", undefined, id)).status).toBe(401);
  });

  it("refuses unknown fields, countries, cards and bodies (400)", async () => {
    const id = await join();
    expect((await call("POST", "/players", { nickname: "Me" })).status).toBe(400);
    expect((await call("POST", "/players", { country: "ZZ" })).status).toBe(400);
    expect((await call("POST", "/players", "not json")).status).toBe(400);
    expect((await call("PATCH", "/players/me", { newNickname: "Me" }, id)).status).toBe(400);
    expect((await call("PUT", "/players/me/cards", { cards: ["mathematics/nobody"] }, id)).status).toBe(400);
    expect((await call("PUT", "/players/me/cards", { cards: [], total: 9 }, id)).status).toBe(400);
    expect((await call("GET", "/leaderboard?country=ZZ")).status).toBe(400);
  });

  it("refuses an unknown player (401)", async () => {
    expect((await call("PUT", "/players/me/cards", { cards: [] })).status).toBe(401);
    expect((await call("PATCH", "/players/me", {}, "00000000-0000-0000-0000-000000000000")).status).toBe(401);
  });

  it("refuses too much at once (413)", async () => {
    const id = await join();
    expect((await call("PUT", "/players/me/cards", { cards: Array<string>(501).fill(CARDS[0]!) }, id)).status).toBe(413);
    expect((await call("PUT", "/players/me/cards", "x".repeat(50_000), id)).status).toBe(413);
  });

  it("limits the rate (429)", async () => {
    allowed = false;
    expect((await call("GET", "/cards")).status).toBe(429);
    expect(keys).toEqual(["unknown"]);
  });
});

describe("nickname and lists", () => {
  it("is made of the word lists and a two-digit number", () => {
    expect(newNickname(() => 0)).toBe(`${FIRST_WORDS[0]} ${SECOND_WORDS[0]} 10`);
    expect(newNickname()).toMatch(/^[A-Za-z]+ [A-Za-z]+ \d\d$/);
  });

  it("has no repeated country code", () => {
    expect(new Set(COUNTRIES).size).toBe(COUNTRIES.length);
  });

  it("lists every friend of every sea once, as `subject/friend`", () => {
    const seas = [{ folder: "mathematics", sea: { creatures: [{ id: "zwip" }] } }];
    expect(cardList(seas, { mathematics: [{ id: "zwip" }, { id: "tizon" }] })).toEqual(["mathematics/tizon", "mathematics/zwip"]);
  });
});
