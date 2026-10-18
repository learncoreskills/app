import { parseArtKey } from "./keys.js";

/** A point in the 100x100 art box. */
export type Point = readonly [number, number];

function regular(n: number, r: number, offset: number): Point[] {
  return Array.from({ length: n }, (_, i) => {
    const a = ((offset + (360 / n) * i) * Math.PI) / 180;
    return [50 + r * Math.cos(a), 50 + r * Math.sin(a)] as const;
  });
}

const BASE: Record<string, { plain: Point[]; near?: Point[] } | undefined> = {
  triangle: { plain: [[50, 12], [92, 84], [8, 84]], near: [[36, 18], [64, 18], [92, 84], [8, 84]] },
  square: { plain: [[12, 12], [88, 12], [88, 88], [12, 88]], near: [[10, 12], [90, 12], [90, 88], [10, 88]] },
  rect: { plain: [[8, 22], [92, 22], [92, 78], [8, 78]] },
  diamond: { plain: [[50, 8], [90, 50], [50, 92], [10, 50]] },
  pentagon: { plain: regular(5, 42, -90) },
  hexagon: { plain: regular(6, 42, 0) },
};

export interface Outline {
  /** Corner points in drawing order (after stretch and rotation); empty for a round shape. */
  vertices: Point[];
  /** True for a circle or an oval: one curved edge, no corners. */
  curved: boolean;
}

/**
 * The corners of a drawn shape, exactly where `Art` draws them (stretch, then rotation), so a scene
 * can lay tap targets for its sides and corners over the drawing. Null for a key that is not a flat shape.
 */
export function shapeOutline(art: string): Outline | null {
  const p = parseArtKey(art);
  if (p === null || p.family !== "shape") return null;
  if (p.name === "circle" || p.name === "oval") return { vertices: [], curved: true };
  const base = BASE[p.name];
  if (base === undefined) return null; // star: too many points to tap one by one
  const sx = p.stretch === "tall" ? 0.62 : 1;
  const sy = p.stretch === "wide" ? 0.62 : 1;
  const rad = (p.rotation * Math.PI) / 180;
  const vertices = (p.near && base.near ? base.near : base.plain).map(([x, y]) => {
    const stretched: [number, number] = [50 + (x - 50) * sx, 50 + (y - 50) * sy];
    const dx = stretched[0] - 50;
    const dy = stretched[1] - 50;
    return [50 + dx * Math.cos(rad) - dy * Math.sin(rad), 50 + dx * Math.sin(rad) + dy * Math.cos(rad)] as const;
  });
  return { vertices, curved: false };
}
