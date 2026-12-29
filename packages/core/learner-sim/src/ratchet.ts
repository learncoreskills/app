import type { SimReport } from "./simulate.js";

/** The numbers a slice's ledger baseline keeps (G5/G9: they can only move the good way). */
export interface SimBaseline {
  convergence: number;
  sessionsToMastery: number | null;
  bandShare: number;
  repetition: number;
  prereqViolations: number;
  retention14: number | null;
  retention30: number | null;
  deadEnds: number;
  unreachable: number;
}

export const SLACK = { convergence: 0.02, sessions: 0.05, band: 0.02, repetition: 0.02, retention: 0.02 } as const;

export const baselineOf = (r: SimReport): SimBaseline => ({
  convergence: r.convergence,
  sessionsToMastery: r.sessionsToMastery,
  bandShare: r.bandShare,
  repetition: r.repetition,
  prereqViolations: r.prereqViolations,
  retention14: r.retention14,
  retention30: r.retention30,
  deadEnds: r.deadEnds,
  unreachable: r.unreachable,
});

export interface RatchetResult {
  ok: boolean;
  regressions: string[];
  improvements: string[];
}

/** G5: convergence ≤ baseline + 5 %, band and retention not lower than baseline minus noise, counts not higher. */
export function compareToBaseline(base: SimBaseline, now: SimBaseline): RatchetResult {
  const regressions: string[] = [];
  const improvements: string[] = [];
  const lower = (name: string, b: number | null, n: number | null, slack: number): void => {
    if (b === null || n === null) return;
    if (n < b - slack) regressions.push(`${name} fell ${b} -> ${n}`);
    else if (n > b) improvements.push(`${name} ${b} -> ${n}`);
  };
  const upper = (name: string, b: number | null, n: number | null, slack: number): void => {
    if (b === null || n === null) return;
    if (n > b + slack) regressions.push(`${name} rose ${b} -> ${n}`);
    else if (n < b) improvements.push(`${name} ${b} -> ${n}`);
  };
  lower("convergence", base.convergence, now.convergence, SLACK.convergence);
  if (base.sessionsToMastery !== null && now.sessionsToMastery === null) regressions.push("sessionsToMastery lost (nobody converges)");
  else upper("sessionsToMastery", base.sessionsToMastery, now.sessionsToMastery, (base.sessionsToMastery ?? 0) * SLACK.sessions);
  lower("bandShare", base.bandShare, now.bandShare, SLACK.band);
  upper("repetition", base.repetition, now.repetition, SLACK.repetition);
  upper("prereqViolations", base.prereqViolations, now.prereqViolations, 0);
  lower("retention14", base.retention14, now.retention14, SLACK.retention);
  lower("retention30", base.retention30, now.retention30, SLACK.retention);
  upper("deadEnds", base.deadEnds, now.deadEnds, 0);
  upper("unreachable", base.unreachable, now.unreachable, 0);
  return { ok: regressions.length === 0, regressions, improvements };
}

/** The baseline after a run: each number keeps the better of old and new (never moves the wrong way). */
export function raiseBaseline(base: SimBaseline, now: SimBaseline): SimBaseline {
  const hi = (a: number | null, b: number | null): number | null => (a === null ? b : b === null ? a : Math.max(a, b));
  const lo = (a: number | null, b: number | null): number | null => (a === null ? b : b === null ? a : Math.min(a, b));
  return {
    convergence: Math.max(base.convergence, now.convergence),
    sessionsToMastery: lo(base.sessionsToMastery, now.sessionsToMastery),
    bandShare: Math.max(base.bandShare, now.bandShare),
    repetition: Math.min(base.repetition, now.repetition),
    prereqViolations: Math.min(base.prereqViolations, now.prereqViolations),
    retention14: hi(base.retention14, now.retention14),
    retention30: hi(base.retention30, now.retention30),
    deadEnds: Math.min(base.deadEnds, now.deadEnds),
    unreachable: Math.min(base.unreachable, now.unreachable),
  };
}
