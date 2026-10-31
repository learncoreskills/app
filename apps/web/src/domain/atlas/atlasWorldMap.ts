/**
 * The map of one world, drawn as a planisphere: a flat world of sea and seven continents, one per land.
 * Each continent has its own coastline (bays, peninsulas, a shape that is not any real one) and is
 * divided into countries, one per activity: every country is a bordered region of its continent.
 * Pure and deterministic: the same world always draws the same map, from its own seed.
 * Coordinates are in a fixed canvas.
 */

export const MAP_WIDTH = 1000;
export const MAP_HEIGHT = 620;

/** One country: its region of the continent (SVG path data) and the point it is centred on. */
export interface MapRegion {
  d: string;
  x: number;
  y: number;
}

export interface MapLand {
  tier: string;
  /** Centre of the continent and its largest radius, for labels. */
  cx: number;
  cy: number;
  r: number;
  /** Closed coastline of the continent (SVG path data). */
  outline: string;
  /** One region per country, in the same order as the continent's countries. */
  regions: MapRegion[];
}

export interface WorldMapLayout {
  width: number;
  height: number;
  lands: MapLand[];
  /** Graticule lines of the planisphere, in canvas units. */
  grid: { x: number[]; y: number[] };
}

type Point = [number, number];

/** A small seeded random generator (mulberry32), so a seed always gives the same sequence. */
export function seededRandom(seed: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const TAU = Math.PI * 2;

/**
 * Where the seven continents sit on the flat world: two northern, three central, two southern, in a
 * shape that is deliberately not Earth's. [centre x, centre y, base radius].
 */
const SLOTS: [number, number, number][] = [
  [180, 170, 112],
  [470, 118, 92],
  [760, 170, 108],
  [875, 415, 88],
  [560, 330, 100],
  [250, 462, 106],
  [620, 535, 84],
];

/** The shortest signed angle from `a` to `b`. */
function angleGap(a: number, b: number): number {
  return ((a - b + Math.PI) % TAU + TAU) % TAU - Math.PI;
}

/**
 * A coastline: a ring of points around the centre, bent by a few random waves, one peninsula and one
 * bay. The ring is then smoothed (Catmull-Rom) and sampled into a polygon with many points.
 */
function coastline(random: () => number, cx: number, cy: number, rx: number, ry: number, rot: number): Point[] {
  const n = 18;
  const waves = [2, 3, 4, 5].map((k) => ({ k, amp: (0.1 + random() * 0.08) / (k * 0.6), phase: random() * TAU }));
  const peninsula = random() * TAU;
  const bay = random() * TAU;
  const ring: Point[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    let rho = 1 + waves.reduce((s, w) => s + w.amp * Math.sin(w.k * a + w.phase), 0);
    rho += 0.3 * Math.exp(-(angleGap(a, peninsula) ** 2) / 0.04);
    rho -= 0.22 * Math.exp(-(angleGap(a, bay) ** 2) / 0.025);
    const x0 = Math.cos(a) * rho * rx;
    const y0 = Math.sin(a) * rho * ry;
    ring.push([cx + x0 * Math.cos(rot) - y0 * Math.sin(rot), cy + x0 * Math.sin(rot) + y0 * Math.cos(rot)]);
  }
  const steps = 8;
  const polygon: Point[] = [];
  for (let i = 0; i < n; i++) {
    const p0 = ring[(i - 1 + n) % n]!;
    const p1 = ring[i]!;
    const p2 = ring[(i + 1) % n]!;
    const p3 = ring[(i + 2) % n]!;
    const c1: Point = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Point = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const u = 1 - t;
      polygon.push([
        u ** 3 * p1[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t ** 3 * p2[0],
        u ** 3 * p1[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t ** 3 * p2[1],
      ]);
    }
  }
  return polygon;
}

/** Closed SVG path through a polygon. */
function polygonPath(poly: Point[]): string {
  if (poly.length < 3) return "";
  const f = (v: number) => v.toFixed(1);
  return `M ${poly.map(([x, y]) => `${f(x)} ${f(y)}`).join(" L ")} Z`;
}

/**
 * Keeps the part of a convex or concave polygon on the side where `value(p) <= 0`, for a linear
 * function `value`. Sutherland–Hodgman, one half-plane at a time.
 */
function clipHalfPlane(poly: Point[], value: (p: Point) => number): Point[] {
  const out: Point[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]!;
    const b = poly[(i + 1) % poly.length]!;
    const va = value(a);
    const vb = value(b);
    if (va <= 0) out.push(a);
    if ((va <= 0) !== (vb <= 0)) {
      const t = va / (va - vb);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return out;
}

/**
 * Splits a continent into countries: each country is the part of the continent nearer to its own
 * centre than to any other country's centre (a Voronoi cell, clipped to the coastline).
 */
function countryRegions(coast: Point[], sites: Point[]): MapRegion[] {
  return sites.map((site, i) => {
    let cell = coast;
    for (let j = 0; j < sites.length && cell.length >= 3; j++) {
      if (j === i) continue;
      const other = sites[j]!;
      // Nearer to `site` than to `other`: 2p·(other − site) − (|other|² − |site|²) ≤ 0.
      const dx = other[0] - site[0];
      const dy = other[1] - site[1];
      const k = other[0] ** 2 + other[1] ** 2 - site[0] ** 2 - site[1] ** 2;
      cell = clipHalfPlane(cell, (p) => 2 * (p[0] * dx + p[1] * dy) - k);
    }
    return { d: polygonPath(cell), x: site[0], y: site[1] };
  });
}

/**
 * Lays out one world's planisphere. `lands` lists each land's tier and its country count, in grade
 * order. Country centres spread in a golden-angle spiral inside their continent, so even the busiest
 * land (47 countries) gets readable regions.
 */
export function layoutWorldMap(worldId: string, lands: { tier: string; countries: number }[]): WorldMapLayout {
  const random = seededRandom(`map:${worldId}`);
  const spin = random() * TAU;
  const out: MapLand[] = lands.map((land, i) => {
    const [slotX, slotY, slotR] = SLOTS[i % SLOTS.length]!;
    const cx = slotX + (random() - 0.5) * 20;
    const cy = slotY + (random() - 0.5) * 20;
    const r = slotR * (0.92 + random() * 0.16);
    const rx = r * (1 + random() * 0.25);
    const ry = r * (0.72 + random() * 0.22);
    const rot = (random() - 0.5) * 1.2;
    const n = land.countries;
    // Centres fill up to ~60% of the continent, so every country centre stays on land.
    const fill = Math.min(0.6, (16 + 12 * Math.sqrt(n)) / (0.8 * r));
    const sites: Point[] = [];
    for (let k = 0; k < n; k++) {
      const s = fill * Math.sqrt((k + 0.5) / Math.max(n, 1));
      const angle = k * GOLDEN_ANGLE + spin + i;
      const x0 = Math.cos(angle) * s * rx;
      const y0 = Math.sin(angle) * s * ry;
      sites.push([cx + x0 * Math.cos(rot) - y0 * Math.sin(rot), cy + x0 * Math.sin(rot) + y0 * Math.cos(rot)]);
    }
    const coast = coastline(random, cx, cy, rx, ry, rot);
    return {
      tier: land.tier,
      cx,
      cy,
      r: Math.max(rx, ry),
      outline: polygonPath(coast),
      regions: countryRegions(coast, sites),
    };
  });
  return {
    width: MAP_WIDTH,
    height: MAP_HEIGHT,
    lands: out,
    grid: { x: [1, 2, 3, 4, 5].map((k) => (MAP_WIDTH * k) / 6), y: [1, 2, 3].map((k) => (MAP_HEIGHT * k) / 4) },
  };
}
