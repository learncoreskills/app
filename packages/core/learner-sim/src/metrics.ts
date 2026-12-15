import type { SimSlice, Trace } from "./types.js";

/** Target success-rate band for a session (T016, spec "Metrics per slice"). */
export const BAND = { lo: 0.7, hi: 0.85 } as const;

export interface TraceMetrics {
  /** Sessions until every skill was mastered, or null. */
  sessionsToMastery: number | null;
  masteredShare: number;
  /** Share of sessions whose success rate lay inside the band. */
  bandShare: number;
  /** Share of answers whose content the child had already seen in the same session. */
  repetition: number;
  /** Answers on a skill before any of its prerequisites had been practised. */
  prereqViolations: number;
  retention14: number | null;
  retention30: number | null;
  stuck: boolean;
  /** `skill:tier` pairs shown to this child. */
  seen: string[];
}

export function traceMetrics(slice: SimSlice, trace: Trace): TraceMetrics {
  const bySession = new Map<number, { right: number; total: number; keys: Set<string> }>();
  let repeats = 0;
  const practised = new Set<string>();
  let violations = 0;
  const seen = new Set<string>();
  for (const e of trace.events) {
    const s = bySession.get(e.session) ?? { right: 0, total: 0, keys: new Set<string>() };
    s.total++;
    if (e.correct) s.right++;
    if (s.keys.has(e.key)) repeats++;
    s.keys.add(e.key);
    bySession.set(e.session, s);
    const skill = slice.skills.find((k) => k.id === e.skillId);
    if (skill !== undefined && skill.prereqs.some((p) => !practised.has(p))) violations++;
    practised.add(e.skillId);
    seen.add(`${e.skillId}:${e.tier}`);
  }
  const sessions = [...bySession.values()];
  const inBand = sessions.filter((s) => s.right / s.total >= BAND.lo && s.right / s.total <= BAND.hi).length;
  const mastered = Object.values(trace.masteredAt).filter((v) => v !== null).length;
  return {
    sessionsToMastery: trace.allMasteredAt,
    masteredShare: slice.skills.length === 0 ? 1 : mastered / slice.skills.length,
    bandShare: sessions.length === 0 ? 0 : inBand / sessions.length,
    repetition: trace.events.length === 0 ? 0 : repeats / trace.events.length,
    prereqViolations: violations,
    retention14: trace.retention.d14,
    retention30: trace.retention.d30,
    stuck: trace.stuck,
    seen: [...seen].sort(),
  };
}

/**
 * Items that cannot be answered: no options, a missing right answer or duplicate options. Sampled over every
 * skill, tier and a fixed seed range.
 */
export function deadEndItems(slice: SimSlice, samples = 20): string[] {
  const bad: string[] = [];
  for (const skill of slice.skills) {
    for (let tier = 1; tier <= skill.tiers; tier++) {
      for (let seed = 1; seed <= samples; seed++) {
        const item = skill.generate(tier, seed);
        const problem =
          item.options.length < 2
            ? "fewer than two options"
            : !item.options.includes(item.correctId)
              ? "right answer not offered"
              : new Set(item.options).size !== item.options.length
                ? "duplicate options"
                : undefined;
        if (problem !== undefined) {
          bad.push(`${skill.id}:${tier}:${seed} ${problem}`);
          break;
        }
      }
    }
  }
  return bad;
}

/** Skills no prerequisite chain can ever open (a prerequisite that does not exist or a cycle). */
export function unreachableSkills(slice: SimSlice): string[] {
  const ids = new Set(slice.skills.map((s) => s.id));
  const open = new Set<string>();
  let changed = true;
  while (changed) {
    changed = false;
    for (const s of slice.skills) {
      if (!open.has(s.id) && s.prereqs.every((p) => ids.has(p) && open.has(p))) {
        open.add(s.id);
        changed = true;
      }
    }
  }
  return slice.skills.filter((s) => !open.has(s.id)).map((s) => s.id);
}
