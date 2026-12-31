/** The little worlds of an island's path (097): each topic of the path is its own place, reached over a bridge. */
import type { ReactNode } from "react";

export const ZONE_KINDS = ["jungle", "beach", "snow", "volcano", "crystal", "candy"] as const;
export type ZoneKind = (typeof ZONE_KINDS)[number];

const Pine = () => (
  <>
    <rect x={-4} y={-10} width={8} height={12} fill="#7a4a26" />
    <path d="M0-58L18-32H8L24-8H-24L-8-32H-18Z" fill="#3d8f79" />
    <path d="M0-58L10-44 4-46 0-42-4-46-10-44ZM-13-28L-8-32-4-28 2-32 8-32 13-28Z" fill="#fff" />
  </>
);
const Palm = () => (
  <>
    <path d="M-3 2C-8-18-4-32 4-42L9-39C2-28 1-14 5 2Z" fill="#a0672f" />
    {[-150, -105, -55, -10, 35].map((turn) => (
      <path key={turn} d="M0 0C8-10 22-10 30 2 18-2 8 2 0 0Z" fill={turn % 2 === 0 ? "#3f9b4b" : "#57b957"} transform={`translate(6 -42) rotate(${turn})`} />
    ))}
  </>
);
const Flower = () => (
  <>
    <path d="M-20 2C-24-20-8-24-6-10-6-34 18-34 14-10 24-22 34-8 22 2Z" fill="#4aa354" />
    {([[-12, -16], [8, -24], [20, -8]] as const).map(([x, y]) => (
      <g key={x} transform={`translate(${x} ${y})`}>
        {[0, 72, 144, 216, 288].map((t) => (
          <circle key={t} cy={-5} r={4} fill="#ff6fa5" transform={`rotate(${t})`} />
        ))}
        <circle r={3} fill="#ffd23f" />
      </g>
    ))}
  </>
);
const Volcano = () => (
  <>
    <path d="M-30 2L-10-36H10L30 2Z" fill="#8a5a4a" />
    <path d="M-10-36H10L6-24 2-30-2-18-6-30Z" fill="#ff6b35" />
    <circle cx={-2} cy={-46} r={7} fill="#d9d2d2" />
    <circle cx={8} cy={-54} r={9} fill="#ece8e8" />
  </>
);
const Crystals = () => (
  <>
    <path d="M-22 2L-26-22-18-32-10-22-12 2Z" fill="#8f7bea" />
    <path d="M-8 2L-12-38 0-54 12-38 8 2Z" fill="#6fd6e8" />
    <path d="M10 2L14-24 24-30 28-16 22 2Z" fill="#d37be0" />
    <path d="M0-54L12-38 8 2H0Z" fill="#fff" opacity={0.3} />
  </>
);
const Lolly = () => (
  <>
    <rect x={-2.5} y={-26} width={5} height={28} rx={2} fill="#fff" />
    <circle cy={-38} r={18} fill="#ff6fa5" />
    <path d="M0-38a4 4 0 0 1 8 0 9 9 0 0 1-18 0 13 13 0 0 1 27 0" fill="none" stroke="#fff" strokeWidth={4} strokeLinecap="round" />
  </>
);

const SCENERY: Record<ZoneKind, ReactNode> = { jungle: <Flower />, beach: <Palm />, snow: <Pine />, volcano: <Volcano />, crystal: <Crystals />, candy: <Lolly /> };

export const Scenery = ({ kind }: { kind: ZoneKind }) => (
  <svg viewBox="-34 -66 68 72" aria-hidden="true" focusable="false">
    <ellipse cy={2} rx={30} ry={4} fill="#000" opacity={0.12} />
    {SCENERY[kind]}
  </svg>
);

/** The gate before a bridge: barred until the region beyond it opens, then both doors stand aside. */
export const Gate = ({ open }: { open: boolean }) => (
  <svg viewBox="-40 -56 80 62" aria-hidden="true" focusable="false">
    {open ? (
      <path d="M-28 2V-34L-38-28V8ZM28 2V-34L38-28V8Z" fill="#c07a35" stroke="#7a4a26" strokeWidth={2} />
    ) : (
      <g>
        <rect x={-28} y={-34} width={56} height={36} rx={3} fill="#c07a35" />
        <path d="M-14-34V2M0-34V2M14-34V2M-28-24H28M-28-8H28" stroke="#7a4a26" strokeWidth={3} />
        <path d="M-6-18V-22a6 6 0 0 1 12 0v4" fill="none" stroke="#5a6478" strokeWidth={3.5} />
        <rect x={-9} y={-18} width={18} height={14} rx={3} fill="#ffd23f" />
        <circle cy={-11} r={2.6} fill="#7a4a26" />
      </g>
    )}
    <path d="M-30 4V-42M30 4V-42" stroke="#8a5227" strokeWidth={9} strokeLinecap="round" />
    <path d="M30-44V-54L40-50 30-46" fill={open ? "#3f9a50" : "#e0503f"} />
  </svg>
);

