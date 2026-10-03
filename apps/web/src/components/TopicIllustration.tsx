import type { ReactNode } from "react";

/** Decorative banner per Mathematics topic id (topics.ts), in the flat style of the Mathematics
 *  card's illustration. aria-hidden — the tile's own text carries the meaning. */
const TEXT_PROPS = {
  fill: "#fff",
  fontFamily: "Baloo 2, Nunito, system-ui, sans-serif",
  fontWeight: 800,
  textAnchor: "middle" as const,
};

function Tile({ x, y, color, children, size = 22 }: { x: number; y: number; color: string; children: ReactNode; size?: number }) {
  return (
    <g>
      <rect x={x} y={y} width="40" height="40" rx="10" fill={color} />
      <text x={x + 20} y={y + 28} fontSize={size} {...TEXT_PROPS}>
        {children}
      </text>
    </g>
  );
}

interface Art {
  bg: string;
  dark: string;
  light: string;
  glyphs: ReactNode;
}

const RULER_TICKS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

const ART: Record<string, Art> = {
  numbers: {
    bg: "#7c4dff", dark: "#5e35d8", light: "#8e66ff",
    glyphs: (
      <>
        <Tile x={80} y={28} color="#ff5d6c">1</Tile>
        <Tile x={140} y={28} color="#3fa9f5">2</Tile>
        <Tile x={200} y={28} color="#3ecf6e">3</Tile>
      </>
    ),
  },
  "place-value": {
    bg: "#3fa9f5", dark: "#2b87cc", light: "#62bcf8",
    glyphs: (
      <>
        <Tile x={80} y={20} color="#ffc93c">4</Tile>
        <Tile x={140} y={20} color="#ff8a3d">0</Tile>
        <Tile x={200} y={20} color="#ff5d6c">7</Tile>
        <rect x="80" y="70" width="40" height="5" rx="2" fill="#fff" />
        <rect x="140" y="70" width="40" height="5" rx="2" fill="#fff" opacity="0.7" />
        <rect x="200" y="70" width="40" height="5" rx="2" fill="#fff" opacity="0.5" />
      </>
    ),
  },
  "add-subtract": {
    bg: "#3ecf6e", dark: "#2ba857", light: "#5fe08a",
    glyphs: (
      <>
        <Tile x={60} y={28} color="#7c4dff">3</Tile>
        <text x="125" y="62" fontSize="34" {...TEXT_PROPS}>+</text>
        <Tile x={150} y={28} color="#ff8a3d">4</Tile>
        <text x="215" y="62" fontSize="34" {...TEXT_PROPS}>=</text>
        <text x="255" y="62" fontSize="34" {...TEXT_PROPS}>7</text>
      </>
    ),
  },
  "multiply-divide": {
    bg: "#ff8a3d", dark: "#d96d24", light: "#ffa466",
    glyphs: (
      <>
        <Tile x={55} y={28} color="#7c4dff">3</Tile>
        <text x="120" y="62" fontSize="34" {...TEXT_PROPS}>×</text>
        <Tile x={140} y={28} color="#3fa9f5">4</Tile>
        <text x="205" y="62" fontSize="34" {...TEXT_PROPS}>÷</text>
        <text x="240" y="62" fontSize="34" {...TEXT_PROPS}>2</text>
      </>
    ),
  },
  "mental-math": {
    bg: "#ff6f9c", dark: "#d94f7b", light: "#ff8fb3",
    glyphs: (
      <>
        <circle cx="110" cy="48" r="30" fill="#fff" />
        <text x="110" y="60" fontSize="36" {...TEXT_PROPS} fill="#ff6f9c">?</text>
        <text x="215" y="60" fontSize="32" {...TEXT_PROPS}>7 + 8</text>
      </>
    ),
  },
  fractions: {
    bg: "#00c2a8", dark: "#009c87", light: "#33d4bd",
    glyphs: (
      <>
        <circle cx="120" cy="48" r="30" fill="#fff" />
        <path d="M120 48V18a30 30 0 0 1 30 30z" fill="#ffc93c" />
        <rect x="180" y="26" width="70" height="44" rx="8" fill="#fff" />
        <rect x="180" y="26" width="35" height="44" rx="8" fill="#ff5d6c" />
      </>
    ),
  },
  decimals: {
    bg: "#5e35d8", dark: "#4a27b3", light: "#7a55e8",
    glyphs: (
      <>
        <Tile x={85} y={28} color="#ffc93c">3</Tile>
        <circle cx="143" cy="62" r="6" fill="#fff" />
        <Tile x={158} y={28} color="#3ecf6e">1</Tile>
        <Tile x={208} y={28} color="#ff5d6c">4</Tile>
      </>
    ),
  },
  patterns: {
    bg: "#ff5d6c", dark: "#d94453", light: "#ff7f8b",
    glyphs: (
      <>
        <circle cx="85" cy="48" r="16" fill="#ffc93c" />
        <rect x="115" y="32" width="32" height="32" rx="6" fill="#fff" />
        <circle cx="175" cy="48" r="16" fill="#ffc93c" />
        <rect x="205" y="32" width="32" height="32" rx="6" fill="#fff" />
        <text x="268" y="60" fontSize="34" {...TEXT_PROPS}>?</text>
      </>
    ),
  },
  measurement: {
    bg: "#ffb02e", dark: "#d98f12", light: "#ffc459",
    glyphs: (
      <>
        <rect x="50" y="34" width="220" height="32" rx="6" fill="#fff" />
        {RULER_TICKS.map((i) => (
          <rect key={i} x={62 + i * 19.5} y="34" width="3" height={i % 5 === 0 ? 18 : 11} fill="#ff8a3d" />
        ))}
      </>
    ),
  },
  time: {
    bg: "#3fa9f5", dark: "#2b87cc", light: "#62bcf8",
    glyphs: (
      <>
        <circle cx="160" cy="48" r="34" fill="#fff" />
        <circle cx="160" cy="48" r="29" fill="none" stroke="#3fa9f5" strokeWidth="3" />
        <path d="M160 48V28M160 48l14 8" stroke="#ff5d6c" strokeWidth="5" strokeLinecap="round" fill="none" />
        <circle cx="160" cy="48" r="4" fill="#5e35d8" />
      </>
    ),
  },
  money: {
    bg: "#2ba857", dark: "#1f8a45", light: "#4ac374",
    glyphs: (
      <>
        <circle cx="120" cy="48" r="28" fill="#ffc93c" />
        <circle cx="120" cy="48" r="21" fill="none" stroke="#fff" strokeWidth="3" />
        <text x="120" y="58" fontSize="28" {...TEXT_PROPS}>$</text>
        <circle cx="190" cy="56" r="22" fill="#ffd95c" />
        <circle cx="190" cy="56" r="16" fill="none" stroke="#fff" strokeWidth="3" />
        <circle cx="228" cy="62" r="16" fill="#ff8a3d" />
      </>
    ),
  },
  geometry: {
    bg: "#7c4dff", dark: "#5e35d8", light: "#8e66ff",
    glyphs: (
      <>
        <circle cx="95" cy="52" r="24" fill="#ff8a3d" />
        <path d="M140 76l28-52 28 52z" fill="#3ecf6e" />
        <rect x="212" y="28" width="46" height="46" rx="6" fill="#ffc93c" />
      </>
    ),
  },
  data: {
    bg: "#00a3c4", dark: "#007f99", light: "#33bad6",
    glyphs: (
      <>
        <rect x="95" y="50" width="30" height="26" rx="4" fill="#ffc93c" />
        <rect x="135" y="30" width="30" height="46" rx="4" fill="#ff5d6c" />
        <rect x="175" y="42" width="30" height="34" rx="4" fill="#3ecf6e" />
        <rect x="215" y="20" width="30" height="56" rx="4" fill="#fff" />
      </>
    ),
  },
  "problem-solving": {
    bg: "#ff6f9c", dark: "#d94f7b", light: "#ff8fb3",
    glyphs: (
      <>
        <circle cx="120" cy="40" r="22" fill="#ffc93c" />
        <rect x="110" y="60" width="20" height="14" rx="4" fill="#fff" />
        <path d="M180 70l16-16 14 14 34-34" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </>
    ),
  },
};

const FALLBACK = ART["numbers"] as Art;

export function TopicIllustration({ topicId }: { topicId: string }) {
  const art = ART[topicId] ?? FALLBACK;
  return (
    <svg
      className="topic-tile-illustration"
      viewBox="0 0 320 96"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <rect width="320" height="96" fill={art.bg} />
      <circle cx="295" cy="10" r="52" fill={art.dark} />
      <circle cx="15" cy="92" r="42" fill={art.light} />
      {art.glyphs}
    </svg>
  );
}
