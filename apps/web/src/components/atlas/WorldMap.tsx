import { useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { Link } from "react-router-dom";

import type { AtlasWorld } from "../../domain/atlas/atlasContent.js";
import type { SkillsFrameworkTier } from "../../domain/curriculum/skillsFrameworkSkills.js";
import { layoutWorldMap, MAP_HEIGHT, MAP_WIDTH } from "../../domain/atlas/atlasWorldMap.js";
import { useTranslation } from "../../i18n/useTranslation.js";
import type { AtlasWorldProgress } from "../../report/atlasModel.js";
import { themeVars } from "./WorldStage.js";

/** The part of the canvas on screen, in canvas units. */
interface View {
  x: number;
  y: number;
  w: number;
}

const FULL: View = { x: 0, y: 0, w: MAP_WIDTH };
const MIN_WIDTH = 170;
const RATIO = MAP_HEIGHT / MAP_WIDTH;

/** Keeps a view inside the canvas and at a sensible zoom; its height follows from its width. */
function clampView(v: View): View {
  const w = Math.min(MAP_WIDTH, Math.max(MIN_WIDTH, v.w));
  const h = w * RATIO;
  return { w, x: Math.min(MAP_WIDTH - w, Math.max(0, v.x)), y: Math.min(MAP_HEIGHT - h, Math.max(0, v.y)) };
}

/** A view of the same aspect centred on (cx, cy). */
function viewAround(cx: number, cy: number, w: number): View {
  const clamped = Math.min(MAP_WIDTH, Math.max(MIN_WIDTH, w));
  return clampView({ w: clamped, x: cx - clamped / 2, y: cy - (clamped * RATIO) / 2 });
}

const starsClass = (stars: number): string => `world-map-pin--s${stars}`;

/**
 * One world's own map, above its levels: the seven lands as islands and every activity as a pin
 * (a fictive country). Drag to move, + and − to zoom, tap a land to zoom to it, tap a pin to play.
 */
export function WorldMap({ style, progress, here }: { style: AtlasWorld; progress: AtlasWorldProgress; here: SkillsFrameworkTier | null }) {
  const { t, lang } = useTranslation();
  const layout = useMemo(
    () => layoutWorldMap(style.id, progress.continents.map((c) => ({ tier: c.tier, countries: c.countries.length }))),
    [style.id, progress],
  );
  const [view, setView] = useState<View>(FULL);
  const [focusLand, setFocusLand] = useState<number | null>(null);
  const [hover, setHover] = useState<{ land: number; country: number } | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<{ x: number; y: number; view: View } | null>(null);
  const moved = useRef(false);

  const scale = view.w / MAP_WIDTH;
  const pinRadius = Math.max(3, 8 * scale);
  const showPinNames = focusLand !== null && view.w <= MAP_WIDTH * 0.6;

  function zoom(factor: number): void {
    const cx = view.x + view.w / 2;
    const cy = view.y + (view.w * RATIO) / 2;
    setView(viewAround(cx, cy, view.w * factor));
    setFocusLand(null);
  }

  function reset(): void {
    setView(FULL);
    setFocusLand(null);
  }

  function focus(index: number): void {
    if (moved.current) return;
    const land = layout.lands[index];
    if (land === undefined) return;
    setFocusLand(index);
    setView(viewAround(land.cx, land.cy, Math.max(land.r * 2.9, MIN_WIDTH)));
  }

  function onPointerDown(e: ReactPointerEvent<SVGSVGElement>): void {
    drag.current = { x: e.clientX, y: e.clientY, view };
    moved.current = false;
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function onPointerMove(e: ReactPointerEvent<SVGSVGElement>): void {
    const start = drag.current;
    const box = svgRef.current?.getBoundingClientRect();
    if (start === null || box === undefined || box.width === 0) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) + Math.abs(dy) > 6) moved.current = true;
    if (!moved.current) return;
    const unit = start.view.w / box.width;
    setFocusLand(null);
    setView(clampView({ w: start.view.w, x: start.view.x - dx * unit, y: start.view.y - dy * unit }));
  }

  function endDrag(): void {
    drag.current = null;
  }

  return (
    <figure className="world-map" style={themeVars(style)} data-pattern={style.pattern} aria-label={`${style.name[lang]}`}>
      <div className="world-map-tools" role="toolbar" aria-label={t("atlas.map.tools")}>
        <button type="button" onClick={() => zoom(0.7)} aria-label={t("atlas.map.zoomIn")} disabled={view.w <= MIN_WIDTH}>+</button>
        <button type="button" onClick={() => zoom(1 / 0.7)} aria-label={t("atlas.map.zoomOut")} disabled={view.w >= MAP_WIDTH}>−</button>
        <button type="button" onClick={reset} aria-label={t("atlas.map.reset")}>{t("atlas.map.reset")}</button>
      </div>
      <svg
        ref={svgRef}
        className="world-map-canvas"
        viewBox={`${view.x} ${view.y} ${view.w} ${view.w * RATIO}`}
        role="group"
        aria-label={t("atlas.map.canvas")}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <rect className="world-map-sea" x={0} y={0} width={MAP_WIDTH} height={MAP_HEIGHT} />
        {layout.lands.map((land, i) => {
          const continent = progress.continents[i]!;
          const isHere = here === continent.tier;
          const labelSize = Math.max(9, 22 * scale);
          return (
            <g key={land.tier} className={`world-map-land${focusLand === i ? " is-focus" : ""}${isHere ? " is-here" : ""}`}>
              <path
                className="world-map-island"
                d={land.outline}
                role="button"
                tabIndex={0}
                aria-label={`${continent.name[lang]}`}
                onClick={() => focus(i)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    focus(i);
                  }
                }}
              />
              <text className="world-map-land-name" x={land.cx} y={land.cy + land.r + labelSize * 1.2} fontSize={labelSize} textAnchor="middle" pointerEvents="none">
                {continent.emblem} {continent.name[lang]}
              </text>
              {isHere && (
                <text className="world-map-here" x={land.cx} y={land.cy - land.r - labelSize * 0.4} fontSize={labelSize * 1.2} textAnchor="middle" pointerEvents="none">
                  ⛵
                </text>
              )}
              {land.pins.map((pin, j) => {
                const country = continent.countries[j]!;
                const active = hover?.land === i && hover.country === j;
                return (
                  <g key={country.key}>
                    <Link
                      to={`/${lang}${country.path}`}
                      className={`world-map-pin ${starsClass(country.stars)}${active ? " is-hover" : ""}`}
                      onPointerEnter={() => setHover({ land: i, country: j })}
                      onPointerLeave={() => setHover(null)}
                      onFocus={() => setHover({ land: i, country: j })}
                      onBlur={() => setHover(null)}
                      aria-label={country.name}
                    >
                      <circle cx={pin.x} cy={pin.y} r={active ? pinRadius * 1.4 : pinRadius} />
                    </Link>
                    {(showPinNames || active) && (
                      <text className="world-map-pin-name" x={pin.x} y={pin.y - pinRadius * 1.8} fontSize={Math.max(8, 11 * scale)} textAnchor="middle" pointerEvents="none">
                        {country.name}
                      </text>
                    )}
                  </g>
                );
              })}
            </g>
          );
        })}
        {style.scenery.slice(0, 3).map((item, i) => (
          <text key={i} className="world-map-scenery" x={60 + i * 340} y={MAP_HEIGHT - 28} fontSize={34} textAnchor="middle" pointerEvents="none">
            {item}
          </text>
        ))}
      </svg>
      <figcaption className="world-map-caption" aria-live="polite">
        {hover !== null ? (
          <CaptionCountry progress={progress} hover={hover} />
        ) : focusLand !== null ? (
          <CaptionLand style={style} progress={progress} index={focusLand} />
        ) : (
          <span>{t("atlas.map.hint")}</span>
        )}
      </figcaption>
    </figure>
  );
}

function CaptionCountry({ progress, hover }: { progress: AtlasWorldProgress; hover: { land: number; country: number } }) {
  const { t } = useTranslation();
  const country = progress.continents[hover.land]?.countries[hover.country];
  if (country === undefined) return null;
  return (
    <span>
      <strong>{country.name}</strong> · {country.activityLabel} · <span aria-hidden="true">{"★".repeat(country.stars) || "–"}</span>{" "}
      <span className="world-map-caption-hint">{country.stars === 0 ? t("atlas.unexplored") : t("atlas.visitAgain")}</span>
    </span>
  );
}

function CaptionLand({ style, progress, index }: { style: AtlasWorld; progress: AtlasWorldProgress; index: number }) {
  const { t, lang } = useTranslation();
  const continent = progress.continents[index];
  if (continent === undefined) return null;
  return (
    <span>
      <strong>
        {continent.emblem} {continent.name[lang]}
      </strong>{" "}
      · {continent.explored}/{continent.countries.length} {t("atlas.exploredLabel")} ·{" "}
      <Link className="world-map-open" to={`/${lang}/mathematics/${style.slug}/${continent.tier.toLowerCase()}`}>
        {t("atlas.map.openLand")} →
      </Link>
    </span>
  );
}
