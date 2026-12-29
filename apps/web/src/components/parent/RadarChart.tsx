import { useTranslation } from "../../i18n/useTranslation.js";

export interface RadarChartAxis {
  key: string;
  label: string;
  /** 0-100, or null when state is not "tracked". */
  current: number | null;
  /** 0-100, or null when state is not "tracked". */
  target: number | null;
  state: "tracked" | "not-applicable-at-grade" | "not-tracked-yet";
  /** Percentages used only for the accessible text, when the plotted scale isn't a percentage. */
  textCurrent?: number | null;
  textTarget?: number | null;
}

export interface RadarChartProps {
  axes: RadarChartAxis[];
  /** Optional labelled concentric circles (e.g. grade levels); `percent` is 0-100 of the radius. */
  rings?: { label: string; percent: number }[];
}

const SIZE = 460;
const CENTER = SIZE / 2;
const RADIUS = 130;
const LABEL_RADIUS = RADIUS + 32;
// Room either side of the circle for label text extending outward from a start/end anchor —
// without this the viewBox clips long labels near the left/right edges (0deg/180deg axes).
const HORIZONTAL_MARGIN = 110;

function pointAt(angle: number, radius: number): { x: number; y: number } {
  return { x: CENTER + radius * Math.cos(angle), y: CENTER + radius * Math.sin(angle) };
}

function angleFor(index: number, count: number): number {
  // Start at the top (-90deg) and go clockwise, evenly spaced.
  return -Math.PI / 2 + (index / count) * 2 * Math.PI;
}

/**
 * A label anchored "middle" on every axis (as if every spoke pointed straight up) collides with
 * its neighbors once there are more than a handful of axes, and clips against the SVG edge on the
 * left/right axes. Anchoring by which side of the circle the axis falls on — text starts to the
 * right of labels on the right half, ends to the left of labels on the left half, stays centered
 * near the top/bottom — is what a real radar chart does, and is enough to fix both problems
 * without a heavier layout algorithm.
 */
function anchorFor(angle: number): "start" | "middle" | "end" {
  const cos = Math.cos(angle);
  if (cos > 0.15) return "start";
  if (cos < -0.15) return "end";
  return "middle";
}

/**
 * Generic, dependency-free inline-SVG radar/spider chart (012-progression-radar-chart,
 * contracts/radar-chart-component.md). Has no mathematics- or framework-specific knowledge — it
 * only knows how to plot `axes`. A "tracked" axis plots `current`/`target` as two overlaid
 * shapes; any other state renders a muted spoke with no plotted point, so it can never be
 * mistaken for a real 0%/100% value. Every axis's label and value (or placeholder state) is also
 * exposed as plain text, visually hidden but present in the DOM, so the chart's information isn't
 * locked inside the SVG shapes alone.
 */
export function RadarChart({ axes, rings = [] }: RadarChartProps) {
  const { t } = useTranslation();
  const axisDescription = (axis: RadarChartAxis): string =>
    t("radarChart.axisDescription", {
      label: axis.label,
      state: axis.state,
      current: Math.round((axis.textCurrent !== undefined ? axis.textCurrent : axis.current) ?? 0),
      target: axis.textTarget !== undefined ? axis.textTarget : axis.target,
    });

  if (axes.length < 3) {
    return (
      <ul className="radar-chart-fallback-list" aria-label={t("radarChart.ariaLabel")}>
        {axes.map((axis) => (
          <li key={axis.key}>{axisDescription(axis)}</li>
        ))}
      </ul>
    );
  }

  const trackedIndexes = axes
    .map((axis, index) => ({ axis, index }))
    .filter(({ axis }) => axis.state === "tracked");

  const currentPoints = trackedIndexes.map(({ axis, index }) =>
    pointAt(angleFor(index, axes.length), (Math.max(0, Math.min(100, axis.current ?? 0)) / 100) * RADIUS),
  );
  // 046: a tracked axis with a null target (unknown grade) contributes no expected-shape vertex.
  const targetPoints = trackedIndexes
    .filter(({ axis }) => axis.target !== null)
    .map(({ axis, index }) =>
      pointAt(angleFor(index, axes.length), (Math.max(0, Math.min(100, axis.target ?? 0)) / 100) * RADIUS),
    );

  const toPointsAttr = (points: { x: number; y: number }[]): string =>
    points.map((p) => `${p.x},${p.y}`).join(" ");

  return (
    <div className="radar-chart">
      <svg
        className="radar-chart-svg"
        viewBox={`${-HORIZONTAL_MARGIN} 0 ${SIZE + 2 * HORIZONTAL_MARGIN} ${SIZE}`}
        width={SIZE}
        height={SIZE}
        role="img"
        aria-label={t("radarChart.ariaLabel")}
      >
        {rings.map((ring) => {
          const r = (ring.percent / 100) * RADIUS;
          return (
            <g key={ring.label}>
              <circle cx={CENTER} cy={CENTER} r={r} fill="none" className="radar-chart-ring" strokeWidth={1} />
              <text x={CENTER + 3} y={CENTER - r - 2} fontSize={9} className="radar-chart-ring-label">
                {ring.label}
              </text>
            </g>
          );
        })}
        {axes.map((axis, index) => {
          const angle = angleFor(index, axes.length);
          const spokeEnd = pointAt(angle, RADIUS);
          const labelPoint = pointAt(angle, LABEL_RADIUS);
          const muted = axis.state !== "tracked";
          return (
            <g key={axis.key}>
              <line
                x1={CENTER}
                y1={CENTER}
                x2={spokeEnd.x}
                y2={spokeEnd.y}
                className={muted ? "radar-chart-spoke-muted" : "radar-chart-spoke"}
                strokeWidth={1}
              />
              <text
                x={labelPoint.x}
                y={labelPoint.y}
                fontSize={11}
                textAnchor={anchorFor(angle)}
                className={muted ? "radar-chart-label-muted" : "radar-chart-label"}
              >
                {axis.label}
              </text>
            </g>
          );
        })}

        {targetPoints.length >= 3 && (
          <polygon
            points={toPointsAttr(targetPoints)}
            className="radar-chart-target-shape"
            fill="none"
            strokeWidth={1.5}
          />
        )}
        {currentPoints.length >= 3 && (
          <polygon points={toPointsAttr(currentPoints)} className="radar-chart-current-shape" strokeWidth={2} />
        )}
        {currentPoints.map((p, i) => (
          <circle
            key={`current-${trackedIndexes[i]!.axis.key}`}
            cx={p.x}
            cy={p.y}
            r={3}
            className="radar-chart-current-point"
          />
        ))}
      </svg>
      <ul className="radar-chart-accessible-list">
        {axes.map((axis) => (
          <li key={axis.key}>{axisDescription(axis)}</li>
        ))}
      </ul>
    </div>
  );
}
