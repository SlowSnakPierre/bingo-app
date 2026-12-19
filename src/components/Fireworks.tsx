import { useEffect, useRef } from "react";
import type { Burst } from "./show";

/** Time for a rocket to climb, and for its sparks to go out, in seconds. */
const CLIMB = 0.8, FADE = 1.5;
const SPARKS = 44;

/** Fireworks over the village. Each frame is worked out from the time alone: nothing piles up. */
export function Fireworks({ bursts }: { bursts: readonly Burst[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = ref.current!, context = canvas.getContext("2d")!;
    // It fills the screen; its own size is still zero when the win screen is opening.
    canvas.width = innerWidth;
    canvas.height = innerHeight;
    const { width, height } = canvas, size = height / 1080, start = performance.now();
    let frame = 0;
    const dot = (x: number, y: number, r: number) => {
      context.beginPath();
      context.arc(x, y, Math.max(0.1, r), 0, 7);
      context.fill();
    };
    const tick = (now: number) => {
      const time = (now - start) / 1000;
      context.clearRect(0, 0, width, height);
      for (const { at, x, y, color } of bursts) {
        const age = time - at, cx = x * width, cy = y * height;
        context.fillStyle = color;
        if (age > -CLIMB && age < 0) {
          for (let i = 0; i < 9; i++) {
            const left = Math.max(0, -age / CLIMB + i * 0.018);
            context.globalAlpha = 1 - i / 9;
            dot(cx, cy + left ** 1.8 * height * 0.6, (4.5 - i * 0.4) * size);
          }
        } else if (age >= 0 && age < FADE) {
          context.globalAlpha = (1 - age / FADE) ** 0.7;
          for (let i = 0; i < SPARKS; i++) {
            const angle = (i / SPARKS) * Math.PI * 2 + at;
            const reach = [1, 0.72, 0.42][i % 3]! * 250 * size;
            // A short tail: the same spark a moment earlier.
            for (let tail = 0; tail < 5; tail++) {
              const t = Math.max(0, age - tail * 0.035), far = reach * (1 - Math.exp(-3.2 * t));
              dot(cx + Math.cos(angle) * far, cy + Math.sin(angle) * far + 70 * size * t * t, (7 - tail * 1.1) * size * (1 - age / FADE / 2));
            }
          }
        }
      }
      if (time < bursts.at(-1)!.at + FADE) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [bursts]);
  return <canvas ref={ref} className="fireworks" aria-hidden="true" />;
}
