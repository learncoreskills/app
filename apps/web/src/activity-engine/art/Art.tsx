import { useId, type ReactElement } from "react";

import { useTranslation } from "../../i18n/useTranslation.js";
import type { PlainStringKey } from "../../i18n/strings.js";
import { artLabelKey, parseArtKey, type ParsedArt } from "./keys.js";

const INK = "#3b2f63";
const STROKE = { stroke: INK, strokeWidth: 4, strokeLinejoin: "round" as const };

function polygon(n: number, r: number, offset = -90): string {
  return Array.from({ length: n }, (_, i) => {
    const a = ((offset + (360 / n) * i) * Math.PI) / 180;
    return `${(50 + r * Math.cos(a)).toFixed(1)},${(50 + r * Math.sin(a)).toFixed(1)}`;
  }).join(" ");
}

function starPoints(): string {
  return Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 === 0 ? 44 : 19;
    const a = ((-90 + 36 * i) * Math.PI) / 180;
    return `${(50 + r * Math.cos(a)).toFixed(1)},${(50 + r * Math.sin(a)).toFixed(1)}`;
  }).join(" ");
}

function shapeBody(p: Extract<ParsedArt, { family: "shape" }>, fill: string): ReactElement {
  const sx = p.stretch === "wide" ? 1 : p.stretch === "tall" ? 0.62 : 1;
  const sy = p.stretch === "tall" ? 1 : p.stretch === "wide" ? 0.62 : 1;
  const common = { fill, ...STROKE };
  let body: ReactElement;
  switch (p.name) {
    case "circle":
      // near-miss: a slightly squashed circle (not a true circle)
      body = <ellipse cx="50" cy="50" rx="40" ry={p.near ? 32 : 40} {...common} />;
      break;
    case "oval":
      body = <ellipse cx="50" cy="50" rx="44" ry="28" {...common} />;
      break;
    case "square":
      // near-miss: one side a little longer than the other (a rectangle that nearly looks square)
      body = <rect x={p.near ? 10 : 12} y="12" width={p.near ? 80 : 76} height="76" rx="3" {...common} />;
      break;
    case "rect":
      body = <rect x="8" y="22" width="84" height="56" rx="3" {...common} />;
      break;
    case "triangle":
      // near-miss: the top is cut off flat (a trapezoid)
      body = p.near ? (
        <polygon points="36,18 64,18 92,84 8,84" {...common} />
      ) : (
        <polygon points="50,12 92,84 8,84" {...common} />
      );
      break;
    case "diamond":
      body = <polygon points="50,8 90,50 50,92 10,50" {...common} />;
      break;
    case "pentagon":
      body = <polygon points={polygon(5, 42)} {...common} />;
      break;
    case "hexagon":
      body = <polygon points={polygon(6, 42, 0)} {...common} />;
      break;
    case "star":
      body = <polygon points={starPoints()} {...common} />;
      break;
  }
  const stretchable = p.stretch !== undefined;
  return (
    <g
      transform={`rotate(${p.rotation} 50 50)${stretchable ? ` translate(50 50) scale(${sx} ${sy}) translate(-50 -50)` : ""}`}
    >
      {body}
    </g>
  );
}

function solidBody(name: Extract<ParsedArt, { family: "solid" }>["name"], gradId: string): ReactElement {
  const fill = `url(#${gradId})`;
  const common = { fill, ...STROKE };
  switch (name) {
    case "sphere":
      return <circle cx="50" cy="50" r="40" {...common} />;
    case "cube":
      return (
        <g>
          <polygon points="50,10 88,30 50,50 12,30" fill="#ffffff55" {...STROKE} />
          <polygon points="12,30 50,50 50,92 12,72" {...common} />
          <polygon points="50,50 88,30 88,72 50,92" fill="#00000026" {...STROKE} />
        </g>
      );
    case "cuboid":
      // A box: wider than it is tall, three faces.
      return (
        <g>
          <polygon points="22,22 94,22 78,40 6,40" fill="#ffffff55" {...STROKE} />
          <polygon points="6,40 78,40 78,82 6,82" {...common} />
          <polygon points="78,40 94,22 94,64 78,82" fill="#00000026" {...STROKE} />
        </g>
      );
    case "cone":
      return (
        <g>
          <path d="M50 8 L88 78 A38 14 0 0 1 12 78 Z" {...common} />
          <ellipse cx="50" cy="78" rx="38" ry="14" fill="#00000022" stroke="none" />
        </g>
      );
    case "cylinder":
      return (
        <g>
          <path d="M16 24 V76 A34 12 0 0 0 84 76 V24 Z" {...common} />
          <ellipse cx="50" cy="24" rx="34" ry="12" fill="#ffffff66" {...STROKE} />
        </g>
      );
    case "pyramid":
      return (
        <g>
          <polygon points="50,8 90,76 50,92 10,76" {...common} />
          <polygon points="50,8 90,76 50,92" fill="#00000026" {...STROKE} />
        </g>
      );
  }
}

