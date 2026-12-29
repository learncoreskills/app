import type { ReactNode, SVGProps } from "react";

/** Small helpers shared by the drawings: flat rounded shapes, light from the left, ink for eyes and lines. */
export const INK = "#12304a";
export const PAPER = "#fffaf0";

export const Shape = ({ d, fill, ...rest }: { d: string; fill: string } & SVGProps<SVGPathElement>) => <path d={d} fill={fill} {...rest} />;
export const Oval = ({ at, r, fill, ...rest }: { at: readonly [number, number]; r: readonly [number, number] | number; fill: string } & Omit<SVGProps<SVGEllipseElement>, "r">) => {
  const [rx, ry] = typeof r === "number" ? [r, r] : r;
  return <ellipse cx={at[0]} cy={at[1]} rx={rx} ry={ry} fill={fill} {...rest} />;
};
export const Line = ({ d, colour = INK, width = 4 }: { d: string; colour?: string; width?: number }) => (
  <path d={d} fill="none" stroke={colour} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
);

export function Eye({ x, y, size = 4.5 }: { x: number; y: number; size?: number }) {
  return (
    <>
      <Oval at={[x, y]} r={[size, size * 1.15]} fill={INK} />
      <Oval at={[x - size * 0.3, y - size * 0.4]} r={size * 0.36} fill="#fff" />
    </>
  );
}

export const Smile = ({ x, y, w = 5 }: { x: number; y: number; w?: number }) => <Line d={`M${x - w} ${y}q${w} ${w} ${w * 2} 0`} width={2.4} />;

export const Drawing = ({ box, children, className }: { box: string; children: ReactNode; className?: string | undefined }) => (
  <svg viewBox={box} className={className} aria-hidden="true" focusable="false">
    {children}
  </svg>
);

export const STAR_PATH = "M0-17L5-6 17-5 8 4 11 16 0 10-11 16-8 4-17-5-5-6Z";

/** The star. `on` is the reserved yellow; an unearned one is an outline, so it never relies on colour alone. */
export function Star({ on = true, className }: { on?: boolean; className?: string }) {
  return (
    <Drawing box="-20 -20 40 40" className={className}>
      <path d={STAR_PATH} fill={on ? "#ffc83a" : "none"} stroke={on ? "#d99a0b" : INK} strokeWidth={2.5} strokeDasharray={on ? undefined : "4 4"} strokeLinejoin="round" />
    </Drawing>
  );
}

const HORN = ["M0 16L-20-2C-20-12-14-16-7-16Z", "M0 16L-7-16C-4-21 4-21 7-16Z", "M0 16L7-16C14-16 20-12 20-2Z"];

/** The shell horn: three pieces, filled as they are won. */
export function ShellPieces({ won }: { won: number }) {
  return (
    <>
      {HORN.map((d, i) => (
        <path key={d} d={d} fill={i < won ? "#ff9e8a" : "#e9dfca"} stroke={INK} strokeWidth={2} strokeLinejoin="round" strokeDasharray={i < won ? undefined : "3 3"} />
      ))}
    </>
  );
}

export const Shell = ({ won, className }: { won: number; className?: string }) => (
  <Drawing box="-24 -24 48 44" className={className}>
    <ShellPieces won={won} />
  </Drawing>
);

export const Owl = ({ className }: { className?: string }) => (
  <Drawing box="-30 -34 60 62" className={className}>
    <Shape d="M-22-28L-8-22H8L22-28V8C22 34-22 34-22 8Z" fill="#8a5a3b" />
    <Shape d="M8-22L22-28V8C22 24 6 29 0 28 14 22 14 0 8-22Z" fill="#6d432a" />
    <Oval at={[0, 13]} r={12} fill="#ffefc9" />
    <Oval at={[-9, -8]} r={10} fill="#fff" />
    <Oval at={[9, -8]} r={10} fill="#fff" />
    <Oval at={[-7, -7]} r={4.5} fill={INK} />
    <Oval at={[7, -7]} r={4.5} fill={INK} />
    <Shape d="M-4 0H4L0 7Z" fill="#d9822b" />
  </Drawing>
);

export const HomePicture = () => (
  <Drawing box="0 0 30 30">
    <rect x="6" y="13" width="18" height="14" rx="3" fill="#ffefc9" stroke={INK} strokeWidth={1.5} />
    <path d="M2 15L15 3 28 15Z" fill="#e0503f" stroke={INK} strokeWidth={1.5} strokeLinejoin="round" />
    <rect x="12" y="18" width="6" height="9" rx="2" fill="#1187a0" />
  </Drawing>
);

export const MapPicture = () => (
  <Drawing box="0 0 30 30">
    <rect x="1" y="3" width="28" height="24" rx="7" fill="#1187a0" />
    <Oval at={[10, 12]} r={4} fill="#ffefc9" />
    <Oval at={[21, 19]} r={5} fill="#ffefc9" />
  </Drawing>
);
