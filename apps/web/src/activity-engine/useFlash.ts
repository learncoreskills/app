import { useEffect, useState } from "react";

/**
 * Whether a flashed scene's content should currently be hidden: false until `flashMs` elapses,
 * then true until `reveal` (feedback is showing) brings it back so the child sees the answer.
 * Pedagogical, not decorative — it still applies under reduced motion.
 */
export function useFlash(flashMs: number | undefined, reveal: boolean): boolean {
  const [elapsed, setElapsed] = useState(false);

  useEffect(() => {
    if (flashMs === undefined) return;
    const timer = setTimeout(() => setElapsed(true), flashMs);
    return () => clearTimeout(timer);
  }, [flashMs]);

  return flashMs !== undefined && elapsed && !reveal;
}
