import { describe, expect, it, vi } from "vitest";

import { type Env } from "../src/count.js";
import worker from "../src/index.js";

const good = { event: "game_start", subject: "math", activity: "clock" };

function setup() {
  const writeDataPoint = vi.fn();
  const assets = vi.fn(async () => new Response("page"));
  const env: Env = { ASSETS: { fetch: assets }, COUNTS: { writeDataPoint } };
  const call = (path: string, init?: RequestInit) => worker.fetch(new Request(`https://example.test${path}`, init), env);
  const post = (body: unknown) => call("/api/count", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) });
  return { writeDataPoint, assets, call, post };
}

describe("/api/count", () => {
  it.each(["game_start", "game_end", "error"])("counts %s", async (event) => {
    const { post, writeDataPoint } = setup();
    expect((await post({ ...good, event })).status).toBe(204);
    expect(writeDataPoint).toHaveBeenCalledWith({ blobs: [event, "math", "clock"], doubles: [1], indexes: ["math"] });
  });

  it.each([
    ["an unknown field", { ...good, childId: "x" }],
    ["an unknown event", { ...good, event: "login" }],
    ["a missing field", { event: "error", subject: "math" }],
    ["free text", { ...good, activity: "a name here" }],
    ["not JSON", "{"],
    ["not an object", "null"],
  ])("refuses %s", async (_name, body) => {
    const { post, writeDataPoint } = setup();
    expect((await post(body)).status).toBe(400);
    expect(writeDataPoint).not.toHaveBeenCalled();
  });

  it("refuses a large body, another method and other /api paths", async () => {
    const { post, call } = setup();
    expect((await post("x".repeat(600))).status).toBe(413);
    expect((await call("/api/count")).status).toBe(405);
    expect((await call("/api/other")).status).toBe(404);
  });

  it("leaves every other request to the site", async () => {
    const { call, assets } = setup();
    expect(await (await call("/en")).text()).toBe("page");
    expect(assets).toHaveBeenCalledOnce();
  });
});
