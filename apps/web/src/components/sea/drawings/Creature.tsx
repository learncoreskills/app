import type { ReactNode } from "react";

import { creature, type CreatureId } from "../../../domain/sea/creatures.js";
import { DRAWN, type Look } from "../../../domain/sea/growth.js";
import { NEW_FRIENDS } from "./friends.js";
import { Drawing, Eye, INK, Line, Oval, Shape, Smile } from "./shapes.js";

const Flame = ({ x, y, k }: { x: number; y: number; k: number }) => (
  <g transform={`translate(${x} ${y}) scale(${k})`}>
    <Shape d="M0 0C-12-2-11-14-5-20-5-14-1-15 1-27 10-18 14-4 0 0Z" fill="#f2502b" />
    <Shape d="M0-1C-6-3-5-9 0-14 5-9 6-3 0-1Z" fill="#ff9d5c" />
  </g>
);

const Bubble = ({ x, y, r }: { x: number; y: number; r: number }) => <circle cx={x} cy={y} r={r} fill="#eaf7ff" stroke="#8fd0f7" strokeWidth={1.6} />;
const Mushroom = ({ x, y, k }: { x: number; y: number; k: number }) => (
  <g transform={`translate(${x} ${y}) scale(${k})`}>
    <rect x={-3} y={-9} width={6} height={10} rx={2.5} fill="#fff1cf" />
    <Shape d="M-11-8C-11-22 11-22 11-8Z" fill="#e5484d" />
    <Oval at={[-4, -12]} r={2} fill="#fff" />
    <Oval at={[4, -13]} r={2.4} fill="#fff" />
  </g>
);
const Spark = ({ x, y, k }: { x: number; y: number; k: number }) => <path d="M0-9L2.5-2.5 9 0 2.5 2.5 0 9-2.5 2.5-9 0-2.5-2.5Z" transform={`translate(${x} ${y}) scale(${k})`} fill="#eafcff" stroke="#1ba3c6" strokeWidth={1.4} />;

/**
 * Three main drawings and three sets of details give the six looks (095, 3.5): a set of details is a small change on the
 * same form, a new form is a real evolution, with another outline.
 */
type Three = readonly [ReactNode, ReactNode, ReactNode];

/** The details of a friend drawn from the recipe: more sparks at each shape. */
const sparks = (colour: string): Three =>
  [2, 3, 5].map((n, shape) => (
    <>
      {([[-30, -34], [30, -40], [-36, -14], [36, -18], [0, -56]] as const).slice(0, n).map(([x, y]) => (
        <path key={`${x}${y}`} d="M0-6L1.6-1.6 6 0 1.6 1.6 0 6-1.6 1.6-6 0-1.6-1.6Z" transform={`translate(${x * (0.8 + shape * 0.1)} ${y})`} fill={colour} />
      ))}
    </>
  )) as unknown as Three;

