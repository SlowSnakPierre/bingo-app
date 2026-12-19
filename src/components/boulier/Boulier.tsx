import { useEffect, useRef, type ReactNode } from "react";
import { BoulierSimulation, type Layout, type Point } from "./simulation";

export interface DrumProps {
  /** Balls still in; while rolling, the drawn ball is still among them. */
  balls: readonly number[];
  rollingBall: number | null;
  rollMs: number;
}

interface Props extends DrumProps {
  layout: Layout;
  /** Pictures behind and in front of the cage, in the coordinates of the layout. */
  back: ReactNode;
  front: ReactNode;
  /** Called on every frame with the angle of the cage, and the place of the ball on its way out. */
  onTurn: (angle: number, leaving: Point | null) => void;
}

export function Boulier({ balls, rollingBall, rollMs, layout, back, front, onTurn }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const simulationRef = useRef<BoulierSimulation>(null);
  const wakeRef = useRef<() => void>(() => {});

  useEffect(() => {
    const canvas = canvasRef.current!;
    const context = canvas.getContext("2d")!;
    const simulation = (simulationRef.current ??= new BoulierSimulation(layout));
    let frame = 0;
    const tick = (now: number) => {
      const moving = simulation.update(now);
      const scale = Math.min(canvas.width / layout.width, canvas.height / layout.height);
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.setTransform(scale, 0, 0, scale,
        (canvas.width - layout.width * scale) / 2, canvas.height - layout.height * scale);
      simulation.draw(context, scale);
      onTurn(simulation.turn, simulation.leaving);
      // Nothing is computed while the balls lie still.
      frame = moving ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => { if (frame === 0) frame = requestAnimationFrame(tick); };
    wakeRef.current = wake;
    const observer = new ResizeObserver(() => {
      canvas.width = canvas.clientWidth * devicePixelRatio;
      canvas.height = canvas.clientHeight * devicePixelRatio;
      wake();
    });
    observer.observe(canvas);
    // The numbers are painted on the balls: their font must be there first.
    void document.fonts.load("20px Bevan").then(wake);
    return () => {
      cancelAnimationFrame(frame);
      frame = 0;
      observer.disconnect();
    };
  }, [layout, onTurn]);

  useEffect(() => {
    simulationRef.current?.setBalls(balls);
    wakeRef.current();
  }, [balls]);

  useEffect(() => {
    if (rollingBall === null) simulationRef.current?.endRoll();
    else simulationRef.current?.startRoll(rollingBall, rollMs);
    wakeRef.current();
  }, [rollingBall, rollMs]);

  const viewBox = `0 0 ${layout.width} ${layout.height}`;
  return (
    <div className="boulier" aria-hidden="true">
      <svg viewBox={viewBox} preserveAspectRatio="xMidYMax">{back}</svg>
      <canvas ref={canvasRef} />
      <svg viewBox={viewBox} preserveAspectRatio="xMidYMax">{front}</svg>
    </div>
  );
}
