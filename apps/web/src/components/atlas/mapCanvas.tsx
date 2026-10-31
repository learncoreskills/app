import { useState, useRef, type PointerEvent as ReactPointerEvent } from "react";

import { MAP_HEIGHT, MAP_WIDTH } from "../../domain/atlas/atlasWorldMap.js";
import { useTranslation } from "../../i18n/useTranslation.js";

/** The part of a map canvas on screen, in canvas units. */
export interface MapView {
  x: number;
  y: number;
  w: number;
}

export const MAP_RATIO = MAP_HEIGHT / MAP_WIDTH;
export const FULL_VIEW: MapView = { x: 0, y: 0, w: MAP_WIDTH };
export const MIN_VIEW_WIDTH = 150;

/** Keeps a view inside the canvas and at a sensible zoom; its height follows from its width. */
export function clampView(v: MapView): MapView {
  const w = Math.min(MAP_WIDTH, Math.max(MIN_VIEW_WIDTH, v.w));
  const h = w * MAP_RATIO;
  return { w, x: Math.min(MAP_WIDTH - w, Math.max(0, v.x)), y: Math.min(MAP_HEIGHT - h, Math.max(0, v.y)) };
}

/** A view of the same aspect centred on (cx, cy). */
export function viewAround(cx: number, cy: number, w: number): MapView {
  const clamped = Math.min(MAP_WIDTH, Math.max(MIN_VIEW_WIDTH, w));
  return clampView({ w: clamped, x: cx - clamped / 2, y: cy - (clamped * MAP_RATIO) / 2 });
}

export function viewBoxOf(v: MapView): string {
  return `${v.x} ${v.y} ${v.w} ${v.w * MAP_RATIO}`;
}

/**
 * Zoom, drag and reset for a map canvas. Dragging moves the view; `moved` tells a click that it was
 * the end of a drag, so it must not open anything.
 */
export function useMapCanvas() {
  const [view, setView] = useState<MapView>(FULL_VIEW);
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<{ x: number; y: number; view: MapView } | null>(null);
  const moved = useRef(false);

  function zoom(factor: number): void {
    setView((v) => viewAround(v.x + v.w / 2, v.y + (v.w * MAP_RATIO) / 2, v.w * factor));
  }

  function onPointerDown(e: ReactPointerEvent<SVGSVGElement>): void {
    drag.current = { x: e.clientX, y: e.clientY, view };
    moved.current = false;
  }

  function onPointerMove(e: ReactPointerEvent<SVGSVGElement>): void {
    const start = drag.current;
    const box = svgRef.current?.getBoundingClientRect();
    if (start === null || box === undefined || box.width === 0) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) + Math.abs(dy) > 6) moved.current = true;
    if (!moved.current) return;
    // Capture only once dragging: capturing on press would stop the click reaching a link.
    e.currentTarget.setPointerCapture(e.pointerId);
    const unit = start.view.w / box.width;
    setView(clampView({ w: start.view.w, x: start.view.x - dx * unit, y: start.view.y - dy * unit }));
  }

  function endDrag(): void {
    drag.current = null;
  }

  return {
    view,
    svgRef,
    moved,
    canZoomIn: view.w > MIN_VIEW_WIDTH,
    canZoomOut: view.w < MAP_WIDTH,
    zoomIn: () => zoom(0.7),
    zoomOut: () => zoom(1 / 0.7),
    reset: () => setView(FULL_VIEW),
    pointer: { onPointerDown, onPointerMove, onPointerUp: endDrag, onPointerCancel: endDrag },
  };
}

/** The + / − / whole-canvas buttons of a map. */
export function MapZoomTools({ canZoomIn, canZoomOut, zoomIn, zoomOut, reset }: {
  canZoomIn: boolean;
  canZoomOut: boolean;
  zoomIn: () => void;
  zoomOut: () => void;
  reset: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="world-map-tools" role="toolbar" aria-label={t("atlas.map.tools")}>
      <button type="button" onClick={zoomIn} aria-label={t("atlas.map.zoomIn")} disabled={!canZoomIn}>+</button>
      <button type="button" onClick={zoomOut} aria-label={t("atlas.map.zoomOut")} disabled={!canZoomOut}>−</button>
      <button type="button" onClick={reset} aria-label={t("atlas.map.reset")}>{t("atlas.map.reset")}</button>
    </div>
  );
}
