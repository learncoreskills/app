import { useEffect, useState } from "react";

/**
 * Whether a flashed scene's content should currently be hidden: false until `flashMs` elapses,
 * then true until `reveal` (feedback is showing) brings it back so the child sees the answer.
 * Pedagogical, not decorative. Under reduced motion there is no timer at all (051 T112): the content
 * stays on screen, so the question can be answered without racing a clock.
 */
export function useFlash(flashMs: number | undefined, reveal: boolean, reducedMotion = false): boolean {
  const [elapsed, setElapsed] = useState(false);

  useEffect(() => {
    if (flashMs === undefined || reducedMotion) return;
    const timer = setTimeout(() => setElapsed(true), flashMs);
    return () => clearTimeout(timer);
  }, [flashMs, reducedMotion]);

  return flashMs !== undefined && !reducedMotion && elapsed && !reveal;
}
