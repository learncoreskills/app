import { useId } from "react";

export type ImkiMood = "hello" | "thinking" | "cheering";

const DARK = "#1d4f66";
const CYAN = "#3ff0e0";

const Eye = ({ x, y }: { x: number; y: number }) => (
  <>
    <ellipse cx={x} cy={y} rx={14} ry={18} fill={CYAN} />
    <circle cx={x + 4} cy={y - 6} r={5} fill="#fff" />
  </>
);

const line = { fill: "none", stroke: CYAN, strokeWidth: 7, strokeLinecap: "round" } as const;

const FACES: Record<ImkiMood, React.ReactNode> = {
  hello: (
    <>
      <Eye x={128} y={124} />
      <Eye x={192} y={124} />
      <path d="M136 160Q160 182 184 160" {...line} />
    </>
  ),
  thinking: (
    <>
      <Eye x={132} y={118} />
      <Eye x={196} y={118} />
      <path d="M144 170Q162 162 180 170" {...line} />
    </>
  ),
  cheering: (
    <>
      <path d="M114 130Q128 106 142 130M178 130Q192 106 206 130" {...line} />
      <path d="M132 150Q160 200 188 150Z" fill={CYAN} />
    </>
  ),
};

/** Imki, the robot guide: head only, so the face stays readable as small as the menu logo. */
export function Imki({ className, mood = "hello" }: { className?: string; mood?: ImkiMood }) {
  // Several Imkis can be on one page, some of them hidden: each needs its own gradients.
  const id = useId();
  const paint = (name: string) => `url(#${id}${name})`;
  return (
    <svg viewBox="46 20 228 204" className={className} data-mood={mood} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}body`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" />
          <stop offset=".55" stopColor="#d8e8f0" />
          <stop offset="1" stopColor="#8fb0c2" />
        </linearGradient>
        <linearGradient id={`${id}visor`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#15405a" />
          <stop offset="1" stopColor="#06141f" />
        </linearGradient>
        <linearGradient id={`${id}gold`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe27a" />
          <stop offset="1" stopColor="#ffc94a" />
        </linearGradient>
      </defs>
      <path d="M160 58V40" stroke={DARK} strokeWidth={7} />
      <circle cx={160} cy={36} r={13} fill="#17b3a6" />
      <circle cx={72} cy={140} r={22} fill={paint("gold")} stroke={DARK} strokeWidth={4} />
      <circle cx={248} cy={140} r={22} fill={paint("gold")} stroke={DARK} strokeWidth={4} />
      <rect x={72} y={54} width={176} height={164} rx={70} fill={paint("body")} stroke={DARK} strokeWidth={5} />
      <rect x={90} y={82} width={140} height={116} rx={48} fill={paint("visor")} stroke={CYAN} strokeWidth={2} />
      <path d="M104 100Q120 89 138 91" fill="none" stroke="#fff" strokeOpacity={0.3} strokeWidth={5} strokeLinecap="round" />
      {FACES[mood]}
    </svg>
  );
}
