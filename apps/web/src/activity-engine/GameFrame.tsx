import { useEffect, useImperativeHandle, useRef, type Ref } from "react";

import {
  gameItemToResultItem,
  parseGameMessage,
  withGameCsp,
  type ActivityResultItem,
  type GameToApp,
} from "@learncoreskills/subject-contract";

import { count, type CountEvent, type Counted } from "../analytics/count.js";

/** What the site can call on a running game. */
export interface GameFrameHandle {
  /** Asks the game for its current score and time; it comes back through `onResult` (`final` is false until the session is finished). */
  requestResult: () => void;
}

export interface GameFrameProps {
  /** Gives the site a handle to ask for the score and time at any moment. */
  handleRef?: Ref<GameFrameHandle>;
  /** The complete game.html text. */
  html: string;
  lang: "en" | "fr";
  seed: number;
  tier: number;
  reducedMotion: boolean;
  sound?: boolean;
  /** Accessible name of the frame, in the page language. */
  title: string;
  /** One call per question the child finishes. */
  onItem: (item: ActivityResultItem) => void;
  /** The child finished the session. */
  onResult?: (result: Extract<GameToApp, { type: "result" }>) => void;
  /** Fatal fault, or the game never said ready; the caller shows its fallback. */
  onError: (message: string) => void;
  /** Milliseconds to wait for `ready` after `hello` (default 5000). */
  readyTimeoutMs?: number;
  /** Pauses the game (e.g. the tab is hidden or a dialog is open). */
  paused?: boolean;
  /** What to count anonymously (start, end, error); absent = nothing is counted. */
  counted?: Counted;
}

/**
 * Runs one standalone game (spec 094) in a sandboxed iframe: scripts only, no same-origin, a CSP the app injects
 * (no network, no external loads). The handshake is hello -> init -> ready; every later message is validated before use.
 * The game only says what happened on each question; stars and progress are worked out from that by the app.
 */
export function GameFrame(props: GameFrameProps) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const live = useRef(props);
  live.current = props;
  const { html, lang, seed, tier, reducedMotion, sound = false, readyTimeoutMs = 5000 } = props;

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let ready = false;
    let playing = false;
    const tally = (event: CountEvent) => { if (live.current.counted) count(event, live.current.counted); };
    const started = () => { if (!playing) { playing = true; tally("game_start"); } };
    const fail = (message: string) => { tally("error"); live.current.onError(message); };
    const post = (data: unknown) => frameRef.current?.contentWindow?.postMessage(data, "*");
    const onMessage = (e: MessageEvent) => {
      if (e.source === null || e.source !== frameRef.current?.contentWindow) return;
      const msg = parseGameMessage(e.data);
      if (!msg) return;
      const p = live.current;
      switch (msg.type) {
        case "hello":
          post({ v: 1, type: "init", lang, seed, tier, reducedMotion, sound: live.current.sound ?? false });
          timer = setTimeout(() => { if (!ready) fail("The game did not start."); }, readyTimeoutMs);
          break;
        case "ready":
          ready = true;
          clearTimeout(timer);
          started();
          break;
        case "item":
          // A game replayed without reloading sends no new `ready`.
          started();
          p.onItem(gameItemToResultItem(msg));
          break;
        case "result":
          if (msg.final) { tally("game_end"); playing = false; }
          p.onResult?.(msg);
          break;
        case "error":
          fail(msg.message);
          break;
      }
    };
    window.addEventListener("message", onMessage);
    return () => {
      window.removeEventListener("message", onMessage);
      clearTimeout(timer);
    };
  }, [html, lang, seed, tier, reducedMotion, readyTimeoutMs]);

  // The child can mute in the middle of a game: tell it, without restarting it.
  useEffect(() => {
    frameRef.current?.contentWindow?.postMessage({ v: 1, type: "sound", sound }, "*");
  }, [sound]);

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
