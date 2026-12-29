import { useEffect, useState } from "react";

/** Step interval for stepwise reveals (pairing, aligning, pouring). */
export const REVEAL_STEP_MS = 350;

/**
 * Number of reveal steps shown so far, 0..total. Inactive -> 0. Reduced motion jumps straight to the
 * end state (051 FR-005); otherwise one more step every `stepMs`.
 */
export function useRevealStep(total: number, active: boolean, reducedMotion: boolean, stepMs = REVEAL_STEP_MS): number {
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (!active) {
      setStep(0);
      return;
    }
    if (reducedMotion) {
      setStep(total);
      return;
    }
    const timer = setInterval(() => {
      setStep((s) => {
        if (s + 1 >= total) clearInterval(timer);
        return Math.min(s + 1, total);
      });
    }, stepMs);
    return () => clearInterval(timer);
  }, [active, reducedMotion, total, stepMs]);
  return step;
}

/** Index pairs for a pairing reveal: [[0,0],[1,1],...] up to the shorter side. */
export function pairingSteps(left: number, right: number): [number, number][] {
  return Array.from({ length: Math.min(left, right) }, (_, i): [number, number] => [i, i]);
}
