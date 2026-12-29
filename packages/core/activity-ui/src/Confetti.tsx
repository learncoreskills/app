import { useEffect, useRef } from "react";

const COLORS = ["#7c4dff", "#00c2a8", "#ffc93c", "#ff8a3d", "#ff6f9c", "#3fa9f5", "#3ecf6e"];
const PARTICLE_COUNT = 70;
const DURATION_MS = 1300;
const GRAVITY = 0.0012;

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  spin: number;
  color: string;
}

function burst(width: number, height: number): Particle[] {
  return Array.from({ length: PARTICLE_COUNT }, () => {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 0.9;
    const speed = 0.35 + Math.random() * 0.45;
    return {
      x: width / 2,
      y: height * 0.55,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 6 + Math.random() * 6,
      rotation: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 0.02,
      color: COLORS[Math.floor(Math.random() * COLORS.length)]!,
    };
  });
}

/**
 * A one-shot HTML5-canvas confetti burst over its positioned parent, fired each time `fireKey`
 * changes to a non-null value (049-activity-engine FR-005). Purely decorative and
 * non-deterministic (allowed by Constitution VI); the caller skips it under reduced motion.
 */
export function Confetti({ fireKey }: { fireKey: string | null }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (fireKey === null || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { width, height } = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    ctx.scale(dpr, dpr);

    const particles = burst(width, height);
    const start = performance.now();
    let last = start;
    let frame = 0;

    const tick = (now: number) => {
      const dt = now - last;
      last = now;
      const t = now - start;
      ctx.clearRect(0, 0, width, height);
      ctx.globalAlpha = Math.max(0, 1 - t / DURATION_MS);
      for (const p of particles) {
        p.vy += GRAVITY * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rotation += p.spin * dt;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        ctx.restore();
      }
      if (t < DURATION_MS) frame = requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, width, height);
    };
    frame = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(frame);
  }, [fireKey]);

  return <canvas ref={canvasRef} className="activity-confetti" aria-hidden="true" />;
}
