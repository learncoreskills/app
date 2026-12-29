/**
 * Anonymous game counters (099 US3): POST /api/count {event, subject, activity}. Nothing about the caller is read or
 * stored: no cookie, no identifier, no IP address. Every other request is left to the static site.
 */
export interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  /** Workers Analytics Engine. */
  COUNTS?: { writeDataPoint(point: { blobs: string[]; doubles: number[]; indexes: string[] }): void };
}

const EVENTS: readonly unknown[] = ["game_start", "game_end", "error"];
const FIELDS = ["activity", "event", "subject"].join();
const ID = /^[A-Za-z0-9._-]{1,80}$/;
const MAX_BODY = 512;

const isId = (value: unknown): value is string => typeof value === "string" && ID.test(value);
const status = (code: number): Response => new Response(null, { status: code });

export async function handleCount(request: Request, env: Env): Promise<Response> {
  if (request.method !== "POST") return status(405);
  const text = await request.text();
  if (text.length > MAX_BODY) return status(413);
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return status(400);
  }
  if (typeof body !== "object" || body === null || Object.keys(body).sort().join() !== FIELDS) return status(400);
  const { event, subject, activity } = body as Record<string, unknown>;
  if (!EVENTS.includes(event) || !isId(subject) || !isId(activity)) return status(400);
  env.COUNTS?.writeDataPoint({ blobs: [event as string, subject, activity], doubles: [1], indexes: [subject] });
  return status(204);
}

export default {
  fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === "/api/count") return handleCount(request, env);
    if (pathname.startsWith("/api/")) return Promise.resolve(status(404));
    return env.ASSETS.fetch(request);
  },
};
