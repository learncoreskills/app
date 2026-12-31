import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { canSpeak, speak } from "@learncoreskills/activity-ui";

import type { Captain } from "../../domain/sea/captain.js";
import { useTranslation } from "../../i18n/useTranslation.js";
import { CaptainFace } from "./drawings/Captain.js";
import { DepthDefs } from "./drawings/Isle.js";
import { Imki, type ImkiMood } from "./drawings/Imki.js";
import { Star } from "./drawings/shapes.js";
import { canMove } from "./motion.js";
import { worldVars } from "./seaNav.js";
import "./sea.css";

export interface Crumb {
  label: string;
  icon?: ReactNode;
  /** Goes back to that place; the last crumb is where the child is and does nothing. */
  onBack?: () => void;
}

interface Frame {
  owlSlot: HTMLElement | null;
  /** Sends stars from an element to the counter, which counts them when they land. */
  flyStars: (from: Element | null, count: number) => void;
}

const FrameContext = createContext<Frame | null>(null);
/** False inside a screen that is sliding away: its owl stays quiet. */
export const ActiveLayer = createContext(true);

export const useSeaFrame = (): Frame | null => useContext(FrameContext);

export interface SeaFrameProps {
  crumbs: Crumb[];
  /** Topic id of the island the child is on; colours the edges of both bars. */
  world?: string | undefined;
  stars: number;
  /** Shows the captain's face as the door to the collection. */
  crew?: { captain: Captain; onOpen: () => void } | undefined;
  children: ReactNode;
}

/**
 * The one frame of every child screen (spec 095): where am I (the trail and the stars), the place, and what next
 * (the owl and at most one yellow button). It covers the page: the site's own menu, footer, build number and ads
 * are not shown while it is open.
 */
export function SeaFrame({ crumbs, world, stars, crew, children }: SeaFrameProps) {
  const { t } = useTranslation();
  const [owlSlot, setOwlSlot] = useState<HTMLElement | null>(null);
  const counter = useRef<HTMLDivElement>(null);
  const [inFlight, setInFlight] = useState(0);
  const [landed, setLanded] = useState(0);

  useLayoutEffect(() => {
    document.body.classList.add("sea-open");
    return () => document.body.classList.remove("sea-open");
  }, []);

  const flyStars = useCallback((from: Element | null, count: number) => {
    const target = counter.current;
    if (count <= 0 || target === null || from === null || !canMove()) return;
    setInFlight(count);
    const a = from.getBoundingClientRect();
    const b = target.getBoundingClientRect();
    const star = document.createElement("div");
    star.className = "sea-flying-star";
    star.setAttribute("aria-hidden", "true");
    star.innerHTML = target.querySelector("svg")?.outerHTML ?? "";
    document.body.append(star);
    const at = (x: number, y: number, more: string) => `translate(${x - 28}px, ${y - 28}px) ${more}`;
    const startX = a.left + a.width / 2;
    const startY = a.top + a.height / 2;
    const flight = star.animate(
      [
        { transform: at(startX, startY, "scale(.6)") },
        { transform: at(window.innerWidth / 2, window.innerHeight * 0.38, "scale(2.4) rotate(180deg)"), offset: 0.5 },
        { transform: at(b.left + 16, b.top + b.height / 2, "scale(.55) rotate(360deg)") },
      ],
      { duration: 1300, easing: "ease-in-out", fill: "both" },
    );
    const land = () => {
      star.remove();
      setInFlight(0);
      setLanded((n) => n + 1);
    };
    flight.onfinish = land;
    flight.oncancel = land;
  }, []);

  const frame = useMemo(() => ({ owlSlot, flyStars }), [owlSlot, flyStars]);
  const shown = Math.max(0, stars - inFlight);
  return (
    <FrameContext.Provider value={frame}>
      <div className="sea sea-w" style={worldVars(world)} data-world={world}>
        <DepthDefs />
        <header className="sea-top">
          <nav className="sea-trail" aria-label={t("sea.trail")}>
            <ol>
              {crumbs.map((c, i) => {
                const last = i === crumbs.length - 1;
                return (
                  <li key={i}>
                    <button type="button" aria-label={c.label} {...(last ? { "aria-current": "page" as const } : { onClick: c.onBack })}>
                      {c.icon}
                      {(last || c.icon === undefined) && <span>{c.label}</span>}
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>
          <div key={landed} ref={counter} className={`sea-stars${landed > 0 ? " sea-stars--landed" : ""}`} role="img" aria-label={t("sea.stars.label", { count: shown })}>
            <Star />
            <span>{shown}</span>
          </div>
          {crew !== undefined && (
            <button type="button" className="sea-crew-button" aria-label={t("sea.collection.open")} onClick={crew.onOpen}>
              <CaptainFace look={crew.captain} />
            </button>
          )}
        </header>
        <main className="sea-view">{children}</main>
        <footer className="sea-owl" ref={setOwlSlot} />
      </div>
    </FrameContext.Provider>
  );
}

export interface OwlSaysProps {
  /** One short sentence. */
  say: string;
  /** The one yellow button. */
  action?: { label: string; onClick: () => void; autoFocus?: boolean } | undefined;
  tone?: "right" | "wrong" | undefined;
}

/**
 * What the owl says now. In the frame it fills the bottom bar; outside one (a session shown on its own) it is a bar
 * that sticks to the bottom of the window, so a correction can never be below the visible screen.
 */
export function OwlSays({ say, action, tone }: OwlSaysProps) {
  const { t, lang } = useTranslation();
  const frame = useContext(FrameContext);
  const active = useContext(ActiveLayer);
  const button = useRef<HTMLButtonElement>(null);
  const focus = action?.autoFocus === true;
  const slot = frame?.owlSlot ?? null;
  useEffect(() => {
    if (focus && active) button.current?.focus({ preventScroll: true });
  }, [focus, active, say, slot]);

  if (!active) return null;
  const mood: ImkiMood = tone === "right" ? "cheering" : tone === "wrong" ? "thinking" : "hello";
  const picture = <Imki className="sea-owl-picture" mood={mood} />;
  const bar = (
    <div className="sea-owl-bar" data-tone={tone}>
      {/* The robot with the site's name under it: the logo, so a phone without an address bar still says where we are. */}
      <div className="sea-logo">
        {canSpeak() ? (
          <button type="button" className="sea-owl-button" aria-label={t("sea.owl.listen")} onClick={() => speak(say, lang)}>
            {picture}
          </button>
        ) : (
          picture
        )}
        <span className="sea-logo-name">{t("appNav.brandName")}</span>
      </div>
      <p role="status" className="sea-owl-says">
        {say}
      </p>
      {action !== undefined && (
        <button ref={button} type="button" className="sea-go" onClick={action.onClick}>
          {action.label}
        </button>
      )}
    </div>
  );
  if (frame === null) return <div className="sea-owl sea-owl--alone sea-w">{bar}</div>;
  return slot === null ? null : createPortal(bar, slot);
}
