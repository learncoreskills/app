const API = "https://api.github.com";
export const BACKUP_DESCRIPTION = "learnCoreSkills backup";
export const BACKUP_FILENAME = "learncoreskills-backup.enc.json";
const MAX_PAGES = 10;

export type GistErrorKind = "badToken" | "missingScope" | "rateLimited" | "offline" | "notFound" | "unknown";

/** Carries only a kind; never server text or the token. */
export class GistError extends Error {
  readonly kind: GistErrorKind;
  constructor(kind: GistErrorKind) {
    super(kind);
    this.name = "GistError";
    this.kind = kind;
  }
}

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export interface GistClient {
  findBackup(token: string): Promise<string | null>;
  create(token: string, envelopeJson: string): Promise<string>;
  update(token: string, id: string, envelopeJson: string): Promise<void>;
  read(token: string, id: string): Promise<string>;
  remove(token: string, id: string): Promise<void>;
}

function mapStatus(res: Response, isCreate: boolean): GistError {
  const s = res.status;
  if (s === 401) return new GistError("badToken");
  if (s === 403 || s === 429) {
    return new GistError(res.headers.get("x-ratelimit-remaining") === "0" ? "rateLimited" : "missingScope");
  }
  if (s === 404) return new GistError(isCreate ? "missingScope" : "notFound");
  return new GistError("unknown");
}

interface GistFile {
  content?: unknown;
  truncated?: unknown;
  raw_url?: unknown;
}

/** Only this host is ever fetched for truncated files (CSP connect-src needs it too). */
export const GIST_RAW_HOST = "gist.githubusercontent.com";
interface GistJson {
  id?: unknown;
  files?: Record<string, GistFile | undefined>;
}

export function createGistClient(fetchImpl?: FetchLike): GistClient {
  const doFetch: FetchLike = (i, o) => (fetchImpl ?? globalThis.fetch.bind(globalThis))(i, o);

  async function call(
    token: string,
    path: string,
    init: RequestInit = {},
    isCreate = false,
  ): Promise<Response> {
    let res: Response;
    try {
      res = await doFetch(`${API}/gists${path}`, {
        ...init,
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/vnd.github+json",
          "X-GitHub-Api-Version": "2022-11-28",
          ...(init.body ? { "Content-Type": "application/json" } : {}),
        },
      });
    } catch {
      throw new GistError("offline");
    }
    if (!res.ok) throw mapStatus(res, isCreate);
    return res;
  }

  async function json(res: Response): Promise<unknown> {
    try {
      return await res.json();
    } catch {
      throw new GistError("unknown");
    }
  }

  const body = (envelopeJson: string, extra: object = {}): string =>
    JSON.stringify({
      description: BACKUP_DESCRIPTION,
      ...extra,
      files: { [BACKUP_FILENAME]: { content: envelopeJson } },
    });

  return {
    async findBackup(token) {
      for (let page = 1; page <= MAX_PAGES; page++) {
        const list = await json(await call(token, `?per_page=100&page=${page}`));
        if (!Array.isArray(list)) throw new GistError("unknown");
        const hit = (list as GistJson[]).find(
          (g) => g && typeof g.id === "string" && g.files && g.files[BACKUP_FILENAME],
        );
        if (hit) return hit.id as string;
        if (list.length < 100) return null;
      }
      return null;
    },
    async create(token, envelopeJson) {
      const res = await call(token, "", { method: "POST", body: body(envelopeJson, { public: false }) }, true);
      const data = (await json(res)) as GistJson;
      if (typeof data?.id !== "string") throw new GistError("unknown");
      return data.id;
    },
    async update(token, id, envelopeJson) {
      await call(token, `/${encodeURIComponent(id)}`, { method: "PATCH", body: body(envelopeJson) });
    },
    async read(token, id) {
      const data = (await json(await call(token, `/${encodeURIComponent(id)}`))) as GistJson;
      const file = data?.files?.[BACKUP_FILENAME];
      if (!file) throw new GistError("notFound");
      if (file.truncated === true) {
        // Raw fetch deliberately carries NO Authorization header (secret gist URLs are unguessable).
        let url: URL;
        try {
          url = new URL(String(file.raw_url));
        } catch {
          throw new GistError("unknown");
        }
        if (url.protocol !== "https:" || url.hostname !== GIST_RAW_HOST) throw new GistError("unknown");
        let res: Response;
        try {
          res = await doFetch(url.toString());
        } catch {
          throw new GistError("offline");
        }
        if (!res.ok) throw mapStatus(res, false);
        try {
          return await res.text();
        } catch {
          throw new GistError("unknown");
        }
      }
      if (typeof file.content !== "string") throw new GistError("unknown");
      return file.content;
    },
    async remove(token, id) {
      await call(token, `/${encodeURIComponent(id)}`, { method: "DELETE" });
    },
  };
}
