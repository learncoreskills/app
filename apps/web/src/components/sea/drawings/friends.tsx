/**
 * The twelve friends added by 097: first drawings, built from one recipe. Each has three shapes (young, middle,
 * grown) and details between. Any of them can be replaced later by its own drawing without changing saved data.
 */
import type { ReactNode } from "react";

import { Eye, INK, Line, Oval, Shape, Smile } from "./shapes.js";

export type Three = readonly [ReactNode, ReactNode, ReactNode];
type Grow = 0 | 1 | 2;

/** Body width, body height and head radius at each shape. Feet are at 0,0. */
const BODY = [
  [15, 13, 0],
  [20, 18, 0],
  [25, 23, 0],
] as const;

const Feet = ({ w, fill }: { w: number; fill: string }) => (
  <>
    <Oval at={[-w * 0.5, -3]} r={[w * 0.3, 4]} fill={fill} />
    <Oval at={[w * 0.5, -3]} r={[w * 0.3, 4]} fill={fill} />
  </>
);

const Face = ({ y, gap, size = 4.2 }: { y: number; gap: number; size?: number }) => (
  <>
    <Eye x={-gap} y={y} size={size} />
    <Eye x={gap} y={y} size={size} />
    <Smile x={0} y={y + size * 2} w={4} />
  </>
);

interface Recipe {
  main: string;
  belly: string;
  dark: string;
  /** Drawn behind the body. */
  back?: (w: number, h: number, g: Grow) => ReactNode;
  /** Drawn over the body, under the face. */
  front?: (w: number, h: number, g: Grow) => ReactNode;
  /** Drawn last. */
  top?: (w: number, h: number, g: Grow) => ReactNode;
}

const each = <T,>(n: number, make: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => make(i));

const build = ({ main, belly, dark, back, front, top }: Recipe): Three =>
  ([0, 1, 2] as const).map((g) => {
    const [w, h] = BODY[g];
    return (
      <>
        {back?.(w, h, g)}
        <Feet w={w} fill={dark} />
        <Oval at={[0, -h - 3]} r={[w, h]} fill={main} />
        <Oval at={[0, -h * 0.65 - 2]} r={[w * 0.66, h * 0.55]} fill={belly} />
        {front?.(w, h, g)}
        <Face y={-h - 7 - g * 2} gap={w * 0.34} size={4 + g * 0.5} />
        {top?.(w, h, g)}
      </>
    );
  }) as unknown as Three;

const spikes = (w: number, h: number, n: number, length: number, fill: string) =>
  each(n, (i) => {
    const a = Math.PI * (0.08 + (0.84 * i) / (n - 1));
    const [x, y] = [-Math.cos(a) * w, -h - 3 - Math.sin(a) * h];
    const [tx, ty] = [-Math.cos(a) * (w + length), -h - 3 - Math.sin(a) * (h + length)];
    return <Shape key={i} d={`M${x - 4} ${y + 3}L${tx} ${ty}L${x + 4} ${y + 3}Z`} fill={fill} />;
  });

const ears = (w: number, h: number, size: number, outer: string, inner: string) =>
  [-1, 1].map((s) => (
    <g key={s}>
      <Oval at={[s * w * 0.75, -2 * h - 1]} r={size} fill={outer} />
      <Oval at={[s * w * 0.75, -2 * h - 1]} r={size * 0.55} fill={inner} />
    </g>
  ));

