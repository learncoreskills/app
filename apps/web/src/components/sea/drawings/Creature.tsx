import type { ReactNode } from "react";

import type { CreatureId } from "../../../domain/sea/creatures.js";
import { Drawing, Eye, INK, Line, Oval, Shape, Smile } from "./shapes.js";

/** First forms of the creatures. Growing (one look per finished grade) adds forms and details here later. */
const Flame = ({ x, y, k }: { x: number; y: number; k: number }) => (
  <g transform={`translate(${x} ${y}) scale(${k})`}>
    <Shape d="M0 0C-12-2-11-14-5-20-5-14-1-15 1-27 10-18 14-4 0 0Z" fill="#f2502b" />
    <Shape d="M0-1C-6-3-5-9 0-14 5-9 6-3 0-1Z" fill="#ff9d5c" />
  </g>
);

const FORMS: Record<CreatureId, ReactNode> = {
  tizon: (
    <>
      <Flame x={24} y={-26} k={0.6} />
      {[-14, -4, 8, 17].map((x) => (
        <rect key={x} x={x - 3} y={-12} width={7} height={12} rx={3} fill={INK} />
      ))}
      {([[-14, -20, 12], [-2, -26, 14], [12, -22, 13], [2, -15, 14], [-12, -13, 9], [16, -13, 9]] as const).map(([x, y, r]) => (
        <Oval key={`${x}${y}`} at={[x, y]} r={r} fill="#5b3b48" />
      ))}
      <Oval at={[14, -18]} r={9} fill="#472c39" />
      <Oval at={[8, -11]} r={8} fill="#472c39" />
      <Oval at={[-15, -33]} r={[14, 13]} fill="#ff8552" />
      <Shape d="M-10-45C2-42 2-22-9-21-5-28-5-38-10-45Z" fill="#e0633a" />
      <Shape d="M-24-42L-24-50-17-45ZM-6-42L-5-50-12-45Z" fill="#ffe3bd" />
      <Eye x={-20} y={-34} />
      <Eye x={-9} y={-34} />
      <Smile x={-15} y={-26} w={4} />
    </>
  ),
  plouf: (
    <>
      <Shape d="M22-16C34-14 36-28 44-32 46-22 46-8 38-4 30 2 22-4 18-8Z" fill="#2f7fc4" />
      <Shape d="M-34-20C-34-46 4-50 20-26 30-10 20 0-4 0-24 0-34-6-34-20Z" fill="#4da8e8" />
      <Shape d="M4-41C22-30 30-8 8-1 20 0 28-10 20-26 16-33 10-38 4-41Z" fill="#2f7fc4" />
      <Shape d="M-33-15C-20-8-4-8 8-14 6-3-2 0-8 0-24 0-32-6-33-15Z" fill="#eaf7ff" />
      <Shape d="M-2-12C6-8 8 2 2 6-6 2-8-6-2-12Z" fill="#2f7fc4" />
      <Shape d="M-24-37L-31-54-15-40Z" fill="#fff1cf" />
      <Eye x={-23} y={-25} />
      <Eye x={-9} y={-26} />
      <Smile x={-17} y={-17} />
    </>
  ),
  mossu: (
    <>
      <Shape d="M-38-24C-38-36-22-36-20-24-18-14-8-12 4-12H36C40-4 36 0 28 0H-24C-36 0-36-12-38-24Z" fill="#cfd98a" />
      <Shape d="M-20-10C-8-5 20-5 38-8 38-2 34 0 28 0H-24C-28 0-30-2-32-5Z" fill="#a9b85f" />
      <Line d="M-34-32L-38-44M-25-32L-24-45" colour="#a9b85f" />
      <Oval at={[-38, -45]} r={3.5} fill="#a9b85f" />
      <Oval at={[-24, -46]} r={3.5} fill="#a9b85f" />
      <Oval at={[8, -24]} r={[22, 20]} fill="#b9774a" />
      <Shape d="M16-43C36-38 36-8 14-5 26-12 26-34 16-43Z" fill="#935a34" />
      <Line d="M8-24m-3 0a4 4 0 1 1 5 4a10 10 0 1 1 6-13" colour="#ecc59a" />
      <Line d="M6-43V-54" colour="#3f8f4a" />
      <Shape d="M6-52C-8-52-8-62-6-64 4-64 6-58 6-52ZM6-54C18-54 20-62 18-66 8-66 6-60 6-54Z" fill="#5dbb63" />
      <Eye x={-34} y={-23} size={4} />
      <Eye x={-25} y={-23} size={4} />
      <Smile x={-30} y={-16} w={4} />
    </>
  ),
  zwip: (
    <>
      <Line d="M-14-5L-22 0M14-5L22 0M-20-14L-30-12M20-14L30-12" />
      <Oval at={[0, -19]} r={[22, 19]} fill="#1ba3c6" />
      <Shape d="M2-38C28-36 28-2 2 0Z" fill="#137d9b" />
      <Shape d="M4-32L-9-15H-1L-5-3 10-21H2Z" fill="#eafcff" />
      <Oval at={[0, -40]} r={[15, 12]} fill="#26475f" />
      <Line d="M-7-50L-15-60-9-61-17-70M7-50L15-60 9-61 17-70" colour="#5fe0ff" />
      <Oval at={[-6, -41]} r={[6, 7]} fill="#fff" />
      <Oval at={[6, -41]} r={[6, 7]} fill="#fff" />
      <Eye x={-5} y={-40} size={3.5} />
      <Eye x={5} y={-40} size={3.5} />
    </>
  ),
};

/** The creature inside another SVG, feet at 0,0. As a shadow it is only an outline: nobody met it yet. */
export const CreatureShape = ({ id, shadow = false }: { id: CreatureId; shadow?: boolean }) => (
  <g className={shadow ? "sea-shadow" : undefined}>
    <g transform="scale(.78)">{FORMS[id]}</g>
  </g>
);

/** Every creature that has a drawing. */
export const CREATURE_DRAWINGS = Object.keys(FORMS);

export const Creature = ({ id, shadow, className }: { id: CreatureId; shadow?: boolean; className?: string }) => (
  <Drawing box="-40 -60 80 64" className={className}>
    <CreatureShape id={id} shadow={shadow === true} />
  </Drawing>
);
