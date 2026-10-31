import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { atlasWorld } from "../../domain/atlas/atlasContent.js";
import { MAP_HEIGHT, MAP_WIDTH } from "../../domain/atlas/atlasWorldMap.js";
import { useTranslation } from "../../i18n/useTranslation.js";
import type { Atlas, AtlasWorldProgress } from "../../report/atlasModel.js";
import { MapZoomTools, useMapCanvas, viewBoxOf } from "./mapCanvas.js";

const SUN = { x: MAP_WIDTH / 2, y: MAP_HEIGHT / 2 - 10 };
const SUN_RADIUS = 66;
const MIN_PLANET = 14;
const MAX_PLANET = 34;
/** Three orbits, flattened a little so they read as seen from above. How many planets each carries, in order. */
const ORBITS = [
  { rx: 200, ry: 92, count: 5, speed: 0.11 },
  { rx: 315, ry: 146, count: 5, speed: 0.075 },
  { rx: 425, ry: 196, count: 6, speed: 0.05 },
];

/** Completion band of a world from its stars: 0 not started, 1 started, 2 almost there, 3 mastered. */
function completionBand(stars: number, maxStars: number): 0 | 1 | 2 | 3 {
  const share = maxStars === 0 ? 0 : stars / maxStars;
  if (share === 0) return 0;
  if (share < 0.5) return 1;
  if (share < 0.8) return 2;
  return 3;
}

/** A planet grows with its number of activities; by area, so the largest world is the biggest. */
function planetRadius(countries: number, largest: number): number {
  return MIN_PLANET + (MAX_PLANET - MIN_PLANET) * Math.sqrt(countries / Math.max(1, largest));
}

/** Where a planet is at `time` seconds: its place on its orbit, turning. */
function planetPosition(orbit: (typeof ORBITS)[number], index: number, time: number): { x: number; y: number } {
  const angle = (index / orbit.count) * Math.PI * 2 + time * orbit.speed;
  return { x: SUN.x + orbit.rx * Math.cos(angle), y: SUN.y + orbit.ry * Math.sin(angle) };
}

/** The clock of the orbits, in seconds; stays still for people who ask for reduced motion. */
function useOrbitClock(): number {
  const [time, setTime] = useState(0);
  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches === true) return;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number): void => {
      setTime((now - start) / 1000);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);
  return time;
}

/**
 * The galaxy of Mathematics: the sun in the middle and every world a planet turning on its orbit. A
 * planet's size follows its number of activities and its colour its completion. A tap on a planet opens
 * that world. Drag and + / − zoom in and out.
 */
