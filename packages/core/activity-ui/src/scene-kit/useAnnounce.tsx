import { useCallback, useState, type ReactElement } from "react";

/**
 * aria-live announcer (051 R6/R8: "spoken" prompts become captions + announcements). Render `region`
 * once inside the scene; call `announce(text)` after each interaction.
 */
export function useAnnounce(): { announce: (message: string) => void; region: ReactElement } {
  const [message, setMessage] = useState("");
  const announce = useCallback((next: string) => setMessage(next), []);
  const region = (
    <div className="sk-live" role="status" aria-live="polite" aria-atomic="true">
      {message}
    </div>
  );
  return { announce, region };
}
