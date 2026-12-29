import { describe, expect, it, vi } from "vitest";

import { registerOffline, requestSeaCache } from "./register.js";
import { cacheSea, respond, staleSeaCaches, staleShellCaches } from "./sw.js";

/** Just enough of CacheStorage: named maps from path to response. `full` makes every `addAll` fail. */
function fakeCaches(full = false) {
  const stores = new Map<string, Map<string, Response>>();
  const path = (key: unknown) => new URL(typeof key === "string" ? key : (key as Request).url, "http://site").pathname;
  const open = async (name: string) => {
    const map = stores.get(name) ?? new Map<string, Response>();
    stores.set(name, map);
    return {
      match: async (key: unknown) => map.get(path(key))?.clone(),
      put: async (key: unknown, response: Response) => void map.set(path(key), response),
      addAll: async (files: string[]) => {
        if (full) throw new Error("QuotaExceededError");
        for (const file of files) map.set(path(file), new Response(file));
      },
    };
  };
  const storage = {
    open,
    keys: async () => [...stores.keys()],
    delete: async (name: string) => stores.delete(name),
    match: async (key: unknown) => [...stores.values()].map((map) => map.get(path(key))).find(Boolean)?.clone(),
  } as unknown as CacheStorage;
  return { stores, storage };
}

const list = (version: string) => async () => new Response(JSON.stringify({ version, files: ["/subjects/math/a.js"] }));
const offline = async (): Promise<Response> => {
  throw new TypeError("offline");
};
const request = (path: string, mode = "cors") => ({ url: `http://site${path}`, mode }) as unknown as Request;

describe("version cleanup", () => {
  it("drops the app caches of other builds only", () => {
    expect(staleShellCaches(["shell-1", "shell-2", "sea-math-aa"], "shell-2")).toEqual(["shell-1"]);
  });

  it("drops older copies of one sea only", () => {
    const names = ["sea-math-aa", "sea-math-bb", "sea-math-extra-cc", "sea-french-aa", "shell-1"];
    expect(staleSeaCaches(names, "math", "sea-math-bb")).toEqual(["sea-math-aa"]);
  });
});

describe("cacheSea", () => {
  it("stores the files, then replaces the older copy", async () => {
    const { stores, storage } = fakeCaches();
    await cacheSea("math", storage, list("aa"));
    await cacheSea("math", storage, list("bb"));
    expect([...stores.keys()]).toEqual(["sea-math-bb"]);
    expect([...stores.get("sea-math-bb")!.keys()]).toEqual(["/subjects/math/a.js", "/subjects/math/sea-files.json"]);
  });

  it("keeps the previous copy when storage is full or the network is off", async () => {
    const { stores, storage } = fakeCaches();
    await cacheSea("math", storage, list("aa"));
    await cacheSea("math", storage, offline);
    const full = fakeCaches(true);
    full.stores.set("sea-math-aa", stores.get("sea-math-aa")!);
    await cacheSea("math", full.storage, list("bb"));
    expect([...full.stores.keys()]).toEqual(["sea-math-aa"]);
  });
});

describe("respond", () => {
  it("takes hashed files from the cache without asking the network", async () => {
    const { storage } = fakeCaches();
    await (await storage.open("shell-1")).put("/assets/x-1.js", new Response("cached"));
    const load = vi.fn(offline);
    expect(await (await respond(request("/assets/x-1.js"), "1", storage, load)).text()).toBe("cached");
    expect(load).not.toHaveBeenCalled();
  });

  it("prefers the network for the rest, and falls back to the cache offline", async () => {
    const { storage } = fakeCaches();
    const fresh = await respond(request("/subjects/index.json"), "1", storage, async () => new Response("new"));
    expect(await fresh.text()).toBe("new");
    expect(await (await respond(request("/subjects/index.json"), "1", storage, offline)).text()).toBe("new");
  });

  it("answers any page offline with the app, and fails for what was never stored", async () => {
    const { storage } = fakeCaches();
    await (await storage.open("shell-1")).put("/", new Response("app"));
    expect(await (await respond(request("/fr/mathematics", "navigate"), "1", storage, offline)).text()).toBe("app");
    await expect(respond(request("/subjects/french/a.js"), "1", storage, offline)).rejects.toThrow("offline");
  });
});

describe("register", () => {
  it("does nothing without service worker support", () => {
    expect(() => {
      registerOffline(true);
      requestSeaCache("mathematics");
    }).not.toThrow();
  });
});
