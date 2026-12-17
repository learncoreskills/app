import { useEffect, useImperativeHandle, useRef, type Ref } from "react";

import {
  itemToMasterySignal,
  parseGameMessage,
  withGameCsp,
  type GameMasterySignal,
  type GameToApp,
} from "@learncoreskills/subject-contract";

/** What the site can call on a running game. */
export interface GameFrameHandle {
  /** Asks the game for its current score and time; it comes back through `onResult` (`final` is false until the session is finished). */
  requestResult: () => void;
}

export interface GameFrameProps {
  /** Gives the site a handle to ask for the score and time at any moment. */
  handleRef?: Ref<GameFrameHandle>;
  /** The game's id (also the mastery `activityKey`). */
  gameId: string;
  /** The complete game.html text. */
  html: string;
  /** The competency tier's grade, recorded on every mastery signal. */
  grade: number;
  lang: "en" | "fr";
  seed: number;
  tier: number;
  reducedMotion: boolean;
  sound?: boolean;
  /** Accessible name of the frame, in the page language. */
  title: string;
  /** One call per question the child finishes. */
  onSignal: (signal: GameMasterySignal) => void;
  /** The child finished the session. */
  onResult?: (result: Extract<GameToApp, { type: "result" }>) => void;
  /** Fatal fault, or the game never said ready; the caller shows its fallback. */
  onError: (message: string) => void;
  /** Milliseconds to wait for `ready` after `hello` (default 5000). */
  readyTimeoutMs?: number;
  /** Clock for signal timestamps (tests). */
  now?: () => number;
  /** Pauses the game (e.g. the tab is hidden or a dialog is open). */
  paused?: boolean;
}

/**
 * Runs one standalone game (spec 094) in a sandboxed iframe: scripts only, no same-origin, a CSP the app injects
 * (no network, no external loads). The handshake is hello -> init -> ready; every later message is validated before use.
 * The game keeps its own scoring; the app only turns its per-item evidence into mastery signals.
 */
export function GameFrame(props: GameFrameProps) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const live = useRef(props);
  live.current = props;
  const { html, gameId, lang, seed, tier, reducedMotion, sound = false, readyTimeoutMs = 5000 } = props;

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let ready = false;
    const post = (data: unknown) => frameRef.current?.contentWindow?.postMessage(data, "*");
    const onMessage = (e: MessageEvent) => {
      if (e.source === null || e.source !== frameRef.current?.contentWindow) return;
      const msg = parseGameMessage(e.data);
      if (!msg) return;
      const p = live.current;
      switch (msg.type) {
        case "hello":
          post({ v: 1, type: "init", lang, seed, tier, reducedMotion, sound });
          timer = setTimeout(() => { if (!ready) p.onError("The game did not start."); }, readyTimeoutMs);
          break;
        case "ready":
          ready = true;
          clearTimeout(timer);
          break;
        case "item":
          p.onSignal(itemToMasterySignal(msg, { gameId: p.gameId, grade: p.grade, now: (p.now ?? Date.now)() }));
          break;
        case "result":
          p.onResult?.(msg);
          break;
        case "error":
          p.onError(msg.message);
          break;
      }
    };
    window.addEventListener("message", onMessage);
    return () => {
      window.removeEventListener("message", onMessage);
      clearTimeout(timer);
    };
  }, [html, gameId, lang, seed, tier, reducedMotion, sound, readyTimeoutMs]);

  useImperativeHandle(props.handleRef, () => ({
    requestResult: () => frameRef.current?.contentWindow?.postMessage({ v: 1, type: "getResult" }, "*"),
  }), []);

  useEffect(() => {
    frameRef.current?.contentWindow?.postMessage({ v: 1, type: props.paused ? "pause" : "resume" }, "*");
  }, [props.paused]);

  return (
    <iframe
      ref={frameRef}
      className="game-frame"
      title={props.title}
      sandbox="allow-scripts"
      referrerPolicy="no-referrer"
      srcDoc={withGameCsp(html)}
      style={{ width: "100%", minHeight: "70vh", border: 0 }}
    />
  );
}