const VESSEL_BOX = {
  tall: { x: 34, w: 32, y: 10, h: 82 },
  short: { x: 24, w: 52, y: 52, h: 40 },
  wide: { x: 10, w: 80, y: 46, h: 46 },
  narrow: { x: 40, w: 20, y: 10, h: 82 },
} as const;

function vesselBody(p: Extract<ParsedArt, { family: "vessel" }>, gradId: string): ReactElement {
  const b = VESSEL_BOX[p.name];
  const level = (b.h * p.fill) / 100;
  return (
    <g>
      <rect x={b.x} y={b.y} width={b.w} height={b.h} rx="6" fill="#ffffff80" {...STROKE} />
      {level > 0 && (
        <rect x={b.x + 2} y={b.y + b.h - level} width={b.w - 4} height={Math.max(0, level - 2)} rx="3" fill={`url(#${gradId})`} />
      )}
    </g>
  );
}

function balanceBody(name: Extract<ParsedArt, { family: "balance" }>["name"]): ReactElement {
  const tilt = name === "left" ? 12 : name === "right" ? -12 : 0;
  // "left"/"right" = that side is heavier and dips.
  return (
    <g>
      <polygon points="50,40 38,90 62,90" fill="#a78bfa" {...STROKE} />
      <g transform={`rotate(${tilt} 50 40)`}>
        <line x1="8" y1="40" x2="92" y2="40" {...STROKE} />
        <path d="M8 40 L0 62 H24 Z" fill="#fde68a" {...STROKE} />
        <path d="M92 40 L100 62 H76 Z" fill="#fde68a" {...STROKE} />
      </g>
    </g>
  );
}

const CHAR_COLORS = { bear: "#c08457", rabbit: "#f3f0ff", cat: "#fbbf77", dog: "#d6b38a", robot: "#9fb4c7" } as const;

function charBody(name: Extract<ParsedArt, { family: "char" }>["name"]): ReactElement {
  const fill = CHAR_COLORS[name];
  const ears =
    name === "bear" ? (
      <>
        <circle cx="26" cy="24" r="12" fill={fill} {...STROKE} />
        <circle cx="74" cy="24" r="12" fill={fill} {...STROKE} />
      </>
    ) : name === "rabbit" ? (
      <>
        <ellipse cx="36" cy="16" rx="8" ry="18" fill={fill} {...STROKE} />
        <ellipse cx="64" cy="16" rx="8" ry="18" fill={fill} {...STROKE} />
      </>
    ) : name === "cat" ? (
      <>
        <polygon points="20,40 24,10 44,28" fill={fill} {...STROKE} />
        <polygon points="80,40 76,10 56,28" fill={fill} {...STROKE} />
      </>
    ) : name === "dog" ? (
      <>
        <ellipse cx="20" cy="46" rx="9" ry="20" fill="#b58a5c" {...STROKE} />
        <ellipse cx="80" cy="46" rx="9" ry="20" fill="#b58a5c" {...STROKE} />
      </>
    ) : (
      <>
        <line x1="50" y1="8" x2="50" y2="22" {...STROKE} />
        <circle cx="50" cy="8" r="5" fill="#f87171" {...STROKE} />
      </>
    );
  return (
    <g>
      {ears}
      {name === "robot" ? (
        <rect x="16" y="22" width="68" height="64" rx="10" fill={fill} {...STROKE} />
      ) : (
        <circle cx="50" cy="54" r="34" fill={fill} {...STROKE} />
      )}
      <circle cx="38" cy="50" r="5" fill={INK} />
      <circle cx="62" cy="50" r="5" fill={INK} />
      {name === "robot" ? (
        <rect x="36" y="66" width="28" height="8" rx="2" fill="#fff" {...STROKE} />
      ) : (
        <path d="M40 66 Q50 76 60 66" fill="none" {...STROKE} />
      )}
    </g>
  );
}

const BAR_UNIT = 8;
const BAR_FILLS = { pencil: "#fde68a", ribbon: "#f9a8d4", snake: "#86efac", tower: "#93c5fd" } as const;

/** A length picture (051 F5): pencil/ribbon/snake lie left-to-right from x=6 (+offset), a tower stands up from the floor (-offset). */
const THING_EMOJI: Record<Extract<ParsedArt, { family: "thing" }>["name"], string> = {
  feather: "🪶",
  mouse: "🐭",
  apple: "🍎",
  cat: "🐱",
  bike: "🚲",
  car: "🚗",
  elephant: "🐘",
  ship: "🚢",
  balloon: "🎈",
  rock: "🪨",
  blink: "👁️",
  clap: "👏",
  wash: "🧼",
  brush: "🪥",
  snack: "🍪",
  story: "📖",
  bath: "🛁",
  walk: "🚶",
  film: "🎬",
  school: "🏫",
  sleep: "😴",
};