/** The island's treasure, at the very end of its path: shut until every game of the island has a star. */
export const Treasure = ({ open }: { open: boolean }) => (
  <svg viewBox="-60 -76 120 88" aria-hidden="true" focusable="false">
    <g stroke="#ffd23f" strokeWidth={5} strokeLinecap="round">
      <path d="M-42-40L-54-48M-26-56L-33-70M0-60V-74M26-56L33-70M42-40L54-48" />
    </g>
    <ellipse cy={6} rx={50} ry={6} fill="#000" opacity={0.18} />
    <path d="M-46 6L-36-4H36L46 6Z" fill="#b9b3c9" />
    <rect x={-34} y={-30} width={68} height={28} rx={5} fill="#8a3f9e" />
    <path d={open ? "M-34-32L-40-52Q0-70 40-52L34-32Z" : "M-34-28Q-34-54 0-54T34-28Z"} fill="#a555bd" />
    {open && <path d="M-30-30Q-20-46-8-36 0-50 10-36 22-46 30-30Z" fill="#ffd23f" />}
    <path d="M-34-28H34M-21-28V-3M21-28V-3" stroke="#ffd23f" strokeWidth={6} />
    <rect x={-10} y={-36} width={20} height={20} rx={5} fill="#ffd23f" stroke="#c98500" strokeWidth={2} />
    <path d="M0-33L2.6-28 8-27 4-23 5-18 0-21-5-18-4-23-8-27-2.6-28Z" fill="#fff" />
  </svg>
);

