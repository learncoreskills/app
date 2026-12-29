/**
 * Offline use (099 US2). The app itself is precached as `shell-<build>`; a sea is cached as `sea-<subject>-<version>`
 * when the page first asks for it. Only same-origin GET requests are touched, and progress (browser storage) never is.
 * Built as its own file (`/sw.js`, see vite.config.ts), so it imports nothing.
 */

/** Filled in by the build: the app's own files. */
declare const __SHELL_FILES__: string[];
declare const __SHELL_BUILD__: string;

export interface SeaFiles {
  version: string;
  files: string[];
}

export const SUBJECTS_INDEX = "/subjects/index.json";

export const shellCacheName = (build: string): string => `shell-${build}`;
export const seaCacheName = (subject: string, version: string): string => `sea-${subject}-${version}`;
export const seaFilesUrl = (subject: string): string => `/subjects/${subject}/sea-files.json`;

/** App caches of other builds. */
export const staleShellCaches = (names: readonly string[], current: string): string[] =>
  names.filter((name) => name.startsWith("shell-") && name !== current);

/** Older copies of one sea. Versions are hex, so `sea-math` never matches `sea-math-extra-<version>`. */
export const staleSeaCaches = (names: readonly string[], subject: string, current: string): string[] =>
  names.filter((name) => name !== current && name.startsWith(`sea-${subject}-`) && /^[0-9a-f]+$/.test(name.slice(`sea-${subject}-`.length)));

/** Hashed build files never change; everything else is asked from the network first, so updates show at once. */
export const isImmutable = (pathname: string): boolean => pathname.startsWith("/assets/");

/**
 * Stores one sea's files, then drops its older copies. The file list goes in last and marks the copy as complete. On
 * any failure (offline, storage full) the partial copy is removed and the previous one stays.
 */
export async function cacheSea(subject: string, storage: CacheStorage, load: typeof fetch): Promise<void> {
  const listUrl = seaFilesUrl(subject);
  let name: string | undefined;
  try {
    const response = await load(listUrl, { cache: "no-store" });
    if (!response.ok) return;
    const { version, files } = (await response.clone().json()) as SeaFiles;
    name = seaCacheName(subject, version);
    const cache = await storage.open(name);
    if ((await cache.match(listUrl)) === undefined) {
      await cache.addAll(files);
      await cache.put(listUrl, response);
    }
    for (const old of staleSeaCaches(await storage.keys(), subject, name)) await storage.delete(old);
  } catch {
    if (name !== undefined) {
      const cache = await storage.open(name);
      if ((await cache.match(listUrl)) === undefined) await storage.delete(name);
    }
  }
}

/** The answer to a request: hashed files from the cache first, the rest from the network with the cache as backup. */
export async function respond(request: Request, build: string, storage: CacheStorage, load: typeof fetch): Promise<Response> {
  const { pathname } = new URL(request.url);
  if (isImmutable(pathname)) {
    return (await storage.match(request, { ignoreVary: true })) ?? load(request);
  }
  try {
    const response = await load(request);
    if (pathname === SUBJECTS_INDEX && response.ok) {
      const shell = await storage.open(shellCacheName(build));
      await shell.put(SUBJECTS_INDEX, response.clone()).catch(() => {});
    }
    return response;
  } catch (error) {
    // Every page address is the same app, which reads the address itself.
    const cached = await storage.match(request.mode === "navigate" ? "/" : request, { ignoreVary: true });
    if (cached === undefined) throw error;
    return cached;
  }
}

interface WorkerEvent {
  waitUntil(work: Promise<unknown>): void;
}
interface WorkerScope {
  location: { origin: string };
  clients: { claim(): Promise<void> };
  addEventListener(type: "install" | "activate", listener: (event: WorkerEvent) => void): void;
  addEventListener(type: "message", listener: (event: WorkerEvent & { data: unknown }) => void): void;
  addEventListener(type: "fetch", listener: (event: { request: Request; respondWith(response: Promise<Response>): void }) => void): void;
}

function start(worker: WorkerScope): void {
  const current = shellCacheName(__SHELL_BUILD__);
  worker.addEventListener("install", (event) => {
    event.waitUntil(
      caches.open(current).then(async (cache) => {
        await cache.addAll(__SHELL_FILES__);
        await cache.add(SUBJECTS_INDEX).catch(() => {});
      }),
    );
  });
  // No skipWaiting: a new version takes over on the next visit, so an open page keeps the files it was built with.
  worker.addEventListener("activate", (event) => {
    event.waitUntil(
      caches
        .keys()
        .then((names) => Promise.all(staleShellCaches(names, current).map((name) => caches.delete(name))))
        .then(() => worker.clients.claim()),
    );
  });
  worker.addEventListener("message", (event) => {
    const data = event.data as { type?: unknown; subject?: unknown } | null;
    if (data?.type === "cache-sea" && typeof data.subject === "string" && /^[a-z0-9-]+$/.test(data.subject)) {
      event.waitUntil(cacheSea(data.subject, caches, fetch));
    }
  });
  worker.addEventListener("fetch", (event) => {
    const { request } = event;
    if (request.method !== "GET" || new URL(request.url).origin !== worker.location.origin) return;
    event.respondWith(respond(request, __SHELL_BUILD__, caches, fetch));
  });
}

// Only inside a service worker: tests import the functions above.
if (typeof __SHELL_BUILD__ !== "undefined" && "clients" in globalThis) start(globalThis as unknown as WorkerScope);
