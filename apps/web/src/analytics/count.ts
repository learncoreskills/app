/** 099 US3: anonymous game counters. Only the event, the subject and the activity are sent, never anything about the child. */
export type CountEvent = "game_start" | "game_end" | "error";

export interface Counted {
  subject: string;
  activity: string;
}

/** Fire and forget: a failure (offline, blocked, no server) must never reach the game. */
export function count(event: CountEvent, { subject, activity }: Counted): void {
  try {
    void fetch("/api/count", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ event, subject, activity }),
      credentials: "omit",
      referrerPolicy: "no-referrer",
      keepalive: true,
    }).catch(() => {});
  } catch {
    // No fetch: nothing to count with.
  }
}