function thingBody(name: Extract<ParsedArt, { family: "thing" }>["name"]): ReactElement {
  return (
    <text x="50" y="50" fontSize="72" textAnchor="middle" dominantBaseline="central">
      {THING_EMOJI[name]}
    </text>
  );
}

function barBody(p: Extract<ParsedArt, { family: "bar" }>): ReactElement {
  const fill = BAR_FILLS[p.name];
  const len = p.length * BAR_UNIT;
  if (p.name === "tower") {
    const bottom = 94 - p.offset * BAR_UNIT;
    return (
      <g>
        {Array.from({ length: p.length }, (_, i) => (
          <rect key={i} x="34" y={bottom - (i + 1) * BAR_UNIT} width="32" height={BAR_UNIT} fill={fill} {...STROKE} strokeWidth={2.5} />
        ))}
        <line x1="14" y1="96" x2="86" y2="96" stroke={INK} strokeWidth={3} strokeLinecap="round" />
      </g>
    );
  }
  const x = 6 + p.offset * BAR_UNIT;
  const end = x + len;
  return (
    <g>
      {p.name === "pencil" && (
        <>
          <rect x={x} y="38" width={len - 12} height="24" fill={fill} {...STROKE} strokeWidth={3} />
          <polygon points={`${(end - 12).toFixed(0)},38 ${end.toFixed(0)},50 ${(end - 12).toFixed(0)},62`} fill="#e9c9a0" {...STROKE} strokeWidth={3} />
        </>
      )}
      {p.name === "ribbon" && (
        <polygon points={`${x},38 ${end},38 ${end - 8},50 ${end},62 ${x},62`} fill={fill} {...STROKE} strokeWidth={3} />
      )}
      {p.name === "snake" && (
        <>
          <rect x={x} y="40" width={len} height="20" rx="10" fill={fill} {...STROKE} strokeWidth={3} />
          <circle cx={end - 8} cy="48" r="2.5" fill={INK} />
        </>
      )}
    </g>
  );
}

const SHAPE_FILLS =["#fca5a5", "#93c5fd", "#fde68a", "#86efac", "#c4b5fd"];

export interface ArtProps {
  /** An art key (see keys.ts). Unknown keys render nothing. */
  art: string;
  /** Rendered edge length in px (default 64, so a tap target built around it clears 48px). */
  size?: number;
  /** Decorative only: hidden from assistive technology (e.g. when a parent button carries the name). */
  decorative?: boolean;
  /** Overrides the shape fill (shapes only). */
  color?: string;
}

/**
 * One inline-SVG drawing from a language-neutral key (051 R4): no visible text, a translated
 * accessible name (`art.*` i18n keys), colours from fixed tokens, shading via gradients.
 */
export function Art({ art, size = 64, decorative = false, color }: ArtProps) {
  const { t } = useTranslation();
  const gradId = useId().replace(/:/g, "");
  const parsed = parseArtKey(art);
  if (!parsed) return null;
  const labelKey = artLabelKey(art);
  const name = labelKey ? t(labelKey as PlainStringKey) : undefined;

  let body: ReactElement;
  let defs: ReactElement | null = null;
  switch (parsed.family) {
    case "shape":
      body = shapeBody(parsed, color ?? SHAPE_FILLS[parsed.name.length % SHAPE_FILLS.length]!);
      break;
    case "solid":
      defs = (
        <radialGradient id={gradId} cx="35%" cy="30%" r="80%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="55%" stopColor="#a5b4fc" />
          <stop offset="100%" stopColor="#6366f1" />
        </radialGradient>
      );
      body = solidBody(parsed.name, gradId);
      break;
    case "vessel":
      defs = (
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#7dd3fc" />
          <stop offset="100%" stopColor="#0ea5e9" />
        </linearGradient>
      );
      body = vesselBody(parsed, gradId);
      break;
    case "balance":
      body = balanceBody(parsed.name);
      break;
    case "char":
      body = charBody(parsed.name);
      break;
    case "thing":
      body = thingBody(parsed.name);
      break;
    case "bar":
      body = barBody(parsed);
      break;
  }

  return (
    <svg
      className={`art art--${parsed.family}`}
      viewBox="0 0 100 100"
      width={size}
      height={size}
      data-art={art}
      {...(decorative ? { "aria-hidden": true } : { role: "img", "aria-label": name ?? art })}
      focusable="false"
    >
      {defs && <defs>{defs}</defs>}
      {body}
    </svg>
  );
}
