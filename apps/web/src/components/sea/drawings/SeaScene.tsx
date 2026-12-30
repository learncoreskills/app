import type { ReactNode } from "react";

/** The land every scene stands on. */
const Land = () => (
  <>
    <ellipse cx={180} cy={168} rx={158} ry={24} fill="#bdeefa" opacity={0.6} />
    <ellipse cx={180} cy={162} rx={142} ry={22} fill="#f2d79a" />
    <ellipse cx={180} cy={156} rx={122} ry={16} fill="#6fc46a" />
  </>
);

/** A number on a block. */
const Block = ({ x, y, fill, sign }: { x: number; y: number; fill: string; sign: string }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect width={52} height={52} rx={9} fill={fill} />
    <rect x={6} y={6} width={40} height={40} rx={6} fill="#fff" />
    <text x={26} y={37} textAnchor="middle" fontSize={32} fontWeight={800} fill="#0f3f73">
      {sign}
    </text>
  </g>
);

const SCENES: Record<string, ReactNode> = {
  mathematics: (
    <>
      <Block x={84} y={104} fill="#4c8df0" sign="1" />
      <Block x={140} y={104} fill="#ec5d57" sign="2" />
      <Block x={112} y={50} fill="#e8912d" sign="3" />
      <path d="M232 156L268 86L304 156Z" fill="#ffcf3d" />
      <circle cx={258} cy={56} r={22} fill="#9b6ae0" />
      <path d="M258 44V68M246 56H270" stroke="#fff" strokeWidth={6} strokeLinecap="round" />
    </>
  ),
  english: (
    <>
      {/* A clock tower and a red bus. */}
      <rect x={104} y={46} width={46} height={110} fill="#d9b36a" />
      <path d="M100 48L127 6L154 48Z" fill="#46606f" />
      <circle cx={127} cy={70} r={16} fill="#fff" stroke="#46606f" strokeWidth={4} />
      <path d="M127 61V70L134 74" fill="none" stroke="#0f3f73" strokeWidth={3} strokeLinecap="round" />
      <path d="M117 100V146M137 100V146" stroke="#8a6a35" strokeWidth={6} strokeLinecap="round" />
      <rect x={172} y={82} width={116} height={70} rx={12} fill="#e0362c" />
      {[92, 120].map((y) =>
        [182, 208, 234, 260].map((x) => <rect key={`${x}-${y}`} x={x} y={y} width={18} height={17} rx={3} fill="#cdeefd" />),
      )}
      {[200, 260].map((x) => (
        <g key={x}>
          <circle cx={x} cy={154} r={12} fill="#26323a" />
          <circle cx={x} cy={154} r={4} fill="#cbd5da" />
        </g>
      ))}
    </>
  ),
  french: (
    <>
      {/* The Eiffel tower and a hot-air balloon in the colours of the flag. */}
      <path d="M160 6H168L180 84L216 156H190Q164 108 138 156H112L148 84Z" fill="#7a5c47" />
      <path d="M144 88H184M132 118H196" stroke="#7a5c47" strokeWidth={10} strokeLinecap="round" />
      <path d="M164 6V-2" stroke="#7a5c47" strokeWidth={5} strokeLinecap="round" />
      <path d="M272 16C300 16 312 38 308 54C304 72 284 84 280 92H264C260 84 240 72 236 54C232 38 244 16 272 16Z" fill="#fff" />
      <path d="M272 16C244 16 232 38 236 54C240 72 260 84 264 92H268C258 66 258 36 272 16Z" fill="#1565c0" />
      <path d="M272 16C300 16 312 38 308 54C304 72 284 84 280 92H276C286 66 286 36 272 16Z" fill="#ef4135" />
      <rect x={262} y={98} width={20} height={14} rx={3} fill="#a96f3a" />
    </>
  ),
};

/** A subject's own picture for its door; undefined for a subject that has none yet. */
export const seaScene = (seaId: string): ReactNode => {
  const scene = SCENES[seaId];
  return scene === undefined ? undefined : (
    <>
      <Land />
      {scene}
    </>
  );
};
