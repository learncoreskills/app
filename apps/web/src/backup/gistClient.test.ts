import { describe, expect, it, vi } from "vitest";

import { BACKUP_DESCRIPTION, BACKUP_FILENAME, createGistClient } from "./gistClient.js";

const TOKEN = "ghp_SECRET_TOKEN";

function resp(status: number, body: unknown = {}, headers: Record<string, string> = {}): Response {
  return new Response(status === 204 ? null : JSON.stringify(body), { status, headers });
}

function setup(r: Response | (() => Response)) {
  const fn = vi.fn(async (...args: [string, RequestInit?]) => ((void args, typeof r === "function" ? r() : r)));
  return { fn, client: createGistClient(fn) };
}

describe("gistClient", () => {
  it("creates a secret gist with only description and one file", async () => {
    const { fn, client } = setup(resp(201, { id: "g1" }));
    expect(await client.create(TOKEN, "{}")).toBe("g1");
    const [url, init] = fn.mock.calls[0]!;
    expect(url).toBe("https://api.github.com/gists");
    expect(url).not.toContain(TOKEN);
    expect((init!.headers as Record<string, string>).Authorization).toBe(`Bearer ${TOKEN}`);
    expect(JSON.parse(init!.body as string)).toEqual({
      description: BACKUP_DESCRIPTION,
      public: false,
      files: { [BACKUP_FILENAME]: { content: "{}" } },
    });
  });

  it("finds the backup by filename, paginating", async () => {
    const page1 = Array.from({ length: 100 }, (_, i) => ({ id: `x${i}`, files: { "a.txt": {} } }));
    const pages = [resp(200, page1), resp(200, [{ id: "hit", files: { [BACKUP_FILENAME]: {} } }])];
    const { fn, client } = setup(() => pages.shift()!);
    expect(await client.findBackup(TOKEN)).toBe("hit");
    expect(fn.mock.calls[1]![0]).toContain("page=2");
  });

  it("returns null when absent", async () => {
    const { client } = setup(resp(200, []));
    expect(await client.findBackup(TOKEN)).toBeNull();
  });

  it("updates, reads and deletes", async () => {
    const u = setup(resp(200));
    await u.client.update(TOKEN, "g1", "{}");
    expect(u.fn.mock.calls[0]![1]!.method).toBe("PATCH");
    const r = setup(resp(200, { files: { [BACKUP_FILENAME]: { content: "ENV" } } }));
    expect(await r.client.read(TOKEN, "g1")).toBe("ENV");
    const d = setup(resp(204));
    await d.client.remove(TOKEN, "g1");
    expect(d.fn.mock.calls[0]![1]!.method).toBe("DELETE");
  });

  it.each([
    [401, {}, "badToken"],
    [403, {}, "missingScope"],
    [403, { "x-ratelimit-remaining": "0" }, "rateLimited"],
    [429, { "x-ratelimit-remaining": "0" }, "rateLimited"],
    [404, {}, "notFound"],
  ])("maps status %s %j to %s without server text", async (status, headers, kind) => {
    const { client } = setup(resp(status, { message: "SERVER TEXT" }, headers));
    await expect(client.read(TOKEN, "g1")).rejects.toMatchObject({ kind, message: kind });
  });

  it("maps 404 on create to missingScope", async () => {
    const { client } = setup(resp(404));
    await expect(client.create(TOKEN, "{}")).rejects.toMatchObject({ kind: "missingScope" });
  });

  it("maps fetch failure to offline without echoing the cause", async () => {
    const client = createGistClient(async () => {
      throw new TypeError("net down " + TOKEN);
    });
    await expect(client.findBackup(TOKEN)).rejects.toMatchObject({ kind: "offline", message: "offline" });
  });

  it("reads truncated files from raw_url without the Authorization header", async () => {
    const raw = "https://gist.githubusercontent.com/u/g1/raw/abc/f.json";
    const rs = [
      resp(200, { files: { [BACKUP_FILENAME]: { truncated: true, content: "part", raw_url: raw } } }),
      new Response("FULL", { status: 200 }),
    ];
    const { fn, client } = setup(() => rs.shift()!);
    expect(await client.read(TOKEN, "g1")).toBe("FULL");
    const [url, init] = fn.mock.calls[1]!;
    expect(url).toBe(raw);
    expect(JSON.stringify(init ?? {})).not.toContain(TOKEN);
  });

  it("refuses a truncated raw_url on another host", async () => {
    const { fn, client } = setup(
      resp(200, { files: { [BACKUP_FILENAME]: { truncated: true, raw_url: "https://evil.example/x" } } }),
    );
    await expect(client.read(TOKEN, "g1")).rejects.toMatchObject({ kind: "unknown" });
    expect(fn).toHaveBeenCalledTimes(1);
  });
});
