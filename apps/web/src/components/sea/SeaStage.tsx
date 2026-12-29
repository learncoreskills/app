import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";

import { ActiveLayer } from "./SeaFrame.js";
import { SAIL_EASING, canMove } from "./motion.js";

/** One screen of the sea. A new `key` is a new place, and the camera moves there. */
export interface SeaScreen {
  key: string;
  kind: "map" | "island" | "game" | "other";
  /** The island it belongs to, and the stop of a game: where the camera zooms to and from. */
  world?: string | undefined;
  stop?: string | undefined;
  /** Place in the suggested order, so neighbours slide the right way. */
  order?: number;
}

export interface SeaStageProps<S extends SeaScreen> {
  screen: S;
  children: (screen: S) => ReactNode;
}

interface Moving<S> {
  now: S;
  leaving: S | null;
  moves: number;
}

const find = (layer: Element, attribute: string, value: string | undefined): Element | null =>
  value === undefined ? null : (Array.from(layer.querySelectorAll(`[${attribute}]`)).find((e) => e.getAttribute(attribute) === value) ?? null);

/** Middle of the island or stop the camera uses, as a point in the view; the middle of the view when it is not there. */
function pointOf(view: Element, layer: Element, screen: SeaScreen): { x: number; y: number } {
  const box = view.getBoundingClientRect();
  const target = find(layer, "data-stop", screen.stop) ?? find(layer, "data-isle", screen.world);
  if (target === null) return { x: box.width / 2, y: box.height / 2 };
  const r = target.getBoundingClientRect();
  return { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top };
}

/**
 * The middle zone. It keeps the screen being left on the page while the camera moves, so there is never a blank
 * moment: zoom between map and island, slide between islands, a circle opening from the stop for a game, the same in
 * reverse on the way back. Only position, scale and opacity move. With reduced motion, screens change at once.
 */
export function SeaStage<S extends SeaScreen>({ screen, children }: SeaStageProps<S>) {
  const view = useRef<HTMLDivElement>(null);
  const iris = useRef<HTMLDivElement>(null);
  const layers = useRef(new Map<string, HTMLDivElement>());
  const [state, setState] = useState<Moving<S>>({ now: screen, leaving: null, moves: 0 });
  let shown = state;
  if (state.now.key !== screen.key) {
    shown = { now: screen, leaving: canMove() ? state.now : null, moves: state.moves + 1 };
    setState(shown);
  }

  useLayoutEffect(() => {
    if (shown.moves === 0) return;
    const enter = layers.current.get(shown.now.key);
    enter?.focus({ preventScroll: true });
    const leave = shown.leaving === null ? undefined : layers.current.get(shown.leaving.key);
    if (shown.leaving === null || view.current === null || enter === undefined || leave === undefined) return;
    const running = move(view.current, iris.current, enter, leave, shown.now, shown.leaving);
    let live = true;
    const done = () => {
      if (live) setState((s) => ({ ...s, leaving: null }));
    };
    void Promise.all(running.map((a) => a.finished)).then(done, done);
    return () => {
      live = false;
      for (const a of running) a.cancel();
    };
  }, [shown.moves]);

  // A tab in the background may never finish an animation: do not keep an old screen for that.
  useEffect(() => {
    if (state.leaving === null) return;
    const id = window.setTimeout(() => setState((s) => ({ ...s, leaving: null })), 1500);
    return () => window.clearTimeout(id);
  }, [state.moves, state.leaving]);

  const visible = shown.leaving === null || shown.leaving.key === screen.key ? [screen] : [shown.leaving, screen];
  return (
    <div ref={view} className="sea-stage">
      {visible.map((s) => (
        <div
          key={s.key}
          ref={(el) => {
            if (el === null) layers.current.delete(s.key);
            else layers.current.set(s.key, el);
          }}
          className="sea-layer"
          tabIndex={-1}
          inert={s !== screen}
        >
          <ActiveLayer.Provider value={s === screen}>{children(s)}</ActiveLayer.Provider>
        </div>
      ))}
      <div ref={iris} className="sea-iris" aria-hidden="true" />
    </div>
  );
}

function move(view: HTMLElement, iris: HTMLElement | null, enter: HTMLElement, leave: HTMLElement, to: SeaScreen, from: SeaScreen): Animation[] {
  const run = (el: HTMLElement, frames: Keyframe[], duration: number, delay = 0) =>
    el.animate(frames, { duration, delay, easing: SAIL_EASING, fill: "both" });
  const pair = `${from.kind}>${to.kind}`;

  if (pair === "map>island" || pair === "island>map") {
    const zoomIn = to.kind === "island";
    const map = zoomIn ? leave : enter;
    const { x, y } = pointOf(view, map, zoomIn ? to : from);
    enter.style.transformOrigin = leave.style.transformOrigin = `${x}px ${y}px`;
    return zoomIn
      ? [
          run(leave, [{ transform: "none", opacity: 1 }, { opacity: 0, offset: 0.8 }, { transform: "scale(3.2)", opacity: 0 }], 600),
          run(enter, [{ transform: "scale(.3)", opacity: 0 }, { opacity: 1, offset: 0.7 }, { transform: "none", opacity: 1 }], 600),
        ]
      : [
          run(leave, [{ transform: "none", opacity: 1 }, { opacity: 0, offset: 0.8 }, { transform: "scale(.3)", opacity: 0 }], 600),
          run(enter, [{ transform: "scale(3.2)", opacity: 0 }, { opacity: 1, offset: 0.7 }, { transform: "none", opacity: 1 }], 600),
        ];
  }

  if (iris !== null && (to.kind === "game") !== (from.kind === "game") && (to.kind === "map" || from.kind === "map" || to.kind === "island" || from.kind === "island")) {
    const opening = to.kind === "game";
    const { x, y } = pointOf(view, opening ? leave : enter, opening ? to : from);
    const { width, height } = view.getBoundingClientRect();
    const reach = Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
    iris.style.left = `${x}px`;
    iris.style.top = `${y}px`;
    const small = "translate(-50%, -50%) scale(0)";
    // The disc is 40 px wide.
    const full = `translate(-50%, -50%) scale(${reach / 20})`;
    return opening
      ? [
          run(iris, [{ transform: small, opacity: 1 }, { transform: full, opacity: 1, offset: 0.7 }, { transform: full, opacity: 0 }], 500),
          run(enter, [{ opacity: 0 }, { opacity: 0, offset: 0.55 }, { opacity: 1 }], 500),
          run(leave, [{ opacity: 1 }, { opacity: 1, offset: 0.69 }, { opacity: 0, offset: 0.7 }, { opacity: 0 }], 500),
        ]
      : [
          run(iris, [{ transform: full, opacity: 1 }, { transform: small, opacity: 1 }], 500),
          run(leave, [{ opacity: 1 }, { opacity: 0, offset: 0.25 }, { opacity: 0 }], 500),
          run(enter, [{ opacity: 1 }, { opacity: 1 }], 500),
        ];
  }

  if (pair === "island>island" || pair === "game>game") {
    const side = Math.abs((to.order ?? 0) - (from.order ?? 0)) > 8 ? -1 : 1;
    const forward = ((to.order ?? 0) >= (from.order ?? 0) ? 1 : -1) * side;
    return [
      run(leave, [{ transform: "none" }, { transform: `translateX(${-100 * forward}%)` }], 800),
      run(enter, [{ transform: `translateX(${100 * forward}%)` }, { transform: "none" }], 800),
    ];
  }

  return [run(leave, [{ opacity: 1 }, { opacity: 0 }], 300), run(enter, [{ opacity: 0 }, { opacity: 1 }], 300)];
}
