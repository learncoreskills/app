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

/** The treasure at the end of a place: shut until every game of it has a star. */
export const Chest = ({ open }: { open: boolean }) => (
  <svg viewBox="-34 -46 68 52" aria-hidden="true" focusable="false">
    {open && <path d="M-24-24L-32-42M0-28V-46M24-24L32-42" stroke="#ffc62e" strokeWidth={5} strokeLinecap="round" />}
    <rect x={-24} y={-18} width={48} height={22} rx={4} fill="#a0602a" />
    <path d={open ? "M-24-20L-28-36Q0-48 28-36L24-20Z" : "M-24-18Q-24-36 0-36T24-18Z"} fill="#c07a35" />
    <path d="M-24-18H24M-14-18V4M14-18V4" stroke="#ffd23f" strokeWidth={4} />
    <rect x={-6} y={-22} width={12} height={12} rx={3} fill="#ffd23f" />
    <circle cy={-16} r={2.4} fill="#7a4a26" />
  </svg>
);

/** A rope bridge over the water between two places. */
export const Bridge = () => (
  <div className="sea-bridge" aria-hidden="true">
    <svg viewBox="-60 0 120 72" focusable="false">
      <rect x={-24} y={0} width={48} height={72} fill="#8a5227" />
      {[3, 15, 27, 39, 51, 63].map((y) => (
        <rect key={y} x={-28} y={y} width={56} height={8} rx={3} fill="#d79a55" />
      ))}
      <path d="M-30 0Q-38 36-30 72M30 0Q38 36 30 72" fill="none" stroke="#f3d9a4" strokeWidth={4} strokeLinecap="round" />
      {[-31, 31].map((x) => [4, 68].map((y) => <circle key={`${x}${y}`} cx={x} cy={y} r={5.5} fill="#6d3f1c" />))}
    </svg>
  </div>
);