export function GalaxyMap({ atlas }: { atlas: Atlas }) {
  const { t, lang } = useTranslation();
  const largest = Math.max(1, ...atlas.worlds.map((w) => w.countries));
  const time = useOrbitClock();
  const canvas = useMapCanvas();
  const { view, moved } = canvas;
  const [hover, setHover] = useState<AtlasWorldProgress | null>(null);

  // Place every planet on its orbit, then draw the ones nearest the viewer last (on top).
  const placed: { w: AtlasWorldProgress; x: number; y: number; radius: number }[] = [];
  let next = 0;
  for (const orbit of ORBITS) {
    for (let j = 0; j < orbit.count && next < atlas.worlds.length; j++, next++) {
      const w = atlas.worlds[next]!;
      const { x, y } = planetPosition(orbit, j, time);
      placed.push({ w, x, y, radius: planetRadius(w.countries, largest) });
    }
  }
  placed.sort((a, b) => a.y - b.y);

  return (
    <figure className="galaxy-map" aria-label={t("atlas.galaxy.title")}>
      <MapZoomTools
        canZoomIn={canvas.canZoomIn}
        canZoomOut={canvas.canZoomOut}
        zoomIn={canvas.zoomIn}
        zoomOut={canvas.zoomOut}
        reset={canvas.reset}
      />
      <svg
        ref={canvas.svgRef}
        className="galaxy-canvas"
        viewBox={viewBoxOf(view)}
        role="group"
        aria-label={t("atlas.galaxy.canvas")}
        {...canvas.pointer}
      >
        <defs>
          <radialGradient id="galaxy-sun-glow">
            <stop offset="0" stopColor="#fff6b0" />
            <stop offset="0.55" stopColor="#ffd84a" />
            <stop offset="1" stopColor="#ff9f1c" stopOpacity="0.9" />
          </radialGradient>
        </defs>
        <rect className="galaxy-space" x={0} y={0} width={MAP_WIDTH} height={MAP_HEIGHT} />
        {ORBITS.map((orbit, k) => (
          <ellipse key={k} className="galaxy-orbit" cx={SUN.x} cy={SUN.y} rx={orbit.rx} ry={orbit.ry} />
        ))}
        <circle className="galaxy-sun-halo" cx={SUN.x} cy={SUN.y} r={SUN_RADIUS * 1.6} />
        <circle className="galaxy-sun" cx={SUN.x} cy={SUN.y} r={SUN_RADIUS} fill="url(#galaxy-sun-glow)" />
        <text className="galaxy-sun-name" x={SUN.x} y={SUN.y + SUN_RADIUS + 34} fontSize={22} textAnchor="middle" pointerEvents="none">
          ☀️ {t("atlas.galaxy.sun")}
        </text>
        {placed.map(({ w, x, y, radius }) => {
          const style = atlasWorld(w.id);
          if (style === undefined) return null;
          const band = completionBand(w.stars, w.maxStars);
          return (
            <Link
              key={w.id}
              to={`/${lang}/mathematics/${style.slug}`}
              className={`galaxy-planet galaxy-planet--c${band}`}
              onClick={(e) => moved.current && e.preventDefault()}
              onPointerEnter={() => setHover(w)}
              onPointerLeave={() => setHover(null)}
              onFocus={() => setHover(w)}
              onBlur={() => setHover(null)}
              aria-label={`${style.name[lang]}, ${w.topicLabel}, ★ ${w.stars}/${w.maxStars}`}
            >
              <circle className="galaxy-planet-body" cx={x} cy={y} r={radius} style={{ stroke: style.c1 }} />
              <text className="galaxy-planet-emblem" x={x} y={y + radius * 0.3} fontSize={radius * 0.9} textAnchor="middle" pointerEvents="none">
                {style.emblem}
              </text>
              <text className="galaxy-planet-name" x={x} y={y + radius + 18} fontSize={Math.max(12, 15 * (view.w / MAP_WIDTH))} textAnchor="middle" pointerEvents="none">
                {style.name[lang]}
              </text>
            </Link>
          );
        })}
      </svg>
      <figcaption className="galaxy-caption" aria-live="polite">
        {hover !== null ? (
          <span>
            <strong>{atlasWorld(hover.id)?.name[lang]}</strong> · {hover.topicLabel} · ★ {hover.stars}/{hover.maxStars} · {hover.explored}/{hover.countries} {t("atlas.exploredLabel")}
          </span>
        ) : (
          <span>{t("atlas.galaxy.hint")}</span>
        )}
      </figcaption>
      <ul className="world-map-legend" aria-label={t("atlas.map.legend")}>
        <li>
          <span className="world-map-swatch world-map-swatch--s0" aria-hidden="true" /> {t("atlas.unexplored")}
        </li>
        <li>
          <span className="world-map-swatch world-map-swatch--s1" aria-hidden="true" /> {t("atlas.map.s1")}
        </li>
        <li>
          <span className="world-map-swatch world-map-swatch--s2" aria-hidden="true" /> {t("atlas.map.s2")}
        </li>
        <li>
          <span className="world-map-swatch world-map-swatch--s3" aria-hidden="true" /> {t("atlas.map.s3")}
        </li>
      </ul>
    </figure>
  );
}