export const NEW_FRIENDS: Record<string, { forms: Three; spark: string }> = {
  krista: {
    spark: "#9a6bf0",
    forms: build({ main: "#b595f5", belly: "#f1e9ff", dark: "#6b45b8", back: (w, h, g) => spikes(w, h, 4 + g * 2, 8 + g * 4, "#8f6ae0") }),
  },
  miettou: {
    spark: "#c9693f",
    forms: build({
      main: "#e0a86a",
      belly: "#fbe8c8",
      dark: "#a86d3c",
      back: (w, h, g) => (
        <>
          {ears(w, h, 7 + g * 2, "#e0a86a", "#f4b6a8")}
          <Line d={`M${w - 3} -8q${12 + g * 6} 2 ${8 + g * 6} -${14 + g * 8}`} colour="#a86d3c" />
        </>
      ),
      top: (w, h, g) => each(g + 1, (i) => <Line key={i} d={`M${-8 + i * 8} ${-2 * h + 1}l4 5`} colour="#a86d3c" width={3} />),
    }),
  },
  loupiot: {
    spark: "#17a58b",
    forms: build({
      main: "#7fd3b4",
      belly: "#fff1cf",
      dark: "#2f8a70",
      back: (w, h, g) => (
        <>
          <Oval at={[0, -h - 5]} r={[w + 6 + g, h + 2]} fill="#d9733f" />
          <Shape d={`M${-w - 8} ${-h - 5}h${2 * w + 16}l-5 ${h}h${-2 * w - 6}Z`} fill="#b95a2c" />
        </>
      ),
      top: (_w, h, g) => each(g, (i) => <Line key={i} d={`M${-5 + i * 11} ${-2 * h - 8}q-6 -6 0 -12`} colour="#cfeee6" />),
    }),
  },
  trilli: {
    spark: "#45ad52",
    forms: build({
      main: "#6cc96f",
      belly: "#fff3b0",
      dark: "#e08a2a",
      back: (w, h, g) => (
        <>
          {each(g + 1, (i) => (
            <Shape key={i} d={`M${w - 4} ${-h}q${16 + g * 4} ${-6 - i * 9} ${18 + g * 4} ${-14 - i * 9}q-12 0 -${20 + g * 3} 14Z`} fill={i % 2 === 0 ? "#2f8a45" : "#4c8df0"} />
          ))}
          <Line d={`M0 ${-2 * h}q${-4 - g * 3} -${8 + g * 3} 4 -${12 + g * 4}`} colour="#2f8a45" width={5} />
        </>
      ),
      front: (w, h) => (
        <>
          <Line d={`M${-w + 3} ${-h - 2}q6 4 2 12M${w - 3} ${-h - 2}q-6 4 -2 12`} colour="#2f8a45" width={5} />
          <Shape d={`M-5 ${-h - 1}h10l-5 7Z`} fill="#f0a030" />
        </>
      ),
    }),
  },
  metro: {
    spark: "#3a9ad9",
    forms: build({
      main: "#f2c94c",
      belly: "#fdeeb2",
      dark: "#b8902a",
      back: (w, _h, g) =>
        each(g + 1, (i) => (
          <g key={i}>
            <Oval at={[w + 6 + i * 12, -11]} r={10} fill={i % 2 === 0 ? "#3a9ad9" : "#f2c94c"} />
            <Line d={`M${w + 2 + i * 12} -17v5M${w + 8 + i * 12} -18v8`} width={2} />
          </g>
        )),
      top: (_w, h, g) => [-1, 1].map((s) => (
        <g key={s}>
          <Line d={`M${s * 5} ${-2 * h - 1}l${s * (3 + g * 2)} -${8 + g * 3}`} />
          <Oval at={[s * (8 + g * 2), -2 * h - 10 - g * 3]} r={3 + g * 0.5} fill="#3a9ad9" />
        </g>
      )),
    }),
  },
  tictac: {
    spark: "#7480ec",
    forms: build({
      main: "#8b95ef",
      belly: "#eef0ff",
      dark: "#4a52a8",
      back: (w, h, g) => [-1, 1].map((s) => <Shape key={s} d={`M${s * w * 0.4} ${-2 * h}l${s * w * 0.55} -${7 + g * 4}l${s * 2} ${12 + g * 3}Z`} fill="#4a52a8" />),
      front: (w, h, g) => (
        <>
          {[-1, 1].map((s) => <Oval key={s} at={[s * w * 0.34, -h - 7 - g * 2]} r={w * 0.34} fill="#fff" />)}
          <Shape d={`M-4 ${-h - 3}h8l-4 6Z`} fill="#f0a030" />
          <Oval at={[0, -h * 0.55]} r={h * 0.3} fill="#fff" stroke={INK} strokeWidth={1.5} />
          <Line d={`M0 ${-h * 0.55}v${-h * 0.2}M0 ${-h * 0.55}h${h * 0.15}`} width={2} />
        </>
      ),
    }),
  },
  piecette: {
    spark: "#d99a0b",
    forms: build({
      main: "#f4c542",
      belly: "#ffe08a",
      dark: "#b8860b",
      back: (w, h, g) => [-1, 1].map((s) => (
        <g key={s}>
          <Line d={`M${s * (w - 3)} ${-h}l${s * (9 + g * 2)} -${6 + g * 3}`} colour="#b8860b" width={5} />
          <Oval at={[s * (w + 8 + g * 2), -h - 9 - g * 3]} r={6 + g * 2} fill="#f4c542" stroke="#b8860b" strokeWidth={2.5} />
          <Line d={`M${s * (w - 4)} -9l${s * 9} 8`} colour="#b8860b" />
        </g>
      )),
      top: (_w, h, g) => each(g, (i) => <Oval key={i} at={[0, -2 * h - 7 - i * 7]} r={[9 - i, 3.5]} fill="#ffe08a" stroke="#b8860b" strokeWidth={2} />),
    }),
  },
  kubo: {
    spark: "#ef7a3c",
    forms: build({
      main: "#f08c4a",
      belly: "#fff4e4",
      dark: "#b55420",
      back: (w, h, g) => (
        <>
          {[-1, 1].map((s) => <Shape key={s} d={`M${s * w * 0.2} ${-2 * h}L${s * w} ${-2 * h - 13 - g * 4}L${s * w * 0.95} ${-h - 6}Z`} fill="#d96a28" />)}
          <Shape d={`M${w - 6} -6L${w + 16 + g * 7} ${-14 - g * 8}L${w + 2} ${-20 - g * 5}Z`} fill="#d96a28" />
          {g === 2 && <Shape d={`M${w + 16} -21L${w + 30} -30L${w + 18} -36Z`} fill="#fff4e4" />}
        </>
      ),
      front: (w, h) => <Shape d={`M${-w * 0.45} ${-h - 1}h${w * 0.9}L0 ${-h + 9}Z`} fill="#fff4e4" />,
    }),
  },
  bousso: {
    spark: "#2fa673",
    forms: build({
      main: "#3fbf8a",
      belly: "#dcfbe9",
      dark: "#1f7a54",
      back: (w, h, g) => (
        <>
          <Line d={`M${w - 6} -7q18 6 14 -10q-2 -10 -10 -4`} colour="#3fbf8a" width={6 + g} />
          {spikes(w, h, 3 + g, 6 + g * 3, "#1f7a54")}
        </>
      ),
      front: (_w, h, g) => (
        <>
          <Oval at={[0, -h * 0.55]} r={6 + g} fill="#fff" stroke={INK} strokeWidth={1.5} />
          <Shape d={`M0 ${-h * 0.55 - 5 - g}l3 ${5 + g}h-6Z`} fill="#e5484d" />
          <Shape d={`M0 ${-h * 0.55 + 5 + g}l3 ${-5 - g}h-6Z`} fill="#4a6a82" />
        </>
      ),
    }),
  },
  barbu: {
    spark: "#5b7fe0",
    forms: build({
      main: "#6f8ff0",
      belly: "#e6ecff",
      dark: "#3a56b0",
      back: (w, _h, g) =>
        each(4 + g * 2, (i) => {
          const s = i % 2 === 0 ? -1 : 1;
          const n = Math.floor(i / 2);
          return <Line key={i} d={`M${s * (w - 5)} ${-8 - n * 7}q${s * (8 + n * 6)} ${4 - n * 3} ${s * (11 + n * 4)} ${8 + n * 7}`} colour="#3a56b0" width={5} />;
        }),
      top: (_w, h, g) => each(g + 1, (i) => <Oval key={i} at={[-8 + i * 8, -2 * h + 2]} r={2.5} fill="#e6ecff" />),
    }),
  },
  dede: {
    spark: "#e5484d",
    forms: build({
      main: "#8ccf4a",
      belly: "#f0fbd8",
      dark: "#558a22",
      back: (w, h, g) => [-1, 1].map((s) => (
        <g key={s}>
          <Oval at={[s * w * 0.55, -2 * h - 2]} r={6 + g} fill="#8ccf4a" />
          <Line d={`M${s * (w - 2)} -10q${s * 12} -4 ${s * (9 + g * 3)} 8`} colour="#558a22" width={5} />
        </g>
      )),
      top: (w, h, g) =>
        each(g + 1, (i) => (
          <g key={i} transform={`translate(${-w - 8 + i * (w + 8)} ${-2 * h - 8 - (i === 1 ? 8 : 0)}) rotate(${i * 18 - 12})`}>
            <rect x={-6} y={-6} width={12} height={12} rx={3} fill="#fff" stroke={INK} strokeWidth={1.5} />
            <Oval at={[0, 0]} r={2} fill="#e5484d" />
          </g>
        )),
    }),
  },
  nouk: {
    spark: "#4c8df0",
    forms: build({
      main: "#f29ac0",
      belly: "#fff0f6",
      dark: "#b0487a",
      back: (w, h, g) => (
        <>
          {[-1, 1].map((s) => <Shape key={s} d={`M${s * w * 0.2} ${-2 * h}l${s * w * 0.65} -${10 + g * 3}l${s * w * 0.12} ${16 + g * 2}Z`} fill="#d9679a" />)}
          <Line d={`M${w - 4} -8q${18 + g * 4} 0 ${12 + g * 4} -${20 + g * 7}`} colour="#d9679a" width={6} />
          <Oval at={[w + 9 + g * 4, -31 - g * 7]} r={4 + g} fill="#4c8df0" />
        </>
      ),
      front: (w, _h, g) => each(g + 1, (i) => <Shape key={i} d={`M${-w * 0.6 + i * w * 0.5} -12h4a3 3 0 1 1 5 0h4v8h-13Z`} fill={i % 2 === 0 ? "#4c8df0" : "#f4c542"} />),
      top: (w, h) => <Line d={`M${-w * 0.3} ${-h - 1}l-12 -1M${-w * 0.3} ${-h + 3}l-11 3M${w * 0.3} ${-h - 1}l12 -1M${w * 0.3} ${-h + 3}l11 3`} width={1.5} />,
    }),
  },
};
