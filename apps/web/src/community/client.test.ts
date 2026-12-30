import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { siteConfig } from "../config/siteConfig.js";
import type { OpenSea } from "../domain/sea/seaWorlds.js";
import { earnedCards } from "./cards.js";
import { flushPendingDeletes, join, leave, sendCards } from "./client.js";
import { getJoin, pendingDeletes, saveJoin } from "./store.js";

const joined = { playerId: "p1", nickname: "Nova Panda 12", country: null, sent: ["mathematics/tizon"] };
const load = vi.fn<typeof fetch>();
const answer = (body: unknown, status = 200) => new Response(status === 204 ? null : JSON.stringify(body), { status });

beforeEach(() => {
  window.localStorage.clear();
  load.mockReset();
  load.mockResolvedValue(answer({ totalCards: 2 }));
  vi.stubGlobal("fetch", load);
});
afterEach(() => vi.unstubAllGlobals());

describe("community client", () => {
  it("names a card by the sea's folder and the friend's own id", () => {
    const sea = { id: "french", creatures: [{ id: "french:rimo" }, { id: "french:bibi" }] } as unknown as OpenSea;
    expect(earnedCards(["french:rimo"], [sea])).toEqual(["french/rimo"]);
  });

  it("is off by default", async () => {
    expect(siteConfig.communityEnabled).toBe(false);
    saveJoin("c1", joined);
    await sendCards("c1", ["mathematics/zwip"]);
    expect(load).not.toHaveBeenCalled();
  });

  it("sends nothing for a child who has not joined", async () => {
    await sendCards("c1", ["mathematics/zwip"], true);
    await leave("c1");
    await flushPendingDeletes();
    expect(load).not.toHaveBeenCalled();
  });

  it("sends only the new card ids, without a cookie", async () => {
    saveJoin("c1", joined);
    await sendCards("c1", ["mathematics/tizon", "mathematics/zwip"], true);
    expect(load).toHaveBeenCalledOnce();
    const [url, init] = load.mock.calls[0]!;
    expect(url).toBe("/api/community/players/me/cards");
    expect(init).toMatchObject({ method: "PUT", credentials: "omit", body: JSON.stringify({ cards: ["mathematics/zwip"] }) });
    expect(getJoin("c1")?.sent).toEqual(["mathematics/tizon", "mathematics/zwip"]);
  });

  it("stays silent when the service is down, and tries again later", async () => {
    saveJoin("c1", joined);
    load.mockRejectedValue(new TypeError("offline"));
    await expect(sendCards("c1", ["mathematics/zwip"], true)).resolves.toBeUndefined();
    expect(getJoin("c1")?.sent).toEqual(["mathematics/tizon"]);
  });

  it("forgets the join when the server no longer knows the player", async () => {
    saveJoin("c1", joined);
    load.mockResolvedValue(answer({}, 401));
    await sendCards("c1", ["mathematics/zwip"], true);
    expect(getJoin("c1")).toBeNull();
  });

  it("keeps the player id from the server", async () => {
    load.mockResolvedValue(answer({ playerId: "p2", nickname: "Luna Koala 20" }, 201));
    await join("c1", "FR");
    expect(getJoin("c1")).toEqual({ playerId: "p2", nickname: "Luna Koala 20", country: "FR", sent: [] });
  });

  it("leaves at once, and deletes on the server as soon as it can", async () => {
    saveJoin("c1", joined);
    load.mockRejectedValueOnce(new TypeError("offline"));
    expect(await leave("c1")).toBe(false);
    expect(getJoin("c1")).toBeNull();
    expect(pendingDeletes()).toEqual(["p1"]);
    load.mockResolvedValue(answer(null, 204));
    await flushPendingDeletes();
    expect(pendingDeletes()).toEqual([]);
    expect(load.mock.lastCall![1]).toMatchObject({ method: "DELETE", headers: { authorization: "Bearer p1" } });
  });
});