/** A closed, smooth line through the points. x is a percentage, y is in pixels. */
function smooth(points: readonly (readonly [number, number])[]): string {
  const at = (i: number) => points[(i + points.length) % points.length]!;
  let d = `M${at(0)[0]} ${at(0)[1]}`;
  for (let i = 0; i < points.length; i++) {
    const [p, q, r, t] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${q[0] + (r[0] - p[0]) / 6} ${q[1] + (r[1] - p[1]) / 6} ${r[0] - (t[0] - q[0]) / 6} ${r[1] - (t[1] - q[1]) / 6} ${r[0]} ${r[1]}`;
  }
  return `${d}Z`;
}

/** An irregular coast for an island of this height; the same seed always draws the same one. */
function coast(height: number, seed: number, inset: number): string {
  const wobble = (n: number) => ((seed * 31 + n * 47) % 7) + inset;
  const steps = Math.max(2, Math.round(height / 130));
  const side = Array.from({ length: steps - 1 }, (_, i) => ((i + 1) / steps) * height);
  const deep = inset * 3;
  return smooth([
    [14 + inset, 38 + deep],
    [36, 10 + deep + wobble(1)],
    [66, 18 + deep],
    [88 - inset, 34 + deep],
    ...side.map((y, i) => [99 - wobble(i + 2), y] as const),
    [86 - inset, height - 30 - deep],
    [60, height - 8 - deep - wobble(3)],
    [34, height - 20 - deep],
    [12 + inset, height - 34 - deep],
    ...[...side].reverse().map((y, i) => [1 + wobble(i + 5), y] as const),
  ]);
}

/** The ground of each kind of region: the land and its hills. */
const COLOURS: Record<ZoneKind, readonly [string, string]> = {
  jungle: ["#a9dd7f", "#6fbf5c"],
  beach: ["#ffe29a", "#f6c566"],
  snow: ["#eaf6ff", "#b7d9f3"],
  volcano: ["#f8b896", "#d9836a"],
  crystal: ["#cdbcf6", "#a58ce6"],
  candy: ["#ffc8de", "#ff9fc4"],
};

/** The room a river takes between two regions. */
export const RIVER = 88;
/** The shore above the first region and below the last one. */
export const SHORE = 34;

export interface Region {
  kind: ZoneKind;
  height: number;
  open: boolean;
}

/** A river's winding course across the island, at this height. */
const course = (y: number, seed: number): string => {
  const k = seed % 2 === 0 ? 1 : -1;
  return `M-4 ${y}C14 ${y - 22 * k} 30 ${y + 20 * k} 50 ${y}S86 ${y - 22 * k} 104 ${y + 4 * k}`;
};

/** The one ground of the whole island: its shadow on the sea, the shore, then region after region, cut by rivers. */
export function Terrain({ regions, height, seed, id }: { regions: readonly Region[]; height: number; seed: number; id: string }) {
  const shore = coast(height, seed, 0);
  let top = SHORE;
  const placed = regions.map((region) => {
    const at = top;
    top += region.height + RIVER;
    return { ...region, top: at };
  });
  return (
    <svg className="sea-isle-land" viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <defs>
        <clipPath id={id}>
          <path d={coast(height, seed, 3)} />
        </clipPath>
      </defs>
      <path d={shore} transform="translate(0 16)" fill="rgb(5 45 90 / 30%)" />
      <path d={shore} fill="none" stroke="rgb(255 255 255 / 45%)" strokeWidth={28} vectorEffect="non-scaling-stroke" />
      <path d={shore} fill="none" stroke="#fff" strokeWidth={16} vectorEffect="non-scaling-stroke" />
      <path d={shore} fill="#f4dc9a" stroke="#f4dc9a" strokeWidth={9} vectorEffect="non-scaling-stroke" />
      <g clipPath={`url(#${id})`}>
        {placed.map((region, i) => {
          const [land, hill] = COLOURS[region.kind];
          const from = i === 0 ? 0 : region.top - RIVER / 2;
          return (
            <g key={i}>
              <path d={i === 0 ? `M-4 0H104V${height}H-4Z` : `${course(from, seed + i)}V${height}H-4Z`} fill={land} />
              {Array.from({ length: Math.max(1, Math.floor(region.height / 200)) }, (_, n) => {
                const y = region.top + 190 + n * 190;
                const left = (n + i + seed) % 2 === 0;
                return <path key={n} d={left ? `M4 ${y}C12 ${y - 74} 34 ${y - 62} 48 ${y}Z` : `M52 ${y}C68 ${y - 80} 88 ${y - 54} 96 ${y}Z`} fill={hill} opacity={0.5} />;
              })}
              {!region.open && <rect x={-4} y={from} width={108} height={region.height + RIVER} fill="#dfe8f2" opacity={0.32} />}
            </g>
          );
        })}
        {placed.slice(1).map((region, i) => (
          <g key={i} fill="none" strokeLinecap="round">
            <path d={course(region.top - RIVER / 2, seed + i + 1)} stroke="#f4dc9a" strokeWidth={46} vectorEffect="non-scaling-stroke" />
            <path d={course(region.top - RIVER / 2, seed + i + 1)} stroke="#2aa7de" strokeWidth={34} vectorEffect="non-scaling-stroke" />
            <path d={course(region.top - RIVER / 2, seed + i + 1)} stroke="#bfeeff" strokeWidth={3} strokeDasharray="14 22" vectorEffect="non-scaling-stroke" />
          </g>
        ))}
      </g>
    </svg>
  );
}

export const Cloud = () => (
  <svg viewBox="-60 -34 120 60" aria-hidden="true" focusable="false">
    <path d="M-44 18C-62 18-58-8-38-6-38-28-4-36 6-16 20-32 48-22 40-2 60-4 60 18 42 18Z" fill="#fff" />
  </svg>
);

/** A plank bridge over a river. */
export const Bridge = () => (
  <div className="sea-bridge" aria-hidden="true">
    <svg viewBox="-40 0 80 88" focusable="false">
      <rect x={-21} y={14} width={50} height={66} rx={6} fill="rgb(5 45 90 / 25%)" />
      <rect x={-23} y={8} width={46} height={72} fill="#8a5227" />
      {[9, 21, 33, 45, 57, 69].map((y) => (
        <rect key={y} x={-27} y={y} width={54} height={9} rx={3} fill="#e0a760" />
      ))}
      {[-27, 27].map((x) => (
        <g key={x}>
          <path d={`M${x} 10Q${x * 1.3} 44 ${x} 78`} fill="none" stroke="#fbe3b0" strokeWidth={4} strokeLinecap="round" />
          <circle cx={x} cy={9} r={5.5} fill="#6d3f1c" />
          <circle cx={x} cy={79} r={5.5} fill="#6d3f1c" />
        </g>
      ))}
    </svg>
  </div>
);
