import type { ReactNode } from "react";

import { seaWorld } from "../../../domain/sea/seaWorlds.js";
import { Drawing, INK, PAPER } from "./shapes.js";

/** One landmark per island, drawn with the island's colour (light side) and its darker shade (right side). */
const L = "var(--w)";
const D = "var(--w-dark)";
const Box = ({ x, y, w, h, f }: { x: number; y: number; w: number; h: number; f: string }) => <rect x={x} y={y} width={w} height={h} rx={3} fill={f} />;
const Dot = ({ x, y, r, f }: { x: number; y: number; r: number; f: string }) => <circle cx={x} cy={y} r={r} fill={f} />;
const P = ({ d, f }: { d: string; f: string }) => <path d={d} fill={f} />;

const LANDMARKS: Record<string, ReactNode> = {
  ns: (
    <>
      <P d="M-34 0V-20C-34-42 34-42 34-20V0H22C22-18 4-18 4 0H-4C-4-18-22-18-22 0Z" f={L} />
      <P d="M4-36C24-36 34-30 34-20V0H22C22-10 18-14 13-14Z" f={D} />
    </>
  ),
  pv: (
    <>
      <Box x={-26} y={-22} w={24} h={22} f={L} />
      <Box x={-2} y={-22} w={24} h={22} f={D} />
      <Box x={-14} y={-44} w={24} h={22} f={L} />
      <Box x={-8} y={-60} w={16} h={16} f={D} />
    </>
  ),
  op: (
    <>
      <P d="M-10-56H10V-36H30V-16H10V0H-10V-16H-30V-36H-10Z" f={L} />
      <P d="M4-56H10V-36H30V-16H10V0H4Z" f={D} />
    </>
  ),
  fl: (
    <>
      <P d="M8-62L-22-26H-4L-12 0 22-38H4Z" f={L} />
      <P d="M8-62L4-38H22L-12 0 0-32H-6Z" f={D} />
    </>
  ),
  nt: (
    <>
      <P d="M0-60L20-36 12 0H-12L-20-36Z" f={L} />
      <P d="M0-60L20-36 12 0H0L4-34Z" f={D} />
      <P d="M-20-24L-12 0H-32Z" f={D} />
    </>
  ),
  fr: (
    <>
      <P d="M-32-44Q0-66 32-44L0 0Z" f={L} />
      <P d="M-27-37Q0-54 27-37L0 0Z" f={PAPER} />
      <Dot x={-9} y={-33} r={5} f={D} />
      <Dot x={9} y={-35} r={5} f={D} />
      <Dot x={1} y={-19} r={5} f={D} />
    </>
  ),
  rp: (
    <>
      <P d="M-32-32H32C32-8 18 0 0 0S-32-8-32-32Z" f={L} />
      <P d="M10-32H32C32-8 18 0 0 0 12-8 12-20 10-32Z" f={D} />
      <Box x={-4} y={-58} w={7} h={28} f={PAPER} />
    </>
  ),
  alg: (
    <>
      {[-26, -9, 8, 25].map((x, i) => (
        <g key={x}>
          <Box x={x - 2} y={-26} w={4} h={26} f={D} />
          {i % 2 === 1 ? <P d={`M${x - 9}-26L${x}-46 ${x + 9}-26Z`} f={D} /> : <Dot x={x} y={-36} r={9} f={L} />}
        </g>
      ))}
    </>
  ),
  mea: (
    <>
      <Box x={-13} y={-62} w={26} h={62} f={L} />
      <Box x={4} y={-62} w={9} h={62} f={D} />
      {[-54, -42, -30, -18].map((y) => (
        <Box key={y} x={-13} y={y} w={12} h={3} f={PAPER} />
      ))}
    </>
  ),
  tim: (
    <>
      <Box x={-16} y={-44} w={32} h={44} f={L} />
      <Box x={5} y={-44} w={11} h={44} f={D} />
      <P d="M-20-44L0-66 20-44Z" f={D} />
      <Dot x={0} y={-30} r={11} f={PAPER} />
      <path d="M0-38V-30H6" fill="none" stroke={INK} strokeWidth={3} />
    </>
  ),
  mon: (
    <>
      {[0, -11, -22, -33].map((y, i) => (
        <g key={y}>
          <ellipse cx={(i % 2) * 4 - 2} cy={y - 7} rx={24} ry={9} fill={D} />
          <ellipse cx={(i % 2) * 4 - 2} cy={y - 11} rx={24} ry={9} fill={L} />
        </g>
      ))}
    </>
  ),
  geo: (
    <>
      <P d="M-34 0L-6-52 14 0Z" f={L} />
      <P d="M-6-52L14 0H-4Z" f={D} />
      <Dot x={20} y={-16} r={16} f={L} />
      <P d="M20-32A16 16 0 0 1 20 0 24-16 20-32Z" f={D} />
    </>
  ),
  pos: (
    <>
      <Box x={-3} y={-58} w={6} h={58} f={D} />
      <P d="M-22-54H16L28-45 16-36H-22Z" f={L} />
      <P d="M22-32H-14L-26-23-14-14H22Z" f={D} />
    </>
  ),
  dat: (
    <>
      <Box x={-32} y={-22} w={14} h={22} f={L} />
      <Box x={-14} y={-42} w={14} h={42} f={D} />
      <Box x={4} y={-32} w={14} h={32} f={L} />
      <Box x={22} y={-58} w={14} h={58} f={D} />
    </>
  ),
  prb: (
    <g transform="translate(0 -26) rotate(12)">
      <Box x={-24} y={-24} w={48} h={48} f={L} />
      <Box x={10} y={-24} w={14} h={48} f={D} />
      <Dot x={-11} y={-11} r={5} f={PAPER} />
      <Dot x={-1} y={1} r={5} f={PAPER} />
      <Dot x={-12} y={13} r={5} f={PAPER} />
    </g>
  ),
  psr: (
    <>
      <path d="M10-22L28-2" stroke={D} strokeWidth={10} strokeLinecap="round" />
      <Dot x={-4} y={-38} r={23} f={L} />
      <Dot x={-4} y={-38} r={14} f={PAPER} />
    </>
  ),
};

/** Worlds that have a landmark (a test keeps this equal to the world data). */
export const LANDMARK_IDS = Object.keys(LANDMARKS);

/** The landmark inside another SVG, its foot at 0,0. */
export const LandmarkShape = ({ world }: { world: string }) => (
  <>
    {LANDMARKS[world] ?? (
      // An island the app has no drawing for yet stands under its own small picture.
      <text y={-8} textAnchor="middle" fontSize={46}>
        {seaWorld(world)?.emblem}
      </text>
    )}
  </>
);

/** The landmark on its own; the colour comes from `worldVars` on it or around it. */
export const Landmark = ({ world, className }: { world: string; className?: string }) => (
  <Drawing box="-38 -70 76 76" className={className}>
    <LandmarkShape world={world} />
  </Drawing>
);
