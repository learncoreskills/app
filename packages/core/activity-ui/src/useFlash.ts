import { useEffect, useState } from "react";

/**
 * Whether a flashed scene's content should currently be hidden: false until `flashMs` elapses,
 * then true until `reveal` (feedback is showing) brings it back so the child sees the answer.
 * `restartKey` (079 F4): changing it shows the content again for another `flashMs` (a free replay).
 * Pedagogical, not decorative. Under reduced motion there is no timer at all (051 T112): the content
 * stays on screen, so the question can be answered without racing a clock.
 */
export function useFlash(flashMs: number | undefined, reveal: boolean, reducedMotion = false, restartKey = 0): boolean {
  const [elapsed, setElapsed] = useState(false);

  useEffect(() => {
    setElapsed(false);
    if (flashMs === undefined || reducedMotion) return;
    const timer = setTimeout(() => setElapsed(true), flashMs);
    return () => clearTimeout(timer);
  }, [flashMs, reducedMotion, restartKey]);

  return flashMs !== undefined && !reducedMotion && elapsed && !reveal;
}
