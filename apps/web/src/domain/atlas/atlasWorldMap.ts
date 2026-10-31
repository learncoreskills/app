/**
 * The little map of one world: its seven lands as islands along a winding sea route, each activity a
 * pin inside its land. Pure and deterministic: the same world always draws the same map, and every
 * world draws a different one (its own seed, its own route). Coordinates are in a fixed canvas.
 */

export const MAP_WIDTH = 1000;
export const MAP_HEIGHT = 620;

export interface MapPin {
  x: number;
  y: number;
}

export interface MapLand {
  tier: string;
  /** Centre of the island and its rough radius, for focusing and labels. */
  cx: number;
  cy: number;
  r: number;
  /** Closed outline of the island (SVG path data). */
  outline: string;
  /** One pin per country, in the same order as the continent's countries. */
  pins: MapPin[];
}

export interface WorldMapLayout {
  width: number;
  height: number;
  lands: MapLand[];
}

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

/** Sea-route positions for the lands: a zigzag left to right, its wiggles drawn from the world's seed. */
function landCentres(random: () => number, count: number): { cx: number; cy: number }[] {
  const points: { cx: number; cy: number }[] = [];
  const left = 130;
  const right = MAP_WIDTH - 130;
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const lower = i % 2 === 0;
    points.push({
      cx: left + (right - left) * t + (random() - 0.5) * 60,
      cy: (lower ? 430 : 210) + (random() - 0.5) * 70,
    });
  }
  return points;
}

/** A wobbly closed outline around (cx, cy), smoothed with quadratic curves through edge midpoints. */
function islandOutline(random: () => number, cx: number, cy: number, r: number): string {
  const n = 9;
  const phase = random() * Math.PI * 2;
  const pts: [number, number][] = [];
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2;
    const wobble = 1 + 0.16 * Math.sin(3 * a + phase) + 0.08 * Math.sin(5 * a + 2 * phase) + (random() - 0.5) * 0.06;
    pts.push([cx + Math.cos(a) * r * wobble, cy + Math.sin(a) * r * wobble * 0.82]);
  }
  const mid = (p: [number, number], q: [number, number]): [number, number] => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const start = mid(pts[n - 1]!, pts[0]!);
  let d = `M ${start[0].toFixed(1)} ${start[1].toFixed(1)}`;
  for (let k = 0; k < n; k++) {
    const control = pts[k]!;
    const end = mid(pts[k]!, pts[(k + 1) % n]!);
    d += ` Q ${control[0].toFixed(1)} ${control[1].toFixed(1)} ${end[0].toFixed(1)} ${end[1].toFixed(1)}`;
  }
  return `${d} Z`;
}

/**
 * Lays out one world's map. `lands` lists each land's tier and its country count, in grade order.
 * Pins spread in a golden-angle spiral, so even the busiest land (47 countries) stays readable.
 */
export function layoutWorldMap(worldId: string, lands: { tier: string; countries: number }[]): WorldMapLayout {
  const random = seededRandom(`map:${worldId}`);
  const centres = landCentres(random, lands.length);
  const spin = random() * Math.PI * 2;
  const out: MapLand[] = lands.map((land, i) => {
    const { cx, cy } = centres[i]!;
    const r = 88 + random() * 22;
    const n = land.countries;
    // Pins fill up to ~80% of the island; more countries means a wider spread, up to that limit.
    const spread = Math.min(r * 0.8, 12 + 10 * Math.sqrt(n));
    const pins: MapPin[] = [];
    for (let k = 0; k < n; k++) {
      const radius = spread * Math.sqrt((k + 0.5) / Math.max(n, 1));
      const angle = k * GOLDEN_ANGLE + spin + i;
      pins.push({ x: cx + Math.cos(angle) * radius, y: cy + Math.sin(angle) * radius * 0.82 });
    }
    return { tier: land.tier, cx, cy, r, outline: islandOutline(random, cx, cy, r), pins };
  });
  return { width: MAP_WIDTH, height: MAP_HEIGHT, lands: out };
}
