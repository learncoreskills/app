import { useMemo, useState } from "react";
import { Link } from "react-router-dom";

import type { AtlasWorld } from "../../domain/atlas/atlasContent.js";
import type { SkillsFrameworkTier } from "../../domain/curriculum/skillsFrameworkSkills.js";
import { layoutWorldMap, MAP_HEIGHT, MAP_WIDTH } from "../../domain/atlas/atlasWorldMap.js";
import { useTranslation } from "../../i18n/useTranslation.js";
import type { AtlasCountry, AtlasWorldProgress } from "../../report/atlasModel.js";
import { MapZoomTools, useMapCanvas, viewBoxOf } from "./mapCanvas.js";
import { themeVars } from "./WorldStage.js";

/**
 * One world's planisphere: the seven continents, one per land, each split into countries (one per
 * activity, coloured by its stars). A tap on a continent opens its page; a tap on a country plays it.
 * Drag and + / − zoom in and out.
 */
export function WorldMap({ style, progress, here }: { style: AtlasWorld; progress: AtlasWorldProgress; here: SkillsFrameworkTier | null }) {
  const { t, lang } = useTranslation();
  const layout = useMemo(
    () => layoutWorldMap(style.id, progress.continents.map((c) => ({ tier: c.tier, countries: c.countries.length }))),
    [style.id, progress],
  );
  const canvas = useMapCanvas();
  const { view, moved } = canvas;
  const [hover, setHover] = useState<{ land: number; country: number } | null>(null);

  const scale = view.w / MAP_WIDTH;
  const zoomedIn = view.w <= MAP_WIDTH * 0.6;
  const hovered: AtlasCountry | undefined = hover === null ? undefined : progress.continents[hover.land]?.countries[hover.country];

  return (
    <figure className="world-map" style={themeVars(style)} data-pattern={style.pattern} aria-label={style.name[lang]}>
      <MapZoomTools
        canZoomIn={canvas.canZoomIn}
        canZoomOut={canvas.canZoomOut}
        zoomIn={canvas.zoomIn}
        zoomOut={canvas.zoomOut}
        reset={canvas.reset}
      />
      <svg
        ref={canvas.svgRef}
        className="world-map-canvas"
        viewBox={viewBoxOf(view)}
        role="group"
        aria-label={t("atlas.map.canvas")}
        {...canvas.pointer}
      >
        <rect className="world-map-sea" x={0} y={0} width={MAP_WIDTH} height={MAP_HEIGHT} />
        <g className="world-map-grid" aria-hidden="true">
          {layout.grid.x.map((x) => (
            <line key={`x${x}`} x1={x} y1={0} x2={x} y2={MAP_HEIGHT} />
          ))}
          {layout.grid.y.map((y) => (
            <line key={`y${y}`} x1={0} y1={y} x2={MAP_WIDTH} y2={y} />
          ))}
        </g>
        {layout.lands.map((land, i) => {
          const continent = progress.continents[i]!;
          const isHere = here === continent.tier;
          const labelSize = Math.max(9, 22 * scale);
          const landPath = `/${lang}/mathematics/${style.slug}/${continent.tier.toLowerCase()}`;
          return (
            <g key={land.tier} className={`world-map-land${isHere ? " is-here" : ""}`}>
              <path className="world-map-island" d={land.outline} aria-hidden="true" pointerEvents="none" />
              {land.regions.map((region, j) => {
                const country = continent.countries[j]!;
                const active = hover?.land === i && hover.country === j;
                return (
                  <g key={country.key}>
                    <Link
                      to={`/${lang}${country.path}`}
                      className={`world-map-pin world-map-pin--s${country.stars}${active ? " is-hover" : ""}`}
                      onClick={(e) => {
                        if (moved.current) e.preventDefault();
                      }}
                      onPointerEnter={() => setHover({ land: i, country: j })}
                      onPointerLeave={() => setHover(null)}
                      onFocus={() => setHover({ land: i, country: j })}
                      onBlur={() => setHover(null)}
                      aria-label={`${country.name}, ${country.activityLabel}`}
                    >
                      <path d={region.d} />
                    </Link>
                    {(zoomedIn || active) && (
                      <text className="world-map-pin-name" x={region.x} y={region.y} fontSize={Math.max(8, 11 * scale)} textAnchor="middle" pointerEvents="none">
                        {country.name}
                      </text>
                    )}
                  </g>
                );
              })}
              <Link to={landPath} className="world-map-land-link" onClick={(e) => moved.current && e.preventDefault()} aria-label={continent.name[lang]}>
                <text className="world-map-land-name" x={land.cx} y={land.cy + land.r * 0.55 + labelSize * 1.2} fontSize={labelSize} textAnchor="middle">
                  {continent.emblem} {continent.name[lang]}
                </text>
              </Link>
              {isHere && (
                <text className="world-map-here" x={land.cx} y={land.cy - land.r * 0.55 - labelSize * 0.4} fontSize={labelSize * 1.2} textAnchor="middle" pointerEvents="none">
                  ⛵
                </text>
              )}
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
        {hovered !== undefined && hover !== null ? (
          <CaptionCountry country={hovered} />
        ) : (
          <span>{t("atlas.map.hint")}</span>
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

function CaptionCountry({ country }: { country: AtlasCountry }) {
  const { t } = useTranslation();
  return (
    <span>
      <strong>{country.name}</strong> · {country.activityLabel} · <span aria-hidden="true">{"★".repeat(country.stars) || "–"}</span>{" "}
      <span className="world-map-caption-hint">{country.stars === 0 ? t("atlas.unexplored") : t("atlas.visitAgain")}</span>
    </span>
  );
}