const HAND_DRAWN: Record<"tizon" | "plouf" | "mossu" | "zwip", { forms: Three; details: Three }> = {
  tizon: {
    forms: [
      (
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
      (
        <>
          <Flame x={30} y={-34} k={0.95} />
          <Flame x={6} y={-44} k={0.55} />
          {[-16, -5, 12, 22].map((x) => (
            <rect key={x} x={x - 4} y={-18} width={8} height={18} rx={3} fill={INK} />
          ))}
          {([[-12, -28, 14], [2, -36, 15], [18, -31, 15], [4, -22, 16], [-10, -20, 11], [23, -21, 11]] as const).map(([x, y, r]) => (
            <Oval key={`${x}${y}`} at={[x, y]} r={r} fill="#5b3b48" />
          ))}
          <Oval at={[20, -25]} r={11} fill="#472c39" />
          <Oval at={[11, -17]} r={9} fill="#472c39" />
          <Oval at={[-20, -43]} r={[16, 15]} fill="#ff8552" />
          <Shape d="M-14-57C0-54 0-30-13-28-8-36-8-49-14-57Z" fill="#e0633a" />
          <Line d="M-28-54C-38-58-42-48-36-44M-10-56C0-62 8-54 2-47" colour="#ffe3bd" width={6} />
          <Eye x={-26} y={-44} />
          <Eye x={-13} y={-44} />
          <Smile x={-20} y={-34} />
        </>
      ),
      (
        <>
          <Flame x={35} y={-34} k={1.15} />
          <Flame x={22} y={-46} k={0.75} />
          <Flame x={5} y={-52} k={0.65} />
          {[-17, -4, 15, 27].map((x) => (
            <g key={x}>
              <rect x={x - 5} y={-23} width={10} height={23} rx={3} fill={INK} />
              <rect x={x - 5} y={-6} width={10} height={6} rx={2} fill="#f2502b" />
            </g>
          ))}
          {([[-12, -34, 16], [4, -42, 17], [22, -37, 17], [6, -27, 18], [-9, -24, 13], [27, -26, 13]] as const).map(([x, y, r]) => (
            <Oval key={`${x}${y}`} at={[x, y]} r={r} fill="#5b3b48" />
          ))}
          <Oval at={[24, -30]} r={13} fill="#472c39" />
          <Oval at={[14, -21]} r={10} fill="#472c39" />
          <Oval at={[-20, -33]} r={[21, 19]} fill="#472c39" />
          <Oval at={[-20, -47]} r={[17, 16]} fill="#ff8552" />
          <Shape d="M-14-62C2-59 2-34-12-31-7-39-7-53-14-62Z" fill="#e0633a" />
          <Line d="M-27-60C-40-70-52-56-44-46-38-40-32-46-37-51M-11-61C2-72 16-60 9-48 4-41-3-46 1-52" colour="#ffe3bd" width={6.5} />
          <Eye x={-27} y={-48} />
          <Eye x={-13} y={-48} />
          <Smile x={-20} y={-37} w={6} />
        </>
      ),
    ],
    details: [
      (
        <>
          <Flame x={-1} y={-30} k={0.42} />
          <Flame x={12} y={-24} k={0.42} />
          <Flame x={2} y={-10} k={0.36} />
        </>
      ),
      (
        <>
          <Flame x={0} y={-38} k={0.5} />
          <Flame x={17} y={-30} k={0.5} />
          <Flame x={5} y={-16} k={0.45} />
          <Flame x={-9} y={-20} k={0.38} />
        </>
      ),
      (
        <>
          <Flame x={2} y={-44} k={0.6} />
          <Flame x={22} y={-36} k={0.6} />
          <Flame x={8} y={-20} k={0.55} />
          <Flame x={-9} y={-20} k={0.42} />
          <Flame x={28} y={-18} k={0.45} />
        </>
      ),
    ],
  },
  plouf: {
    forms: [
      (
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
      (
        <>
          <Shape d="M22-18C34-18 34-38 47-46 44-32 48-28 49-18 44-4 28 0 16-6Z" fill="#2f7fc4" />
          <Shape d="M-40-24C-40-54 4-58 24-30 34-12 22 0-4 0-30 0-40-8-40-24Z" fill="#4da8e8" />
          <Shape d="M6-48C26-36 34-10 10-1 24 0 32-12 24-30 19-39 12-45 6-48Z" fill="#2f7fc4" />
          <Shape d="M-39-18C-24-9-4-9 10-16 8-3-2 0-8 0-28 0-37-7-39-18Z" fill="#eaf7ff" />
          <Shape d="M0-49C2-62 14-64 22-60 16-54 16-46 14-42Z" fill="#2f7fc4" />
          <Shape d="M-2-14C10-10 14 2 4 6-8 2-12-6-2-14Z" fill="#2f7fc4" />
          <Shape d="M-30-44L-44-70-17-50Z" fill="#fff1cf" />
          <Line d="M-37-57L-31-59M-33-50L-25-53" colour="#e0b96a" width={3} />
          <Eye x={-28} y={-30} />
          <Eye x={-12} y={-31} />
          <Smile x={-21} y={-20} w={6} />
        </>
      ),
      (
        <>
          <Shape d="M20-20C32-22 28-46 40-60 42-46 47-42 50-30 48-6 30 4 14-6Z" fill="#2f7fc4" />
          <Shape d="M34-34C36-44 38-50 40-60 42-46 47-42 50-30 44-34 40-36 34-34Z" fill="#8fd0f7" />
          <Shape d="M-44-27C-44-60 4-64 26-34 38-14 24 0-4 0-34 0-44-9-44-27Z" fill="#4da8e8" />
          <Shape d="M6-54C28-42 38-12 11-1 26 0 36-13 26-34 20-44 13-51 6-54Z" fill="#2f7fc4" />
          <Shape d="M-43-20C-26-10-4-10 11-18 9-3-2 0-8 0-31 0-41-8-43-20Z" fill="#eaf7ff" />
          <Shape d="M-14-55C-14-66-6-72-2-72-2-66 2-62 4-70 12-70 16-66 16-60 22-62 26-58 26-54 18-52 16-44 16-42Z" fill="#8fd0f7" />
          <Shape d="M0-17C16-14 22 0 10 7-6 4-14-6 0-17Z" fill="#2f7fc4" />
          <Shape d="M-40-14C-50-10-52 0-46 4-38 2-34-4-34-9Z" fill="#2f7fc4" />
          <Shape d="M-33-49L-47-71-19-56Z" fill="#fff1cf" />
          <Line d="M-41-61L-35-64M-36-54L-27-59" colour="#e0b96a" width={3} />
          <Eye x={-31} y={-33} size={5} />
          <Eye x={-13} y={-34} size={5} />
          <Smile x={-23} y={-22} w={6} />
        </>
      ),
    ],
    details: [
      (
        <>
          <Oval at={[-4, -34]} r={3.5} fill="#c9ecff" />
          <Oval at={[6, -28]} r={2.8} fill="#c9ecff" />
          <Oval at={[8, -18]} r={2.4} fill="#c9ecff" />
          <Bubble x={-44} y={-34} r={3.5} />
          <Bubble x={-40} y={-46} r={2.5} />
        </>
      ),
      (
        <>
          <Oval at={[-4, -41]} r={4} fill="#c9ecff" />
          <Oval at={[8, -34]} r={3.4} fill="#c9ecff" />
          <Oval at={[12, -23]} r={2.8} fill="#c9ecff" />
          <Oval at={[-14, -45]} r={2.6} fill="#c9ecff" />
          <Bubble x={-46} y={-44} r={3} />
          <Bubble x={34} y={-54} r={3.6} />
          <Bubble x={28} y={-66} r={2.6} />
        </>
      ),
      (
        <>
          <Oval at={[-6, -46]} r={4.4} fill="#c9ecff" />
          <Oval at={[8, -40]} r={3.8} fill="#c9ecff" />
          <Oval at={[15, -28]} r={3.2} fill="#c9ecff" />
          <Oval at={[-18, -50]} r={2.8} fill="#c9ecff" />
          <Oval at={[17, -17]} r={2.6} fill="#c9ecff" />
          <Bubble x={-45} y={-46} r={3.4} />
          <Bubble x={32} y={-66} r={3.4} />
          <Bubble x={45} y={-66} r={2.6} />
          <Bubble x={-49} y={-52} r={2.2} />
        </>
      ),
    ],
  },
  mossu: {
    forms: [
      (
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
      (
        <>
          <Shape d="M-44-30C-44-44-24-44-22-30-20-17-8-14 4-14H40C46-5 40 0 32 0H-26C-40 0-42-14-44-30Z" fill="#cfd98a" />
          <Shape d="M-22-11C-8-6 22-6 43-9 43-2 38 0 32 0H-26C-31 0-34-2-36-6Z" fill="#a9b85f" />
          <Line d="M-39-40L-44-54M-28-40L-26-55" colour="#a9b85f" />
          <Oval at={[-44, -55]} r={4} fill="#a9b85f" />
          <Oval at={[-26, -56]} r={4} fill="#a9b85f" />
          <Oval at={[11, -28]} r={[26, 23]} fill="#b9774a" />
          <Shape d="M20-50C44-44 44-10 18-6 32-14 32-40 20-50Z" fill="#935a34" />
          <Line d="M11-28m-4 0a5 5 0 1 1 7 5a13 13 0 1 1 8-17" colour="#ecc59a" />
          <Oval at={[-2, -52]} r={[11, 9]} fill="#3f8f4a" />
          <Oval at={[25, -51]} r={[11, 9]} fill="#3f8f4a" />
          <Oval at={[11, -58]} r={[14, 12]} fill="#5dbb63" />
          <Eye x={-39} y={-29} />
          <Eye x={-28} y={-29} />
          <Smile x={-34} y={-20} />
        </>
      ),
      (
        <>
          <Shape d="M-46-31C-46-46-25-46-23-31-21-17-8-14 4-14H42C48-5 42 0 34 0H-28C-42 0-44-14-46-31Z" fill="#cfd98a" />
          <Shape d="M-24-11C-8-6 24-6 45-9 45-2 40 0 34 0H-28C-33 0-36-2-38-6Z" fill="#a9b85f" />
          <Line d="M-41-42L-46-56M-29-42L-27-57" colour="#a9b85f" />
          <Oval at={[-45, -57]} r={4} fill="#a9b85f" />
          <Oval at={[-27, -58]} r={4} fill="#a9b85f" />
          <Shape d="M-16-12C-18-34-4-44 12-44 34-44 44-30 42-12 30-5-6-5-16-12Z" fill="#b9774a" />
          <Shape d="M22-43C40-38 46-22 42-12 36-8 28-7 20-7 34-16 34-34 22-43Z" fill="#935a34" />
          <Shape d="M-15-22C-14-38-2-46 12-46 30-46 40-37 42-24 36-30 32-22 26-28 20-34 14-24 8-29 0-35-6-22-15-22Z" fill="#5dbb63" />
          <Shape d="M8-10V-18C8-25 20-25 20-18V-10Z" fill="#6d432a" />
          <Line d="M13-44V-54M13-50L6-56M13-50L21-57" colour="#6d432a" width={5} />
          <Oval at={[0, -58]} r={[13, 10]} fill="#3f8f4a" />
          <Oval at={[27, -57]} r={[13, 10]} fill="#3f8f4a" />
          <Oval at={[13, -62]} r={[16, 9.5]} fill="#5dbb63" />
          <Eye x={-41} y={-30} />
          <Eye x={-29} y={-30} />
          <Smile x={-35} y={-20} />
        </>
      ),
    ],
    details: [
      (
        <>
          <Mushroom x={-4} y={-38} k={0.62} />
          <Mushroom x={22} y={-39} k={0.52} />
        </>
      ),
      (
        <>
          <Mushroom x={-10} y={-42} k={0.7} />
          <Mushroom x={33} y={-41} k={0.7} />
          <Mushroom x={-15} y={-12} k={0.55} />
        </>
      ),
      (
        <>
          <Mushroom x={-12} y={-29} k={0.75} />
          <Mushroom x={36} y={-30} k={0.75} />
          <Mushroom x={-14} y={-9} k={0.6} />
          <Mushroom x={31} y={-9} k={0.7} />
        </>
      ),
    ],
  },
  zwip: {
    forms: [
      (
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
      (
        <>
          <Shape d="M-8-34C-26-56-48-48-46-34-44-22-22-20-8-26Z" fill="#bdf1ff" />
          <Shape d="M8-34C26-56 48-48 46-34 44-22 22-20 8-26Z" fill="#bdf1ff" />
          <Line d="M-15-6L-25 0M15-6L25 0M-21-15L-33-10M21-15L33-10" />
          <Oval at={[0, -21]} r={[22, 21]} fill="#1ba3c6" />
          <Shape d="M2-42C28-40 28-2 2 0Z" fill="#137d9b" />
          <Shape d="M5-36L-11-17H-2L-7-2 12-23H3Z" fill="#eafcff" />
          <Oval at={[0, -46]} r={[17, 13]} fill="#26475f" />
          <Line d="M-8-57L-18-64-10-66-14-71M8-57L18-64 10-66 14-71" colour="#5fe0ff" width={5} />
          <Oval at={[-7, -47]} r={[7, 8]} fill="#fff" />
          <Oval at={[7, -47]} r={[7, 8]} fill="#fff" />
          <Eye x={-6} y={-46} size={4} />
          <Eye x={6} y={-46} size={4} />
        </>
      ),
      (
        <>
          <Shape d="M-8-34C-22-66-50-64-47-46-45-34-24-26-8-28Z" fill="#bdf1ff" />
          <Shape d="M8-34C22-66 50-64 47-46 45-34 24-26 8-28Z" fill="#bdf1ff" />
          <Shape d="M-10-24C-30-34-48-24-44-12-40-4-20-8-10-16Z" fill="#7fdcf5" />
          <Shape d="M10-24C30-34 48-24 44-12 40-4 20-8 10-16Z" fill="#7fdcf5" />
          <Line d="M-15-6L-24 0M15-6L24 0" />
          <Shape d="M0-46C24-46 27-20 18-8 12 0 5 1 0 2-5 1-12 0-18-8-27-20-24-46 0-46Z" fill="#1ba3c6" />
          <Shape d="M0-46C24-46 27-20 18-8 12 0 5 1 0 2Z" fill="#137d9b" />
          <Shape d="M6-38L-12-18H-3L-8 0 13-23H4Z" fill="#eafcff" />
          <Oval at={[0, -48]} r={[19, 13]} fill="#26475f" />
          <Shape d="M-14-56C-28-60-26-70-18-72-20-66-14-66-10-68-12-64-8-62-5-60Z" fill="#5fe0ff" />
          <Shape d="M14-56C28-60 26-70 18-72 20-66 14-66 10-68 12-64 8-62 5-60Z" fill="#5fe0ff" />
          <Oval at={[-8, -48]} r={[7, 8]} fill="#fff" />
          <Oval at={[8, -48]} r={[7, 8]} fill="#fff" />
          <Eye x={-7} y={-47} size={4.2} />
          <Eye x={7} y={-47} size={4.2} />
        </>
      ),
    ],
    details: [
      (
        <>
          <Line d="M-18-26L-13-23M-20-18L-14-17M18-26L13-23M20-18L14-17" colour="#aef4ff" width={3} />
          <Spark x={-30} y={-34} k={0.6} />
          <Spark x={31} y={-42} k={0.7} />
        </>
      ),
      (
        <>
          <Line d="M-18-30L-13-27M-20-21L-14-20M18-30L13-27M20-21L14-20M-38-40L-28-36M38-40L28-36" colour="#aef4ff" width={3} />
          <Spark x={-34} y={-60} k={0.75} />
          <Spark x={34} y={-60} k={0.75} />
        </>
      ),
      (
        <>
          <Line d="M-18-32L-13-29M-20-22L-14-21M18-32L13-29M20-22L14-21M-40-52L-28-43M40-52L28-43M-37-18L-26-18M37-18L26-18" colour="#aef4ff" width={3} />
          <Spark x={-39} y={-68} k={0.7} />
          <Spark x={39} y={-68} k={0.7} />
          <Spark x={-47} y={-29} k={0.6} />
          <Spark x={47} y={-29} k={0.6} />
        </>
      ),
    ],
  },
};
const DRAWINGS = {
  ...HAND_DRAWN,
  ...Object.fromEntries(Object.entries(NEW_FRIENDS).map(([id, { forms, spark }]) => [id, { forms, details: sparks(spark) }])),
} as Partial<Record<CreatureId, { forms: Three; details: Three }>>;

const picture = (source: string): ReactNode => <image href={source} x={-41} y={-61} width={82} height={66} />;
const OWN_SPARKS = sparks("#f5b301");

/** The app's drawing, or else the one the subject sent. */
function drawingOf(id: CreatureId): { forms: Three; details: Three } | undefined {
  const known = DRAWINGS[id];
  if (known !== undefined) return known;
  const own = creature(id).own;
  return own && { forms: own.drawing.map(picture) as unknown as Three, details: OWN_SPARKS };
}

/** A little bigger at every step; the last one fills the frame. */
const SIZES: Record<Look, number> = { 1: 0.66, 2: 0.69, 3: 0.71, 4: 0.73, 5: 0.75, 6: 0.77, 7: 0.79 };

/** The creature inside another SVG, feet at 0,0. As a shadow it is only an outline: nobody met it yet. */
export const CreatureShape = ({ id, look, shadow = false }: { id: CreatureId; look: Look; shadow?: boolean }) => {
  const { form, details } = DRAWN[look];
  const drawing = drawingOf(id);
  return (
    <g className={shadow ? "sea-shadow" : undefined}>
      <g transform={`scale(${SIZES[look]})`}>
        {drawing?.forms[form]}
        {details && drawing?.details[form]}
      </g>
    </g>
  );
};

/** Every creature that has its drawings. */
export const CREATURE_DRAWINGS = Object.keys(DRAWINGS);

export const Creature = ({ id, look, shadow, className }: { id: CreatureId; look: Look; shadow?: boolean; className?: string }) => (
  <Drawing box="-41 -61 82 66" className={className}>
    <CreatureShape id={id} look={look} shadow={shadow === true} />
  </Drawing>
);
